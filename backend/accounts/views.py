import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes, permission_classes, throttle_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import LoginSerializer, RegisterSerializer, UserSerializer, ProfileSerializer, UserSettingsSerializer
from .invites import InviteCodeError, get_request_meta, redeem_invite_code
from .models import InviteRedemption, Profile
from .permissions import has_pro_access
from .throttles import AuthRateThrottle

User = get_user_model()


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer
    throttle_classes = [AuthRateThrottle]
    throttle_scope = 'auth'


class ThrottledTokenRefreshView(TokenRefreshView):
    throttle_classes = [AuthRateThrottle]
    throttle_scope = 'auth'


@api_view(['GET'])
@permission_classes([AllowAny])
def auth_config(request):
    """Return public auth capabilities so the frontend matches server configuration."""
    return Response({
        'invites_required': bool(getattr(settings, 'INVITES_REQUIRED', False)),
        'google_client_id': getattr(settings, 'GOOGLE_OAUTH_CLIENT_ID', '') or '',
    })


def verify_google_credential(credential: str, client_id: str) -> dict:
    from google.oauth2 import id_token as google_id_token
    from google.auth.transport import requests as google_requests

    return google_id_token.verify_oauth2_token(
        credential,
        google_requests.Request(),
        client_id,
        clock_skew_in_seconds=10,
    )


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthRateThrottle])
def google_auth(request):
    """Verify a Google ID token and return JWT tokens, creating the user if needed."""
    credential = request.data.get('credential', '').strip()
    if not credential:
        return Response({"error": "credential is required"}, status=status.HTTP_400_BAD_REQUEST)

    client_id = getattr(settings, 'GOOGLE_OAUTH_CLIENT_ID', '')
    if not client_id:
        return Response({"error": "Google OAuth is not configured on this server"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    try:
        idinfo = verify_google_credential(credential, client_id)
    except Exception:
        return Response({"error": "Invalid Google credential"}, status=status.HTTP_401_UNAUTHORIZED)

    email = idinfo.get('email', '').lower()
    if not email:
        return Response({"error": "Google account has no email"}, status=status.HTTP_400_BAD_REQUEST)
    if not idinfo.get('email_verified'):
        return Response({"error": "Google email is not verified"}, status=status.HTTP_400_BAD_REQUEST)

    invite_code = request.data.get('invite_code', '').strip()
    existing_user = User.objects.filter(email=email).first()
    is_new_signup = existing_user is None

    try:
        with transaction.atomic():
            user, created = User.objects.get_or_create(
                email=email,
                defaults={'username': email},
            )

            if not user.is_active:
                return Response(
                    {"error": "Account is inactive"},
                    status=status.HTTP_401_UNAUTHORIZED,
                )

            if is_new_signup and getattr(settings, 'INVITES_REQUIRED', False):
                if not InviteRedemption.objects.filter(user=user).exists():
                    redeem_invite_code(invite_code, user, get_request_meta(request))
    except InviteCodeError as exc:
        return Response({"invite_code": [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

    if created:
        user.set_unusable_password()
        user.save(update_fields=['password'])
        # Populate display name from Google profile if available
        name = idinfo.get('name', '')
        picture = idinfo.get('picture', '')
        if hasattr(user, 'profile'):
            if name:
                user.profile.display_name = name
            if picture:
                user.profile.avatar_url = picture
            user.profile.save(update_fields=['display_name', 'avatar_url'])

    from rest_framework_simplejwt.tokens import RefreshToken
    refresh = RefreshToken.for_user(user)
    return Response({
        'user': UserSerializer(user).data,
        'tokens': {
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([AuthRateThrottle])
def register(request):
    """Register a new user and return JWT tokens alongside the user payload."""
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    invite_code = serializer.validated_data.get('invite_code', '')

    try:
        with transaction.atomic():
            user = serializer.save()
            if getattr(settings, 'INVITES_REQUIRED', False):
                redeem_invite_code(invite_code, user, get_request_meta(request))
    except InviteCodeError as exc:
        return Response({"invite_code": [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

    from rest_framework_simplejwt.tokens import RefreshToken
    refresh = RefreshToken.for_user(user)
    return Response({
        'user': UserSerializer(user).data,
        'tokens': {
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    """Return the authenticated user's profile."""
    Profile.objects.get_or_create(user=request.user)
    return Response(UserSerializer(request.user).data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    """Update mutable profile fields for the authenticated user."""
    profile, _ = Profile.objects.get_or_create(user=request.user)
    serializer = ProfileSerializer(profile, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(UserSerializer(request.user).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@throttle_classes([AuthRateThrottle])
def change_password(request):
    """Allow an authenticated user with a usable password to rotate it safely."""
    current_password = request.data.get('current_password', '')
    new_password = request.data.get('new_password', '')
    if not isinstance(current_password, str) or not isinstance(new_password, str):
        return Response({'detail': 'Invalid password payload'}, status=status.HTTP_400_BAD_REQUEST)

    user = request.user
    if user.has_usable_password():
        if not current_password or not user.check_password(current_password):
            return Response({'detail': 'Current password is incorrect'}, status=status.HTTP_400_BAD_REQUEST)

    from django.contrib.auth.password_validation import validate_password
    from django.core.exceptions import ValidationError as DjangoValidationError
    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as exc:
        return Response({'detail': exc.messages[0], 'new_password': list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

    user.set_password(new_password)
    user.save(update_fields=['password'])
    return Response({'ok': True})


# Magic-byte signatures for the avatar image types we accept. Validating the
# file *content* (not just the .ext in the filename) stops a non-image being
# uploaded as avatar.png and later served from the media path.
_IMAGE_SIGNATURES = (
    ("png", lambda h: h.startswith(b"\x89PNG\r\n\x1a\n")),
    ("jpg", lambda h: h.startswith(b"\xff\xd8\xff")),
    ("gif", lambda h: h.startswith(b"GIF87a") or h.startswith(b"GIF89a")),
    ("webp", lambda h: h[:4] == b"RIFF" and h[8:12] == b"WEBP"),
)


def _detect_image_type(header: bytes) -> str | None:
    """Return the canonical extension for a recognised image header, else None."""
    for ext, matches in _IMAGE_SIGNATURES:
        if matches(header):
            return ext
    return None


def _remove_old_local_avatar(old_url: str, keep: Path) -> None:
    """Delete a previously-uploaded local avatar file so re-uploads don't leak
    storage. No-ops for external URLs (e.g. Google OAuth pictures) and anything
    resolving outside media/avatars/, and never deletes the file we just wrote."""
    if not old_url or not old_url.startswith(settings.MEDIA_URL):
        return
    avatars_dir = (settings.MEDIA_ROOT / "avatars").resolve()
    try:
        old_path = (settings.MEDIA_ROOT / old_url[len(settings.MEDIA_URL):]).resolve()
    except (OSError, ValueError):
        return
    if (
        old_path != keep.resolve()
        and old_path.is_relative_to(avatars_dir)
        and old_path.is_file()
    ):
        old_path.unlink(missing_ok=True)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
@parser_classes([MultiPartParser])
def upload_avatar(request):
    """Upload an avatar image. Saves to media/avatars/ and updates profile.avatar_url."""
    file = request.FILES.get('avatar')
    if not file:
        return Response({"error": "No file provided"}, status=status.HTTP_400_BAD_REQUEST)

    if file.size > 5 * 1024 * 1024:
        return Response({"error": "File too large (max 5MB)"}, status=status.HTTP_400_BAD_REQUEST)

    # Validate actual content (magic bytes), not the filename extension.
    header = file.read(12)
    file.seek(0)
    ext = _detect_image_type(header)
    if ext is None:
        return Response({"error": "Invalid file type"}, status=status.HTTP_400_BAD_REQUEST)

    # Save file — extension from the DETECTED type, never the client-supplied name.
    filename = f"avatars/{request.user.id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = settings.MEDIA_ROOT / filename
    filepath.parent.mkdir(parents=True, exist_ok=True)

    with open(filepath, 'wb+') as dest:
        for chunk in file.chunks():
            dest.write(chunk)

    # Update profile, then remove the previous local avatar (external URLs kept).
    avatar_url = f"{settings.MEDIA_URL}{filename}"
    profile, _ = Profile.objects.get_or_create(user=request.user)
    old_avatar_url = profile.avatar_url
    profile.avatar_url = avatar_url
    profile.save(update_fields=['avatar_url'])

    _remove_old_local_avatar(old_avatar_url, keep=filepath)

    return Response({"avatar_url": avatar_url})


@api_view(['GET', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def user_settings(request):
    """GET/PUT/PATCH the authenticated user's settings blob. Pro users only."""
    if not has_pro_access(request.user):
        return Response({"error": "Pro subscription required"}, status=status.HTTP_403_FORBIDDEN)

    from .models import UserSettings
    settings_obj, _ = UserSettings.objects.get_or_create(user=request.user)

    if request.method == 'GET':
        return Response(UserSettingsSerializer(settings_obj).data)

    if request.method == 'PUT':
        # Full replacement of the settings blob.
        serializer = UserSettingsSerializer(settings_obj, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    # PATCH: merge partial update into existing blob.
    incoming = request.data.get('data', request.data)
    if not isinstance(incoming, dict):
        return Response({"error": "'data' must be a JSON object"}, status=status.HTTP_400_BAD_REQUEST)
    merged = {**settings_obj.data, **incoming}
    serializer = UserSettingsSerializer(settings_obj, data={'data': merged})
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)
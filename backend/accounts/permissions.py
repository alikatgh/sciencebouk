from rest_framework.permissions import BasePermission


def has_pro_access(user) -> bool:
    """Return True when the authenticated user has an active Pro profile."""
    if not user or not getattr(user, "is_authenticated", False):
        return False
    profile = getattr(user, "profile", None)
    return bool(profile and profile.is_pro)


class IsProUser(BasePermission):
    """DRF permission enforcing an authenticated Pro subscription."""

    message = "Pro subscription required"

    def has_permission(self, request, view) -> bool:
        return has_pro_access(request.user)

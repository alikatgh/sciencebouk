import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from unittest import skipUnless
from unittest.mock import patch

from django.conf import settings
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection, connections
from django.test import TestCase, TransactionTestCase, override_settings
from rest_framework.test import APIClient

from .invites import InviteCodeError, InviteRequestMeta, increment_invite_usage, redeem_invite_code
from .models import InviteCode, InviteRedemption, Profile, UserSettings


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def make_user(email='test@example.com', password='securepass123'):
    """Create a minimal valid User (username mirrors email, as register does)."""
    return User.objects.create_user(username=email, email=email, password=password)


def make_invite(code='SCB-TEST-CODE-0001', **kwargs):
    invite = InviteCode(**kwargs)
    invite.set_code(code)
    invite.save()
    return invite, code


# ---------------------------------------------------------------------------
# Profile Model Tests
# ---------------------------------------------------------------------------

class ProfileModelTests(TestCase):
    def test_profile_created_automatically_on_user_creation(self):
        user = make_user()
        self.assertTrue(hasattr(user, 'profile'))
        self.assertIsInstance(user.profile, Profile)

    def test_profile_default_tier_is_free(self):
        user = make_user()
        self.assertEqual(user.profile.tier, 'free')

    def test_profile_is_pro_returns_false_for_free_tier(self):
        user = make_user()
        self.assertFalse(user.profile.is_pro)

    def test_profile_is_pro_returns_true_for_pro_tier(self):
        user = make_user()
        user.profile.tier = 'pro'
        user.profile.save()
        self.assertTrue(user.profile.is_pro)

    def test_profile_str_includes_username_and_tier(self):
        user = make_user(email='alice@example.com')
        self.assertIn('alice@example.com', str(user.profile))
        self.assertIn('free', str(user.profile))

    def test_profile_default_daily_goal_is_10(self):
        user = make_user()
        self.assertEqual(user.profile.daily_goal_minutes, 10)

    def test_profile_default_difficulty_is_beginner(self):
        user = make_user()
        self.assertEqual(user.profile.preferred_difficulty, 'beginner')

    def test_profile_onboarding_completed_defaults_to_false(self):
        user = make_user()
        self.assertFalse(user.profile.onboarding_completed)

    def test_profile_cascades_with_user_deletion(self):
        user = make_user()
        profile_id = user.profile.pk
        user.delete()
        self.assertFalse(Profile.objects.filter(pk=profile_id).exists())

    def test_profile_stripe_identifiers_are_indexed(self):
        self.assertTrue(Profile._meta.get_field('stripe_customer_id').db_index)
        self.assertTrue(Profile._meta.get_field('stripe_subscription_id').db_index)

    def test_profile_enforces_unique_nonempty_stripe_customer_id(self):
        user_one = make_user(email='stripe-one@example.com')
        user_two = make_user(email='stripe-two@example.com')
        user_one.profile.stripe_customer_id = 'cus_shared'
        user_one.profile.save(update_fields=['stripe_customer_id'])

        user_two.profile.stripe_customer_id = 'cus_shared'
        with self.assertRaises(Exception):
            user_two.profile.save(update_fields=['stripe_customer_id'])


# ---------------------------------------------------------------------------
# Register Endpoint
# ---------------------------------------------------------------------------

class RegisterTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_auth_config_returns_public_flags(self):
        with override_settings(INVITES_REQUIRED=False, GOOGLE_OAUTH_CLIENT_ID=''):
            response = self.client.get('/api/auth/config/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, {'invites_required': False, 'google_client_id': ''})

        with override_settings(INVITES_REQUIRED=True, GOOGLE_OAUTH_CLIENT_ID='client-123.apps.googleusercontent.com'):
            response = self.client.get('/api/auth/config/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data,
            {'invites_required': True, 'google_client_id': 'client-123.apps.googleusercontent.com'},
        )

    def test_change_password_validates_current_and_updates_password(self):
        user = make_user(email='rotate@example.com', password='oldstrongpass1')
        self.client.force_authenticate(user=user)

        wrong = self.client.post('/api/auth/change-password/', {
            'current_password': 'wrongpassword',
            'new_password': 'newstrongpass2',
        }, format='json')
        self.assertEqual(wrong.status_code, 400)

        short = self.client.post('/api/auth/change-password/', {
            'current_password': 'oldstrongpass1',
            'new_password': '123',
        }, format='json')
        self.assertEqual(short.status_code, 400)

        ok = self.client.post('/api/auth/change-password/', {
            'current_password': 'oldstrongpass1',
            'new_password': 'newstrongpass2',
        }, format='json')
        self.assertEqual(ok.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password('newstrongpass2'))

    def test_register_returns_201(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        self.assertEqual(response.status_code, 201)

    def test_register_creates_user(self):
        self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        self.assertTrue(User.objects.filter(email='new@example.com').exists())

    def test_register_response_contains_user_and_tokens(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        data = response.json()
        self.assertIn('user', data)
        self.assertIn('tokens', data)

    def test_register_tokens_contain_access_and_refresh(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        tokens = response.json()['tokens']
        self.assertIn('access', tokens)
        self.assertIn('refresh', tokens)

    def test_register_user_payload_contains_expected_fields(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        user = response.json()['user']
        for field in ['id', 'email', 'username', 'profile']:
            self.assertIn(field, user)

    def test_register_user_profile_has_expected_fields(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'strongpass1',
        }, format='json')
        profile = response.json()['user']['profile']
        for field in ['tier', 'daily_goal_minutes', 'preferred_difficulty', 'onboarding_completed']:
            self.assertIn(field, profile)

    def test_register_duplicate_email_returns_400(self):
        make_user(email='existing@example.com')
        response = self.client.post('/api/auth/register/', {
            'email': 'existing@example.com',
            'password': 'strongpass1',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('Registration failed', str(response.json()))

    def test_register_short_password_returns_400(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'new@example.com',
            'password': 'short',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_register_missing_email_returns_400(self):
        response = self.client.post('/api/auth/register/', {
            'password': 'strongpass1',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_register_invalid_email_returns_400(self):
        response = self.client.post('/api/auth/register/', {
            'email': 'not-an-email',
            'password': 'strongpass1',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_register_requires_invite_when_gate_enabled(self):
        with self.settings(INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/register/', {
                'email': 'new@example.com',
                'password': 'strongpass1',
            }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertIn('Invite code is required.', response.json()['invite_code'])
        self.assertFalse(User.objects.filter(email='new@example.com').exists())

    def test_register_redeems_valid_invite_when_gate_enabled(self):
        invite, code = make_invite(label='Launch list')

        with self.settings(INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/register/', {
                'email': 'new@example.com',
                'password': 'strongpass1',
                'invite_code': code,
            }, format='json')

        self.assertEqual(response.status_code, 201)
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)
        self.assertTrue(InviteRedemption.objects.filter(redeemed_email='new@example.com', invite=invite).exists())

    def test_register_accepts_invite_with_different_formatting(self):
        invite, _ = make_invite(code='SCB-TEST-CODE-0001')

        with self.settings(INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/register/', {
                'email': 'formatted@example.com',
                'password': 'strongpass1',
                'invite_code': 'scb test code 0001',
            }, format='json')

        self.assertEqual(response.status_code, 201)
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)

    def test_register_blocks_reused_single_use_invite(self):
        invite, code = make_invite(max_uses=1)

        with self.settings(INVITES_REQUIRED=True):
            first = self.client.post('/api/auth/register/', {
                'email': 'first@example.com',
                'password': 'strongpass1',
                'invite_code': code,
            }, format='json')
            second = self.client.post('/api/auth/register/', {
                'email': 'second@example.com',
                'password': 'strongpass1',
                'invite_code': code,
            }, format='json')

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 400)
        self.assertIn('already been used', second.json()['invite_code'][0])
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)
        self.assertFalse(User.objects.filter(email='second@example.com').exists())

    def test_register_with_invalid_forwarded_ip_still_redeems_invite(self):
        invite, code = make_invite()

        with self.settings(INVITES_REQUIRED=True):
            response = self.client.post(
                '/api/auth/register/',
                {
                    'email': 'xff@example.com',
                    'password': 'strongpass1',
                    'invite_code': code,
                },
                format='json',
                HTTP_X_FORWARDED_FOR='not-an-ip',
            )

        self.assertEqual(response.status_code, 201)
        redemption = InviteRedemption.objects.get(redeemed_email='xff@example.com')
        self.assertIsNone(redemption.ip_address)

    def test_register_ignores_spoofed_leftmost_forwarded_ip(self):
        # XFF = "<client-spoofed>, <real client, appended by our one proxy>".
        # We must record the rightmost trusted hop (8.8.8.8), not the spoof.
        invite, code = make_invite()
        with self.settings(INVITES_REQUIRED=True, TRUSTED_PROXY_COUNT=1):
            response = self.client.post(
                '/api/auth/register/',
                {'email': 'spoof@example.com', 'password': 'strongpass1', 'invite_code': code},
                format='json',
                HTTP_X_FORWARDED_FOR='6.6.6.6, 8.8.8.8',
            )

        self.assertEqual(response.status_code, 201)
        redemption = InviteRedemption.objects.get(redeemed_email='spoof@example.com')
        self.assertEqual(redemption.ip_address, '8.8.8.8')


class ClientIpFromForwardedTests(TestCase):
    def test_single_proxy_takes_rightmost_entry(self):
        from .invites import client_ip_from_forwarded
        with self.settings(TRUSTED_PROXY_COUNT=1):
            self.assertEqual(client_ip_from_forwarded('6.6.6.6, 8.8.8.8', '10.0.0.1'), '8.8.8.8')

    def test_two_proxies_takes_second_from_right(self):
        from .invites import client_ip_from_forwarded
        with self.settings(TRUSTED_PROXY_COUNT=2):
            self.assertEqual(client_ip_from_forwarded('6.6.6.6, 8.8.8.8, 10.0.0.2', '10.0.0.1'), '8.8.8.8')

    def test_no_forwarded_header_falls_back_to_remote_addr(self):
        from .invites import client_ip_from_forwarded
        with self.settings(TRUSTED_PROXY_COUNT=1):
            self.assertEqual(client_ip_from_forwarded('', '10.0.0.1'), '10.0.0.1')


class GoogleAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    @patch('accounts.views.verify_google_credential')
    def test_google_auth_rejects_unverified_email(self, mock_verify):
        mock_verify.return_value = {
            'email': 'new-google@example.com',
            'email_verified': False,
        }

        with self.settings(GOOGLE_OAUTH_CLIENT_ID='google-client-id'):
            response = self.client.post('/api/auth/google/', {
                'credential': 'fake-token',
            }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['error'], 'Google email is not verified')
        self.assertFalse(User.objects.filter(email='new-google@example.com').exists())

    @patch('accounts.views.verify_google_credential')
    def test_google_auth_rejects_inactive_account(self, mock_verify):
        user = make_user(email='inactive-google@example.com')
        user.is_active = False
        user.save(update_fields=['is_active'])
        mock_verify.return_value = {
            'email': user.email,
            'email_verified': True,
        }
        with self.settings(GOOGLE_OAUTH_CLIENT_ID='google-client-id'):
            response = self.client.post('/api/auth/google/', {
                'credential': 'fake-token',
            }, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertNotIn('tokens', response.json())
        user.refresh_from_db()
        self.assertFalse(user.is_active)

    @patch('accounts.views.verify_google_credential')
    def test_google_auth_requires_invite_for_new_user_when_gate_enabled(self, mock_verify):
        mock_verify.return_value = {
            'email': 'new-google@example.com',
            'email_verified': True,
        }

        with self.settings(GOOGLE_OAUTH_CLIENT_ID='google-client-id', INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/google/', {
                'credential': 'fake-token',
            }, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertIn('Invite code is required.', response.json()['invite_code'])
        self.assertFalse(User.objects.filter(email='new-google@example.com').exists())

    @patch('accounts.views.verify_google_credential')
    def test_google_auth_redeems_invite_for_new_user(self, mock_verify):
        invite, code = make_invite()
        mock_verify.return_value = {
            'email': 'new-google@example.com',
            'email_verified': True,
            'name': 'New Google',
            'picture': 'https://example.com/avatar.png',
        }

        with self.settings(GOOGLE_OAUTH_CLIENT_ID='google-client-id', INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/google/', {
                'credential': 'fake-token',
                'invite_code': code,
            }, format='json')

        self.assertEqual(response.status_code, 200)
        self.assertTrue(User.objects.filter(email='new-google@example.com').exists())
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)
        self.assertTrue(InviteRedemption.objects.filter(redeemed_email='new-google@example.com', invite=invite).exists())

    @patch('accounts.views.verify_google_credential')
    def test_google_auth_existing_user_does_not_need_invite(self, mock_verify):
        make_user(email='existing-google@example.com')
        mock_verify.return_value = {
            'email': 'existing-google@example.com',
            'email_verified': True,
        }

        with self.settings(GOOGLE_OAUTH_CLIENT_ID='google-client-id', INVITES_REQUIRED=True):
            response = self.client.post('/api/auth/google/', {
                'credential': 'fake-token',
            }, format='json')

        self.assertEqual(response.status_code, 200)


class InviteUsageIncrementTests(TestCase):
    def test_increment_invite_usage_rejects_when_max_uses_reached(self):
        invite, code = make_invite(max_uses=1)
        user = make_user(email='increment@example.com')
        redeem_invite_code(code, user)

        invite.refresh_from_db()
        with self.assertRaises(InviteCodeError) as exc:
            increment_invite_usage(invite)

        self.assertIn('already been used', str(exc.exception))
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)


@skipUnless(connection.vendor != 'sqlite', 'SQLite cannot run concurrent writes reliably')
class InviteConcurrencyTests(TransactionTestCase):
    def test_concurrent_single_use_redemption_allows_only_one(self):
        invite, code = make_invite(max_uses=1)

        def try_redeem(index):
            connections.close_all()
            user = User.objects.create_user(
                username=f'concurrent{index}@example.com',
                email=f'concurrent{index}@example.com',
                password='pass12345',
            )
            try:
                redeem_invite_code(code, user, InviteRequestMeta())
                return 'success'
            except InviteCodeError:
                return 'failed'

        with ThreadPoolExecutor(max_workers=4) as executor:
            futures = [executor.submit(try_redeem, index) for index in range(4)]
            results = [future.result() for future in as_completed(futures)]

        self.assertEqual(results.count('success'), 1)
        self.assertEqual(results.count('failed'), 3)
        invite.refresh_from_db()
        self.assertEqual(invite.used_count, 1)
        self.assertEqual(InviteRedemption.objects.filter(invite=invite).count(), 1)


# ---------------------------------------------------------------------------
# Login Endpoint
# ---------------------------------------------------------------------------

class LoginTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user(email='login@example.com', password='correctpass1')

    def test_login_with_valid_credentials_returns_200(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'login@example.com',
            'password': 'correctpass1',
        }, format='json')
        self.assertEqual(response.status_code, 200)

    def test_login_response_contains_access_and_refresh_tokens(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'login@example.com',
            'password': 'correctpass1',
        }, format='json')
        data = response.json()
        self.assertIn('access', data)
        self.assertIn('refresh', data)

    def test_login_response_contains_user_payload(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'login@example.com',
            'password': 'correctpass1',
        }, format='json')
        data = response.json()
        self.assertIn('user', data)
        self.assertEqual(data['user']['email'], 'login@example.com')
        self.assertIn('profile', data['user'])

    def test_login_with_wrong_password_returns_401(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'login@example.com',
            'password': 'wrongpassword',
        }, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()['detail'], 'Invalid credentials')

    def test_login_with_nonexistent_user_returns_401(self):
        response = self.client.post('/api/auth/login/', {
            'username': 'nobody@example.com',
            'password': 'anypass123',
        }, format='json')
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()['detail'], 'Invalid credentials')


# ---------------------------------------------------------------------------
# Token Refresh Endpoint
# ---------------------------------------------------------------------------

class TokenRefreshTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user()
        login_response = self.client.post('/api/auth/login/', {
            'username': self.user.username,
            'password': 'securepass123',
        }, format='json')
        self.refresh_token = login_response.json()['refresh']

    def test_refresh_with_valid_token_returns_200(self):
        response = self.client.post('/api/auth/refresh/', {
            'refresh': self.refresh_token,
        }, format='json')
        self.assertEqual(response.status_code, 200)

    def test_refresh_response_contains_access_token(self):
        response = self.client.post('/api/auth/refresh/', {
            'refresh': self.refresh_token,
        }, format='json')
        self.assertIn('access', response.json())

    def test_refresh_with_invalid_token_returns_401(self):
        response = self.client.post('/api/auth/refresh/', {
            'refresh': 'completely-invalid-token',
        }, format='json')
        self.assertEqual(response.status_code, 401)


# ---------------------------------------------------------------------------
# Me Endpoint
# ---------------------------------------------------------------------------

class MeEndpointTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user(email='me@example.com')
        login_response = self.client.post('/api/auth/login/', {
            'username': self.user.username,
            'password': 'securepass123',
        }, format='json')
        self.access_token = login_response.json()['access']

    def test_me_with_valid_token_returns_200(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)

    def test_me_returns_correct_user_email(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.json()['email'], 'me@example.com')

    def test_me_response_includes_profile(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')
        response = self.client.get('/api/auth/me/')
        self.assertIn('profile', response.json())

    def test_me_without_token_returns_401(self):
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 401)

    def test_me_with_invalid_token_returns_401(self):
        self.client.credentials(HTTP_AUTHORIZATION='Bearer invalid.token.here')
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 401)


# ---------------------------------------------------------------------------
# Profile Update Endpoint
# ---------------------------------------------------------------------------

class ProfileUpdateTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user(email='profile@example.com')
        login_response = self.client.post('/api/auth/login/', {
            'username': self.user.username,
            'password': 'securepass123',
        }, format='json')
        self.access_token = login_response.json()['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.access_token}')

    def test_update_daily_goal_returns_200(self):
        response = self.client.patch('/api/auth/me/profile/', {
            'daily_goal_minutes': 20,
        }, format='json')
        self.assertEqual(response.status_code, 200)

    def test_update_daily_goal_persists(self):
        self.client.patch('/api/auth/me/profile/', {
            'daily_goal_minutes': 30,
        }, format='json')
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.daily_goal_minutes, 30)

    def test_update_preferred_difficulty_persists(self):
        self.client.patch('/api/auth/me/profile/', {
            'preferred_difficulty': 'advanced',
        }, format='json')
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.preferred_difficulty, 'advanced')

    def test_update_onboarding_completed_persists(self):
        self.client.patch('/api/auth/me/profile/', {
            'onboarding_completed': True,
        }, format='json')
        self.user.profile.refresh_from_db()
        self.assertTrue(self.user.profile.onboarding_completed)

    def test_update_response_contains_full_user_payload(self):
        response = self.client.patch('/api/auth/me/profile/', {
            'daily_goal_minutes': 15,
        }, format='json')
        data = response.json()
        for field in ['id', 'email', 'username', 'profile']:
            self.assertIn(field, data)

    def test_tier_is_read_only_and_not_updated(self):
        self.client.patch('/api/auth/me/profile/', {
            'tier': 'pro',
        }, format='json')
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.tier, 'free')

    def test_avatar_url_is_read_only_and_not_updated(self):
        self.client.patch('/api/auth/me/profile/', {
            'avatar_url': 'https://evil.example/avatar.png',
        }, format='json')
        self.user.profile.refresh_from_db()
        self.assertEqual(self.user.profile.avatar_url, '')

    def test_update_without_token_returns_401(self):
        self.client.credentials()
        response = self.client.patch('/api/auth/me/profile/', {
            'daily_goal_minutes': 20,
        }, format='json')
        self.assertEqual(response.status_code, 401)


# ---------------------------------------------------------------------------
# UserSettings Model Tests
# ---------------------------------------------------------------------------

class UserSettingsModelTests(TestCase):
    def test_settings_created_automatically_on_user_creation(self):
        user = make_user()
        self.assertTrue(hasattr(user, 'settings'))
        self.assertIsInstance(user.settings, UserSettings)

    def test_settings_data_defaults_to_empty_dict(self):
        user = make_user()
        self.assertEqual(user.settings.data, {})

    def test_settings_str_includes_username(self):
        user = make_user(email='settings@example.com')
        self.assertIn('settings@example.com', str(user.settings))

    def test_settings_cascade_deletes_with_user(self):
        user = make_user()
        settings_id = user.settings.pk
        user.delete()
        self.assertFalse(UserSettings.objects.filter(pk=settings_id).exists())

    def test_settings_stores_arbitrary_json(self):
        user = make_user()
        user.settings.data = {'theme': 'dark', 'fontSize': 16, 'notifications': True}
        user.settings.save()
        user.settings.refresh_from_db()
        self.assertEqual(user.settings.data['theme'], 'dark')
        self.assertEqual(user.settings.data['fontSize'], 16)


# ---------------------------------------------------------------------------
# Settings API Endpoint Tests — shared base
# ---------------------------------------------------------------------------

class SettingsAPIBase(TestCase):
    def setUp(self):
        self.client = APIClient()

    def _make_pro_user(self, email='pro@example.com'):
        user = make_user(email=email)
        user.profile.tier = 'pro'
        user.profile.save()
        return user

    def _make_free_user(self, email='free@example.com'):
        return make_user(email=email)

    def _get_token(self, user, password='securepass123'):
        response = self.client.post('/api/auth/login/', {
            'username': user.username,
            'password': password,
        }, format='json')
        return response.json()['access']

    def _auth(self, user):
        token = self._get_token(user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')


class SettingsGetTests(SettingsAPIBase):
    def test_get_settings_pro_user_returns_200(self):
        user = self._make_pro_user()
        self._auth(user)
        response = self.client.get('/api/auth/settings/')
        self.assertEqual(response.status_code, 200)

    def test_get_settings_returns_data_and_updated_at(self):
        user = self._make_pro_user()
        self._auth(user)
        response = self.client.get('/api/auth/settings/')
        data = response.json()
        self.assertIn('data', data)
        self.assertIn('updated_at', data)

    def test_get_settings_default_data_is_empty_dict(self):
        user = self._make_pro_user()
        self._auth(user)
        response = self.client.get('/api/auth/settings/')
        self.assertEqual(response.json()['data'], {})

    def test_get_settings_free_user_returns_403(self):
        user = self._make_free_user()
        self._auth(user)
        response = self.client.get('/api/auth/settings/')
        self.assertEqual(response.status_code, 403)

    def test_get_settings_unauthenticated_returns_401(self):
        response = self.client.get('/api/auth/settings/')
        self.assertEqual(response.status_code, 401)

    def test_get_settings_free_user_error_message(self):
        user = self._make_free_user()
        self._auth(user)
        response = self.client.get('/api/auth/settings/')
        self.assertIn('error', response.json())


class SettingsPutTests(SettingsAPIBase):
    def test_put_settings_replaces_blob(self):
        user = self._make_pro_user()
        self._auth(user)
        payload = {'data': {'theme': 'dark', 'lang': 'en'}}
        response = self.client.put('/api/auth/settings/', payload, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['data'], {'theme': 'dark', 'lang': 'en'})

    def test_put_settings_persists_to_db(self):
        user = self._make_pro_user()
        self._auth(user)
        self.client.put('/api/auth/settings/', {'data': {'x': 1}}, format='json')
        user.settings.refresh_from_db()
        self.assertEqual(user.settings.data, {'x': 1})

    def test_put_settings_full_replacement_removes_old_keys(self):
        user = self._make_pro_user()
        user.settings.data = {'old_key': 'old_value'}
        user.settings.save()
        self._auth(user)
        self.client.put('/api/auth/settings/', {'data': {'new_key': 'new_value'}}, format='json')
        user.settings.refresh_from_db()
        self.assertNotIn('old_key', user.settings.data)
        self.assertIn('new_key', user.settings.data)

    def test_put_settings_free_user_returns_403(self):
        user = self._make_free_user()
        self._auth(user)
        response = self.client.put('/api/auth/settings/', {'data': {}}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_put_settings_unauthenticated_returns_401(self):
        response = self.client.put('/api/auth/settings/', {'data': {}}, format='json')
        self.assertEqual(response.status_code, 401)


class SettingsPatchTests(SettingsAPIBase):
    def test_patch_settings_merges_new_keys(self):
        user = self._make_pro_user()
        user.settings.data = {'existing': 'value'}
        user.settings.save()
        self._auth(user)
        response = self.client.patch('/api/auth/settings/', {'data': {'new_key': 'new_value'}}, format='json')
        self.assertEqual(response.status_code, 200)
        result = response.json()['data']
        self.assertEqual(result['existing'], 'value')
        self.assertEqual(result['new_key'], 'new_value')

    def test_patch_settings_overwrites_existing_key(self):
        user = self._make_pro_user()
        user.settings.data = {'theme': 'light'}
        user.settings.save()
        self._auth(user)
        self.client.patch('/api/auth/settings/', {'data': {'theme': 'dark'}}, format='json')
        user.settings.refresh_from_db()
        self.assertEqual(user.settings.data['theme'], 'dark')

    def test_patch_settings_preserves_unmentioned_keys(self):
        user = self._make_pro_user()
        user.settings.data = {'a': 1, 'b': 2}
        user.settings.save()
        self._auth(user)
        self.client.patch('/api/auth/settings/', {'data': {'b': 99}}, format='json')
        user.settings.refresh_from_db()
        self.assertEqual(user.settings.data['a'], 1)
        self.assertEqual(user.settings.data['b'], 99)

    def test_patch_settings_free_user_returns_403(self):
        user = self._make_free_user()
        self._auth(user)
        response = self.client.patch('/api/auth/settings/', {'data': {'x': 1}}, format='json')
        self.assertEqual(response.status_code, 403)

    def test_patch_settings_unauthenticated_returns_401(self):
        response = self.client.patch('/api/auth/settings/', {'data': {}}, format='json')
        self.assertEqual(response.status_code, 401)


# A minimal but valid PNG header (8-byte signature + filler).
_PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16


@override_settings(MEDIA_ROOT=Path(tempfile.mkdtemp()))
class AvatarUploadTests(TestCase):
    """upload_avatar must validate file *content* (magic bytes), not the
    filename extension — a non-image named avatar.png must be rejected."""

    def setUp(self):
        self.client = APIClient()
        self.user = make_user(email='avatar@example.com')
        login = self.client.post('/api/auth/login/', {
            'username': self.user.username,
            'password': 'securepass123',
        }, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")

    def test_rejects_non_image_content_with_image_extension(self):
        bad = SimpleUploadedFile('evil.png', b'<html>not an image</html>', content_type='image/png')
        response = self.client.post('/api/auth/me/avatar/', {'avatar': bad}, format='multipart')
        self.assertEqual(response.status_code, 400)
        self.assertIn('Invalid file type', response.json().get('error', ''))

    def test_accepts_real_png(self):
        good = SimpleUploadedFile('me.png', _PNG_BYTES, content_type='image/png')
        response = self.client.post('/api/auth/me/avatar/', {'avatar': good}, format='multipart')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['avatar_url'].endswith('.png'))

    def test_extension_follows_detected_type_not_filename(self):
        # PNG content carried by a .gif filename → saved as .png (content wins).
        spoof = SimpleUploadedFile('mislabelled.gif', _PNG_BYTES, content_type='image/gif')
        response = self.client.post('/api/auth/me/avatar/', {'avatar': spoof}, format='multipart')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['avatar_url'].endswith('.png'))

    def _upload(self, name='a.png'):
        f = SimpleUploadedFile(name, _PNG_BYTES, content_type='image/png')
        return self.client.post('/api/auth/me/avatar/', {'avatar': f}, format='multipart')

    def test_reupload_deletes_previous_local_file(self):
        first_url = self._upload('first.png').json()['avatar_url']
        first_path = Path(settings.MEDIA_ROOT) / first_url[len(settings.MEDIA_URL):]
        self.assertTrue(first_path.is_file())

        response = self._upload('second.png')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(first_path.is_file())  # previous local avatar removed

    def test_external_oauth_avatar_url_is_left_untouched(self):
        # A Google OAuth picture URL must not be treated as a deletable local path.
        self.user.profile.avatar_url = 'https://lh3.googleusercontent.com/a/pic.png'
        self.user.profile.save(update_fields=['avatar_url'])
        response = self._upload('me.png')
        self.assertEqual(response.status_code, 200)  # no crash on the external URL

    def test_upload_creates_missing_profile_row(self):
        Profile.objects.filter(user=self.user).delete()
        response = self._upload('recover.png')
        self.assertEqual(response.status_code, 200)
        self.assertTrue(Profile.objects.filter(user=self.user).exists())


class ProfileJWTAuthenticationTests(TestCase):
    """The custom auth class must select_related the profile (no N+1) while
    behaving exactly like stock JWTAuthentication."""

    def test_get_user_prefetches_profile_with_no_extra_query(self):
        from rest_framework_simplejwt.tokens import AccessToken
        from .authentication import ProfileJWTAuthentication

        user = make_user(email='jwt@example.com')
        token = AccessToken.for_user(user)

        fetched = ProfileJWTAuthentication().get_user(token)
        # profile is loaded via select_related → accessing it costs 0 queries
        with self.assertNumQueries(0):
            _ = fetched.profile

    def test_authenticated_request_still_succeeds(self):
        client = APIClient()
        user = make_user(email='jwt2@example.com')
        login = client.post(
            '/api/auth/login/',
            {'username': user.username, 'password': 'securepass123'},
            format='json',
        )
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.json()['access']}")
        response = client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['email'], 'jwt2@example.com')


class EmailCaseInsensitivityTests(TestCase):
    """Email identity is case-insensitive: registration lowercases, a case
    variant of an existing account is rejected, and login works regardless of
    the case typed (for both new lowercase and pre-existing mixed-case accounts)."""

    def setUp(self):
        self.client = APIClient()

    def test_registration_lowercases_email(self):
        response = self.client.post(
            '/api/auth/register/',
            {'email': 'MixedCase@Example.com', 'password': 'strongpass1'},
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(email='mixedcase@example.com').exists())
        self.assertFalse(User.objects.filter(email='MixedCase@Example.com').exists())

    def test_registration_rejects_case_variant_of_existing(self):
        make_user(email='taken@example.com')
        response = self.client.post(
            '/api/auth/register/',
            {'email': 'Taken@Example.com', 'password': 'strongpass1'},
            format='json',
        )
        self.assertEqual(response.status_code, 400)

    def test_login_is_case_insensitive_for_new_accounts(self):
        make_user(email='person@example.com')  # username == email == lowercase
        response = self.client.post(
            '/api/auth/login/',
            {'username': 'Person@Example.com', 'password': 'securepass123'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.json())

    def test_login_works_for_pre_existing_mixed_case_account(self):
        make_user(email='Legacy@Example.com')  # stored mixed-case (pre-fix data)
        response = self.client.post(
            '/api/auth/login/',
            {'username': 'legacy@example.com', 'password': 'securepass123'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)

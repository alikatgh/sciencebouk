from django.urls import path

from .views import (
    LoginView,
    ThrottledTokenRefreshView,
    auth_config,
    change_password,
    me,
    register,
    google_auth,
    update_profile,
    upload_avatar,
    user_settings,
)

urlpatterns = [
    path('config/', auth_config, name='auth-config'),
    path('register/', register, name='auth-register'),
    path('google/', google_auth, name='auth-google'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('refresh/', ThrottledTokenRefreshView.as_view(), name='auth-refresh'),
    path('change-password/', change_password, name='auth-change-password'),
    path('me/', me, name='auth-me'),
    path('me/profile/', update_profile, name='auth-profile'),
    path('me/avatar/', upload_avatar, name='auth-avatar'),
    path('settings/', user_settings, name='auth-settings'),
]

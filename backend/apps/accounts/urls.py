from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from apps.accounts.views import ChangeEmailView, ChangePasswordView, MeView, ProfileUpdateView, RegisterView


urlpatterns = [
    path("register/", RegisterView.as_view(), name="accounts-register"),
    path("login/", TokenObtainPairView.as_view(), name="accounts-login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="accounts-token-refresh"),
    path("me/", MeView.as_view(), name="accounts-me"),
    path("me/email/", ChangeEmailView.as_view(), name="accounts-email"),
    path("me/password/", ChangePasswordView.as_view(), name="accounts-password"),
    path("me/update/", ProfileUpdateView.as_view(), name="accounts-me-update"),
]

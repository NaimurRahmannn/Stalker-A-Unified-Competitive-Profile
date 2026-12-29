from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.settings import api_settings
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.accounts.models import User
from apps.accounts.serializers import (
    ChangeEmailSerializer,
    ChangePasswordSerializer,
    DeleteAccountSerializer,
    remove_after_commit,
    RegisterSerializer,
    UserProfileUpdateSerializer,
    UserSerializer,
)
from config.rate_limits import LoginHourThrottle


def _tokens_for_user(user) -> dict[str, str]:
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class LoginView(TokenObtainPairView):
    throttle_classes = [*api_settings.DEFAULT_THROTTLE_CLASSES, LoginHourThrottle]
    throttle_scope = "login"


class RegisterView(APIView):
    throttle_scope = "register"
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "user": UserSerializer(user, context={"request": request}).data,
                "tokens": _tokens_for_user(user),
            },
            status=status.HTTP_201_CREATED,
        )


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @property
    def throttle_scope(self):
        # Deleting the account checks the password. Reading it doesn't.
        return "password_check" if self.request.method == "DELETE" else None

    def get(self, request):
        return Response(UserSerializer(request.user, context={"request": request}).data)

    @transaction.atomic
    def delete(self, request):
        user = get_object_or_404(User.objects.select_for_update(), pk=request.user.pk)
        DeleteAccountSerializer(user, data=request.data).is_valid(raise_exception=True)
        remove_after_commit(user.avatar_image)
        remove_after_commit(user.cover_image)
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChangeEmailView(APIView):
    throttle_scope = "password_check"
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = get_object_or_404(User.objects.select_for_update(), pk=request.user.pk)
        serializer = ChangeEmailSerializer(user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user.email = serializer.validated_data["email"]
        user.save(update_fields=["email", "updated_at"])
        return Response(UserSerializer(user, context={"request": request}).data)


class ChangePasswordView(APIView):
    throttle_scope = "password_check"
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = get_object_or_404(User.objects.select_for_update(), pk=request.user.pk)
        serializer = ChangePasswordSerializer(user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        return Response(_tokens_for_user(user))


class ProfileUpdateView(generics.UpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileUpdateSerializer
    http_method_names = ["patch", "options", "head"]

    def get_object(self):
        return get_object_or_404(User.objects.select_for_update(), pk=self.request.user.pk)

    @transaction.atomic
    def patch(self, request, *args, **kwargs):
        user = self.get_object()
        serializer = self.get_serializer(user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(user, context={"request": request}).data)

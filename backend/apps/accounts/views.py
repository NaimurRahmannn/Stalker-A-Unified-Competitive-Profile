from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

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


def _tokens_for_user(user) -> dict[str, str]:
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


class RegisterView(APIView):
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

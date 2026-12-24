from django.db.models import Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.serializers import uploaded_image_url
from apps.profiles.models import Follow


def visible_users(request):
    """Public profiles, plus the viewer's own."""
    return User.objects.filter(Q(profile_public=True) | Q(pk=request.user.pk))


def visible_profile(request, username):
    return get_object_or_404(visible_users(request), username=username)


def followers_of(request, user):
    return visible_users(request).filter(following_links__following=user)


def followed_by(request, user):
    return visible_users(request).filter(follower_links__follower=user)


def follow_summary(request, user) -> dict:
    return {
        "followers": followers_of(request, user).count(),
        "following": followed_by(request, user).count(),
        "is_following": Follow.objects.filter(follower_id=request.user.pk, following=user).exists(),
    }


class ConnectionSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()
    is_following = serializers.BooleanField(read_only=True)

    def get_avatar(self, user: User) -> str | None:
        return uploaded_image_url(user.avatar_image, self.context["request"]) or user.avatar or None

    class Meta:
        model = User
        fields = ("id", "username", "full_name", "avatar", "is_following")
        read_only_fields = fields


class ConnectionPagination(PageNumberPagination):
    page_size = 20


class FollowView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, username: str):
        user = visible_profile(request, username)
        if user == request.user:
            raise ValidationError({"detail": "You cannot follow yourself."})
        Follow.objects.get_or_create(follower=request.user, following=user)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def delete(self, request, username: str):
        # Works for profiles that went private, without revealing whether they exist.
        Follow.objects.filter(follower=request.user, following__username=username).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ConnectionListView(APIView):
    permission_classes = [AllowAny]
    direction = "followers"

    def get(self, request, username: str):
        user = visible_profile(request, username)
        if self.direction == "followers":
            people = followers_of(request, user).order_by("-following_links__created_at", "-following_links__pk")
        else:
            people = followed_by(request, user).order_by("-follower_links__created_at", "-follower_links__pk")
        people = people.annotate(is_following=Exists(
            Follow.objects.filter(follower_id=request.user.pk, following=OuterRef("pk")),
        ))
        paginator = ConnectionPagination()
        page = paginator.paginate_queryset(people, request, view=self)
        return paginator.get_paginated_response(ConnectionSerializer(page, many=True, context={"request": request}).data)

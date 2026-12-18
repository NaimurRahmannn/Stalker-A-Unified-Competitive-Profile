from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.serializers import TokenRefreshSerializer

from apps.accounts.models import User


def uploaded_image_url(image, request) -> str | None:
    if not image:
        return None
    return request.build_absolute_uri(image.url) if request else image.url


def validate_profile_image(image):
    if image.size > 8 * 1024 * 1024:
        raise serializers.ValidationError("Image must be smaller than 8 MB.")
    if image.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise serializers.ValidationError("Upload a JPG, PNG, or WebP image.")
    return image


class UserSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()
    cover_photo = serializers.SerializerMethodField()

    def get_avatar(self, user: User) -> str | None:
        return uploaded_image_url(user.avatar_image, self.context.get("request")) or user.avatar or None

    def get_cover_photo(self, user: User) -> str | None:
        return uploaded_image_url(user.cover_image, self.context.get("request"))

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "full_name",
            "avatar",
            "cover_photo",
            "bio",
            "country",
            "institution",
            "github_url",
            "linkedin_url",
            "profile_public",
            "calendar_category",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ("username", "email", "full_name", "password", "password_confirm")
        extra_kwargs = {
            "email": {"required": True},
            "full_name": {"required": True, "allow_blank": False},
        }

    def validate_username(self, value: str) -> str:
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Username is already taken.")
        return value

    def validate_email(self, value: str) -> str:
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email is already registered.")
        return value

    def validate(self, attrs: dict) -> dict:
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        validate_password(attrs["password"])
        return attrs

    def create(self, validated_data: dict) -> User:
        validated_data.pop("password_confirm")
        return User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"],
        )


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    remove_avatar = serializers.BooleanField(write_only=True, required=False)
    remove_cover = serializers.BooleanField(write_only=True, required=False)

    def update(self, instance, validated_data):
        for field, flag in (("avatar_image", "remove_avatar"), ("cover_image", "remove_cover")):
            if validated_data.pop(flag, False):
                validated_data[field] = ""
            if field in validated_data:
                if field == "avatar_image":
                    validated_data["avatar"] = ""
                remove_after_commit(getattr(instance, field))
        for name, value in validated_data.items():
            setattr(instance, name, value)
        instance.save(update_fields=[*validated_data, "updated_at"])
        return instance

    def validate_avatar_image(self, image):
        return validate_profile_image(image)

    def validate_cover_image(self, image):
        return validate_profile_image(image)

    class Meta:
        model = User
        fields = (
            "full_name",
            "avatar",
            "avatar_image",
            "cover_image",
            "remove_avatar",
            "remove_cover",
            "profile_public",
            "calendar_category",
            "bio",
            "country",
            "institution",
            "github_url",
            "linkedin_url",
        )


def remove_after_commit(image):
    if image:
        transaction.on_commit(lambda: image.storage.delete(image.name), robust=True)


class ConfirmPasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_current_password(self, value):
        if not self.instance.check_password(value):
            raise serializers.ValidationError("Your current password is incorrect.")
        return value


class DeleteAccountSerializer(ConfirmPasswordSerializer):
    username = serializers.CharField()

    def validate_username(self, value):
        if value != self.instance.username:
            raise serializers.ValidationError("Enter your exact username to confirm deletion.")
        return value


class ChangeEmailSerializer(ConfirmPasswordSerializer):
    email = serializers.EmailField(max_length=254)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email is already in use.")
        return value.lower()


class ChangePasswordSerializer(ConfirmPasswordSerializer):
    new_password = serializers.CharField(write_only=True, trim_whitespace=False, min_length=8)

    def validate(self, attrs):
        if attrs["new_password"] == attrs["current_password"]:
            raise serializers.ValidationError("Choose a different password.")
        validate_password(attrs["new_password"], self.instance)
        return attrs


class AccountRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        # Reject refresh tokens for deleted accounts and previous passwords.
        JWTAuthentication().get_user(self.token_class(attrs["refresh"]))
        return super().validate(attrs)

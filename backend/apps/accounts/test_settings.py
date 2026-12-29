from io import BytesIO
from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.models import User
from apps.connectors.models import PlatformAccount
from apps.hackathons.models import HackathonProject


def png():
    output = BytesIO()
    Image.new("RGB", (4, 4), "purple").save(output, format="PNG")
    return output.getvalue()


class SettingsTests(APITestCase):
    def setUp(self):
        self.password = "forest-otter!301"
        self.user = User.objects.create_user("owner", "one@example.com", self.password)
        self.other = User.objects.create_user("other", "two@example.com", self.password)
        self.token = RefreshToken.for_user(self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.token.access_token}")

    def test_profile_visibility_and_preferences(self):
        update = reverse("accounts-me-update")
        self.assertEqual(self.client.patch(update, {"calendar_category": "invalid"}).status_code, 400)
        result = self.client.patch(update, {"profile_public": False, "calendar_category": "ctf"}, format="json")
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.client.get(reverse("accounts-me")).data["calendar_category"], "ctf")
        project = HackathonProject.objects.create(owner=self.user, title="Public project", is_public=True)
        urls = ["/api/v1/profile/owner/" + path for path in (
            "", "hackathons/", f"hackathons/projects/{project.pk}/",
        )]
        for url in urls:
            self.assertEqual(self.client.get(url).status_code, 200)
        self.client.credentials()
        for url in urls:
            self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.other)
        for url in urls:
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_change_email(self):
        url = reverse("accounts-email")
        payload = {"current_password": "wrong", "email": "NEW@example.com"}
        self.assertEqual(self.client.post(url, payload).status_code, 400)
        payload["current_password"] = self.password
        self.assertEqual(self.client.post(url, dict(payload, email="TWO@example.com")).status_code, 400)
        self.assertEqual(self.client.post(url, payload).data["email"], "new@example.com")

    def test_password_rotation(self):
        url = reverse("accounts-password")
        payload = {"current_password": self.password, "new_password": "12345678"}
        self.assertEqual(self.client.post(url, payload).status_code, 400)
        payload["new_password"] = "Red-ship!4059"
        self.assertEqual(self.client.post(url, dict(payload, current_password="bad")).status_code, 400)
        result = self.client.post(url, payload)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(self.client.get(reverse("accounts-me")).status_code, 401)
        self.assertEqual(self.client.post(reverse("accounts-token-refresh"), {"refresh": str(self.token)}).status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {result.data['access']}")
        self.assertEqual(self.client.get(reverse("accounts-me")).status_code, 200)
        self.assertEqual(self.client.post(reverse("accounts-token-refresh"), {"refresh": result.data["refresh"]}).status_code, 200)

    def test_delete_requires_confirmation_and_removes_only_own_data(self):
        url = reverse("accounts-me")
        linked = PlatformAccount.objects.create(user=self.user, platform="codeforces", handle="owner")
        payload = {"username": "owner", "current_password": self.password}
        self.assertEqual(self.client.delete(url, dict(payload, username="other"), format="json").status_code, 400)
        self.assertEqual(self.client.delete(url, dict(payload, current_password="wrong"), format="json").status_code, 400)
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())
        with TemporaryDirectory() as directory, self.settings(MEDIA_ROOT=directory):
            photos = {key: SimpleUploadedFile("test.png", png(), content_type="image/png")
                      for key in ("avatar_image", "cover_image")}
            self.client.patch(reverse("accounts-me-update"), photos, format="multipart")
            self.user.refresh_from_db()
            avatar, cover = self.user.avatar_image, self.user.cover_image
            self.assertTrue(avatar.storage.exists(avatar.name))
            self.assertTrue(cover.storage.exists(cover.name))
            with self.captureOnCommitCallbacks(execute=True):
                self.client.patch(reverse("accounts-me-update"), {"remove_avatar": "true"})
            self.assertFalse(avatar.storage.exists(avatar.name))
            with self.captureOnCommitCallbacks(execute=True):
                self.assertEqual(self.client.delete(url, payload, format="json").status_code, 204)
            self.assertFalse(cover.storage.exists(cover.name))
        self.assertFalse(PlatformAccount.objects.filter(pk=linked.pk).exists())
        self.assertTrue(User.objects.filter(pk=self.other.pk).exists())
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.post(reverse("accounts-token-refresh"), {"refresh": str(self.token)}).status_code, 401)
        self.client.credentials()
        self.assertEqual(self.client.delete(url, payload, format="json").status_code, 401)

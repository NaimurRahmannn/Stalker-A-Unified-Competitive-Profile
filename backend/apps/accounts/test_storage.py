import os
import subprocess
import sys
from io import BytesIO, StringIO
from unittest.mock import Mock, patch

import boto3
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import storages
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, override_settings
from django.urls import reverse
from moto import mock_aws
from PIL import Image
from rest_framework.test import APITestCase

from apps.contests.certificates import certificate_storage
from apps.contests.models import ContestEntry
from config.storage import bucket_storages

ENDPOINT = "https://s3.us-east-1.amazonaws.com"
VALUES = {
    "endpoint": ENDPOINT, "access_key": "key", "secret_key": "secret", "region": "us-east-1",
    "photo_bucket": "photos", "certificate_bucket": "certificates",
}


def picture():
    exif = Image.Exif()
    exif[0x010E] = "secret location"
    output = BytesIO()
    Image.new("RGB", (8, 6), "purple").save(output, format="JPEG", exif=exif)
    # The name and type are wrong on purpose. Neither may be trusted.
    return SimpleUploadedFile("photo.html", output.getvalue(), content_type="text/html")


class BucketStorageTests(APITestCase):
    def setUp(self):
        aws = mock_aws()
        aws.start()
        self.addCleanup(aws.stop)
        self.s3 = boto3.client("s3", region_name="us-east-1", aws_access_key_id="key", aws_secret_access_key="secret")
        for bucket in ("photos", "certificates"):
            self.s3.create_bucket(Bucket=bucket)
        changed = override_settings(STORAGES=settings.STORAGES | bucket_storages(**VALUES))
        changed.enable()
        self.addCleanup(changed.disable)
        # The field chose its storage when Django started, before this test's settings.
        field = patch.object(ContestEntry._meta.get_field("certificate"), "storage", certificate_storage())
        field.start()
        self.addCleanup(field.stop)
        self.user = get_user_model().objects.create_user(username="owner", email="owner@example.com")
        self.client.force_authenticate(self.user)

    def keys(self, bucket):
        return [item["Key"] for item in self.s3.list_objects_v2(Bucket=bucket).get("Contents", [])]

    def test_photos_get_a_public_address_and_are_replaced(self):
        update = reverse("accounts-me-update")
        with self.captureOnCommitCallbacks(execute=True):
            data = self.client.patch(update, {"avatar_image": picture(), "cover_image": picture()}, format="multipart").data
        self.assertRegex(data["avatar"], rf"^{ENDPOINT}/photos/profiles/{self.user.pk}/[0-9a-f]{{32}}\.jpg$")
        self.assertNotEqual(data["avatar"], data["cover_photo"])
        self.assertEqual(len(self.keys("photos")), 2)

        saved = self.s3.get_object(Bucket="photos", Key=data["avatar"].split("/photos/")[1])
        self.assertEqual(saved["ContentType"], "image/jpeg")
        self.assertIn("immutable", saved["CacheControl"])
        self.assertNotIn(b"secret location", saved["Body"].read())

        with self.captureOnCommitCallbacks(execute=True):
            self.client.patch(update, {"avatar_image": picture()}, format="multipart")
        self.assertEqual(len(self.keys("photos")), 2)
        self.assertNotIn(data["avatar"].split("/photos/")[1], self.keys("photos"))

    def test_files_that_are_not_images_are_refused(self):
        fake = SimpleUploadedFile("photo.png", b"<script>alert(1)</script>", content_type="image/png")
        response = self.client.patch(reverse("accounts-me-update"), {"avatar_image": fake}, format="multipart")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.keys("photos"), [])

    def test_certificates_stay_private_and_open_through_the_api(self):
        with self.captureOnCommitCallbacks(execute=True):
            entry = self.client.post("/api/v1/contests/", {
                "domain": "competitive_programming", "name": "ICPC", "contest_type": "icpc_regional", "mode": "onsite",
                "contest_date": "2025-11-08", "participation": "solo", "rank": 12, "certificate": picture(),
            }, format="multipart")
        self.assertEqual(entry.status_code, 201, entry.data)
        self.assertNotIn("amazonaws", str(entry.data))
        self.assertEqual(self.keys("photos"), [])
        self.assertEqual(len(self.keys("certificates")), 1)

        url = f"/api/v1/contests/{entry.data['id']}/certificate/"
        opened = self.client.get(url)
        self.assertEqual(opened["Content-Type"], "image/jpeg")
        self.assertTrue(b"".join(opened.streaming_content).startswith(b"\xff\xd8"))
        public = f"/api/v1/profile/owner/contests/{entry.data['id']}/certificate/"
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(self.client.get(public).status_code, 404)

        self.client.force_authenticate(self.user)
        self.s3.delete_object(Bucket="certificates", Key=self.keys("certificates")[0])
        self.assertEqual(self.client.get(url).status_code, 404)

    def check(self, **readable):
        out = StringIO()
        answer = lambda url, timeout: Mock(ok=readable[url.split("/")[3]])  # noqa: E731
        with patch("apps.accounts.management.commands.check_storage.requests.get", side_effect=answer):
            call_command("check_storage", stdout=out)
        return out.getvalue()

    def test_check_storage_needs_public_photos_and_private_certificates(self):
        self.assertIn("File storage works", self.check(photos=True, certificates=False))
        with self.assertRaisesMessage(CommandError, "'certificates' private"):
            self.check(photos=True, certificates=True)
        with self.assertRaisesMessage(CommandError, "'photos' public"):
            self.check(photos=False, certificates=False)
        self.assertEqual(self.keys("photos") + self.keys("certificates"), [])

    def test_check_storage_names_a_missing_bucket(self):
        self.s3.delete_bucket(Bucket="photos")
        with self.assertRaisesMessage(CommandError, "Could not save a file in the bucket 'photos'"):
            self.check()


class ConfigurationTests(SimpleTestCase):
    def test_incomplete_storage_settings_are_named(self):
        with self.assertRaisesMessage(ImproperlyConfigured, "AWS_SECRET_ACCESS_KEY, AWS_REGION"):
            bucket_storages(**VALUES | {"secret_key": "", "region": ""})

    def test_unsafe_storage_settings_are_refused(self):
        for change in ({"certificate_bucket": "photos"}, {"endpoint": "http://example.com"}, {"endpoint": "example.com"}):
            with self.subTest(change), self.assertRaises(ImproperlyConfigured):
                bucket_storages(**VALUES | change)

    def test_folders_are_used_without_bucket_settings(self):
        self.assertEqual(type(storages["default"]).__name__, "FileSystemStorage")
        out = StringIO()
        call_command("check_storage", stdout=out)
        self.assertIn("Nothing to check", out.getvalue())

    def test_production_does_not_start_without_its_database(self):
        env = os.environ | {
            "DJANGO_SETTINGS_MODULE": "config.settings.prod", "DB_NAME": "x", "DB_USER": "x", "DB_PASSWORD": "x",
            "DB_HOST": "x", "DB_PORT": "",
        }
        command = [sys.executable, "-c", "from django.conf import settings; settings.DATABASES"]
        failed = subprocess.run(command, cwd=settings.BASE_DIR, env=env, capture_output=True, text=True)
        self.assertIn("The production database needs these settings too: DB_PORT.", failed.stderr)
        started = subprocess.run(command, cwd=settings.BASE_DIR, env=env | {"DB_PORT": "5432"}, capture_output=True, text=True)
        self.assertEqual(started.returncode, 0, started.stderr)

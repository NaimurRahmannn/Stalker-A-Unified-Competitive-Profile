import tempfile
from datetime import timedelta
from io import BytesIO
from pathlib import Path

from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.contests.certificates import MAX_CERTIFICATE_BYTES
from apps.contests.models import ContestEntry
from apps.contests.overview import build_contest_overview

PDF = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n"
LIST = "/api/v1/contests/"


def pdf(name="certificate.pdf", content=PDF):
    return SimpleUploadedFile(name, content, content_type="application/pdf")


def photo(image_format="JPEG"):
    image = Image.new("RGB", (8, 6), "purple")
    exif = Image.Exif()
    exif[0x010E] = "secret location"
    output = BytesIO()
    image.save(output, format=image_format, exif=exif)
    return SimpleUploadedFile("photo.bin", output.getvalue(), content_type="application/octet-stream")


class ContestEntryTests(APITestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        settings = override_settings(PRIVATE_MEDIA_ROOT=self.root)
        settings.enable()
        self.addCleanup(settings.disable)
        # Unusable passwords keep the slow password hasher out of these tests.
        self.owner = User.objects.create_user(username="owner", email="owner@example.com")
        self.other = User.objects.create_user(username="other", email="other@example.com")
        self.client.force_authenticate(self.owner)

    def files(self):
        return [path for path in self.root.rglob("*") if path.is_file()]

    def payload(self, **changes):
        return {
            "domain": "competitive_programming", "name": "ICPC Dhaka Regional", "contest_type": "icpc_regional",
            "mode": "onsite", "contest_date": "2025-11-08", "rank": 12, "total_participants": 150,
            "participation": "team", "team_name": "Null Pointers", **changes,
        }

    def create(self, format="json", **changes):
        return self.client.post(LIST, self.payload(**changes), format=format)

    def test_requires_sign_in(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(LIST).status_code, 401)

    def test_entry_without_proof_is_saved_but_cannot_be_published(self):
        self.assertEqual(self.create(is_public=True).json(), {
            "is_public": ["Add a certificate or a proof link before publishing."],
        })
        response = self.create()
        self.assertEqual(response.status_code, 201)
        self.assertFalse(response.json()["is_public"])
        url = f"{LIST}{response.json()['id']}/"
        self.assertEqual(self.client.patch(url, {"is_public": True}, format="json").status_code, 400)

    def test_link_or_certificate_is_enough_to_publish(self):
        link = self.create(proof_url="https://www.facebook.com/codingcompetitions/certificate/1", is_public=True)
        self.assertEqual(link.status_code, 201, link.content)
        self.assertTrue(link.json()["is_public"])
        upload = self.create(format="multipart", certificate=pdf(), is_public="true")
        self.assertEqual(upload.status_code, 201, upload.content)
        self.assertTrue(upload.json()["is_public"])
        self.assertEqual(upload.json()["certificate_kind"], "pdf")
        self.assertNotIn("certificate", upload.json())

    def test_database_rejects_public_entry_without_proof(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            ContestEntry.objects.create(user=self.owner, is_public=True, **self.payload())

    def test_removing_the_last_proof_unpublishes_and_deletes_the_file(self):
        entry = self.create(format="multipart", certificate=pdf(), is_public="true").json()
        self.assertEqual(len(self.files()), 1)
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(f"{LIST}{entry['id']}/", {"remove_certificate": True}, format="json")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertFalse(response.json()["is_public"])
        self.assertIsNone(response.json()["certificate_kind"])
        self.assertEqual(self.files(), [])

    def test_replacing_or_deleting_cleans_up_files(self):
        entry = self.create(format="multipart", certificate=pdf(), is_public="true").json()
        first = self.files()
        url = f"{LIST}{entry['id']}/"
        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(url, {"certificate": photo()}, format="multipart")
        self.assertEqual(response.json()["certificate_kind"], "image")
        self.assertTrue(response.json()["is_public"])
        self.assertEqual(len(self.files()), 1)
        self.assertNotEqual(self.files(), first)
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.files(), [])

    def test_deleting_the_account_deletes_certificates(self):
        self.create(format="multipart", certificate=pdf())
        with self.captureOnCommitCallbacks(execute=True):
            self.owner.delete()
        self.assertEqual(self.files(), [])

    def test_certificate_content_is_checked(self):
        bad = [
            pdf(content=b"<html><script>alert(1)</script></html>"),
            pdf(content=b"%PDF-1.4 cut off"),
            SimpleUploadedFile("logo.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>", content_type="image/png"),
            pdf(content=PDF + b"0" * MAX_CERTIFICATE_BYTES),
        ]
        for upload in bad:
            with self.subTest(upload=upload.name, size=upload.size):
                response = self.create(format="multipart", certificate=upload)
                self.assertEqual(response.status_code, 400)
                self.assertIn("certificate", response.json())
        self.assertEqual(self.files(), [])

    def test_images_are_identified_by_content_and_lose_metadata(self):
        for image_format, extension in (("JPEG", ".jpg"), ("PNG", ".png"), ("WEBP", ".webp")):
            with self.subTest(image_format=image_format):
                response = self.create(format="multipart", certificate=photo(image_format))
                self.assertEqual(response.status_code, 201, response.content)
                stored = next(path for path in self.files() if path.suffix == extension)
                self.assertNotIn(b"secret location", stored.read_bytes())

    def test_field_rules(self):
        cases = {
            "rank": {"rank": 151},
            "contest_type": {"domain": "ctf"},
            "contest_date": {"contest_date": str(timezone.now().date() + timedelta(days=3))},
            "proof_url": {"proof_url": "ftp://example.com/x"},
            "name": {"name": "  "},
        }
        for field, changes in cases.items():
            with self.subTest(field=field):
                response = self.create(**changes)
                self.assertEqual(response.status_code, 400)
                self.assertIn(field, response.json())
        missing = self.payload()
        del missing["rank"]
        self.assertIn("rank", self.client.post(LIST, missing, format="json").json())
        self.assertEqual(self.create(rank=None).status_code, 201)
        # Forms send an empty value for "no official rank".
        self.assertIsNone(self.create(format="multipart", rank="").json()["rank"])
        self.assertEqual(self.create(participation="solo").json()["team_name"], "")

    def test_users_only_reach_their_own_entries(self):
        entry = self.create(format="multipart", certificate=pdf()).json()
        url = f"{LIST}{entry['id']}/"
        download = self.client.get(f"{url}certificate/")
        self.assertEqual(b"".join(download.streaming_content), PDF)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(LIST).json(), [])
        for method, path in (("get", url), ("patch", url), ("delete", url), ("get", f"{url}certificate/")):
            self.assertEqual(getattr(self.client, method)(path).status_code, 404)

    def test_list_filters_by_area_newest_first(self):
        self.create(name="Old", contest_date="2024-01-01")
        self.create(name="New", contest_date="2025-01-01")
        self.create(name="Flag", domain="ctf", contest_type="final")
        rows = self.client.get(LIST, {"domain": "competitive_programming"}).json()
        self.assertEqual([row["name"] for row in rows], ["New", "Old"])
        self.assertEqual(self.client.get(LIST, {"domain": "chess"}).status_code, 400)

    def test_area_cannot_change(self):
        entry = self.create().json()
        response = self.client.patch(
            f"{LIST}{entry['id']}/", {"domain": "ctf", "contest_type": "final"}, format="json",
        )
        self.assertIn("domain", response.json())

    def test_overview_counts_every_area(self):
        self.create()
        self.create(rank=3)
        self.create(domain="datathon", contest_type="national", rank=None)
        self.assertEqual(build_contest_overview(self.owner), {
            "competitive_programming": {"count": 2, "best_rank": 3},
            "ctf": {"count": 0, "best_rank": None},
            "datathon": {"count": 1, "best_rank": None},
        })
        self.assertEqual(self.client.get("/api/v1/dashboard/me/").json()["contests"]["competitive_programming"]["count"], 2)

    def test_profile_shows_only_published_entries_and_their_certificates(self):
        public = self.create(format="multipart", certificate=pdf(), is_public="true").json()
        private = self.create(format="multipart", certificate=pdf(), name="Hidden").json()
        self.client.force_authenticate(None)
        rows = self.client.get("/api/v1/profile/owner/").json()["contests"]
        self.assertEqual([row["name"] for row in rows], ["ICPC Dhaka Regional"])
        self.assertFalse({"is_public", "certificate", "created_at"} & set(rows[0]))

        def certificate(entry, username="owner"):
            return self.client.get(f"/api/v1/profile/{username}/contests/{entry['id']}/certificate/")

        response = certificate(public)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(b"".join(response.streaming_content), PDF)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertEqual(certificate(private).status_code, 404)
        self.assertEqual(certificate(public, "other").status_code, 404)

        User.objects.filter(pk=self.owner.pk).update(profile_public=False)
        self.assertEqual(certificate(public).status_code, 404)

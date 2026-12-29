"""Private storage and content checks for contest certificates."""

from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage, storages
from rest_framework import serializers

from config.uploads import clean_image

MAX_CERTIFICATE_BYTES = 5 * 1024 * 1024
CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
UNSUPPORTED = "Upload a PDF, JPG, PNG, or WebP file."


class CertificateStorage(FileSystemStorage):
    """Keep certificates out of MEDIA_ROOT, which is served without access checks."""

    base_url = None

    @property
    def base_location(self):
        return settings.PRIVATE_MEDIA_ROOT

    @property
    def location(self):
        return str(Path(self.base_location).resolve())


def certificate_storage():
    return storages["certificates"] if "certificates" in settings.STORAGES else CertificateStorage()


def certificate_path(instance, filename: str) -> str:
    return f"certificates/{instance.user_id}/{uuid4().hex}{Path(filename).suffix.lower()}"


def clean_certificate(upload):
    """Identify the file from its content, never from its name or declared type."""
    if upload.size > MAX_CERTIFICATE_BYTES:
        raise serializers.ValidationError("Certificate must be 5 MB or smaller.")
    content = upload.read()
    if content.startswith(b"%PDF-"):
        if b"%%EOF" not in content[-2048:]:
            raise serializers.ValidationError("This PDF is incomplete or damaged.")
        return ContentFile(content, name="certificate.pdf")
    return clean_image(content, name="certificate", unsupported=UNSUPPORTED)


def certificate_content_type(name: str) -> str:
    return CONTENT_TYPES[Path(name).suffix.lower()]

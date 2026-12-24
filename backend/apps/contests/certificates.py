"""Private storage and content checks for contest certificates."""

from io import BytesIO
from pathlib import Path
from uuid import uuid4

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import FileSystemStorage
from PIL import Image, ImageOps
from rest_framework import serializers

MAX_CERTIFICATE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000
CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
IMAGE_EXTENSIONS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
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
    return CertificateStorage()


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
    return _clean_image(content)


def _clean_image(content: bytes):
    try:
        with Image.open(BytesIO(content), formats=tuple(IMAGE_EXTENSIONS)) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise serializers.ValidationError("This image is too large. Use one under 40 megapixels.")
            image_format = image.format
            # Re-encoding drops photo metadata such as the GPS location.
            clean = ImageOps.exif_transpose(image)
            clean.info = {}
            output = BytesIO()
            options = {} if image_format == "PNG" else {"quality": 90}
            clean.save(output, format=image_format, **options)
    except serializers.ValidationError:
        raise
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
        raise serializers.ValidationError(UNSUPPORTED) from exc
    return ContentFile(output.getvalue(), name=f"certificate{IMAGE_EXTENSIONS[image_format]}")


def certificate_content_type(name: str) -> str:
    return CONTENT_TYPES[Path(name).suffix.lower()]

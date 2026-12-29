"""The cleaning every uploaded image goes through."""

from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageOps
from rest_framework import serializers

MAX_IMAGE_PIXELS = 40_000_000
IMAGE_EXTENSIONS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}


def clean_image(content: bytes, *, name: str, unsupported: str) -> ContentFile:
    """Identify an image from its content and save it again without its metadata."""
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
        raise serializers.ValidationError(unsupported) from exc
    return ContentFile(output.getvalue(), name=f"{name}{IMAGE_EXTENSIONS[image_format]}")

"""Settings for keeping uploads in S3-compatible storage. Settings import this, so it can't use Django REST Framework."""

from urllib.parse import urlsplit

from botocore.config import Config
from django.core.exceptions import ImproperlyConfigured


def bucket_storages(*, endpoint: str, access_key: str, secret_key: str, region: str,
                    photo_bucket: str, certificate_bucket: str) -> dict:
    """Django STORAGES entries for S3-compatible storage such as Neon's."""
    values = {
        "AWS_ENDPOINT_URL_S3": endpoint, "AWS_ACCESS_KEY_ID": access_key, "AWS_SECRET_ACCESS_KEY": secret_key,
        "AWS_REGION": region, "PHOTO_BUCKET": photo_bucket, "CERTIFICATE_BUCKET": certificate_bucket,
    }
    missing = [name for name, value in values.items() if not value]
    if missing:
        raise ImproperlyConfigured(f"File storage needs these settings too: {', '.join(missing)}.")
    if photo_bucket == certificate_bucket:
        raise ImproperlyConfigured("Certificates are private, so they need their own bucket.")
    address = urlsplit(endpoint)
    if address.scheme != "https" or not address.netloc:
        raise ImproperlyConfigured("AWS_ENDPOINT_URL_S3 must start with https://.")

    shared = {
        "endpoint_url": endpoint, "access_key": access_key, "secret_key": secret_key, "region_name": region,
        "client_config": Config(
            signature_version="s3v4", s3={"addressing_style": "path"},
            # Newer checksums aren't supported by every S3-compatible service.
            request_checksum_calculation="when_required", response_checksum_validation="when_required",
            connect_timeout=5, read_timeout=30, retries={"max_attempts": 3},
        ),
    }
    return {
        "default": {"BACKEND": "storages.backends.s3.S3Storage", "OPTIONS": {
            **shared, "bucket_name": photo_bucket, "custom_domain": f"{address.netloc}/{photo_bucket}",
            # Every upload gets a new random name, so browsers can keep it.
            "object_parameters": {"CacheControl": "public, max-age=31536000, immutable"},
        }},
        "certificates": {"BACKEND": "storages.backends.s3.S3Storage", "OPTIONS": {
            **shared, "bucket_name": certificate_bucket, "object_parameters": {"CacheControl": "private, no-store"},
        }},
    }

from uuid import uuid4

import requests
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import storages
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Upload a test file to each bucket, and check that photos are public and certificates are private."

    def handle(self, *args, **options):
        if "certificates" not in settings.STORAGES:
            self.stdout.write("Uploads are stored on this computer. Nothing to check.")
            return
        photos, certificates = storages["default"], storages["certificates"]
        if not self.visible(photos):
            raise CommandError(f"Visitors can't open photos. Make the bucket '{photos.bucket_name}' public.")
        if self.visible(certificates):
            raise CommandError(f"Anyone can open certificates. Make the bucket '{certificates.bucket_name}' private.")
        self.stdout.write(self.style.SUCCESS("File storage works: photos are public and certificates are private."))

    def visible(self, storage) -> bool:
        """Whether someone without a key can read a file from this storage."""
        content = uuid4().hex.encode()
        try:
            name = storage.save(f"checks/{uuid4().hex}.txt", ContentFile(content))
        except Exception as exc:
            raise CommandError(f"Could not save a file in the bucket '{storage.bucket_name}': {exc}") from exc
        try:
            with storage.open(name) as saved:
                if saved.read() != content:
                    raise CommandError(f"The bucket '{storage.bucket_name}' returned a different file.")
            response = requests.get(f"{storage.endpoint_url.rstrip('/')}/{storage.bucket_name}/{name}", timeout=30)
            return response.ok
        finally:
            storage.delete(name)

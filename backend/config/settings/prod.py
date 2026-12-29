from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa: F401,F403


DEBUG = config("DJANGO_DEBUG", default=False, cast=bool)

# Without this, a missing value would silently switch to a local file that hosts often delete.
_missing = [name for name in ("DB_NAME", "DB_USER", "DB_PASSWORD", "DB_HOST", "DB_PORT") if not globals()[name]]
if _missing:
    raise ImproperlyConfigured(f"The production database needs these settings too: {', '.join(_missing)}.")

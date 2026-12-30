FROM python:3.12-slim AS app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_SETTINGS_MODULE=config.settings.prod \
    DJANGO_MEDIA_ROOT=/data/media \
    DJANGO_PRIVATE_MEDIA_ROOT=/data/private_media

WORKDIR /app

COPY requirements/ requirements/
RUN pip install --no-cache-dir -r requirements/prod.txt

COPY apps/ apps/
COPY config/ config/
COPY manage.py ./
# The production settings need a database, which doesn't exist during the build.
RUN DJANGO_SETTINGS_MODULE=config.settings.dev python manage.py collectstatic --noinput

# New volumes copy the owner of these folders, so the app can write uploads.
RUN useradd --system --uid 10001 stalker \
    && mkdir -p /data/media /data/private_media \
    && chown -R stalker /data
USER stalker

EXPOSE 8000

# One process, because without CACHE_URL the cache isn't shared between processes.
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "1", "--threads", "8", "--timeout", "120", "--access-logfile", "-"]


# Serves static files and public pictures, and passes everything else to the API.
FROM nginx:stable-alpine AS gateway

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=app /app/staticfiles /srv/static

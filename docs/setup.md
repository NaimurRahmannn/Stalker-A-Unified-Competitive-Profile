# Setup and configuration

[← Back to the README](../README.md)

## Requirements

| Tool | Version | Needed for |
| --- | --- | --- |
| Python | 3.12 | Backend |
| Node.js | 22.13+ in the 22 line, or 24+ | Frontend and its tests |
| PostgreSQL | Optional | Production-like local use and row-lock tests |
| Docker | Optional | Running Redis for the Kaggle pipeline |

## Backend

Windows PowerShell:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements/dev.txt
python manage.py migrate
python manage.py runserver
```

macOS or Linux:

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements/dev.txt
python manage.py migrate
python manage.py runserver
```

The API runs at `http://localhost:8000/api/v1/`. To use the Django admin at `/admin/`, run `python manage.py createsuperuser`.

## Frontend

```powershell
cd frontend
Copy-Item .env.example .env.local
npm ci
npm run dev
```

On macOS or Linux, copy the file with `cp .env.example .env.local`. The app runs at `http://localhost:3000`.

## Configuration

Backend values go in `backend/.env`, which Git ignores.

### Core

| Variable | Default | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | An insecure placeholder | Signs tokens and import previews. Always set your own. |
| `DJANGO_DEBUG` | `True` in dev, `False` in prod | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated host names |
| `CORS_ALLOWED_ORIGINS` | Ports 3000 and 5173 on localhost | Comma-separated frontend origins |
| `DJANGO_MEDIA_ROOT` | `backend/media` | Profile and cover pictures |
| `DJANGO_PRIVATE_MEDIA_ROOT` | `backend/private_media` | Contest certificates |

### Database

Set **all five** of `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` and `DB_PORT` to use PostgreSQL. If any is missing, Django uses `backend/db.sqlite3`.

### Contest calendar

Set `CLIST_USERNAME` and `CLIST_API` to your [CLIST](https://clist.by/) username and API key. Without them the calendar shows an unavailable state, and everything else works.

### Platform syncing

These are optional, and the defaults suit local use.

| Platform | Switch | Wait between syncs (seconds) | Default |
| --- | --- | --- | --- |
| Codeforces | None | `CODEFORCES_SYNC_COOLDOWN_SECONDS` | 60 |
| AtCoder ratings | `ATCODER_HISTORY_SYNC_ENABLED` | `ATCODER_HISTORY_SYNC_COOLDOWN_SECONDS` | 3600 |
| AtCoder submissions | `ATCODER_PROBLEMS_SYNC_ENABLED` | `ATCODER_PROBLEMS_SYNC_COOLDOWN_SECONDS` | 300 |
| LeetCode | `LEETCODE_SYNC_ENABLED` | `LEETCODE_SYNC_COOLDOWN_SECONDS` | 86400 |
| CTFtime | `CTFTIME_SYNC_ENABLED` | `CTFTIME_SYNC_COOLDOWN_SECONDS` | 3600 |

Set `STALKER_EXTERNAL_USER_AGENT` to identify your own deployment to the providers. Addresses, timeouts and paging limits are also configurable; see [`base.py`](../backend/config/settings/base.py) for the full list.

### Frontend

| Variable | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000/api/v1` | API address, including `/api/v1` |

This value is visible in the browser. Never put a secret in a `NEXT_PUBLIC_` variable.

## Optional: Kaggle background jobs

The collection pipeline is **off by default, and the repository includes no live Kaggle provider**. You only need this to work on the pipeline itself. From the repository root:

```powershell
docker compose up -d redis
```

Then, from `backend/`, run a worker and a scheduler in separate terminals:

```powershell
celery -A config worker -l INFO --pool=solo
```

```powershell
celery -A config beat -l INFO
```

`--pool=solo` is only needed on Windows. Run only one scheduler. `CELERY_BROKER_URL` defaults to the local Redis, and `python manage.py kaggle_queue_health` prints the state of the queue.

## Before you deploy

The repository doesn't include a ready-made deployment. At a minimum:

- Set `DJANGO_SETTINGS_MODULE=config.settings.prod`. The entry points use the development settings otherwise.
- Set a unique `DJANGO_SECRET_KEY`, your real hosts and your frontend origin.
- Use PostgreSQL, and serve the API over HTTPS through a production WSGI server, which you need to add yourself.
- Serve `DJANGO_MEDIA_ROOT` at `/media/` yourself, because Django only does so in debug mode. Configure static files if you use the admin.
- **Never serve `DJANGO_PRIVATE_MEDIA_ROOT` directly.** The API checks access before it returns a certificate.
- Back up the database and both media folders.
- Configure a shared Django cache if you run several processes. The default cache is separate in each one.
- Review the LeetCode GraphQL proxy at `/connectors/leetcode/graphql/`, which accepts requests without signing in, and rate-limit or restrict it.

## Common problems

| What you see | What to check |
| --- | --- |
| The frontend can't reach the API | The backend is running, and `NEXT_PUBLIC_API_BASE_URL` ends in `/api/v1`. Restart `npm run dev` after changing it. |
| The browser reports a CORS error | `CORS_ALLOWED_ORIGINS` contains the exact address of the frontend. |
| PostgreSQL is ignored | All five `DB_` variables are set. |
| `no such table` | Run `python manage.py migrate`. |
| Syncing says to wait | The platform's cooldown hasn't passed. |
| The calendar is unavailable | Both CLIST values are set and correct. |

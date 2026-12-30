# Setup and configuration

[← Back to the README](../README.md)

## Requirements

| Tool | Version | Needed for |
| --- | --- | --- |
| Python | 3.12 | Backend |
| Node.js | 22.13+ in the 22 line, or 24+ | Frontend and its tests |
| PostgreSQL | Optional | Production-like local use and row-lock tests |
| Docker with Compose 2.24+ | Optional | Running everything in containers, or only Redis |

With Docker you don't need the other tools. Follow the next section, or skip to [Backend](#backend) to run the parts yourself, which is better for changing the code.

## Run everything with Docker

From the repository root, with Docker running:

```powershell
docker compose up --build
```

The site is at `http://localhost:3000` and the API at `http://localhost:8000/api/v1/`. Stop your own development servers first, because they use the same ports.

| Container | What it does |
| --- | --- |
| `frontend` | The production build of the site |
| `gateway` | nginx. Serves static files and public pictures, and balances the rest between the API servers |
| `api` | Django on Gunicorn, with the production settings |
| `migrate` | Updates the database, then exits |
| `worker` | Kaggle background jobs and their schedule |
| `db`, `redis` | PostgreSQL, and Redis for the job queue and shared cache |

| To | Run |
| --- | --- |
| Update after a code change | `docker compose up --build` |
| Create an admin user | `docker compose exec api python manage.py createsuperuser` |
| Read the API's log | `docker compose logs api` |
| Run a second API server | `docker compose up --build --scale api=2` |
| Stop and keep the data | `docker compose down` |
| Stop and **permanently delete** the data | `docker compose down --volumes` |

The containers have their own database, so accounts from a local `db.sqlite3` or PostgreSQL don't appear in them.

If `backend/.env` exists, the containers use its secret key, CLIST login and other options. The database, Redis, debug and upload settings in `docker-compose.yml` win. These values can be set in a `.env` file in the repository root:

| Variable | Default | Purpose |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | `stalker-local` | Database password. Only applies when the database is first created. |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000/api/v1` | API address used by the browser. Rebuild after changing it. |
| `API_PROXY_COUNT` | `1` | Trusted proxies in front of Django, counting the gateway |

The ports only accept connections from your own computer. Read [Before you deploy](#before-you-deploy) before putting this on a server.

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

### Rate limits

[The API reference](api.md#rate-limits) lists the default limits. The test command turns them off.

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_RATE_LIMITS_ENABLED` | `True` | Turns all API limits on or off |
| `API_RATE_LIMIT_LOGIN`, `API_RATE_LIMIT_LOGIN_HOUR` | `10/min`, `60/hour` | Signing in |
| `API_RATE_LIMIT_REGISTER` | `20/hour` | Registering |
| `API_RATE_LIMIT_PASSWORD_CHECK` | `10/min` | Account changes that ask for the password |
| `API_RATE_LIMIT_LEETCODE_PROXY` | `30/min` | LeetCode query proxy |
| `API_RATE_LIMIT_USER`, `API_RATE_LIMIT_ANON` | `300/min`, `120/min` | All requests, signed in and signed out |
| `API_PROXY_COUNT` | `0`, or `1` with Docker | Number of trusted proxies in front of Django |

### Shared cache

| Variable | Default | Purpose |
| --- | --- | --- |
| `CACHE_URL` | Empty | Address of a Redis database, such as `redis://localhost:6379/1`. Docker sets it. Without it, each process uses its own memory. |

Rate limits, the contest calendar and LeetCode answers use this cache. While Redis is down, each server uses its own memory, so the limits are looser but never off.

### Database

Set **all five** of `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` and `DB_PORT` to use PostgreSQL. If any is missing, Django uses `backend/db.sqlite3`.

The production settings don't fall back to SQLite. They refuse to start and name the missing values.

### File storage

Uploads go to the two media folders by default. Set these to keep them in S3-compatible storage instead, which you need on hosts that delete local files:

| Variable | Default | Purpose |
| --- | --- | --- |
| `AWS_ENDPOINT_URL_S3` | Empty | Address of the storage. Setting it turns bucket storage on. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Empty | Key and region |
| `PHOTO_BUCKET` | `stalker-photos` | **Public** bucket for profile and cover pictures |
| `CERTIFICATE_BUCKET` | `stalker-certificates` | **Private** bucket for certificates |

`python manage.py check_storage` uploads a test file to each bucket, deletes it again, and fails if photos can't be opened or certificates can be opened by anyone. Existing files aren't moved.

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

## Deploy on Render, Neon and Vercel

This setup fits the free plans. Read [Before you deploy](#before-you-deploy) too.

**1. Neon.** Create a project in a region that has Object Storage. On its **Object storage** page, create the bucket `stalker-photos` as **Public** and `stalker-certificates` as **Private**. The visibility can't be changed later.

**2. Render.** Create a Python web service from this repository:

| Setting | Value |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements/prod.txt && python manage.py migrate && python manage.py check_storage` |
| Start Command | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT --workers 1 --threads 8 --timeout 120` |

Add these environment variables:

| Variable | Value |
| --- | --- |
| `PYTHON_VERSION` | `3.12.6` |
| `DJANGO_SETTINGS_MODULE` | `config.settings.prod` |
| `DJANGO_SECRET_KEY` | A new long random value |
| `DJANGO_ALLOWED_HOSTS` | The Render address, without `https://` |
| `CORS_ALLOWED_ORIGINS` | The Vercel address, with `https://` and no `/` at the end |
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Neon's `PGHOST`, `PGDATABASE`, `PGUSER` and `PGPASSWORD`, with connection pooling off |
| `DB_PORT` | `5432` |
| `PGSSLMODE` | `require` |
| The four `AWS_` values | From Neon, under **Connect > Storage** |
| `API_PROXY_COUNT` | `3`, which worked when this was written |

**3. Vercel.** Import the repository with the root directory `frontend`, and set `NEXT_PUBLIC_API_BASE_URL` to the Render address followed by `/api/v1`. Deploy again after changing it.

**4. Keep it awake (optional).** Render's free plan stops the backend after 15 minutes without visitors. An uptime monitor that opens `https://<the Render address>/health/` every 5 minutes prevents that. This address doesn't use the database, so Neon can still sleep. One service that never sleeps uses almost all of Render's free monthly hours.

The admin page has no styles in this setup, because nothing serves its static files.

## Before you deploy

The Docker images are a starting point, not a finished deployment. They already cover the production settings, Gunicorn, static files and pictures. At a minimum:

- Without Docker, set `DJANGO_SETTINGS_MODULE=config.settings.prod`. The entry points use the development settings otherwise.
- Set a unique `DJANGO_SECRET_KEY`, your real hosts and your frontend origin. With Docker, put them in `backend/.env`, and set your own `POSTGRES_PASSWORD`.
- Use PostgreSQL, and serve the site and API over HTTPS. The images don't handle HTTPS, so put a reverse proxy or your host's load balancer in front.
- Without Docker or [bucket storage](#file-storage), serve `DJANGO_MEDIA_ROOT` at `/media/` yourself, because Django only does so in debug mode. For the admin, run `collectstatic` and serve `backend/staticfiles` at `/static/`.
- **Never serve `DJANGO_PRIVATE_MEDIA_ROOT` directly.** The API checks access before it returns a certificate.
- Back up the database and the uploads.
- Set `CACHE_URL` before running several API processes. Without it, each one counts the rate limits separately. The image runs one process with eight threads.
- Set `API_PROXY_COUNT` to the number of trusted proxies in front of Django. Too low and all visitors share one limit; too high and they can avoid the limits by faking their address. With Docker, set it in the root `.env` and count the gateway.
- Limit sign-ins to `/admin/` in your own proxy. The API limits don't cover it. The Docker gateway allows 10 a minute per address, but behind another proxy it sees all visitors as one.

## Common problems

| What you see | What to check |
| --- | --- |
| The frontend can't reach the API | The backend is running, and `NEXT_PUBLIC_API_BASE_URL` ends in `/api/v1`. Restart `npm run dev` after changing it. |
| The browser reports a CORS error | `CORS_ALLOWED_ORIGINS` contains the exact address of the frontend. |
| Docker says a port is already in use | Stop the local server that uses port 3000, 8000 or 6379. |
| PostgreSQL is ignored | All five `DB_` variables are set. |
| The backend stops with "The production database needs these settings too" | Set the `DB_` variables it names. |
| Uploaded pictures don't show, or disappear, on a hosted site | Set up [bucket storage](#file-storage). |
| A sign-in or sign-up fails on Vercel, but the API works | `NEXT_PUBLIC_API_BASE_URL` is set there, and the site was deployed again afterwards. |
| The first visit after a quiet period is slow | Free hosting was asleep. Neon takes a second or two to wake up, and Render about a minute. |
| `no such table` | Run `python manage.py migrate`. |
| Syncing says to wait | The platform's cooldown hasn't passed. |
| The calendar is unavailable | Both CLIST values are set and correct. |

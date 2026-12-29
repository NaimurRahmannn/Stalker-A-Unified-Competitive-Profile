<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.png">
    <img src="docs/assets/logo-light.png" alt="Stalker. Every skill. One profile." width="560">
  </picture>
</p>

<p align="center">
  <strong>One shareable profile for competitive programming, CTFs, hackathons and datathons.</strong>
</p>

<p align="center">
  <a href="https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile/actions/workflows/ci.yml"><img src="https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" alt="Python 3.12">
  <img src="https://img.shields.io/badge/Django-5.1%2B-092E20?logo=django&logoColor=white" alt="Django 5.1 or newer">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-6000e6" alt="MIT License"></a>
  <a href="https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile/commits/main"><img src="https://img.shields.io/github/last-commit/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile?color=6000e6" alt="Last commit"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/user-guide.md">User guide</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="docs/api.md">API reference</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

Stalker collects your results from the platforms you compete on, adds the achievements no platform records, and puts them on one dashboard. You choose what to publish, then share a single link with recruiters, teammates or friends.

<p align="center">
  <img src="docs/assets/homepage.webp" alt="The Stalker homepage, with the mascot Scout waving below the headline" width="860">
</p>

## Features

- **Competitive programming.** Sync Codeforces, AtCoder and LeetCode to see ratings, solved problems, rating history and ranks in each platform's own colours.
- **Activity streak.** Accepted submissions from those three platforms share one 12-week calendar, with current and longest streaks.
- **Capture the Flag.** Sync a CTFtime team's profile and yearly rankings.
- **Hackathons.** Record events, projects, submissions and achievements, or import your Devpost projects from a JSON file and preview every change first.
- **Datathons.** Keep your Kaggle Competitions, Code and Datasets rankings by track.
- **Contest results with proof.** Add onsite and online results such as ICPC, IUPC or Meta Hacker Cup. An entry needs a certificate or a proof link before it can be published.
- **Contest calendar.** Browse live and upcoming contests from many platforms through CLIST.
- **Public profile.** Share `/profile/your-username`. Hackathon records and contest results start private.
- **People.** Search public profiles by name, username or institution, and follow other users.

<p align="center">
  <img src="docs/assets/progress-preview.webp" alt="Sample activity streak and competitive programming card" width="860">
</p>

## Supported platforms

| Platform | How data gets in | What you see |
| --- | --- | --- |
| Codeforces | Sync by handle | Rating, rank, rating history, solved problems, recent activity |
| AtCoder | Sync by handle | Algorithm rating history, solved problems, submissions |
| LeetCode | Sync by username | Solved problems by difficulty, contest rating, submission activity |
| CTFtime | Sync by numeric team ID | Team profile and yearly rankings |
| Kaggle | Entered by you | Rank, tier and medals for each track |
| Devpost | JSON import | Projects and submissions |

CodeChef, GitHub, TryHackMe, Hack The Box and DoraHacks are recognised as account types, but they don't sync yet.

## Quick start

### With Docker

With Docker running, this starts the site, API, database and background worker:

```powershell
git clone https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile.git
cd Stalker-A-Unified-Competitive-Profile
docker compose up --build
```

Open <http://localhost:3000> and create an account. The first build takes a few minutes. [The setup guide](docs/setup.md#run-everything-with-docker) covers stopping, updating and configuration.

### Without Docker

You need **Python 3.12** and **Node.js 22.13 or newer in the 22 line, or 24 and newer**. SQLite works without any setup. The commands below are for PowerShell; [the setup guide](docs/setup.md) also covers macOS, Linux and PostgreSQL.

**1. Get the code**

```powershell
git clone https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile.git
cd Stalker-A-Unified-Competitive-Profile
```

**2. Start the backend**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements/dev.txt
```

Create `backend/.env`:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=True
```

```powershell
python manage.py migrate
python manage.py runserver
```

**3. Start the frontend** in a second terminal, from the repository root

```powershell
cd frontend
Copy-Item .env.example .env.local
npm ci
npm run dev
```

Open <http://localhost:3000>, create an account and link your first platform.

## Built with

| Part | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Django, Django REST Framework, Simple JWT |
| Database | PostgreSQL, with SQLite as the local default |
| Background jobs | Celery and Redis, only for the optional Kaggle pipeline |
| Containers | Docker Compose, Gunicorn and nginx |

```text
backend/     Django API, platform connectors and tests
frontend/    Next.js app and tests
docs/        Guides and reference
examples/    Devpost import template
postman/     OpenAPI description of the dashboard endpoint
```

## Documentation

| Guide | Read it to |
| --- | --- |
| [User guide](docs/user-guide.md) | Link accounts, add results and control what is public |
| [Setup and configuration](docs/setup.md) | Install, configure and prepare a deployment |
| [Architecture](docs/architecture.md) | See how the parts fit together and why |
| [Platform integrations](docs/integrations.md) | Understand how each sync works and its limits |
| [API reference](docs/api.md) | Look up every endpoint |
| [Contributing](CONTRIBUTING.md) | Set up checks and send a change |

## Good to know

- **Accounts are not proven to be yours.** A successful sync shows that a handle exists, not that you own it.
- **Contest proof is not verified by Stalker.** Entries say "Proof provided" so that readers can open the proof and judge it themselves.
- **Devpost and Kaggle are not collected automatically.** Their data comes from you.

## Contributing

Bug reports and pull requests are welcome. Start with the [contributing guide](CONTRIBUTING.md).

## License

Stalker is available under the [MIT License](LICENSE). The bundled fonts keep [their own licenses](frontend/public/fonts/stalker). Platform names and logos belong to their owners, and Stalker is not affiliated with them.

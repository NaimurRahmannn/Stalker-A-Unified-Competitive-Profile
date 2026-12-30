# Architecture

[← Back to the README](../README.md)

Stalker is a Next.js frontend and a Django REST API with one database. Platform data is fetched when a user asks for a sync, checked, and stored. Pages read the stored copy.

```mermaid
flowchart LR
    Browser["Next.js app"] -->|JSON and JWT| API["Django REST API"]
    API --> DB[("PostgreSQL or SQLite")]
    API --> Files[("Public and private files")]
    API -->|user starts a sync| Providers["Codeforces, AtCoder,<br>LeetCode, CTFtime"]
    API -->|cached for 10 minutes| CLIST["CLIST calendar"]
    API -.->|off by default| Jobs["Celery and Redis<br>Kaggle pipeline"]
```

## Backend

Each area is a Django app under `backend/apps/`.

| App | Responsibility |
| --- | --- |
| `accounts` | Users, registration, sign-in, profile settings and account deletion |
| `connectors` | Linked accounts, provider clients, sync state and competitive programming statistics |
| `contests` | Self-reported contest results, certificates and proof rules |
| `dashboard` | The private summary, activity streak and contest calendar |
| `datathons` | Kaggle links, self-reported rankings and the optional collection pipeline |
| `hackathons` | Events, projects, submissions, achievements, Devpost import and duplicate review |
| `profiles` | Public profiles, public hackathon pages, follows and people search |

### How a sync works

```mermaid
sequenceDiagram
    participant U as User
    participant A as API
    participant P as Platform
    participant D as Database
    U->>A: POST /platform-accounts/{id}/sync/
    A->>A: Check owner and cooldown
    A->>P: Fetch results
    P-->>A: Response
    A->>A: Validate and normalise
    A->>D: Save in one transaction
    A-->>U: Updated account
```

Data is checked before the transaction opens, so a failed or malformed response doesn't replace good data. See [platform integrations](integrations.md) for the differences between providers.

### Main data

```mermaid
erDiagram
    USER ||--o{ PLATFORM_ACCOUNT : links
    USER ||--o{ CONTEST_ENTRY : records
    USER ||--o{ FOLLOW : makes
    USER ||--o{ HACKATHON_EVENT : owns
    USER ||--o{ HACKATHON_PROJECT : owns
    USER ||--o{ HACKATHON_PARTICIPATION : has
    PLATFORM_ACCOUNT ||--o| PLATFORM_STATS : "stores, per platform"
    PLATFORM_ACCOUNT ||--o{ RATING_EVENT : has
    PLATFORM_ACCOUNT ||--o{ STATS_SNAPSHOT : has
    HACKATHON_EVENT ||--o{ HACKATHON_PARTICIPATION : includes
    HACKATHON_EVENT ||--o{ HACKATHON_SUBMISSION : receives
    HACKATHON_PROJECT ||--o{ HACKATHON_SUBMISSION : enters
    HACKATHON_PARTICIPATION ||--o{ ACHIEVEMENT : earns
```

This is a simplified view. The `models.py` file in each app is the full reference.

## Frontend

| Folder in `frontend/src` | Contents |
| --- | --- |
| `app/` | App Router pages, grouped into sign-in, dashboard and public profile |
| `features/` | One folder per area, with its components, API calls and types |
| `components/` | Shared interface parts |
| `lib/` | The API client, token storage and helpers |
| `providers/`, `hooks/` | Signed-in user state and shared hooks |

All requests go through `lib/api.ts`. It adds the access token and, when a request returns 401, refreshes the token once and tries again. Tokens are kept in the browser's local storage; moving them to HTTP-only cookies is a known improvement.

## Design rules

- **Pages read stored data.** Dashboards and profiles don't call the competition platforms, so an outage there doesn't break them.
- **Unknown is not zero.** Incomplete history is marked incomplete instead of being shown as a low number.
- **Ratings are not merged.** Each platform keeps its own rating scale.
- **A valid handle is not an owned handle.** The two are stored separately.
- **Privacy is enforced by the API.** Owners only reach their own records, and public endpoints return a separate set of fields. A private profile or project returns 404, the same as one that doesn't exist.
- **The database backs up the rules.** Constraints prevent, for example, a public contest entry without proof, or following yourself.

## Several API servers

With Docker, nginx finds every running `api` container through Docker's DNS and sends each request to the least busy one. If a server can't be reached, the request goes to the next one, except for a change the first server had already received, because repeating it could save something twice. So a visitor who saves or signs in at the moment of a crash may have to try again.

The servers keep nothing important to themselves. They share PostgreSQL, the uploads, and a Redis cache that also counts the rate limits. Only one `worker` may run.

nginx notices a server that has crashed, but not one that accepts requests and never answers. nginx, PostgreSQL and Redis still run once each. Without Redis the site keeps working; without either of the others it doesn't.

CI repeatedly stops one of two servers while the site is in use (`.github/scripts/failover-test.sh`). The **Load test** workflow, started by hand on GitHub, compares one server with two.

## Passwords

Passwords are hashed with Argon2id, using the smallest settings OWASP recommends (`backend/config/hashers.py`). Django's own Argon2 settings use about 100 MB of memory for each sign-in, and its default PBKDF2 took about 2.5 seconds on a small server. Older PBKDF2 passwords still work and switch to Argon2id the next time their owner signs in, so keep both entries in `PASSWORD_HASHERS`.

## Certificates

Uploads are kept in local folders or in S3-compatible buckets. Certificates are stored apart from the public pictures, under random names, and only the API can read them. The type is detected from the content, not the file name. Images, including profile and cover pictures, are saved again, which removes details such as GPS location. PDFs are stored as uploaded, so their metadata remains.

Files are only returned by an endpoint that checks access. When an entry is deleted or its certificate replaced, the old file is removed.

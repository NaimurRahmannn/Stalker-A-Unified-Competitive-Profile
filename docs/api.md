# API reference

[← Back to the README](../README.md)

Paths are relative to `/api/v1`. Locally that is `http://localhost:8000/api/v1`. Every path ends with a slash.

## Authentication

Send the access token with each request:

```http
Authorization: Bearer <access token>
```

Registering or signing in returns an access and a refresh token. Exchange the refresh token at `/accounts/token/refresh/` when the access token expires. Changing the password invalidates earlier tokens.

## Rate limits

| Requests | Limit |
| --- | --- |
| Signing in | 10 a minute and 60 an hour, per address |
| Registering | 20 an hour, per address |
| Changing the email or password, or deleting the account | 10 a minute in total, per user |
| LeetCode query proxy | 30 a minute, per user |
| Everything else, signed in | 300 a minute, per user |
| Everything else, signed out | 120 a minute, per address |

Over a limit, the API returns `429` with a `Retry-After` header, `retry_after_seconds` and a message in `detail`. Platform syncs also have their own waiting times.

## Endpoints

In the tables below, **Public** endpoints work without a token. All others need one.

## Accounts

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/accounts/register/` | Create an account. **Public** |
| POST | `/accounts/login/` | Sign in with `username` and `password`. **Public** |
| POST | `/accounts/token/refresh/` | Get a new access token from `refresh`. **Public** |
| GET | `/accounts/me/` | Your account |
| DELETE | `/accounts/me/` | Delete your account. Needs `username` and `current_password` |
| PATCH | `/accounts/me/update/` | Update your profile, pictures or profile privacy |
| POST | `/accounts/me/email/` | Change your email. Needs `current_password` |
| POST | `/accounts/me/password/` | Change your password. Needs `current_password` |

## Dashboard

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/dashboard/me/` | Your summary, including the activity streak |
| GET | `/dashboard/events/` | Live and upcoming contests, 50 per page. Use `page` |

An [OpenAPI description](../postman/specs/dashboard-activity-streak.openapi.yaml) covers the activity streak.

## Platform accounts

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/platform-accounts/` | List your accounts, or link one with `platform` and `handle` |
| GET, PATCH, DELETE | `/platform-accounts/{id}/` | Read, change or remove an account |
| POST | `/platform-accounts/{id}/sync/` | Fetch new results |
| GET | `/platform-accounts/{id}/atcoder-submissions/` | Stored AtCoder submission data |
| POST | `/platform-accounts/{id}/sync-submissions/` | AtCoder submissions only. Kept for compatibility; prefer `sync` |

## Competitive programming

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/competitive-programming/overview/` | Totals and ratings across platforms |
| GET | `/competitive-programming/codeforces/` | Codeforces analytics |
| GET | `/competitive-programming/atcoder/` | AtCoder analytics |
| GET | `/competitive-programming/leetcode/` | LeetCode analytics |
| POST | `/connectors/leetcode/graphql/` | Cached LeetCode query proxy |

## Contest results

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/contests/` | List or add your results. Filter with `domain` |
| GET, PUT, PATCH, DELETE | `/contests/{id}/` | Manage one result |
| GET | `/contests/{id}/certificate/` | Open your own certificate |

`domain` is `competitive_programming`, `ctf` or `datathon`. Send a certificate as `multipart/form-data`. `rank` is required, and `null` means there was no official rank. Publishing without a certificate or `proof_url` returns 400.

## Hackathons

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/hackathons/overview/` | Your totals |
| POST | `/hackathons/entries/` | Add a complete entry in one request |
| All | `/hackathons/events/`, `/projects/`, `/participations/`, `/submissions/`, `/achievements/` | List and add records. Append `{id}/` to manage one |
| PATCH | `/hackathons/projects/{id}/visibility/` | Set `is_public` for a project |
| PATCH | `/hackathons/participations/{id}/visibility/` | Set `is_public` for a participation |
| POST | `/hackathons/devpost/imports/preview/` | Preview an import |
| GET, POST | `/hackathons/devpost/imports/` | List imports, or apply a previewed one |
| GET | `/hackathons/devpost/imports/{id}/` | One import |
| GET, POST | `/hackathons/duplicate-reviews/` | List possible duplicates, or save a decision |
| PATCH | `/hackathons/duplicate-reviews/{id}/` | Change a decision |

In the third row, every path sits under `/hackathons/`.

| List | Filters | `ordering` values |
| --- | --- | --- |
| Projects | `search`, `title`, `technology`, `source`, `visibility` | `newest`, `oldest`, `recently_updated`, `title_asc`, `title_desc` |
| Events | `name`, `status`, `year`, `event_format`, `source` | `newest`, `oldest`, `date_newest`, `date_oldest`, `name_asc` |

Lists accept `page` and `page_size`.

## Datathons

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/datathons/kaggle/overview/` | Your Kaggle rankings |
| PUT, DELETE | `/datathons/kaggle/manual/{track}/` | Save or remove a self-reported track |
| GET | `/datathons/kaggle/capabilities/` | Whether automatic collection is available |
| POST | `/datathons/kaggle/sync/` | Request a collection. Returns 503 by default |
| GET | `/datathons/kaggle/sync-status/` | State of the latest collection |

## Profiles and people

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/profile/{username}/` | Public profile. **Public** |
| GET | `/profile/{username}/hackathons/` | Published hackathon work. **Public** |
| GET | `/profile/{username}/hackathons/projects/{id}/` | One published project. **Public** |
| GET | `/profile/{username}/contests/{id}/certificate/` | Certificate of a published result. **Public** |
| GET | `/profile/{username}/followers/` | Followers, 20 per page. **Public** |
| GET | `/profile/{username}/following/` | People this user follows, 20 per page. **Public** |
| POST, DELETE | `/profile/{username}/follow/` | Follow or unfollow. Returns 204 |
| GET | `/people/?q=` | Search public profiles. `q` needs at least two characters |

Private profiles return 404 to everyone but their owner.

## Errors

| Status | Meaning |
| --- | --- |
| 400 | Invalid input. Field names map to a list of messages |
| 401 | The token is missing, expired or no longer valid |
| 403 | The record can't be changed, for example because it was imported |
| 404 | Not found, or not visible to you |
| 409 | The request conflicts with the current state |
| 429 | Wait before trying again. `retry_after_seconds` may say how long |
| 503 | The feature is off, or an outside service is unavailable |

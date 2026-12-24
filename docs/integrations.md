# Platform integrations

[← Back to the README](../README.md)

Codeforces, AtCoder, LeetCode and CTFtime sync when a user asks. All of them use `POST /api/v1/platform-accounts/{id}/sync/`. There is no scheduled refresh for these platforms.

| Platform | Source | Default wait between syncs |
| --- | --- | --- |
| Codeforces | Official public API | 1 minute |
| AtCoder | Rating history from AtCoder, submissions from AtCoder Problems | 1 hour and 5 minutes |
| LeetCode | LeetCode's GraphQL endpoint and the community Alfa LeetCode API | 24 hours |
| CTFtime | Official API | 1 hour |

LeetCode's endpoint, AtCoder's history page and the community services aren't formal public contracts, so they can change without notice.

## Sync responses

| Status | Meaning |
| --- | --- |
| 200 | The sync finished. AtCoder can report `partial`. |
| 400 | The handle is invalid, or the platform can't sync |
| 429 | Too soon, or the provider is limiting requests |
| 503 | Syncing is off, or the provider is unavailable |

## AtCoder

Ratings and submissions come from different services and are stored separately. If one fails, the other is still saved and the result is `partial`.

- Only Algorithm contests count towards the rating history.
- Each sync reads a limited number of submission pages, two by default, and continues from there next time.
- Until the history has caught up, solved and accepted totals are marked incomplete.
- Requests to AtCoder Problems are at least 1.1 seconds apart within one process. Several processes don't share this limit.

## LeetCode

The contest badge follows the **top percentage** and not the rating: Guardian for the top 5%, Knight for the top 25%.

## CTFtime

The account handle is the numeric team ID. A sync stores the team profile and its yearly rankings. These are team results, not personal ones.

## Kaggle

Rankings are entered by the user. The code also contains a Celery pipeline for collecting public rankings, but it is disabled and ships without a live provider. Until an authorised provider is added, a sync request returns 503 with `provider_disabled`.

## Devpost

Stalker never fetches Devpost pages. An import has two steps:

1. **Preview** checks the JSON and returns the planned changes with a signed token. It saves nothing.
2. **Import** checks the token, which lasts 15 minutes, and applies the changes in one transaction.

Start from [the template](../examples/devpost_import_v1.json).

## CLIST

The contest calendar reads CLIST with the server's own key. Successful pages are cached for 10 minutes and failures for one minute.

## Adding a platform

1. Create a package in `backend/apps/connectors/providers/` with a client for HTTP and a mapper for normalising the data.
2. For a simple platform, extend `BaseConnector` and register it in `CONNECTOR_REGISTRY` in `connectors/services/__init__.py`.
3. Validate the whole response before opening a transaction, and make repeated syncs safe.
4. Raise the shared exceptions from `connectors/base/exceptions.py` so that the API returns the right status.
5. Add tests with recorded or synthetic responses. Tests must not call the live service.
6. Decide which fields are public, and add them to the public serializer on purpose.

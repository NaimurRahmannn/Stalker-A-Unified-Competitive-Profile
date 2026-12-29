# Contributing to Stalker

Thanks for helping. This guide covers the basics; [the setup guide](docs/setup.md) explains how to run the project.

## Report a problem

[Open an issue](https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile/issues) with what you did, what you expected and what happened. Remove tokens, email addresses and other personal details from logs and screenshots.

If you think you've found a security problem, don't post the details in a public issue. Open one that only asks the maintainer for a private way to share them.

## Send a change

1. For a larger change, open an issue first so we can agree on the approach.
2. Fork the repository and create a branch.
3. Keep each commit small and testable on its own.
4. Run the checks below.
5. Open a pull request that explains what changed and why. Add a screenshot for visual changes.

Commit messages follow this pattern:

```text
feat(contests): record contests with certificate or link proof
fix(follow): keep follow lists newest first when timestamps match
```

## Run the checks

From `backend/`:

```powershell
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py test
```

From `frontend/`:

```powershell
npm run test:hackathons
npm run lint
npx tsc --noEmit
npm run build
```

Despite its name, `test:hackathons` runs every frontend test. The backend tests use the configured database, and tests that need PostgreSQL or Redis are skipped when those aren't available.

### On GitHub

[The CI workflow](.github/workflows/ci.yml) runs these checks on every pull request and every push to `main`. It has PostgreSQL and Redis, so it also runs the tests that are skipped without them. A separate job builds the Docker images, starts the whole project and uses it with [a smoke test](.github/scripts/docker-smoke-test.sh). Lint warnings fail the run. To see why a run failed, open it in the [Actions tab](https://github.com/NaimurRahmannn/Stalker-A-Unified-Competitive-Profile/actions) and choose the step marked with a red cross.

## Code guidelines

**Backend**

- Keep views thin. Put provider requests in clients and normalisation in mappers.
- Validate outside data before opening a transaction.
- Add a migration for every model change, and don't rewrite old ones.
- Never call a live platform in a test.

**Frontend**

- This project uses Next.js 16. Read the matching guide in `node_modules/next/dist/docs/` before using a Next.js feature, because older examples may not apply.
- Keep API calls in each feature's `api.ts` and match their types to the backend.
- Show loading, empty, incomplete and error states.
- Make sure everything works with a keyboard and on a small phone.

**Everywhere**

- Never commit `.env` files, keys, databases or uploaded files.
- Check what a public endpoint returns whenever you add a field.
- Update the documentation when behaviour changes.

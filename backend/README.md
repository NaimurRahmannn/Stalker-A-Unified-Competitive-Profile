# Stalker backend

The Django REST API behind [Stalker](../README.md).

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements/dev.txt
python manage.py migrate
python manage.py runserver
```

The API runs at `http://localhost:8000/api/v1/`. Run the tests with `python manage.py test`.

| Folder | Contents |
| --- | --- |
| `apps/` | One Django app per area |
| `config/` | Settings, URLs and Celery |
| `requirements/` | `base.txt` for running, `dev.txt` for development |

| Topic | Guide |
| --- | --- |
| Environment variables, PostgreSQL and Celery | [Setup](../docs/setup.md) |
| Apps, data and the sync flow | [Architecture](../docs/architecture.md) |
| How each platform syncs | [Integrations](../docs/integrations.md) |
| Endpoints | [API reference](../docs/api.md) |

## Kaggle pipeline commands

The pipeline is disabled by default. Two commands help when working on it:

- `python manage.py kaggle_queue_health` shows run counts, due work and expired leases.
- `python manage.py kaggle_benchmark --profiles 1000 --mode scheduler` measures scheduling with synthetic records and rolls its changes back. Use `--mode queue` or `--mode collection --worker-sample 5` for the other stages. It doesn't measure real Redis or Celery throughput.

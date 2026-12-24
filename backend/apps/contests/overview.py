from django.db.models import Count, Min

from apps.contests.models import ContestEntry


def build_contest_overview(user) -> dict:
    """Count the user's own entries, private ones included, for each area."""
    overview = {domain: {"count": 0, "best_rank": None} for domain in ContestEntry.Domain.values}
    rows = ContestEntry.objects.filter(user=user).order_by().values("domain").annotate(
        count=Count("pk"), best_rank=Min("rank"),
    )
    for row in rows:
        overview[row["domain"]] = {"count": row["count"], "best_rank": row["best_rank"]}
    return overview

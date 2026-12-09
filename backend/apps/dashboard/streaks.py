from collections import Counter
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta
from typing import Iterable

from django.db.models import Count, QuerySet
from django.db.models.functions import TruncDate
from django.utils import timezone

from apps.connectors.models import AtCoderSubmission, LeetCodeAcceptedSubmission, PlatformAccount


CALENDAR_WEEKS = 12
ONE_DAY = timedelta(days=1)


@dataclass
class SubmissionHistory:
    platform: str
    counts: dict[date, int] = field(default_factory=dict)
    complete: bool = False
    covered_from: date | None = None
    covered_through: date | None = None

    def covers(self, day: date) -> bool:
        return self.covered_through is not None and day <= self.covered_through and (
            self.complete or (self.covered_from is not None and self.covered_from <= day)
        )


def _utc_day(value: datetime | None) -> date | None:
    if value is None:
        return None
    return value.astimezone(UTC).date()


def _parse_day(value: str | None) -> date | None:
    if not isinstance(value, str):
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def _legacy_codeforces_counts(recent_activity: list) -> dict[date, int]:
    """Keep observations from old syncs without treating the truncated list as history."""
    counts: Counter[date] = Counter()
    seen = set()
    for submission in recent_activity:
        if not isinstance(submission, dict) or submission.get("verdict") != "OK":
            continue
        timestamp = submission.get("submitted_at")
        if not isinstance(timestamp, str):
            continue
        try:
            submitted_at = datetime.fromisoformat(timestamp)
        except ValueError:
            continue
        submission_id = submission.get("submission_id")
        if type(submission_id) is int:
            if submission_id in seen:
                continue
            seen.add(submission_id)
        if submitted_at.tzinfo is None:
            submitted_at = submitted_at.replace(tzinfo=UTC)
        counts[submitted_at.astimezone(UTC).date()] += 1
    return dict(counts)


def _codeforces_history(account: PlatformAccount) -> SubmissionHistory:
    stats = getattr(account, "codeforces_stats", None)
    if stats is None:
        return SubmissionHistory(account.platform)

    activity = stats.accepted_daily_activity
    if not isinstance(activity, dict):
        recent_activity = stats.recent_activity
        counts = _legacy_codeforces_counts(recent_activity) if isinstance(recent_activity, list) else {}
        return SubmissionHistory(account.platform, counts)

    stored_counts = activity.get("counts")
    counts = {}
    if isinstance(stored_counts, dict):
        for key, value in stored_counts.items():
            day = _parse_day(key)
            if day is not None and type(value) is int and value > 0:
                counts[day] = value
    return SubmissionHistory(
        platform=account.platform,
        counts=counts,
        complete=activity.get("complete") is True,
        covered_from=_parse_day(activity.get("covered_from")),
        covered_through=_utc_day(account.last_synced_at or stats.updated_at),
    )


def _daily_submission_counts(submissions: QuerySet) -> dict[date, int]:
    daily_submissions = (
        submissions
        .annotate(day=TruncDate("submitted_at", tzinfo=UTC))
        .values("day")
        .annotate(count=Count("pk"))
        .order_by("day")
    )
    return {row["day"]: row["count"] for row in daily_submissions}


def _atcoder_history(account: PlatformAccount) -> SubmissionHistory:
    stats = getattr(account, "atcoder_stats", None)
    submissions = AtCoderSubmission.objects.filter(platform_account=account, verdict="AC")
    synced_at = stats.submission_data_updated_at if stats is not None else None
    return SubmissionHistory(
        platform=account.platform,
        counts=_daily_submission_counts(submissions),
        complete=bool(stats and stats.submission_backfill_complete),
        covered_through=_utc_day(synced_at),
    )


def _leetcode_history(account: PlatformAccount) -> SubmissionHistory:
    stats = getattr(account, "leetcode_stats", None)
    if stats is None:
        return SubmissionHistory(account.platform)
    submissions = LeetCodeAcceptedSubmission.objects.filter(stats=stats)
    return SubmissionHistory(account.platform, _daily_submission_counts(submissions))


def _current_streak(active_days: set[date], today: date, histories: list[SubmissionHistory]) -> int | None:
    yesterday = today - ONE_DAY
    latest = today if today in active_days else yesterday
    if latest not in active_days:
        return 0 if histories and all(history.covers(today) and history.covers(yesterday) for history in histories) else None

    streak = 0
    while latest in active_days:
        streak += 1
        latest -= ONE_DAY
    return streak


def _longest_streak(active_days: set[date]) -> int:
    best = running = 0
    previous = None
    for day in sorted(active_days):
        running = running + 1 if previous is not None and day - previous == ONE_DAY else 1
        best = max(best, running)
        previous = day
    return best


def build_activity_streak(platforms: Iterable[PlatformAccount]) -> dict:
    """Build the private dashboard's UTC calendar from cached accepted submissions."""
    today = timezone.now().astimezone(UTC).date()
    builders = {
        PlatformAccount.Platform.CODEFORCES: _codeforces_history,
        PlatformAccount.Platform.ATCODER: _atcoder_history,
        PlatformAccount.Platform.LEETCODE: _leetcode_history,
    }
    histories = [builders[account.platform](account) for account in platforms if account.platform in builders]
    sources = [history.platform for history in histories if history.counts or history.covered_through is not None]
    counts: Counter[date] = Counter()
    for history in histories:
        counts.update({day: count for day, count in history.counts.items() if day <= today})

    complete = bool(histories) and all(history.complete and history.covers(today) for history in histories)
    active_days = set(counts)
    calendar_start = today - timedelta(days=today.weekday(), weeks=CALENDAR_WEEKS - 1)
    days = []
    for offset in range(CALENDAR_WEEKS * 7):
        day = calendar_start + timedelta(days=offset)
        count = counts.get(day)
        if count is None and day <= today and histories and all(history.covers(day) for history in histories):
            count = 0
        days.append({"date": day.isoformat(), "count": count})

    return {
        "timezone": "UTC",
        "as_of": today.isoformat(),
        "status": "ready" if complete else "partial" if sources else "unavailable",
        "sources": sources,
        "days": days,
        "current_streak": _current_streak(active_days, today, histories),
        "longest_streak": _longest_streak(active_days) if active_days or complete else None,
    }

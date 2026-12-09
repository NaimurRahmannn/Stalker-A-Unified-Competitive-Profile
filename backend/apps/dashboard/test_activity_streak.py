from datetime import UTC, date, datetime, timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.connectors.models import (
    AtCoderStats,
    AtCoderSubmission,
    CodeforcesStats,
    LeetCodeAcceptedSubmission,
    LeetCodeStats,
    PlatformAccount,
)


class DashboardActivityStreakTests(APITestCase):
    url = "/api/v1/dashboard/me/"
    now = datetime(2026, 12, 10, 18, tzinfo=UTC)

    @classmethod
    def setUpTestData(cls):
        user_model = get_user_model()
        cls.user = user_model.objects.create_user(
            username="streak-owner", email="streak-owner@example.com"
        )
        cls.other_user = user_model.objects.create_user(
            username="other-solver", email="other-solver@example.com"
        )

    def codeforces(self, user, synced_at, *, daily_activity=None, recent=None):
        account = PlatformAccount.objects.create(
            user=user,
            platform=PlatformAccount.Platform.CODEFORCES,
            handle=user.username,
            last_synced_at=synced_at,
        )
        CodeforcesStats.objects.create(
            platform_account=account,
            handle=account.handle,
            accepted_daily_activity=daily_activity,
            recent_activity=recent or [],
        )

    def atcoder(self, user, *, backfill_complete, synced_at):
        account = PlatformAccount.objects.create(
            user=user,
            platform=PlatformAccount.Platform.ATCODER,
            handle=user.username,
            last_synced_at=synced_at,
        )
        AtCoderStats.objects.create(
            platform_account=account,
            submission_backfill_complete=backfill_complete,
            submission_data_updated_at=synced_at,
        )
        return account

    def submit(self, account, submission_id, timestamp, *, verdict="AC"):
        submitted_at = datetime.fromisoformat(timestamp)
        AtCoderSubmission.objects.create(
            platform_account=account,
            external_submission_id=submission_id,
            external_contest_id="abc123",
            external_problem_id=f"abc123_{submission_id}",
            verdict=verdict,
            submitted_at=submitted_at,
            provider_epoch_second=int(submitted_at.timestamp()),
        )

    def dashboard_streak(self):
        self.client.force_authenticate(self.user)
        with (
            patch("apps.dashboard.streaks.timezone.now", return_value=self.now),
            patch(
                "requests.sessions.Session.request",
                side_effect=AssertionError("Dashboard streak must use stored activity"),
            ) as outbound_request,
        ):
            response = self.client.get(self.url)
        outbound_request.assert_not_called()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data["activity_streak"]

    def test_complete_sources_combine_accepted_submissions_by_utc_day(self):
        self.codeforces(
            self.user,
            self.now,
            daily_activity={
                "complete": True,
                "covered_from": None,
                "counts": {
                    "2026-09-01": 1,
                    "2026-09-02": 1,
                    "2026-09-03": 1,
                    "2026-09-04": 1,
                    "2026-12-09": 2,
                },
            },
        )
        account = self.atcoder(self.user, backfill_complete=True, synced_at=self.now)
        self.submit(account, 1, "2026-12-10T00:15:00+06:00")
        self.submit(account, 2, "2026-12-10T01:15:00+00:00")
        self.submit(account, 3, "2026-12-08T18:00:00+00:00", verdict="WA")

        other_account = self.atcoder(
            self.other_user, backfill_complete=True, synced_at=self.now
        )
        self.submit(other_account, 1, "2026-12-08T00:00:00+00:00")
        self.submit(other_account, 2, "2026-12-10T14:00:00+00:00")
        streak = self.dashboard_streak()
        self.assertEqual(streak["timezone"], "UTC")
        self.assertEqual(streak["as_of"], "2026-12-10")
        self.assertEqual(streak["status"], "ready")
        self.assertCountEqual(streak["sources"], ["codeforces", "atcoder"])
        self.assertEqual(streak["current_streak"], 2)
        self.assertEqual(streak["longest_streak"], 4)
        dates = [
            (date(2026, 9, 21) + timedelta(days=offset)).isoformat()
            for offset in range(84)
        ]
        self.assertEqual([day["date"] for day in streak["days"]], dates)
        counts = {day["date"]: day["count"] for day in streak["days"]}
        self.assertEqual(counts["2026-12-08"], 0)
        self.assertEqual(counts["2026-12-09"], 3)
        self.assertEqual(counts["2026-12-10"], 1)
        self.assertTrue(all(counts[day] is None for day in dates[-3:]))

    def test_recent_leetcode_activity_counts_toward_the_same_streak(self):
        self.codeforces(
            self.user,
            self.now,
            daily_activity={
                "complete": True,
                "covered_from": None,
                "counts": {"2026-12-09": 1},
            },
        )
        stats_by_user = {}
        for user in (self.user, self.other_user):
            account = PlatformAccount.objects.create(
                user=user, platform=PlatformAccount.Platform.LEETCODE, handle=user.username
            )
            stats_by_user[user.pk] = LeetCodeStats.objects.create(platform_account=account)

        initial = self.dashboard_streak()
        self.assertEqual(initial["status"], "partial")
        self.assertEqual(initial["sources"], ["codeforces"])

        for slug, value, user in (
            ("two-sum", "2026-12-10T00:30:00+06:00", self.user),
            ("add-two-numbers", "2026-12-10T12:30:00+00:00", self.user),
            ("longest-substring", "2026-12-10T13:00:00+00:00", self.other_user),
        ):
            LeetCodeAcceptedSubmission.objects.create(
                stats=stats_by_user[user.pk],
                problem_slug=slug,
                submitted_at=datetime.fromisoformat(value),
            )

        streak = self.dashboard_streak()
        self.assertEqual(streak["status"], "partial")
        self.assertCountEqual(streak["sources"], ["codeforces", "leetcode"])
        self.assertEqual(streak["current_streak"], 2)
        self.assertEqual(streak["longest_streak"], 2)
        counts = {day["date"]: day["count"] for day in streak["days"]}
        self.assertIsNone(counts["2026-12-08"])
        self.assertEqual(counts["2026-12-09"], 2)
        self.assertEqual(counts["2026-12-10"], 1)

    def test_legacy_codeforces_matches_observed_days_without_inventing_zeros(self):
        yesterday = self.now - timedelta(days=1)
        self.codeforces(
            self.user,
            yesterday,
            recent=[
                {
                    "submission_id": 1,
                    "verdict": "OK",
                    "submitted_at": "2026-12-09T10:10:00Z",
                },
                {
                    "submission_id": 2,
                    "verdict": "OK",
                    "submitted_at": "2026-12-08T10:10:00Z",
                },
                {
                    "submission_id": 3,
                    "verdict": "WRONG_ANSWER",
                    "submitted_at": "2026-12-07T10:10:00Z",
                },
            ],
        )

        streak = self.dashboard_streak()
        self.assertEqual(streak["status"], "partial")
        self.assertEqual(streak["sources"], ["codeforces"])
        self.assertEqual(streak["current_streak"], 2)
        self.assertEqual(streak["longest_streak"], 2)
        counts = {day["date"]: day["count"] for day in streak["days"]}
        self.assertIsNone(counts["2026-12-07"])
        self.assertEqual(counts["2026-12-08"], 1)
        self.assertEqual(counts["2026-12-09"], 1)
        self.assertIsNone(counts["2026-12-10"])

    def test_capped_and_stale_history_only_reports_zero_within_coverage(self):
        self.codeforces(
            self.user,
            self.now - timedelta(days=2),
            daily_activity={
                "complete": False,
                "covered_from": "2026-12-06",
                "counts": {"2026-12-05": 1, "2026-12-06": 1, "2026-12-08": 1},
            },
        )

        streak = self.dashboard_streak()
        self.assertEqual(streak["status"], "partial")
        self.assertIsNone(streak["current_streak"])
        self.assertEqual(streak["longest_streak"], 2)
        counts = {day["date"]: day["count"] for day in streak["days"]}
        self.assertIsNone(counts["2026-12-04"])
        self.assertEqual(counts["2026-12-05"], 1)
        self.assertEqual(counts["2026-12-07"], 0)
        self.assertIsNone(counts["2026-12-09"])
        self.assertIsNone(counts["2026-12-10"])

    def test_incomplete_atcoder_preserves_positive_counts_from_both_sources(self):
        self.codeforces(
            self.user,
            self.now,
            daily_activity={
                "complete": True,
                "covered_from": None,
                "counts": {"2026-12-10": 1},
            },
        )
        account = self.atcoder(self.user, backfill_complete=False, synced_at=self.now)
        self.submit(account, 1, "2026-12-08T10:10:00Z")

        streak = self.dashboard_streak()
        self.assertEqual(streak["status"], "partial")
        self.assertCountEqual(streak["sources"], ["codeforces", "atcoder"])
        self.assertEqual(streak["current_streak"], 1)
        self.assertEqual(streak["longest_streak"], 1)
        counts = {day["date"]: day["count"] for day in streak["days"]}
        self.assertEqual(counts["2026-12-08"], 1)
        self.assertIsNone(counts["2026-12-09"])
        self.assertEqual(counts["2026-12-10"], 1)

    def test_unavailable_activity_is_distinct_from_a_synced_empty_history(self):
        initial = self.dashboard_streak()
        self.assertEqual(initial["status"], "unavailable")
        self.assertEqual(initial["sources"], [])
        self.assertIsNone(initial["current_streak"])
        self.assertIsNone(initial["longest_streak"])
        self.assertTrue(all(day["count"] is None for day in initial["days"]))

        self.codeforces(
            self.user,
            self.now,
            daily_activity={"complete": True, "covered_from": None, "counts": {}},
        )
        synced = self.dashboard_streak()
        self.assertEqual(synced["status"], "ready")
        self.assertEqual(synced["sources"], ["codeforces"])
        self.assertEqual(synced["current_streak"], 0)
        self.assertEqual(synced["longest_streak"], 0)
        for day in synced["days"]:
            self.assertEqual(day["count"], 0 if day["date"] <= synced["as_of"] else None)

    def test_activity_streak_is_only_available_to_authenticated_user(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertNotIn("activity_streak", response.data)

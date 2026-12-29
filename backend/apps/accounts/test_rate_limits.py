from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.urls import reverse
from rest_framework.settings import api_settings
from rest_framework.test import APITestCase
from rest_framework.throttling import SimpleRateThrottle


class RateLimitTests(APITestCase):
    """The other tests run without limits, so each test here sets its own."""

    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = get_user_model().objects.create_user(
            username="limited", email="limited@example.com", password="StrongPassword123!",
        )

    def limit(self, **rates):
        patcher = patch.dict(SimpleRateThrottle.THROTTLE_RATES, rates)
        patcher.start()
        self.addCleanup(patcher.stop)

    def login(self, password="wrong", **headers):
        return self.client.post(
            reverse("accounts-login"), {"username": "limited", "password": password}, **headers,
        )

    def test_sign_in_is_limited_per_minute_and_explains_the_wait(self):
        self.limit(login="2/min")
        self.assertEqual([self.login().status_code for _ in range(2)], [401, 401])
        response = self.login("StrongPassword123!")
        self.assertEqual(response.status_code, 429)
        self.assertRegex(response.data["detail"], r"^Too many requests\. Try again in \d+ seconds\.$")
        self.assertLessEqual(response.data["retry_after_seconds"], 60)
        self.assertIn("Retry-After", response)

    def test_sign_in_is_limited_per_hour(self):
        self.limit(login_hour="2/hour")
        self.assertEqual([self.login().status_code for _ in range(3)], [401, 401, 429])
        self.assertRegex(self.login().data["detail"], r"Try again in \d+ minutes\.$")

    def test_a_made_up_address_does_not_avoid_the_limit(self):
        self.limit(login="1/min")
        for proxies, real in ((0, ""), (1, ", 198.51.100.7")):
            cache.clear()
            with patch.object(api_settings, "NUM_PROXIES", proxies, create=True):
                codes = [self.login(HTTP_X_FORWARDED_FOR=f"203.0.113.{n}{real}").status_code for n in range(2)]
            self.assertEqual(codes, [401, 429])

    def test_people_behind_a_proxy_have_separate_limits(self):
        self.limit(login="1/min")
        with patch.object(api_settings, "NUM_PROXIES", 1, create=True):
            codes = [self.login(HTTP_X_FORWARDED_FOR=f"198.51.100.{n}").status_code for n in (7, 8, 7)]
        self.assertEqual(codes, [401, 401, 429])

    def test_registration_is_limited(self):
        self.limit(register="1/hour")
        codes = [self.client.post(reverse("accounts-register"), {}).status_code for _ in range(2)]
        self.assertEqual(codes, [400, 429])

    def test_password_checks_share_a_limit_without_blocking_the_account(self):
        self.limit(password_check="2/min")
        self.client.force_authenticate(self.user)
        me = reverse("accounts-me")
        self.assertEqual(self.client.post(reverse("accounts-password"), {"current_password": "x"}).status_code, 400)
        self.assertEqual(self.client.post(reverse("accounts-email"), {"current_password": "x"}).status_code, 400)
        self.assertEqual(self.client.delete(me, {"current_password": "x"}).status_code, 429)
        self.assertEqual(self.client.get(me).status_code, 200)

    def test_each_signed_in_user_has_their_own_limit(self):
        self.limit(user="1/min")
        other = get_user_model().objects.create_user(username="other", email="other@example.com")
        codes = []
        for user in (self.user, self.user, other):
            self.client.force_authenticate(user)
            codes.append(self.client.get(reverse("accounts-me")).status_code)
        self.assertEqual(codes, [200, 429, 200])

    def test_public_pages_are_limited_for_visitors(self):
        self.limit(anon="1/min")
        url = "/api/v1/profile/limited/followers/"
        self.assertEqual([self.client.get(url).status_code for _ in range(2)], [200, 429])

    @patch("apps.connectors.leetcode_proxy.LeetCodeGraphQLProxy._fetch_upstream", return_value={"data": {}})
    def test_leetcode_proxy_is_limited(self, fetch):
        self.limit(leetcode_proxy="1/min")
        self.client.force_authenticate(self.user)
        url = reverse("leetcode-graphql-proxy")
        self.assertEqual([self.client.post(url, {"query": "q"}).status_code for _ in range(2)], [200, 429])
        fetch.assert_called_once()

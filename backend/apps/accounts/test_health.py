from django.test import SimpleTestCase


class HealthTests(SimpleTestCase):
    """SimpleTestCase fails on any database query."""

    def test_health_answers_without_the_database(self):
        response = self.client.get("/health/")
        self.assertEqual((response.status_code, response.content), (200, b"ok"))
        self.assertEqual(response["Cache-Control"], "no-store")
        # Many uptime monitors ask only for the headers.
        self.assertEqual(self.client.head("/health/").status_code, 200)

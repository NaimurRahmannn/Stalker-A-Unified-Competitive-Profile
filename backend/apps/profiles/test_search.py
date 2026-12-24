from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.profiles.models import Follow

URL = "/api/v1/people/"


class PeopleSearchTests(APITestCase):
    def setUp(self):
        self.viewer = self.person("viewer", full_name="Sam Viewer")
        self.client.force_authenticate(self.viewer)

    def person(self, username, **fields):
        return User.objects.create(username=username, email=f"{username}@mail.example", **fields)

    def search(self, query):
        response = self.client.get(URL, {"q": query})
        self.assertEqual(response.status_code, 200)
        return [row["username"] for row in response.data["results"]]

    def test_needs_sign_in(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(URL, {"q": "sam"}).status_code, 401)

    def test_matches_username_name_and_institution_with_closest_first(self):
        self.person("zoe", full_name="Zoe Ali", institution="Samford University")
        self.person("flotsam")
        self.person("zed", full_name="Samira Khan")
        self.person("sam")
        self.person("unrelated")
        self.assertEqual(self.search("SAM"), ["sam", "zed", "flotsam", "zoe"])
        self.assertEqual(self.search(" @sam "), ["sam", "zed", "flotsam", "zoe"])
        self.assertEqual(self.search("ali samford"), ["zoe"])

    def test_hides_private_inactive_and_own_profiles(self):
        self.person("sam_private", profile_public=False)
        self.person("sam_inactive", is_active=False)
        self.assertEqual(self.search("sam"), [])

    def test_never_matches_or_returns_email(self):
        self.person("ben")
        self.assertEqual(self.search("mail.example"), [])
        row = self.client.get(URL, {"q": "ben"}).data["results"][0]
        self.assertEqual(set(row), {"id", "username", "full_name", "avatar", "is_following", "institution"})

    def test_short_and_special_queries(self):
        self.person("ben", full_name="100% Ben")
        for query in ("", " ", "b", "@b", "%%", "__", "\x00\x00"):
            self.assertEqual(self.search(query), [], repr(query))
        self.assertEqual(self.search("0%"), ["ben"])
        self.assertEqual(self.search("be\x00n"), ["ben"])

    def test_marks_followed_people_and_pages(self):
        people = [self.person(f"coder{number:02}") for number in range(22)]
        Follow.objects.create(follower=self.viewer, following=people[1])
        Follow.objects.create(follower=people[2], following=people[0])
        first = self.client.get(URL, {"q": "coder"}).data
        second = self.client.get(URL, {"q": "coder", "page": 2}).data
        self.assertEqual((first["count"], len(first["results"]), len(second["results"])), (22, 20, 2))
        self.assertEqual([row["username"] for row in first["results"] if row["is_following"]], ["coder01"])

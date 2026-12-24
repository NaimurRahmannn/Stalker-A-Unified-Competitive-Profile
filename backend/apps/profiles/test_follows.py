from django.db import IntegrityError, transaction
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.profiles.models import Follow


class FollowTests(APITestCase):
    def setUp(self):
        self.ann, self.ben, self.cat = (
            User.objects.create(username=name, email=f"{name}@example.com") for name in ("ann", "ben", "cat")
        )
        self.client.force_authenticate(self.ann)

    def url(self, username, action=""):
        return f"/api/v1/profile/{username}/{action}"

    def summary(self, username):
        return self.client.get(self.url(username)).data["follow"]

    def names(self, username, action):
        return [row["username"] for row in self.client.get(self.url(username, action)).data["results"]]

    def test_follow_and_unfollow_are_repeatable(self):
        for _ in range(2):
            self.assertEqual(self.client.post(self.url("ben", "follow/")).status_code, 204)
        self.assertEqual(Follow.objects.count(), 1)
        self.assertEqual(self.summary("ben"), {"followers": 1, "following": 0, "is_following": True})
        self.assertEqual(self.summary("ann"), {"followers": 0, "following": 1, "is_following": False})
        for _ in range(2):
            self.assertEqual(self.client.delete(self.url("ben", "follow/")).status_code, 204)
        self.assertEqual(self.summary("ben"), {"followers": 0, "following": 0, "is_following": False})

    def test_following_needs_sign_in_and_another_user(self):
        self.assertEqual(self.client.post(self.url("ann", "follow/")).status_code, 400)
        self.assertEqual(self.client.post(self.url("nobody", "follow/")).status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post(self.url("ben", "follow/")).status_code, 401)
        self.assertEqual(self.client.delete(self.url("ben", "follow/")).status_code, 401)
        self.assertFalse(Follow.objects.exists())

    def test_database_rejects_following_yourself(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Follow.objects.create(follower=self.ann, following=self.ann)

    def test_lists_are_newest_first_and_mark_who_the_viewer_follows(self):
        for follower, following in ((self.ben, self.cat), (self.ann, self.cat), (self.cat, self.ben), (self.ann, self.ben)):
            Follow.objects.create(follower=follower, following=following)
        self.assertEqual(self.names("cat", "followers/"), ["ann", "ben"])
        self.assertEqual(self.names("ann", "following/"), ["ben", "cat"])
        rows = self.client.get(self.url("cat", "followers/")).data["results"]
        self.assertEqual([row["is_following"] for row in rows], [False, True])
        self.assertEqual(set(rows[0]), {"id", "username", "full_name", "avatar", "is_following"})
        self.client.force_authenticate(None)
        response = self.client.get(self.url("cat", "followers/"))
        self.assertEqual([row["is_following"] for row in response.data["results"]], [False, False])

    def test_private_profiles_stay_hidden(self):
        Follow.objects.create(follower=self.ben, following=self.cat)
        Follow.objects.create(follower=self.ann, following=self.ben)
        User.objects.filter(pk=self.ben.pk).update(profile_public=False)
        self.assertEqual(self.names("cat", "followers/"), [])
        self.assertEqual(self.summary("cat")["followers"], 0)
        self.assertEqual(self.names("ann", "following/"), [])
        self.assertEqual(self.client.get(self.url("ben", "followers/")).status_code, 404)
        self.assertEqual(self.client.post(self.url("ben", "follow/")).status_code, 404)
        # Unfollowing still works, and answers the same as for a name nobody has.
        self.assertEqual(self.client.delete(self.url("ben", "follow/")).status_code, 204)
        self.assertEqual(self.client.delete(self.url("nobody", "follow/")).status_code, 204)
        self.assertFalse(Follow.objects.filter(follower=self.ann).exists())

    def test_lists_are_paged(self):
        users = User.objects.bulk_create([User(username=f"u{n}", email=f"u{n}@example.com") for n in range(25)])
        Follow.objects.bulk_create([Follow(follower=user, following=self.ben) for user in users])
        first = self.client.get(self.url("ben", "followers/")).data
        second = self.client.get(self.url("ben", "followers/") + "?page=2").data
        self.assertEqual((first["count"], len(first["results"]), len(second["results"])), (25, 20, 5))
        self.assertEqual(len({row["id"] for row in first["results"] + second["results"]}), 25)

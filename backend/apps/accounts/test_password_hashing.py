from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.urls import reverse
from rest_framework.test import APITestCase

ARGON2 = "argon2$argon2id$v=19$m=19456,t=2,p=1$"


class PasswordHashingTests(APITestCase):
    def sign_in(self, password):
        return self.client.post(reverse("accounts-login"), {"username": "owner", "password": password}).status_code

    def test_new_passwords_use_argon2(self):
        user = get_user_model().objects.create_user("owner", "owner@example.com", "forest-otter!301")
        self.assertTrue(user.password.startswith(ARGON2), user.password[:40])
        self.assertEqual(self.sign_in("forest-otter!301"), 200)
        self.assertEqual(self.sign_in("wrong"), 401)

    def test_older_passwords_still_work_and_switch_at_sign_in(self):
        old = make_password("forest-otter!301", hasher="pbkdf2_sha256")
        user = get_user_model().objects.create(username="owner", email="owner@example.com", password=old)
        self.assertEqual(self.sign_in("wrong"), 401)
        user.refresh_from_db()
        self.assertEqual(user.password, old)
        self.assertEqual(self.sign_in("forest-otter!301"), 200)
        user.refresh_from_db()
        self.assertTrue(user.password.startswith(ARGON2), user.password[:40])
        self.assertEqual(self.sign_in("forest-otter!301"), 200)

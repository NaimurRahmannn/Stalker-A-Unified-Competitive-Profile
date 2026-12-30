from django.contrib.auth.hashers import Argon2PasswordHasher


class SmallServerArgon2PasswordHasher(Argon2PasswordHasher):
    """Argon2id with OWASP's minimum settings. Django's default needs 100 MB for every sign-in."""

    time_cost = 2
    memory_cost = 19 * 1024  # KiB
    parallelism = 1

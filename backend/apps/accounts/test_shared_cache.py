from unittest.mock import patch

from django.core.cache.backends.redis import RedisCache
from django.test import SimpleTestCase
from redis.exceptions import ConnectionError as RedisConnectionError

from config.shared_cache import SharedCache


class SharedCacheTests(SimpleTestCase):
    def setUp(self):
        self.saved = {}
        self.down = False
        self.calls = 0

        def get(cache, key, default=None, version=None):
            self.use()
            return self.saved.get(key, default)

        def store(cache, key, value, timeout=None, version=None):
            self.use()
            self.saved[key] = value

        self.now = 1000.0
        for patcher in (
            patch.object(RedisCache, "get", get), patch.object(RedisCache, "set", store),
            patch.object(SharedCache, "_retry_at", 0.0),
            patch("config.shared_cache.time.monotonic", lambda: self.now),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.first, self.second = SharedCache("redis://unused", {}), SharedCache("redis://unused", {})
        self.addCleanup(self.first._local.clear)

    def use(self):
        self.calls += 1
        if self.down:
            raise RedisConnectionError("down")

    def test_values_are_shared(self):
        self.first.set("count", 3)
        self.assertEqual(self.second.get("count"), 3)

    def test_memory_is_used_while_redis_is_down(self):
        self.down = True
        with self.assertLogs("config.shared_cache", "ERROR") as logs:
            self.first.set("count", 1)
            # Another thread's cache object sees the same stand-in and doesn't ask Redis again.
            self.assertEqual(self.second.get("count"), 1)
            self.assertEqual(self.second.get("other", "default"), "default")
        self.assertEqual((self.calls, len(logs.records)), (1, 1))

        self.down = False
        self.now += 11
        self.assertIsNone(self.first.get("count"))
        self.first.set("count", 2)
        self.assertEqual(self.saved["count"], 2)

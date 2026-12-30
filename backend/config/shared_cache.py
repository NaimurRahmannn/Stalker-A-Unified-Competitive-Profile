"""A cache several servers can share, which keeps the site working while Redis is down."""

import logging
import time

from django.core.cache.backends.base import DEFAULT_TIMEOUT
from django.core.cache.backends.locmem import LocMemCache
from django.core.cache.backends.redis import RedisCache
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)
RETRY_AFTER_SECONDS = 10


class SharedCache(RedisCache):
    """Redis, with this server's own memory as a stand-in.

    While Redis is down each server counts rate limits on its own, so they are
    looser but never off. Only `get` and `set` are covered, which is all the API uses.
    """

    def __init__(self, server, params):
        super().__init__(server, params)
        self._local = LocMemCache("shared-cache-stand-in", {})

    # Kept on the class, because Django creates one cache object per thread.
    _retry_at = 0.0

    def _use_redis(self, call, stand_in):
        if time.monotonic() < SharedCache._retry_at:
            return stand_in()
        try:
            return call()
        except (RedisError, OSError):
            SharedCache._retry_at = time.monotonic() + RETRY_AFTER_SECONDS
            logger.exception("Redis is unavailable. Using this server's memory for %s seconds.", RETRY_AFTER_SECONDS)
            return stand_in()

    def get(self, key, default=None, version=None):
        redis, local = super().get, self._local.get
        return self._use_redis(lambda: redis(key, default, version), lambda: local(key, default, version))

    def set(self, key, value, timeout=DEFAULT_TIMEOUT, version=None):
        redis, local = super().set, self._local.set
        return self._use_redis(
            lambda: redis(key, value, timeout, version), lambda: local(key, value, timeout, version),
        )

"""Rate limit classes and the response sent when a limit is reached."""

import math

from rest_framework.exceptions import Throttled
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import exception_handler as default_exception_handler


class LoginHourThrottle(AnonRateThrottle):
    """Slows down password guessing that stays under the per-minute limit."""

    scope = "login_hour"


def exception_handler(exc, context):
    response = default_exception_handler(exc, context)
    if response is not None and isinstance(exc, Throttled):
        message = "Too many requests."
        if exc.wait is not None:
            minutes = math.ceil(exc.wait / 60)
            delay = f"{exc.wait} seconds" if exc.wait > 1 else "1 second"
            message += f" Try again in {f'{minutes} minutes' if minutes > 1 else delay}."
            response.data["retry_after_seconds"] = exc.wait
        response.data["detail"] = message
    return response

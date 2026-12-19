from __future__ import annotations

from collections import OrderedDict, deque
from threading import Lock
from time import monotonic

from fastapi import HTTPException, status


class AIAnalysisRateLimiter:
    def __init__(
        self,
        requests_per_minute: int = 5,
        requests_per_day: int = 30,
        tracked_users: int = 10_000,
    ) -> None:
        self._requests_per_minute = requests_per_minute
        self._requests_per_day = requests_per_day
        self._tracked_users = tracked_users
        self._requests: OrderedDict[str, deque[float]] = OrderedDict()
        self._lock = Lock()

    def check(self, user_id: str) -> None:
        now = monotonic()
        with self._lock:
            requests = self._requests.pop(user_id, None)
            if requests is None:
                if len(self._requests) >= self._tracked_users:
                    expired_users = [
                        tracked_user
                        for tracked_user, events in self._requests.items()
                        if not events or now - events[-1] >= 86_400
                    ]
                    for tracked_user in expired_users:
                        del self._requests[tracked_user]
                    if len(self._requests) >= self._tracked_users:
                        raise HTTPException(
                            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="Analysis capacity is temporarily unavailable.",
                        )
                requests = deque()

            while requests and now - requests[0] >= 86_400:
                requests.popleft()

            recent_requests = sum(now - timestamp < 60 for timestamp in requests)
            if recent_requests >= self._requests_per_minute:
                self._requests[user_id] = requests
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Analysis limit reached. Wait a minute before trying again.",
                )
            if len(requests) >= self._requests_per_day:
                self._requests[user_id] = requests
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Daily analysis limit reached. Try again tomorrow.",
                )

            requests.append(now)
            self._requests[user_id] = requests

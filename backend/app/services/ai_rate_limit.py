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
        tracked_clients: int = 10_000,
    ) -> None:
        self._requests_per_minute = requests_per_minute
        self._requests_per_day = requests_per_day
        self._tracked_clients = tracked_clients
        self._requests: OrderedDict[str, deque[float]] = OrderedDict()
        self._lock = Lock()

    def check(self, client_key: str) -> None:
        now = monotonic()
        with self._lock:
            requests = self._requests.pop(client_key, None)
            if requests is None:
                if len(self._requests) >= self._tracked_clients:
                    expired_clients = [
                        tracked_client
                        for tracked_client, events in self._requests.items()
                        if not events or now - events[-1] >= 86_400
                    ]
                    for tracked_client in expired_clients:
                        del self._requests[tracked_client]
                    if len(self._requests) >= self._tracked_clients:
                        raise HTTPException(
                            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                            detail="Analysis capacity is temporarily unavailable.",
                        )
                requests = deque()

            while requests and now - requests[0] >= 86_400:
                requests.popleft()

            recent_requests = sum(now - timestamp < 60 for timestamp in requests)
            if recent_requests >= self._requests_per_minute:
                self._requests[client_key] = requests
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Analysis limit reached. Wait a minute before trying again.",
                )
            if len(requests) >= self._requests_per_day:
                self._requests[client_key] = requests
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Daily analysis limit reached. Try again tomorrow.",
                )

            requests.append(now)
            self._requests[client_key] = requests

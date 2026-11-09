import time
from collections import defaultdict
from fastapi import Request, HTTPException, status
from app.core.config import settings


class InMemoryRateLimiter:
    """
    Lightweight in-memory sliding-window rate limiter.
    No external infrastructure (like Redis) required.
    Protects against brute-force attacks and AI endpoint spamming.
    Automatically bypasses in testing mode to preserve test suite velocity.
    """

    def __init__(self, requests_limit: int, window_seconds: int):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        self.history: dict[str, list[float]] = defaultdict(list)

    def __call__(self, request: Request):
        if settings.app_env == "testing":
            return

        client_ip = request.client.host if request.client else "unknown"
        auth_header = request.headers.get("Authorization", "")
        identifier = f"{client_ip}:{auth_header[:30]}"

        now = time.time()
        # Retain only timestamps inside sliding window
        valid_timestamps = [t for t in self.history[identifier] if now - t < self.window_seconds]

        if len(valid_timestamps) >= self.requests_limit:
            retry_after = max(1, int(self.window_seconds - (now - valid_timestamps[0])))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many requests. Please wait {retry_after} seconds.",
                headers={"Retry-After": str(retry_after)},
            )

        valid_timestamps.append(now)
        self.history[identifier] = valid_timestamps


# Auth endpoints: 20 requests/minute
auth_limiter = InMemoryRateLimiter(requests_limit=20, window_seconds=60)

# AI endpoints: 15 requests/minute
ai_limiter = InMemoryRateLimiter(requests_limit=15, window_seconds=60)

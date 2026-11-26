"""An optional shared-key perimeter for a small private test deployment."""

import secrets

from starlette.responses import JSONResponse

from .config import settings


class BetaAccess:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if (
            scope["type"] == "http"
            and scope.get("path", "").startswith("/v1/")
            and settings.private_beta
        ):
            supplied = [
                value
                for key, value in scope.get("headers", [])
                if key.lower() == b"x-frametrace-beta-key"
            ]
            expected = (settings.beta_access_key or "").encode()
            if (
                len(expected) < 32
                or len(supplied) != 1
                or not secrets.compare_digest(supplied[0], expected)
            ):
                await JSONResponse(
                    {"detail": "Private test access required. Add the tester key in Settings."},
                    status_code=401,
                )(scope, receive, send)
                return
        await self.app(scope, receive, send)

import asyncio

import pytest
from fastapi.testclient import TestClient

from frametrace.app import app
from frametrace.beta import BetaAccess
from frametrace.config import settings


@pytest.mark.parametrize("values", [[], [b"wrong"], [b"x" * 32, b"x" * 32]])
def test_private_gate_rejects_missing_wrong_and_duplicate_keys_before_body(monkeypatch, values):
    monkeypatch.setattr(settings, "private_beta", True)
    monkeypatch.setattr(settings, "beta_access_key", "x" * 32)
    messages = []

    async def forbidden(*_):
        raise AssertionError("Must reject before calling app/reading media")

    async def send(message):
        messages.append(message)

    asyncio.run(
        BetaAccess(forbidden)(
            {
                "type": "http",
                "path": "/v1/recognitions",
                "headers": [(b"x-frametrace-beta-key", v) for v in values],
            },
            forbidden,
            send,
        )
    )
    assert messages[0]["status"] == 401


def test_valid_private_key_still_requires_job_ownership(monkeypatch):
    monkeypatch.setattr(settings, "private_beta", True)
    monkeypatch.setattr(settings, "beta_access_key", "x" * 32)
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        denied = client.get("/v1/recognitions/missing")
        assert denied.status_code == 401
        assert denied.headers["cache-control"] == "no-store"
        assert (
            client.get(
                "/v1/recognitions/missing", headers={"X-FrameTrace-Beta-Key": "x" * 32}
            ).status_code
            == 404
        )


def test_private_deployment_refuses_missing_key(monkeypatch):
    monkeypatch.setattr(settings, "private_beta", True)
    monkeypatch.setattr(settings, "beta_access_key", None)
    with pytest.raises(RuntimeError, match="tester key"), TestClient(app):
        pass


def test_single_instance_retention_task_runs_and_stops_with_app(monkeypatch):
    from threading import Event

    ran = Event()
    monkeypatch.setattr(settings, "execution", "local")
    monkeypatch.setattr(settings, "local_cleanup_interval_seconds", 60)
    monkeypatch.setattr("frametrace.app.cleanup", lambda: ran.set())
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        assert ran.wait(timeout=3)

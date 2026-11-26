"""Single-instance private demo startup; real matching, not a production deployment."""

import hashlib
import os
import subprocess
import sys

from .config import settings
from .db import Reference, Session, initialize


def main():
    if not settings.private_beta or len(settings.beta_access_key or "") < 32:
        raise SystemExit("Hosted test requires private beta mode and a generated tester key.")
    if settings.execution != "local" or settings.storage_backend != "local":
        raise SystemExit("This small demo launcher requires local execution and storage.")
    initialize()
    if settings.demo_dir:
        source = settings.demo_dir / "reference.mp4"
        with source.open("rb") as stream:
            identity = hashlib.file_digest(stream, "sha256").hexdigest()
        with Session() as db:
            exists = db.get(Reference, identity) is not None
        if not exists:
            subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "frametrace.cli",
                    "ingest",
                    str(source),
                    "--title",
                    "Original FrameTrace synthetic demo 42",
                    "--publisher",
                    "FrameTrace",
                    "--actor",
                    "builtin-demo",
                    "--rights-basis",
                    "Original generated synthetic footage, seed 42",
                ],
                check=True,
            )
    os.execvp(
        "uvicorn",
        [
            "uvicorn",
            "frametrace.app:app",
            "--host",
            "0.0.0.0",
            "--port",
            os.environ.get("PORT", "10000"),
            "--workers",
            "1",
        ],
    )


if __name__ == "__main__":
    main()

"""Zero-dependency SerotoniX research API.

This development server stores only in-memory synthetic records and explicitly
blocks device-control requests. It is not intended for production deployment.
"""

from __future__ import annotations

import hashlib
import json
import re
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

PARTICIPANT_PATTERN = re.compile(r"^SX-\d{4}$")


@dataclass(frozen=True)
class SessionRecord:
    id: str
    participant_id: str
    protocol_version: str
    scheduled_minutes: float
    delivered_minutes: float
    interruptions: int
    response_quality: int
    comfort: int
    simulation_only: bool
    created_at: str
    verification: str
    integrity_hash: str


RECORDS: list[SessionRecord] = []


def classify_verification(payload: dict[str, Any]) -> str:
    scheduled = float(payload["scheduled_minutes"])
    delivered = float(payload["delivered_minutes"])
    response = int(payload["response_quality"])
    comfort = int(payload["comfort"])
    if delivered < scheduled * 0.5 or comfort <= 2:
        return "Incomplete"
    if delivered < scheduled * 0.9 or response < 70:
        return "Review"
    return "Verified"


def validate_payload(payload: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    required = {
        "participant_id", "protocol_version", "scheduled_minutes",
        "delivered_minutes", "interruptions", "response_quality",
        "comfort", "simulation_only",
    }
    missing = sorted(required - payload.keys())
    if missing:
        errors.append(f"Missing fields: {', '.join(missing)}")
        return errors
    if not PARTICIPANT_PATTERN.fullmatch(str(payload["participant_id"])):
        errors.append("participant_id must match SX-0000")
    scheduled = float(payload["scheduled_minutes"])
    delivered = float(payload["delivered_minutes"])
    if not 0 < scheduled <= 60:
        errors.append("scheduled_minutes must be greater than 0 and no more than 60")
    if not 0 <= delivered <= scheduled:
        errors.append("delivered_minutes must be between 0 and scheduled_minutes")
    if not 0 <= int(payload["interruptions"]) <= 50:
        errors.append("interruptions must be between 0 and 50")
    if not 0 <= int(payload["response_quality"]) <= 100:
        errors.append("response_quality must be between 0 and 100")
    if not 1 <= int(payload["comfort"]) <= 5:
        errors.append("comfort must be between 1 and 5")
    if payload["simulation_only"] is not True:
        errors.append("simulation_only must be true")
    return errors


def create_record(payload: dict[str, Any]) -> SessionRecord:
    errors = validate_payload(payload)
    if errors:
        raise ValueError("; ".join(errors))
    created_at = datetime.now(timezone.utc).isoformat()
    record_id = f"DL-{8801 + len(RECORDS)}"
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    digest = hashlib.sha256(f"{record_id}|{canonical}|{created_at}".encode()).hexdigest()
    record = SessionRecord(
        id=record_id,
        participant_id=str(payload["participant_id"]),
        protocol_version=str(payload["protocol_version"]),
        scheduled_minutes=float(payload["scheduled_minutes"]),
        delivered_minutes=float(payload["delivered_minutes"]),
        interruptions=int(payload["interruptions"]),
        response_quality=int(payload["response_quality"]),
        comfort=int(payload["comfort"]),
        simulation_only=True,
        created_at=created_at,
        verification=classify_verification(payload),
        integrity_hash=digest,
    )
    RECORDS.append(record)
    return record


class ResearchApiHandler(BaseHTTPRequestHandler):
    server_version = "SerotoniXResearchAPI/0.1"

    def _json(self, status: HTTPStatus, payload: Any) -> None:
        body = json.dumps(payload, indent=2).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._json(HTTPStatus.OK, {"status": "ok", "mode": "simulation-only"})
            return
        if self.path == "/v1/sessions":
            self._json(HTTPStatus.OK, [asdict(record) for record in RECORDS])
            return
        self._json(HTTPStatus.NOT_FOUND, {"detail": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path == "/v1/device-command":
            self._json(HTTPStatus.FORBIDDEN, {"detail": "Device control is not available in the research MVP"})
            return
        if self.path != "/v1/sessions":
            self._json(HTTPStatus.NOT_FOUND, {"detail": "Not found"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length) or b"{}")
            record = create_record(payload)
        except (ValueError, TypeError, json.JSONDecodeError) as exc:
            self._json(HTTPStatus.UNPROCESSABLE_ENTITY, {"detail": str(exc)})
            return
        self._json(HTTPStatus.CREATED, asdict(record))

    def log_message(self, format: str, *args: object) -> None:
        return


def run(host: str = "0.0.0.0", port: int = 8000) -> None:
    server = ThreadingHTTPServer((host, port), ResearchApiHandler)
    print(f"SerotoniX research API running at http://{host}:{port}")
    server.serve_forever()


if __name__ == "__main__":
    run()

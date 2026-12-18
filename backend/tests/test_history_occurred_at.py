"""처리 이력 응답의 occurred_at 필드 검증 (오프셋 포함 ISO 8601, 기존 7개 키, 최신순)."""
from __future__ import annotations
from datetime import datetime, timedelta, timezone
import bcrypt
import pytest
from fastapi.testclient import TestClient
from app.models import AuditLog, User

LEGACY_KEYS = {"correlation_id", "actor", "action", "severity", "entity_type", "entity_id", "details"}


@pytest.fixture()
def http(client, test_db):
    test_db.add_all([
        User(username="planner", password_hash=bcrypt.hashpw(b"planner123!", bcrypt.gensalt(rounds=4)).decode(), role="생산계획 담당자"),
        User(username="manager", password_hash=bcrypt.hashpw(b"manager123!", bcrypt.gensalt(rounds=4)).decode(), role="생산계획 책임자"),
    ])
    test_db.commit()
    return TestClient(client)


def _hdr(http, user, pw):
    r = http.post("/api/v1/auth/login", json={"username": user, "password": pw})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_history_items_have_offset_aware_occurred_at(http):
    hp = _hdr(http, "planner", "planner123!")
    hm = _hdr(http, "manager", "manager123!")
    http.post("/api/v1/flows", json={"execution_mode": "승인", "correlation_id": "H1"}, headers=hp)
    http.post("/api/v1/flows/H1/approval", json={"decision": "APPROVED"}, headers=hm)
    items = http.get("/api/v1/flows/H1/history", headers=hp).json()["items"]
    assert len(items) == 2
    for it in items:
        assert LEGACY_KEYS <= set(it)
        assert set(it) == LEGACY_KEYS | {"occurred_at"}
        parsed = datetime.fromisoformat(it["occurred_at"])
        assert parsed.tzinfo is not None and parsed.utcoffset() is not None
    # 최신순 유지, actor 값은 backend에서 통일하지 않는다 (start=username, approve=role)
    assert [it["action"] for it in items] == ["approval_approved", "flow_started"]
    assert items[0]["actor"] == "생산계획 책임자" and items[1]["actor"] == "planner"
    times = [datetime.fromisoformat(it["occurred_at"]) for it in items]
    assert times[0] >= times[1]


def test_naive_datetime_from_sqlite_gets_utc_offset(http, test_db):
    base = datetime(2026, 12, 18, 7, 0, 0)  # naive: SQLite가 돌려주는 형태
    test_db.add_all([
        AuditLog(correlation_id="H2", actor="planner", action="flow_started", severity="INFO", entity_type="flow_run", entity_id="x", details={}, occurred_at=base),
        AuditLog(correlation_id="H2", actor="생산계획 책임자", action="approval_rejected", severity="INFO", entity_type="flow_run", entity_id="x", details={}, occurred_at=base + timedelta(minutes=5)),
    ])
    test_db.commit()
    hp = _hdr(http, "planner", "planner123!")
    items = http.get("/api/v1/flows/H2/history", headers=hp).json()["items"]
    assert [it["action"] for it in items] == ["approval_rejected", "flow_started"]
    for it in items:
        parsed = datetime.fromisoformat(it["occurred_at"])
        assert parsed.utcoffset() == timedelta(0)
    assert datetime.fromisoformat(items[1]["occurred_at"]) == base.replace(tzinfo=timezone.utc)

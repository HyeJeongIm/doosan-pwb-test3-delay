"""HTTP end-to-end: login -> flow start -> approval, for the three execution modes (AID 6.5)."""
from __future__ import annotations
import bcrypt
import pytest
from fastapi.testclient import TestClient
from app.models import User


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


def test_me_with_naive_sqlite_expiry(http):
    h = _hdr(http, "planner", "planner123!")
    r = http.get("/api/v1/me", headers=h)
    assert r.status_code == 200 and r.json()["username"] == "planner"


def test_unauthenticated_is_rejected(http):
    assert http.get("/api/v1/me").status_code in (401, 403)


def test_analysis_mode_waits_for_approval_without_plan_change(http):
    h = _hdr(http, "planner", "planner123!")
    r = http.post("/api/v1/flows", json={"execution_mode": "분석", "correlation_id": "C1"}, headers=h)
    assert r.status_code == 200
    body = r.json()
    assert body["state"] == "승인 대기" and body["plan_changed"] is False
    assert body["result"]["comparison"]["recommended_plan"] == "PLAN-601-LA60-LB60"
    assert body["result"]["comparison"]["approval_card"]["additional_cost"] == 120000


def test_approved_mode_ends_with_simulated_notices(http):
    hp = _hdr(http, "planner", "planner123!")
    hm = _hdr(http, "manager", "manager123!")
    assert http.post("/api/v1/flows", json={"execution_mode": "승인", "correlation_id": "C2"}, headers=hp).json()["state"] == "승인 대기"
    assert http.post("/api/v1/flows/C2/approval", json={"decision": "APPROVED"}, headers=hp).status_code == 403
    r = http.post("/api/v1/flows/C2/approval", json={"decision": "APPROVED"}, headers=hm)
    assert r.status_code == 200
    res = r.json()["result"]
    assert res["state"] == "종료" and res["plan_changed"] is False
    assert res["simulation"]["status"] == "SIMULATED"
    assert "실제 전송은 하지 않았습니다" in res["notices"]["work_instruction"]
    hist = http.get("/api/v1/flows/C2/history", headers=hp).json()
    assert {x["action"] for x in hist["items"]} >= {"flow_started", "approval_approved"}


def test_availability_change_after_approval_fails_revalidation(http):
    hp = _hdr(http, "planner", "planner123!")
    hm = _hdr(http, "manager", "manager123!")
    http.post("/api/v1/flows", json={"execution_mode": "승인 후 가용시간 변경", "correlation_id": "C3"}, headers=hp)
    r = http.post("/api/v1/flows/C3/approval", json={"decision": "APPROVED"}, headers=hm)
    res = r.json()["result"]
    assert res["state"] == "반영 불가" and res["plan_changed"] is False
    rv = res["revalidation"]
    assert rv["maximum_processable_quantity"] == 108 and rv["shortage_quantity"] == 12
    assert rv["next_shipment_at"].startswith("2026-12-22")


def test_rejection_and_double_decision(http):
    hp = _hdr(http, "planner", "planner123!")
    hm = _hdr(http, "manager", "manager123!")
    http.post("/api/v1/flows", json={"execution_mode": "승인", "correlation_id": "C4"}, headers=hp)
    assert http.post("/api/v1/flows/C4/approval", json={"decision": "REJECTED"}, headers=hm).json()["state"] == "반려됨"
    assert http.post("/api/v1/flows/C4/approval", json={"decision": "APPROVED"}, headers=hm).status_code == 409

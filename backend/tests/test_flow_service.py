from app.adapters import MockWorkflowAdapter

def test_cap02_is_blocked_without_plan_change():
    result = MockWorkflowAdapter().execute("승인 후 가용시간 변경", approved=True)
    assert result["state"] == "반영 불가"
    assert result["plan_changed"] is False
    assert result["revalidation"]["maximum_processable_quantity"] == 108
    assert result["revalidation"]["shortage_quantity"] == 12

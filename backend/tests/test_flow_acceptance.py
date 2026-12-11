from app.adapters import MockWorkflowAdapter

def test_approved_flow_has_mock_notices_only():
    result = MockWorkflowAdapter().execute("승인", approved=True)
    assert result["simulation"]["status"] == "SIMULATED"
    assert "실제 전송은 하지 않았습니다" in result["notices"]["work_instruction"]
    assert result["plan_changed"] is False

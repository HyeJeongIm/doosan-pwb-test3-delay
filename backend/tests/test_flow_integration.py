from app.adapters import MockWorkflowAdapter

def test_analysis_stays_pending_for_human_approval():
    result = MockWorkflowAdapter().execute("분석")
    assert result["state"] == "승인 대기"
    assert result["plan_changed"] is False
    assert result["comparison"]["recommended_plan"] == "PLAN-601-LA60-LB60"

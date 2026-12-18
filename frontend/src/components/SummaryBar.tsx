import {getNextAction,getStateColor,STATE_COLOR_LABEL} from '../lib/view-model';

const ORDER_ID='MO-601';

/** 요약 줄: 대상 주문, 현재 상태 배지(승인 대기=주황, 종료=초록, 반려됨·반영 불가=빨강), 다음에 할 일 한 문장. */
export default function SummaryBar({state,role}:{state?:string|null;role?:string|null}){
  const color=getStateColor(state);
  const text=state??'분석 전';
  return <section className="summary" aria-label="요약">
    <div className="summary-item"><span className="label">대상 주문</span><span className="value">{ORDER_ID}</span></div>
    <div className="summary-item"><span className="label">현재 상태</span>
      <span><span className={`badge badge-${color}`}>{text}</span> <span className="section-desc">{STATE_COLOR_LABEL[color]}</span></span></div>
    <div className="summary-item summary-next"><span className="label">다음에 할 일</span><span className="value">{getNextAction(state,role)}</span></div>
  </section>;
}

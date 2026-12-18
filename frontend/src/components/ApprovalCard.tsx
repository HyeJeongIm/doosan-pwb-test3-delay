import Bar from './Bar';
import StatTiles from './StatTiles';
import {getPlanName,getStepTag} from '../lib/utils';
import {approvalTiles,isManager,lineBars} from '../lib/view-model';

type Props={card?:Record<string,any>;recommended?:string;state?:string|null;role?:string|null;loading:boolean;onDecide:(d:'APPROVED'|'REJECTED')=>void};
/** 승인 요청 카드: 숫자 타일 3개 + 변경 전·후 라인별 수량 막대 + 책임자 전용 승인/반려. */
export default function ApprovalCard({card,recommended,state,role,loading,onDecide}:Props){
  const bars=lineBars(card?.before,card?.after);
  const manager=isManager(role);
  return <section className="card" aria-labelledby="approval-title">
    <div className="card-head">
      <span className="step-tag">{getStepTag([4])}</span>
      <h2 id="approval-title" className="section-title">승인 요청 카드</h2>
      <p className="section-desc">추천안을 적용하면 라인별 수량이 아래처럼 바뀝니다. 승인과 반려는 생산계획 책임자만 할 수 있습니다.</p>
    </div>
    <dl className="kv"><dt>추천안</dt><dd>{getPlanName(recommended??'')}</dd></dl>
    <StatTiles tiles={approvalTiles(card)} label="승인 요청 수치"/>
    <div className="compare">
      <div className="compare-col"><h3>변경 전</h3>
        <div className="bar-list">{bars.before.map((b,i)=><Bar key={i} label={b.line} pct={b.pct} valueText={`${b.quantity}개`} fill="waiting"/>)}</div>
        <span className="section-desc">합계 {bars.beforeTotal}개</span></div>
      <div className="compare-col after"><h3>변경 후</h3>
        <div className="bar-list">{bars.after.map((b,i)=><Bar key={i} label={b.line} pct={b.pct} valueText={`${b.quantity}개`}/>)}</div>
        <span className="section-desc">합계 {bars.afterTotal}개</span></div>
    </div>
    {state==='승인 대기'&&<div className="approval-actions">
      {manager?<div className="btn-row">
        <button disabled={loading} onClick={()=>onDecide('APPROVED')}>승인</button>
        <button className="btn-outline" disabled={loading} onClick={()=>onDecide('REJECTED')}>반려</button>
      </div>:<p role="status" className="notice-wait"><span className="notice-icon" aria-hidden="true">!</span><span>생산계획 책임자 승인 대기 중</span></p>}
    </div>}
  </section>;
}

import Bar from './Bar';
import {formatCurrency,formatKst,getDeadlineStatus,getPlanName,getStepTag} from '../lib/utils';
import {costBars} from '../lib/view-model';

type Alt={plan_id:string;shipment_at:string;additional_cost:number};
/** 후보 비교: 후보 카드(가로 3장). 추가 비용 막대, 납기 준수 배지, 추천안 강조. (파일명은 기존 import 호환을 위해 유지) */
export default function CandidateTable({alternatives,recommended,deadline}:{alternatives?:Alt[];recommended?:string;deadline?:string}){
  const list=alternatives??[];
  const bars=costBars(list);
  return <section className="card" aria-labelledby="cand-title">
    <div className="card-head">
      <span className="step-tag">{getStepTag([3])}</span>
      <h2 id="cand-title" className="section-title">후보 비교</h2>
      <p className="section-desc">납기 기준: {formatKst(deadline)} (KST) · 안마다 추가 비용과 납기 준수 여부를 비교합니다.</p>
    </div>
    <div className="cand-grid" role="list" aria-label="후보 비교 목록">
      {list.map((x,i)=>{
        const rec=x.plan_id===recommended;
        const ds=getDeadlineStatus(x.shipment_at,deadline);
        return <div key={x.plan_id} role="listitem" className={'cand-card'+(rec?' rec':'')}>
          <div className="cand-name">{getPlanName(x.plan_id)}{rec&&<span className="rec-badge">추천</span>}</div>
          <div className="cand-meta"><span className="k">출하 시각</span><span className="v">{formatKst(x.shipment_at)}</span></div>
          <div className="cand-meta"><span className="k">추가 비용</span>
            <Bar pct={bars[i].pct} valueText={formatCurrency(x.additional_cost)} fill={rec?undefined:'waiting'}/></div>
          <div className="cand-meta"><span className="k">납기 준수</span>
            <span><span className={ds==='준수'?'badge badge-ok':ds==='초과'?'badge badge-danger':'badge badge-waiting'}>{ds}</span></span></div>
        </div>;
      })}
    </div>
  </section>;
}

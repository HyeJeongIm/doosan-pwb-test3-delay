import Bar from './Bar';
import {formatCurrency,formatKst,getDeadlineStatus,getPlanName} from '../lib/utils';
import {costBars} from '../lib/view-model';

type Alt={plan_id:string;shipment_at:string;additional_cost:number};
/** 후보 비교 표: 추가 비용 가로 막대, 납기 준수 배지, 추천안 행 강조. */
export default function CandidateTable({alternatives,recommended,deadline}:{alternatives?:Alt[];recommended?:string;deadline?:string}){
  const list=alternatives??[];
  const bars=costBars(list);
  return <section className="card" aria-labelledby="cand-title">
    <div className="card-head">
      <h2 id="cand-title" className="section-title">후보 비교</h2>
      <p className="section-desc">납기 기준: {formatKst(deadline)} (KST) · 안마다 추가 비용과 납기 준수 여부를 비교합니다.</p>
    </div>
    <div className="table-wrap">
      <table>
        <thead><tr><th>안</th><th>출하 시각</th><th>추가 비용</th><th>납기 준수</th></tr></thead>
        <tbody>
          {list.map((x,i)=>{
            const rec=x.plan_id===recommended;
            const ds=getDeadlineStatus(x.shipment_at,deadline);
            return <tr key={x.plan_id} className={rec?'rec-row':undefined}>
              <td>{getPlanName(x.plan_id)}{rec&&<span className="rec-badge">추천</span>}</td>
              <td>{formatKst(x.shipment_at)}</td>
              <td className="cost-cell"><Bar pct={bars[i].pct} valueText={formatCurrency(x.additional_cost)} fill={rec?undefined:'waiting'}/></td>
              <td><span className={ds==='준수'?'badge badge-ok':ds==='초과'?'badge badge-danger':'badge badge-waiting'}>{ds}</span></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  </section>;
}

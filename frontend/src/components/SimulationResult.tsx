import {formatWorkTime,getStepTag} from '../lib/utils';

type Assignment={line:string;quantity:number;work_time:string;lot_id:string};
/** 모의 반영 결과: 초록 배너, 변경된 배정 목록, 작업·품질 안내 문안(인용). 값은 모두 API 응답에서 가져온다. */
export default function SimulationResult({simulation,notices}:{simulation:Record<string,any>;notices?:Record<string,any>}){
  const list:Assignment[]=simulation?.changed_assignments??[];
  return <section className="card" aria-labelledby="sim-title">
    <div className="card-head">
      <span className="step-tag">{getStepTag([5])}</span>
      <h2 id="sim-title" className="section-title">모의 반영 결과</h2>
      <p className="section-desc">{simulation?.simulation_id} · 실제 APS/WMS 변경 없음</p>
    </div>
    <div className="banner banner-ok" role="status"><span aria-hidden="true">✓</span>모의 반영 완료 · 변경된 배정 {list.length}건</div>
    <ul className="assign-list" aria-label="변경된 배정">
      {list.map(a=><li key={a.lot_id}>
        <span className="a-line">{a.line}</span>
        <span>{a.quantity}개</span>
        <span>{formatWorkTime(a.work_time)}</span>
        <span className="a-sub">{a.lot_id}</span>
      </li>)}
    </ul>
    <span className="step-tag">{getStepTag([6])}</span>
    <h3>작업·품질 안내 문안</h3>
    <blockquote>{notices?.work_instruction}</blockquote>
    <blockquote>{notices?.quality_notice}</blockquote>
  </section>;
}

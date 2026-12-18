import StatTiles from './StatTiles';
import {getStepTag} from '../lib/utils';
import {capacityBars,capacityTiles,splitLines} from '../lib/view-model';

/** Agent 계산 결과: 가능/부족/전체 숫자 타일 + 막대, 후보·제외 라인 칩. 계산 원문은 접힘 영역에만 둔다. */
export default function AnalysisResult({capacity,eligibility}:{capacity?:Record<string,any>;eligibility?:Record<string,any>}){
  const c=capacityBars(capacity);
  const {candidates,excluded}=splitLines(eligibility?.candidates,eligibility?.excluded);
  return <section className="card" aria-labelledby="analysis-title">
    <div className="card-head">
      <span className="step-tag">{getStepTag([1,2])}</span>
      <h2 id="analysis-title" className="section-title">Agent 계산 결과</h2>
      <p className="section-desc">주문 수량 중 지금 가공할 수 있는 양과 부족한 양, 그리고 옮길 수 있는 라인입니다.</p>
    </div>
    <StatTiles tiles={capacityTiles(capacity)} label="수량 요약"/>
    <div className="stacked" role="img" aria-label={`전체 ${c.total}개 중 가능 ${c.possible}개, 부족 ${c.shortage}개`}>
      <span className="seg-ok" style={{width:`${c.possiblePct}%`}}/><span className="seg-short" style={{width:`${c.shortagePct}%`}}/>
    </div>
    <div className="chip-row">
      <span className="chip-label">후보 라인</span>
      {candidates.length?candidates.map(l=><span key={l} className="chip-ok">{l}</span>):<span className="section-desc">없음</span>}
    </div>
    <div className="chip-row">
      <span className="chip-label">제외 라인</span>
      {excluded.length?excluded.map(x=><span key={x.line} className="excluded-item"><span className="chip-muted">{x.line}</span><span className="chip-reason">사유: {x.reason}</span></span>):<span className="section-desc">없음</span>}
    </div>
    <details className="basis">
      <summary>계산 근거 보기</summary>
      <p>{capacity?.calculation??'-'} · {capacity?.availability_version??'-'}</p>
    </details>
  </section>;
}

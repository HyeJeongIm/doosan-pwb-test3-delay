import {capacityBars} from '../lib/view-model';

type Excluded={line:string;reason:string};
/** Agent 계산 결과: 가능/부족 수량 막대 + 항목 이름/값. 계산 원문은 접힘 영역에만 둔다. */
export default function AnalysisResult({capacity,eligibility}:{capacity?:Record<string,any>;eligibility?:Record<string,any>}){
  const c=capacityBars(capacity);
  const candidates:string[]=eligibility?.candidates??[];
  const excluded:Excluded[]=eligibility?.excluded??[];
  return <section className="card" aria-labelledby="analysis-title">
    <div className="card-head">
      <h2 id="analysis-title" className="section-title">Agent 계산 결과</h2>
      <p className="section-desc">주문 수량 중 지금 가공할 수 있는 양과 부족한 양, 그리고 옮길 수 있는 라인입니다.</p>
    </div>
    <div>
      <div className="stacked" role="img" aria-label={`전체 ${c.total}개 중 가능 ${c.possible}개, 부족 ${c.shortage}개`}>
        <span className="seg-ok" style={{width:`${c.possiblePct}%`}}/><span className="seg-short" style={{width:`${c.shortagePct}%`}}/>
      </div>
      <div className="legend" style={{marginTop:8}}>
        <span>가능 <b>{c.possible}개</b> ({c.possiblePct}%)</span>
        <span>부족 <b>{c.shortage}개</b> ({c.shortagePct}%)</span>
        <span>전체 <b>{c.total}개</b></span>
      </div>
    </div>
    <dl className="kv">
      <dt>가능 수량</dt><dd>{c.possible}개</dd>
      <dt>부족 수량</dt><dd>{c.shortage}개</dd>
      <dt>후보 라인</dt><dd>{candidates.length?candidates.join(', '):'없음'}</dd>
      <dt>제외 라인</dt>
      <dd>{excluded.length?excluded.map(x=><span key={x.line} style={{display:'block'}}>{x.line}<small>사유: {x.reason}</small></span>):'없음'}</dd>
    </dl>
    <details className="basis">
      <summary>계산 근거 보기</summary>
      <p>{capacity?.calculation??'-'} · {capacity?.availability_version??'-'}</p>
    </details>
  </section>;
}

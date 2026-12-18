/** 숫자와 함께 쓰는 가로 막대(CSS만 사용). pct는 0~100. */
export default function Bar({label,pct,valueText,fill}:{label?:string;pct:number;valueText:string;fill?:'done'|'stopped'|'waiting'}){
  const p=Math.max(0,Math.min(100,pct));
  return <div className="bar-row">
    {label!==undefined&&<span className="bar-label">{label}</span>}
    <div className="bar-body">
      <span className="bar-track" aria-hidden="true"><span className={'bar-fill'+(fill?` fill-${fill}`:'')} style={{width:`${p}%`}}/></span>
      <span className="bar-value">{valueText}</span>
    </div>
  </div>;
}

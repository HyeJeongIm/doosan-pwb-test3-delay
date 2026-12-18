import {MODE_OPTIONS} from '../lib/utils';

/** 실행 모드 선택 카드 3개. 네이티브 radio를 쓰므로 Tab/방향키로 고를 수 있다. value는 API로 보내는 모드 이름. */
export default function ModeRadioCards({value,onChange,disabled}:{value:string;onChange:(v:string)=>void;disabled?:boolean}){
  return <fieldset className="mode-group" disabled={disabled}>
    <legend>실행 모드</legend>
    <div className="mode-cards">
      {MODE_OPTIONS.map(o=><label key={o.value} className="mode-card">
        <input type="radio" name="run-mode" value={o.value} checked={value===o.value} onChange={()=>onChange(o.value)}/>
        <span className="mode-face">
          <span className="mode-title">{o.title}</span>
          <span className="mode-desc">{o.desc}</span>
        </span>
      </label>)}
    </div>
  </fieldset>;
}

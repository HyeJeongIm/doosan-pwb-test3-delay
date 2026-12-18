import {FLOW_STEPS,STEP_STATUS_LABEL,getStepStatuses} from '../lib/utils';
import {getStateColor} from '../lib/view-model';

/** 7단계 진행 표시. 상태는 색과 텍스트(완료/진행 중/중단/대기)로 함께 보여 준다. 승인 대기 단계는 요약 줄과 같은 주황. */
export default function StepProgress({state}:{state?:string|null}){
  const pending=getStateColor(state)==='pending';
  return <ol className="steps" aria-label="진행 단계">
    {getStepStatuses(state,FLOW_STEPS.length).map((s,i)=>
      <li key={i} className={'step-'+(s==='current'&&pending?'pending':s)} aria-current={s==='current'?'step':undefined}>{i+1}. {FLOW_STEPS[i]}<small>{STEP_STATUS_LABEL[s]}</small></li>)}
  </ol>;
}

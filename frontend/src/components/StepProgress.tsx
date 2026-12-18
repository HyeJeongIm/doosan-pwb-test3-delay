import {FLOW_STEPS,STEP_STATUS_LABEL,getStepStatuses} from '../lib/utils';

/** 7단계 진행 표시. 상태는 색과 텍스트(완료/진행 중/중단/대기)로 함께 보여 준다. */
export default function StepProgress({state}:{state?:string|null}){
  return <ol className="steps" aria-label="진행 단계">
    {getStepStatuses(state,FLOW_STEPS.length).map((s,i)=>
      <li key={i} className={'step-'+s} aria-current={s==='current'?'step':undefined}>{i+1}. {FLOW_STEPS[i]}<small>{STEP_STATUS_LABEL[s]}</small></li>)}
  </ol>;
}

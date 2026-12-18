export const cn=(...values:(string|false|undefined)[])=>values.filter(Boolean).join(' '); export const formatCurrency=(value:number)=>new Intl.NumberFormat('ko-KR',{style:'currency',currency:'KRW',maximumFractionDigits:0}).format(value); export const formatDateTime=(value:string)=>new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value)); export const formatRelativeTime=()=> '방금 전'; export const getStatusBadgeColor=(value:string)=>value.includes('불가')?'badge-danger':'badge-ok'; export const getRiskBadgeColor=getStatusBadgeColor;

export const FLOW_STEPS=['납기 지연 위험','생산 여력 분석','대체 라인 확인','납기 영향 비교','재배치안 승인','생산계획 반영','작업 일정 안내'];
export type StepStatus='done'|'current'|'stopped'|'waiting';
export const STEP_STATUS_LABEL:Record<StepStatus,string>={done:'완료',current:'진행 중',stopped:'중단',waiting:'대기'};
export const getStepStatuses=(state?:string|null,total:number=7):StepStatus[]=>{
  const make=(done:number,special?:StepStatus):StepStatus[]=>Array.from({length:total},(_,i)=>i<done?'done':(i===done&&special?special:'waiting'));
  if(!state)return make(0);
  if(state==='승인 대기')return make(4,'current');
  if(state==='반려됨')return make(4,'stopped');
  if(state==='반영 불가')return make(5,'stopped');
  return Array.from({length:total},()=>'done' as StepStatus);
};
const PLAN_NAMES:Record<string,string>={'PLAN-601-BASELINE':'원안 유지','PLAN-601-LB120':'L-B 전량 이관','PLAN-601-LA60-LB60':'L-A·L-B 분할'};
export const getPlanName=(id:string)=>PLAN_NAMES[id]??id;
const WEEKDAYS=['일','월','화','수','목','금','토'];
export const formatKst=(value?:string|null)=>{
  if(!value)return '-';
  const t=new Date(value).getTime();
  if(Number.isNaN(t))return value;
  const d=new Date(t+9*3600*1000);
  const p=(n:number)=>String(n).padStart(2,'0');
  return `${p(d.getUTCMonth()+1)}/${p(d.getUTCDate())}(${WEEKDAYS[d.getUTCDay()]}) ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};
export const getDeadlineStatus=(shipmentAt?:string|null,deadline?:string|null):'준수'|'초과'|'확인 불가'=>{
  if(!shipmentAt||!deadline)return '확인 불가';
  const a=new Date(shipmentAt).getTime(),b=new Date(deadline).getTime();
  if(Number.isNaN(a)||Number.isNaN(b))return '확인 불가';
  return a<=b?'준수':'초과';
};
const ACTION_LABELS:Record<string,string>={flow_started:'분석 실행',approval_approved:'승인 완료',approval_rejected:'반려'};
export const getActionLabel=(action:string)=>ACTION_LABELS[action]??action;
const MODE_DESCRIPTIONS:Record<string,string>={
  '분석':'분석만 실행하고 승인 대기 상태의 후보와 승인 카드를 확인합니다.',
  '승인':'책임자가 승인하면 모의 반영 결과와 작업·품질 안내 문안을 확인합니다.',
  '승인 후 가용시간 변경':'승인 후 가용시간이 바뀌어 재검증에서 반영 불가가 되는 경우를 확인합니다.'};
export const getModeDescription=(mode:string)=>MODE_DESCRIPTIONS[mode]??'';

export type ModeOption={value:string;title:string;desc:string};
/** 실행 모드 선택 카드. value는 API로 보내는 값(바꾸지 않음), title/desc는 화면 표시용. */
export const MODE_OPTIONS:ModeOption[]=[
  {value:'분석',title:'분석만 실행',desc:'승인 대기 상태의 후보와 승인 카드를 확인합니다.'},
  {value:'승인',title:'승인까지 진행',desc:'책임자 승인 후 모의 반영 결과를 확인합니다.'},
  {value:'승인 후 가용시간 변경',title:'승인 후 가용시간이 바뀐 경우',desc:'재검증에서 반영 불가가 되는 경우를 확인합니다.'}];

/** 단계 번호(0부터)로 '2. 생산 여력 분석 · 3. 대체 라인 확인' 형식의 꼬리표를 만든다. 범위 밖 번호는 무시. */
export const getStepTag=(indices:number[]):string=>
  indices.filter(i=>Number.isInteger(i)&&i>=0&&i<FLOW_STEPS.length).map(i=>`${i+1}. ${FLOW_STEPS[i]}`).join(' · ');

/** '시작ISO/종료ISO' 작업 시간 범위를 '12/22(화) 08:00 ~ 16:00'으로 바꾼다. 같은 날이 아니면 끝도 날짜를 쓴다. 해석할 수 없으면 원문. */
export const formatWorkTime=(value?:string|null):string=>{
  if(!value)return '-';
  const parts=value.split('/');
  if(parts.length!==2)return formatKst(value);
  const [s,e]=parts;
  if(Number.isNaN(new Date(s).getTime())||Number.isNaN(new Date(e).getTime()))return value;
  const a=formatKst(s),b=formatKst(e);
  return a.slice(0,a.indexOf(' '))===b.slice(0,b.indexOf(' '))?`${a} ~ ${b.slice(b.indexOf(' ')+1)}`:`${a} ~ ${b}`;
};

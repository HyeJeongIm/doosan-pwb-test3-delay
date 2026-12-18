// 화면 표시용 순수 함수 모음: 막대 비율, 다음 할 일 문장, 이력 변환. 모든 숫자는 API 응답에서 계산한다.
import {formatKst} from './utils';

export type Tone='done'|'current'|'stopped'|'waiting';
export const TONE_LABEL:Record<Tone,string>={done:'완료',current:'진행 중',stopped:'중단',waiting:'대기'};

/** value/total 비율(%)을 0~100으로 제한해 소수 첫째 자리까지 반환한다. total이 0 이하이면 0. */
export const barPercent=(value:number,total:number):number=>{
  const v=Number(value),t=Number(total);
  if(!Number.isFinite(v)||!Number.isFinite(t)||t<=0||v<=0)return 0;
  return Math.round(Math.min(100,(v/t)*100)*10)/10;
};

export type CapacityBars={possible:number;shortage:number;total:number;possiblePct:number;shortagePct:number};
/** 가능 수량과 부족 수량을 전체(가능+부족) 대비 비율로 바꾼다. */
export const capacityBars=(capacity?:{processable_quantity?:number|null;shortage_quantity?:number|null}|null):CapacityBars=>{
  const possible=Math.max(0,Number(capacity?.processable_quantity)||0);
  const shortage=Math.max(0,Number(capacity?.shortage_quantity)||0);
  const total=possible+shortage;
  return {possible,shortage,total,possiblePct:barPercent(possible,total),shortagePct:barPercent(shortage,total)};
};

export type CostBar={plan_id:string;cost:number;pct:number};
/** 후보별 추가 비용을 가장 큰 비용 대비 비율로 바꾼다. */
export const costBars=(alternatives?:{plan_id:string;additional_cost?:number|null}[]|null):CostBar[]=>{
  const list=alternatives??[];
  const costs=list.map(a=>Math.max(0,Number(a.additional_cost)||0));
  const max=Math.max(0,...costs);
  return list.map((a,i)=>({plan_id:a.plan_id,cost:costs[i],pct:barPercent(costs[i],max)}));
};

export type LineBar={line:string;quantity:number;pct:number};
export type LineBarsResult={before:LineBar[];after:LineBar[];beforeTotal:number;afterTotal:number;scale:number};
type LineQty={line:string;quantity:number};
/** 변경 전·후 라인별 수량 막대. 두 쪽 합계 중 큰 값을 100%로 삼아 같은 눈금으로 비교한다. */
export const lineBars=(before?:LineQty[]|null,after?:LineQty[]|null):LineBarsResult=>{
  const norm=(l?:LineQty[]|null)=>(l??[]).map(x=>({line:x.line,quantity:Math.max(0,Number(x.quantity)||0)}));
  const b=norm(before),a=norm(after);
  const sum=(l:LineQty[])=>l.reduce((s,x)=>s+x.quantity,0);
  const beforeTotal=sum(b),afterTotal=sum(a);
  const scale=Math.max(beforeTotal,afterTotal);
  const conv=(l:LineQty[]):LineBar[]=>l.map(x=>({line:x.line,quantity:x.quantity,pct:barPercent(x.quantity,scale)}));
  return {before:conv(b),after:conv(a),beforeTotal,afterTotal,scale};
};

export const MANAGER_ROLE='생산계획 책임자';
export const isManager=(role?:string|null)=>role===MANAGER_ROLE;

/** 흐름 상태를 상태 색 종류로 바꾼다. */
export const getStateTone=(state?:string|null):Tone=>{
  if(!state)return 'waiting';
  if(state==='승인 대기')return 'current';
  if(state==='반려됨'||state==='반영 불가')return 'stopped';
  return 'done';
};

export type StateColor='pending'|'done'|'stopped'|'waiting';
export const STATE_COLOR_LABEL:Record<StateColor,string>={pending:'진행 중',done:'완료',stopped:'중단',waiting:'대기'};
/** 표시용 상태 색: 승인 대기=주황, 종료 등=초록, 반려됨·반영 불가=빨강, 없음=회색. 요약 줄과 7단계가 함께 쓴다. */
export const getStateColor=(state?:string|null):StateColor=>{
  if(!state)return 'waiting';
  if(state==='승인 대기')return 'pending';
  if(state==='반려됨'||state==='반영 불가')return 'stopped';
  return 'done';
};

export type Tile={name:string;value:string|number;unit?:string};
/** 가능·부족·전체 수량 타일. */
export const capacityTiles=(capacity?:{processable_quantity?:number|null;shortage_quantity?:number|null}|null):Tile[]=>{
  const c=capacityBars(capacity);
  return [{name:'가능 수량',value:c.possible,unit:'개'},{name:'부족 수량',value:c.shortage,unit:'개'},{name:'전체 수량',value:c.total,unit:'개'}];
};
const won=(v:unknown)=>new Intl.NumberFormat('ko-KR',{style:'currency',currency:'KRW',maximumFractionDigits:0}).format(Number(v)||0);
/** 승인 요청 카드 타일: 고객 확정 출하, 추가 비용, 로트 추적. 값이 없으면 '-'. */
export const approvalTiles=(card?:Record<string,any>|null):Tile[]=>[
  {name:'고객 확정 출하',value:card?.shipment_at?`${formatKst(card.shipment_at)} KST`:'-'},
  {name:'추가 비용',value:card?.additional_cost==null?'-':won(card.additional_cost)},
  {name:'로트 추적',value:card?.lot_traceability||'-'}];
/** 재검증 타일: 최대 가능 수량, 부족 수량, 다음 출하 시각. 값이 없으면 '-'. */
export const revalidationTiles=(rv?:Record<string,any>|null):Tile[]=>[
  {name:'최대 가능 수량',value:rv?.maximum_processable_quantity==null?'-':rv.maximum_processable_quantity,unit:rv?.maximum_processable_quantity==null?undefined:'개'},
  {name:'부족 수량',value:rv?.shortage_quantity==null?'-':rv.shortage_quantity,unit:rv?.shortage_quantity==null?undefined:'개'},
  {name:'다음 출하 시각',value:formatKst(rv?.next_shipment_at)}];

/** 후보 라인(문자열)과 제외 라인({line,reason})을 정리한다. 후보 우선으로 중복을 없애고 형식이 다른 값은 버린다. */
export const splitLines=(candidates?:unknown,excluded?:unknown):{candidates:string[];excluded:{line:string;reason:string}[]}=>{
  const cand:string[]=[];
  for(const c of Array.isArray(candidates)?candidates:[])if(typeof c==='string'&&c&&!cand.includes(c))cand.push(c);
  const ex:{line:string;reason:string}[]=[];
  for(const x of Array.isArray(excluded)?excluded:[]){
    const line=x&&typeof x.line==='string'?x.line:'';
    if(!line||cand.includes(line)||ex.some(e=>e.line===line))continue;
    ex.push({line,reason:typeof x.reason==='string'?x.reason:''});
  }
  return {candidates:cand,excluded:ex};
};

/** 요약 줄에 보여 줄 '다음에 할 일' 한 문장. */
export const getNextAction=(state?:string|null,role?:string|null):string=>{
  if(!state)return '실행 모드를 고르고 분석 실행 버튼을 눌러 분석을 시작하세요.';
  if(state==='승인 대기')return isManager(role)?'추천안을 확인하고 승인 또는 반려를 결정하세요.':'생산계획 책임자가 추천안을 승인하거나 반려할 때까지 기다려 주세요.';
  if(state==='반려됨')return '승인이 반려되어 생산계획은 바뀌지 않았습니다. 필요하면 다시 분석을 실행하세요.';
  if(state==='반영 불가')return '승인 뒤 가용시간이 바뀌어 반영할 수 없습니다. 최신 가용시간으로 다시 분석하세요.';
  return '모의 반영이 끝났습니다. 작업·품질 안내 문안을 확인하세요.';
};

export type HistoryKind={label:string;icon:string;tone:'info'|'ok'|'danger'|'neutral'};
const HISTORY_KINDS:Record<string,HistoryKind>={
  flow_started:{label:'분석 실행',icon:'▶',tone:'info'},
  approval_approved:{label:'승인 완료',icon:'✓',tone:'ok'},
  approval_rejected:{label:'반려',icon:'✕',tone:'danger'}};
/** 이력 유형별 한국어 이름·아이콘·색. 모르는 유형은 원래 이름을 그대로 쓴다. */
export const getHistoryKind=(action:string):HistoryKind=>HISTORY_KINDS[action]??{label:action,icon:'•',tone:'neutral'};

/** actor는 start에서는 사용자 이름, approve에서는 역할이다. 둘 다 그대로 표시하되 비어 있으면 '알 수 없음'. */
export const getActorLabel=(actor?:string|null):string=>{
  const v=(actor??'').trim();
  return v||'알 수 없음';
};

/** 오프셋이 없는 ISO 문자열(SQLite naive datetime)은 UTC로 보고 'Z'를 붙인다. 해석할 수 없으면 null. */
export const normalizeOccurredAt=(value?:string|null):string|null=>{
  if(!value)return null;
  const s=value.trim();
  if(!s)return null;
  const hasZone=/(Z|[+-]\d{2}:?\d{2})$/i.test(s);
  const iso=hasZone?s:`${s.includes('T')?s:s.replace(' ','T')}Z`;
  return Number.isNaN(new Date(iso).getTime())?null:iso;
};
/** occurred_at을 KST '12/18(금) 16:00' 형식으로 바꾼다. */
export const formatOccurredAt=(value?:string|null):string=>{
  const iso=normalizeOccurredAt(value);
  return iso?formatKst(iso):'시각 미상';
};

export type HistorySource={actor:string;action:string;severity:string;entity_type:string;entity_id:string;details?:Record<string,any>;occurred_at?:string|null};
export type HistoryEntry={key:string;label:string;icon:string;tone:HistoryKind['tone'];actor:string;when:string;raw:{action:string;severity:string;entity:string;details:string}};
/** API 이력(최신순)을 화면용으로 바꾼다. 시각이 있으면 최신이 위로 오도록 안정 정렬한다. */
export const toHistoryEntries=(items:HistorySource[]):HistoryEntry[]=>{
  const t=(x:HistorySource)=>{const n=normalizeOccurredAt(x.occurred_at);return n?new Date(n).getTime():null};
  const indexed=items.map((x,i)=>({x,i,t:t(x)}));
  indexed.sort((a,b)=>(a.t!==null&&b.t!==null&&a.t!==b.t)?b.t-a.t:a.i-b.i);
  return indexed.map(({x,i})=>{const k=getHistoryKind(x.action);return {
    key:`${x.occurred_at??''}-${x.action}-${i}`,label:k.label,icon:k.icon,tone:k.tone,actor:getActorLabel(x.actor),when:formatOccurredAt(x.occurred_at),
    raw:{action:x.action,severity:x.severity,entity:`${x.entity_type} ${x.entity_id}`.trim(),details:x.details&&Object.keys(x.details).length?JSON.stringify(x.details):''}}});
};

/** 최신순 이력에서 가장 최근 '분석 실행'(flow_started)까지를 이번 실행(current)으로, 그 뒤를 이전 실행(previous)으로 나눈다. 분석 실행이 없으면 전부 current. */
export const groupByRun=<T extends {raw:{action:string}}>(entries:T[]):{current:T[];previous:T[]}=>{
  const idx=entries.findIndex(e=>e.raw.action==='flow_started');
  if(idx<0)return {current:entries,previous:[]};
  return {current:entries.slice(0,idx+1),previous:entries.slice(idx+1)};
};

/** 사용자 이름의 첫 글자(대문자). 비어 있으면 '?'. */
export const getInitial=(name?:string|null):string=>{
  const c=Array.from((name??'').trim())[0];
  return c?c.toUpperCase():'?';
};

export const HISTORY_PAGE_SIZE=5;
/** 기본은 최근 limit건만 보이고, showAll이면 전체. 추가 API 호출은 없다. */
export const splitRecent=<T,>(items:T[],showAll:boolean,limit:number=HISTORY_PAGE_SIZE):{visible:T[];hiddenCount:number}=>{
  if(showAll||items.length<=limit)return {visible:items,hiddenCount:0};
  return {visible:items.slice(0,limit),hiddenCount:items.length-limit};
};

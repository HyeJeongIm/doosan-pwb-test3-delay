import {describe,expect,it} from 'vitest';
import {barPercent,capacityBars,costBars,lineBars,getNextAction,getStateTone,getHistoryKind,getActorLabel,normalizeOccurredAt,formatOccurredAt,toHistoryEntries,splitRecent} from '../lib/view-model';

describe('barPercent',()=>{
  it('computes ratio and clamps',()=>{expect(barPercent(60,120)).toBe(50);expect(barPercent(200,100)).toBe(100);expect(barPercent(-5,100)).toBe(0)});
  it('handles zero or invalid total',()=>{expect(barPercent(5,0)).toBe(0);expect(barPercent(NaN,10)).toBe(0)});
});
describe('capacityBars',()=>{
  it('uses possible+shortage as total (60/60)',()=>{const c=capacityBars({processable_quantity:60,shortage_quantity:60});expect(c.total).toBe(120);expect(c.possiblePct).toBe(50);expect(c.shortagePct).toBe(50)});
  it('works for other quantities (108/12)',()=>{const c=capacityBars({processable_quantity:108,shortage_quantity:12});expect(c.possiblePct).toBe(90);expect(c.shortagePct).toBe(10)});
  it('is safe for missing data',()=>{expect(capacityBars(undefined)).toEqual({possible:0,shortage:0,total:0,possiblePct:0,shortagePct:0})});
});
describe('costBars',()=>{
  it('scales by max cost',()=>{const r=costBars([{plan_id:'a',additional_cost:0},{plan_id:'b',additional_cost:240000},{plan_id:'c',additional_cost:120000}]);expect(r.map(x=>x.pct)).toEqual([0,100,50])});
  it('all zero gives 0',()=>{expect(costBars([{plan_id:'a',additional_cost:0}])[0].pct).toBe(0);expect(costBars(undefined)).toEqual([])});
});
describe('lineBars',()=>{
  it('120 -> 60+60',()=>{const r=lineBars([{line:'L-A',quantity:120}],[{line:'L-A',quantity:60},{line:'L-B',quantity:60}]);expect(r.before[0].pct).toBe(100);expect(r.after.map(x=>x.pct)).toEqual([50,50])});
  it('100 -> 70+30',()=>{const r=lineBars([{line:'L-A',quantity:100}],[{line:'L-A',quantity:70},{line:'L-B',quantity:30}]);expect(r.scale).toBe(100);expect(r.before[0].pct).toBe(100);expect(r.after.map(x=>x.pct)).toEqual([70,30])});
  it('empty input',()=>{const r=lineBars(null,undefined);expect(r.before).toEqual([]);expect(r.scale).toBe(0)});
});
describe('state helpers',()=>{
  it('tones',()=>{expect(getStateTone(undefined)).toBe('waiting');expect(getStateTone('승인 대기')).toBe('current');expect(getStateTone('반려됨')).toBe('stopped');expect(getStateTone('반영 불가')).toBe('stopped');expect(getStateTone('종료')).toBe('done')});
  it('next action sentence depends on state and role',()=>{
    expect(getNextAction(undefined,'생산계획 담당자')).toContain('분석');
    expect(getNextAction('승인 대기','생산계획 책임자')).toContain('승인 또는 반려');
    expect(getNextAction('승인 대기','생산계획 담당자')).toContain('책임자');
    expect(getNextAction('반려됨')).toContain('반려');
    expect(getNextAction('반영 불가')).toContain('반영할 수 없');
    expect(getNextAction('종료')).toContain('모의 반영');
  });
});
describe('history',()=>{
  it('maps kinds',()=>{expect(getHistoryKind('flow_started')).toMatchObject({label:'분석 실행',tone:'info'});expect(getHistoryKind('approval_approved')).toMatchObject({label:'승인 완료',tone:'ok'});expect(getHistoryKind('approval_rejected')).toMatchObject({label:'반려',tone:'danger'});expect(getHistoryKind('x_y')).toMatchObject({label:'x_y',tone:'neutral'})});
  it('handles username and role actors',()=>{expect(getActorLabel('planner')).toBe('planner');expect(getActorLabel('생산계획 책임자')).toBe('생산계획 책임자');expect(getActorLabel('')).toBe('알 수 없음')});
  it('normalizes offsets',()=>{
    expect(normalizeOccurredAt('2026-12-18T07:00:00+00:00')).toBe('2026-12-18T07:00:00+00:00');
    expect(normalizeOccurredAt('2026-12-18T07:00:00')).toBe('2026-12-18T07:00:00Z');
    expect(normalizeOccurredAt('garbage')).toBeNull();expect(normalizeOccurredAt(null)).toBeNull();
  });
  it('formats KST',()=>{expect(formatOccurredAt('2026-12-18T07:00:00+00:00')).toBe('12/18(금) 16:00');expect(formatOccurredAt('2026-12-18T07:00:00')).toBe('12/18(금) 16:00');expect(formatOccurredAt(undefined)).toBe('시각 미상')});
  it('builds entries newest first',()=>{
    const base={severity:'INFO',entity_type:'flow_run',entity_id:'1',details:{}};
    const e=toHistoryEntries([{...base,actor:'planner',action:'flow_started',occurred_at:'2026-12-18T07:00:00+00:00'},{...base,actor:'생산계획 책임자',action:'approval_approved',occurred_at:'2026-12-18T08:00:00+00:00'}]);
    expect(e.map(x=>x.label)).toEqual(['승인 완료','분석 실행']);
    expect(e[0].actor).toBe('생산계획 책임자');expect(e[1].when).toBe('12/18(금) 16:00');
    expect(e[1].raw.action).toBe('flow_started');
  });
  it('splitRecent limits to 5',()=>{
    const mk=(n:number)=>Array.from({length:n},(_,i)=>i);
    expect(splitRecent(mk(0),false)).toEqual({visible:[],hiddenCount:0});
    expect(splitRecent(mk(3),false).hiddenCount).toBe(0);
    expect(splitRecent(mk(5),false).hiddenCount).toBe(0);
    const r=splitRecent(mk(12),false);expect(r.visible).toHaveLength(5);expect(r.hiddenCount).toBe(7);
    expect(splitRecent(mk(12),true)).toEqual({visible:mk(12),hiddenCount:0});
  });
});

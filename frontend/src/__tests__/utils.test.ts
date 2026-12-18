import {describe,expect,it} from 'vitest';
import {formatKst,getActionLabel,getDeadlineStatus,getModeDescription,getPlanName,getStepStatuses,MODE_OPTIONS,getStepTag,formatWorkTime} from '../lib/utils';
describe('utils',()=>{
  it('formats KST',()=>{
    expect(formatKst('2026-12-18T16:00:00+09:00')).toBe('12/18(금) 16:00');
    expect(formatKst('2026-12-18T07:00:00Z')).toBe('12/18(금) 16:00');
    expect(formatKst('2026-12-31T20:00:00Z')).toBe('01/01(금) 05:00');
    expect(formatKst('bad')).toBe('bad');
  });
  it('plan names',()=>{expect(getPlanName('PLAN-601-LB120')).toBe('L-B 전량 이관');expect(getPlanName('X')).toBe('X')});
  it('deadline',()=>{
    const d='2026-12-18T16:00:00+09:00';
    expect(getDeadlineStatus(d,d)).toBe('준수');
    expect(getDeadlineStatus('2026-12-22T16:00:00+09:00',d)).toBe('초과');
    expect(getDeadlineStatus('2026-12-17T16:00:00+09:00',d)).toBe('준수');
    expect(getDeadlineStatus(d,undefined)).toBe('확인 불가');
  });
  it('action labels',()=>{
    expect(getActionLabel('flow_started')).toBe('분석 실행');
    expect(getActionLabel('approval_approved')).toBe('승인 완료');
    expect(getActionLabel('approval_rejected')).toBe('반려');
    expect(getActionLabel('zzz')).toBe('zzz');
  });
  it('mode description',()=>{expect(getModeDescription('분석')).toContain('분석만')});
  it('mode options keep API values',()=>{
    expect(MODE_OPTIONS.map(o=>o.value)).toEqual(['분석','승인','승인 후 가용시간 변경']);
    expect(MODE_OPTIONS.map(o=>o.title)).toEqual(['분석만 실행','승인까지 진행','승인 후 가용시간이 바뀐 경우']);
    expect(MODE_OPTIONS.every(o=>o.desc.length>0)).toBe(true);
  });
  it('step tags come from FLOW_STEPS',()=>{
    expect(getStepTag([1,2])).toBe('2. 생산 여력 분석 · 3. 대체 라인 확인');
    expect(getStepTag([3])).toBe('4. 납기 영향 비교');
    expect(getStepTag([4])).toBe('5. 재배치안 승인');
    expect(getStepTag([5])).toBe('6. 생산계획 반영');
    expect(getStepTag([6])).toBe('7. 작업 일정 안내');
    expect(getStepTag([-1,7,99])).toBe('');
  });
  it('formatWorkTime',()=>{
    expect(formatWorkTime('2026-12-22T08:00:00+09:00/2026-12-22T16:00:00+09:00')).toBe('12/22(화) 08:00 ~ 16:00');
    expect(formatWorkTime('2026-12-22T08:00:00+09:00/2026-12-23T02:00:00+09:00')).toBe('12/22(화) 08:00 ~ 12/23(수) 02:00');
    expect(formatWorkTime('2026-12-22T08:00:00+09:00')).toBe('12/22(화) 08:00');
    expect(formatWorkTime('bad/worse')).toBe('bad/worse');
    expect(formatWorkTime('a/b/c')).toBe('a/b/c');
    expect(formatWorkTime('')).toBe('-');
    expect(formatWorkTime(undefined)).toBe('-');
  });
  it('next shipment format',()=>{expect(formatKst('2026-12-22T16:00:00+09:00')).toBe('12/22(화) 16:00')});
  it('steps',()=>{
    expect(getStepStatuses('승인 대기')[4]).toBe('current');
    expect(getStepStatuses('반려됨')[4]).toBe('stopped');
    expect(getStepStatuses('반영 불가')[5]).toBe('stopped');
    expect(getStepStatuses('완료').every(s=>s==='done')).toBe(true);
    expect(getStepStatuses(null).every(s=>s==='waiting')).toBe(true);
  });
});

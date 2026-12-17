import {describe,expect,it} from 'vitest';
import {formatKst,getActionLabel,getDeadlineStatus,getModeDescription,getPlanName,getStepStatuses} from '../lib/utils';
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
  it('steps',()=>{
    expect(getStepStatuses('승인 대기')[4]).toBe('current');
    expect(getStepStatuses('반려됨')[4]).toBe('stopped');
    expect(getStepStatuses('반영 불가')[5]).toBe('stopped');
    expect(getStepStatuses('완료').every(s=>s==='done')).toBe(true);
    expect(getStepStatuses(null).every(s=>s==='waiting')).toBe(true);
  });
});

// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import ModeRadioCards from '../components/ModeRadioCards';
import StatTiles from '../components/StatTiles';
import RevalidationResult from '../components/RevalidationResult';

afterEach(cleanup);

describe('ModeRadioCards',()=>{
  it('radio 3개를 표시 이름으로 보여 주고 선택값은 API 모드 이름이다',()=>{
    render(<ModeRadioCards value="분석" onChange={()=>{}}/>);
    const radios=screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios.map(r=>r.value)).toEqual(['분석','승인','승인 후 가용시간 변경']);
    expect(radios.map(r=>r.checked)).toEqual([true,false,false]);
    expect(screen.getByText('분석만 실행')).toBeTruthy();
    expect(screen.getByText('승인까지 진행')).toBeTruthy();
    expect(screen.getByText('승인 후 가용시간이 바뀐 경우')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
  it('선택하면 onChange에 API 값(표시 이름 아님)을 넘긴다',()=>{
    const onChange=vi.fn();
    render(<ModeRadioCards value="분석" onChange={onChange}/>);
    fireEvent.click(screen.getByRole('radio',{name:/승인 후 가용시간이 바뀐 경우/}));
    expect(onChange).toHaveBeenCalledWith('승인 후 가용시간 변경');
  });
  it('disabled이면 radio가 비활성화된다',()=>{
    const {container}=render(<ModeRadioCards value="승인" onChange={()=>{}} disabled/>);
    // fieldset[disabled]가 안쪽 radio를 모두 비활성화한다
    expect((container.querySelector('fieldset') as HTMLFieldSetElement).disabled).toBe(true);
    screen.getAllByRole('radio').forEach(r=>expect(r.matches(':disabled')).toBe(true));
  });
});

describe('StatTiles',()=>{
  it('이름과 값, 단위를 보여 준다',()=>{
    const {container}=render(<StatTiles tiles={[{name:'가능 수량',value:108,unit:'개'},{name:'다음 출하 시각',value:'12/22(화) 16:00'}]} label="수치"/>);
    expect(container.querySelectorAll('.stat-tile').length).toBe(2);
    expect(screen.getByText('가능 수량')).toBeTruthy();
    expect(screen.getByText('개')).toBeTruthy();
    expect(screen.getByText('12/22(화) 16:00')).toBeTruthy();
  });
  it('빈 배열이면 타일이 없다',()=>{
    const {container}=render(<StatTiles tiles={[]}/>);
    expect(container.querySelectorAll('.stat-tile').length).toBe(0);
  });
});

describe('RevalidationResult',()=>{
  const rv={status:'FAILED',approved_availability_version:'v1',latest_availability_version:'v2',maximum_processable_quantity:100,shortage_quantity:20,next_shipment_at:'2026-12-22T16:00:00+09:00'};
  it('빨간 배너와 API 응답의 숫자 타일을 보여 준다',()=>{
    const {container}=render(<RevalidationResult revalidation={rv}/>);
    expect(screen.getByRole('heading',{name:'재검증 결과'})).toBeTruthy();
    expect(container.querySelector('.banner-danger')).not.toBeNull();
    expect(screen.getByText('6. 생산계획 반영')).toBeTruthy();
    const tiles=within(screen.getByLabelText('재검증 수치'));
    expect(tiles.getByText('100')).toBeTruthy();
    expect(tiles.getByText('20')).toBeTruthy();
    expect(tiles.getByText('12/22(화) 16:00')).toBeTruthy();
  });
  it('값이 비어 있어도 깨지지 않는다',()=>{
    render(<RevalidationResult revalidation={{}}/>);
    expect(within(screen.getByLabelText('재검증 수치')).getAllByText('-').length).toBe(3);
  });
});

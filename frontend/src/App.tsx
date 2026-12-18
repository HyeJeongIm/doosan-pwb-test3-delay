import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {useState} from 'react';
import {AuthProvider, useAuth} from './lib/auth-context';
import {apiClient, Flow, HistoryItem} from './lib/api-client';
import {getModeDescription} from './lib/utils';
import {getInitial} from './lib/view-model';
import LoginCard from './components/LoginCard';
import SummaryBar from './components/SummaryBar';
import StepProgress from './components/StepProgress';
import AnalysisResult from './components/AnalysisResult';
import CandidateTable from './components/CandidateTable';
import ApprovalCard from './components/ApprovalCard';
import HistoryTimeline from './components/HistoryTimeline';

function RequireAuth({children}:{children:React.ReactNode}){
  const {user,loading}=useAuth();
  if(loading)return <p>세션 확인 중…</p>;
  return user?<>{children}</>:<Navigate to="/login" replace/>;
}

function Dashboard(){
  const {user,logout}=useAuth();
  const [mode,setMode]=useState('분석');
  const [flow,setFlow]=useState<Flow|null>(null);
  const [history,setHistory]=useState<HistoryItem[]>([]);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const run=async()=>{
    setLoading(true);setError('');
    try{
      const next=await apiClient.start(mode,'CORR-MO-601-001');
      setFlow(next);
      setHistory((await apiClient.history(next.correlation_id)).items);
    }catch(e){setError(e instanceof Error?e.message:'처리 실패')}
    finally{setLoading(false)}
  };
  const decide=async(decision:'APPROVED'|'REJECTED')=>{
    if(!flow)return;
    setLoading(true);
    try{
      const next=await apiClient.approve(flow.correlation_id,decision);
      setFlow(next);
      setHistory((await apiClient.history(next.correlation_id)).items);
    }catch(e){setError(e instanceof Error?e.message:'승인 처리 실패')}
    finally{setLoading(false)}
  };
  const r=flow?.result;
  const card=r?.comparison?.approval_card;
  return <div className="app-layout">
    <header className="app-header">
      <div className="app-header-inner">
        <span className="app-brand">라인 재배치</span>
        <div className="app-user">
          <span className="avatar" aria-hidden="true">{getInitial(user?.username)}</span>
          <span className="app-user-text">{[user?.username,user?.role].filter(Boolean).join(' · ')}</span>
          <button type="button" className="btn-outline" onClick={logout}>로그아웃</button>
        </div>
      </div>
    </header>
    <main className="app-main">
      <h1 className="page-title">생산 납기 지연 대응</h1>
      <SummaryBar state={flow?.state} role={user?.role}/>
      <StepProgress state={flow?.state}/>
      <section className="card" aria-labelledby="run-title">
        <div className="card-head">
          <h2 id="run-title" className="section-title">회복안 실행</h2>
          <p className="section-desc">실행 모드를 고른 뒤 버튼을 누르면 현재 상태와 추천안을 불러옵니다.</p>
        </div>
        <label>실행 모드
          <select aria-describedby="mode-desc" value={mode} onChange={e=>setMode(e.target.value)}><option>분석</option><option>승인</option><option>승인 후 가용시간 변경</option></select>
        </label>
        <p id="mode-desc" className="section-desc">{getModeDescription(mode)}</p>
        <div className="btn-row"><button disabled={loading} onClick={run}>{loading?'처리 중…':'분석/상태 조회'}</button></div>
        {error&&<p className="error" role="alert">{error}</p>}
      </section>
      {r&&<>
        <div className="two-col">
          <AnalysisResult capacity={r.capacity} eligibility={r.eligibility}/>
          <CandidateTable alternatives={r.comparison?.alternatives} recommended={r.comparison?.recommended_plan} deadline={card?.shipment_at}/>
        </div>
        <ApprovalCard card={card} recommended={r.comparison?.recommended_plan} state={flow?.state} role={user?.role} loading={loading} onDecide={decide}/>
        {r.simulation&&<section className="card">
          <div className="card-head"><h2 className="section-title">모의 반영 결과</h2><p className="section-desc">{r.simulation.simulation_id} · 실제 APS/WMS 변경 없음</p></div>
          <dl className="kv">{r.simulation.changed_assignments.map((a:any)=><div key={a.lot_id} style={{display:'contents'}}><dt>{a.line}</dt><dd>{a.quantity}개 / {a.work_time}<small>{a.lot_id}</small></dd></div>)}</dl>
          <h3>작업·품질 안내 문안</h3>
          <p>{r.notices.work_instruction}</p>
          <p>{r.notices.quality_notice}</p>
        </section>}
        {r.revalidation&&<section className="card">
          <div className="card-head"><h2 className="section-title">재검증 결과</h2><p className="section-desc">승인 뒤 가용시간 버전이 바뀌어 다시 검증한 결과입니다.</p></div>
          <dl className="kv">
            <dt>검증 상태</dt><dd>{r.revalidation.status}</dd>
            <dt>가용시간 버전</dt><dd>{r.revalidation.approved_availability_version} ≠ {r.revalidation.latest_availability_version}</dd>
            <dt>최대 가능 수량</dt><dd>{r.revalidation.maximum_processable_quantity}개</dd>
            <dt>부족 수량</dt><dd>{r.revalidation.shortage_quantity}개</dd>
            <dt>다음 출하</dt><dd>{r.revalidation.next_shipment_at}</dd>
          </dl>
          <p>계획 변경 없음 · 작업/품질 안내 생성 금지</p>
        </section>}
        <HistoryTimeline items={history}/>
      </>}
    </main>
  </div>;
}

export default function App(){
  return <BrowserRouter><AuthProvider><Routes>
    <Route path="/login" element={<LoginCard/>}/>
    <Route path="/" element={<RequireAuth><Dashboard/></RequireAuth>}/>
    <Route path="*" element={<Navigate to="/"/>}/>
  </Routes></AuthProvider></BrowserRouter>;
}

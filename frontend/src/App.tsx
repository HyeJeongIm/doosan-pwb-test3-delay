import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {useState} from 'react';
import {AuthProvider, useAuth} from './lib/auth-context';
import {apiClient, Flow, HistoryItem} from './lib/api-client';
import {getInitial} from './lib/view-model';
import LoginCard from './components/LoginCard';
import SummaryBar from './components/SummaryBar';
import StepProgress from './components/StepProgress';
import AnalysisResult from './components/AnalysisResult';
import CandidateTable from './components/CandidateTable';
import ApprovalCard from './components/ApprovalCard';
import HistoryTimeline from './components/HistoryTimeline';
import ModeRadioCards from './components/ModeRadioCards';
import SimulationResult from './components/SimulationResult';
import RevalidationResult from './components/RevalidationResult';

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
          <h2 id="run-title" className="section-title">재배치안 분석</h2>
          <p className="section-desc">실행 모드를 고른 뒤 버튼을 누르면 현재 상태와 추천안을 불러옵니다.</p>
        </div>
        <ModeRadioCards value={mode} onChange={setMode} disabled={loading}/>
        <div className="btn-row"><button disabled={loading} onClick={run}>{loading?'분석 중…':'분석 실행'}</button></div>
        {error&&<p className="error" role="alert">{error}</p>}
      </section>
      {!r&&<section className="empty-card" aria-label="실행 전 안내"><p>분석 실행을 누르면 생산 여력, 후보 비교, 승인 요청이 여기에 표시됩니다</p></section>}
      {r&&<>
        <AnalysisResult capacity={r.capacity} eligibility={r.eligibility}/>
        <CandidateTable alternatives={r.comparison?.alternatives} recommended={r.comparison?.recommended_plan} deadline={card?.shipment_at}/>
        <ApprovalCard card={card} recommended={r.comparison?.recommended_plan} state={flow?.state} role={user?.role} loading={loading} onDecide={decide}/>
        {r.simulation&&<SimulationResult simulation={r.simulation} notices={r.notices}/>}
        {r.revalidation&&<RevalidationResult revalidation={r.revalidation}/>}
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

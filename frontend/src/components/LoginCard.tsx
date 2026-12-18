import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useAuth} from '../lib/auth-context';

// 시연용 계정(README와 동일). 버튼을 누르면 입력 칸만 채우고 로그인은 사용자가 직접 누른다.
const DEMO_ACCOUNTS=[
  {label:'담당자',username:'planner',password:'planner123!',role:'생산계획 담당자'},
  {label:'책임자',username:'manager',password:'manager123!',role:'생산계획 책임자'}];

export default function LoginCard(){
  const {login}=useAuth();
  const nav=useNavigate();
  const [username,setUsername]=useState('planner');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    setError('');
    try{await login(username,password);nav('/')}
    catch(err){setError(err instanceof Error?err.message:'로그인에 실패했습니다.')}
  };
  return <main className="login-page">
    <section className="login-card" aria-labelledby="login-title">
      <div className="card-head">
        <h1 id="login-title" className="page-title">두산 라인 재배치 지원</h1>
        <p className="section-desc">생산 납기 지연 시 라인 재배치안을 확인하고 승인하는 생산계획 사용자 로그인입니다.</p>
      </div>
      <form onSubmit={submit}>
        <label>사용자 이름<input name="username" autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)}/></label>
        <div className="card-head">
          <label>비밀번호<input name="password" type="password" autoComplete="current-password" aria-invalid={error?true:undefined} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          {error&&<p role="alert" className="error field-error">{error}</p>}
        </div>
        <button className="btn-block">로그인</button>
      </form>
    </section>
    <section className="demo" aria-labelledby="demo-title">
      <h2 id="demo-title" className="section-title">시연용 계정</h2>
      <p className="section-desc">버튼을 누르면 입력 칸이 채워집니다. 이어서 로그인을 누르세요.</p>
      <div className="btn-row">
        {DEMO_ACCOUNTS.map(a=><button type="button" key={a.username} className="btn-outline" onClick={()=>{setUsername(a.username);setPassword(a.password);setError('')}}>{a.label}</button>)}
      </div>
      <dl className="kv">
        {DEMO_ACCOUNTS.map(a=><div key={a.username} style={{display:'contents'}}><dt>{a.label}</dt><dd>{a.username} / {a.password}<small>{a.role}</small></dd></div>)}
      </dl>
    </section>
  </main>;
}

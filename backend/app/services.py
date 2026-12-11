from __future__ import annotations
import hashlib
from datetime import timedelta, timezone
from collections import defaultdict
_login_attempts: dict[str, list[float]] = defaultdict(list)
import bcrypt, jwt
from fastapi import HTTPException
from sqlalchemy.orm import Session
from .adapters import MockWorkflowAdapter
from .config import settings
from .models import AuditLog, FlowRun, SessionRecord, User, now
from .repositories import AuditRepository, FlowRepository, SessionRepository, UserRepository
class AuditService:
 def __init__(self,db:Session): self.repo=AuditRepository(db)
 def record(self,cid:str,actor:str,action:str,entity_type:str,entity_id:str,details:dict, severity:str="INFO"):
  return self.repo.add(AuditLog(correlation_id=cid,actor=actor,action=action,severity=severity,entity_type=entity_type,entity_id=entity_id,details=details))
class AuthService:
 def __init__(self,db:Session): self.db=db; self.users=UserRepository(db); self.sessions=SessionRepository(db); self.audit=AuditService(db)
 def login(self,username:str,password:str,cid:str):
  import time
  attempts=_login_attempts[username]; now_seconds=time.time(); attempts[:]=[item for item in attempts if now_seconds-item<60]
  if len(attempts)>=5: raise HTTPException(429,"로그인 시도가 너무 많습니다. 잠시 후 다시 시도하세요.")
  user=self.users.by_username(username)
  if not user or not bcrypt.checkpw(password.encode(),user.password_hash.encode()): attempts.append(now_seconds); self.audit.record(cid,username,"login_failed","user",username,{},"WARN"); raise HTTPException(401,"사용자 이름 또는 비밀번호가 올바르지 않습니다.")
  token=jwt.encode({"sub":user.id,"exp":now()+timedelta(minutes=settings.session_minutes)},settings.jwt_secret_key,algorithm="HS256"); self.sessions.add(SessionRecord(user_id=user.id,token_hash=hashlib.sha256(token.encode()).hexdigest(),expires_at=now()+timedelta(minutes=settings.session_minutes))); self.audit.record(cid,user.username,"login_success","user",user.id,{}); return token,user
 def user_from_token(self,token:str):
  try: payload=jwt.decode(token,settings.jwt_secret_key,algorithms=["HS256"])
  except jwt.PyJWTError: raise HTTPException(401,"유효하지 않은 세션입니다.")
  row=self.sessions.by_hash(hashlib.sha256(token.encode()).hexdigest())
  if not row or row.revoked or _aware(row.expires_at) < now(): raise HTTPException(401,"만료되었거나 해지된 세션입니다.")
  row.last_activity_at=now(); self.db.commit(); return self.db.get(User,payload["sub"])
def _aware(d):
 return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
class FlowService:
 def __init__(self,db:Session): self.db=db; self.repo=FlowRepository(db); self.audit=AuditService(db); self.adapter=MockWorkflowAdapter()
 def start(self,mode:str,cid:str,actor:str):
  result=self.adapter.execute(mode); row=self.repo.by_correlation(cid)
  if row: row.execution_mode=mode; row.state=result["state"]; row.payload=result; self.db.commit()
  else: row=self.repo.save(FlowRun(correlation_id=cid,execution_mode=mode,state=result["state"],payload=result))
  self.audit.record(cid,actor,"flow_started","flow_run",row.id,{"mode":mode,"state":row.state}); return result
 def approve(self,cid:str,decision:str,actor:str):
  if actor!="생산계획 책임자": raise HTTPException(403,"생산계획 책임자만 승인 또는 반려할 수 있습니다.")
  row=self.repo.by_correlation(cid)
  if not row: raise HTTPException(404,"승인 대기 중인 흐름이 없습니다.")
  if row.state != "승인 대기": raise HTTPException(409,"승인 대기 상태의 승인 카드만 판단할 수 있습니다.")
  if decision=="REJECTED": payload={**row.payload,"state":"반려됨","plan_changed":False}; row.state="반려됨"; row.payload=payload; self.db.commit(); self.audit.record(cid,actor,"approval_rejected","flow_run",row.id,{}); return payload
  result=self.adapter.execute(row.execution_mode,True); row.state=result["state"]; row.payload=result; self.db.commit(); self.audit.record(cid,actor,"approval_approved","flow_run",row.id,{"approval_id":"APR-601","simulation":result.get("simulation",{}).get("simulation_id")}); return result
 def history(self,cid:str): return self.audit.repo.list(cid)

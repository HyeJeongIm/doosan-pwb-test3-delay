from __future__ import annotations
from sqlalchemy import select
from sqlalchemy.orm import Session
from .models import AuditLog, FlowRun, SessionRecord, User
class UserRepository:
 def __init__(self,db:Session): self.db=db
 def by_username(self,name:str): return self.db.scalar(select(User).where(User.username==name))
class SessionRepository:
 def __init__(self,db:Session): self.db=db
 def add(self,row:SessionRecord): self.db.add(row); self.db.commit(); self.db.refresh(row); return row
 def by_hash(self,value:str): return self.db.scalar(select(SessionRecord).where(SessionRecord.token_hash==value))
class FlowRepository:
 def __init__(self,db:Session): self.db=db
 def save(self,row:FlowRun): self.db.add(row); self.db.commit(); self.db.refresh(row); return row
 def by_correlation(self,value:str): return self.db.scalar(select(FlowRun).where(FlowRun.correlation_id==value))
class AuditRepository:
 def __init__(self,db:Session): self.db=db
 def add(self,row:AuditLog): self.db.add(row); self.db.commit(); return row
 def list(self,correlation_id:str): return list(self.db.scalars(select(AuditLog).where(AuditLog.correlation_id==correlation_id).order_by(AuditLog.occurred_at.desc())))

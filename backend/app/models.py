from __future__ import annotations
import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from .database import Base
def now() -> datetime: return datetime.now(timezone.utc)
class User(Base):
    __tablename__="users"; id: Mapped[str]=mapped_column(String(36),primary_key=True,default=lambda:str(uuid.uuid4())); username: Mapped[str]=mapped_column(String(80),unique=True,index=True); password_hash: Mapped[str]=mapped_column(String(128)); role: Mapped[str]=mapped_column(String(40),index=True); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now); updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now,onupdate=now)
class SessionRecord(Base):
    __tablename__="session_records"; id: Mapped[str]=mapped_column(String(36),primary_key=True,default=lambda:str(uuid.uuid4())); user_id: Mapped[str]=mapped_column(ForeignKey("users.id"),index=True); token_hash: Mapped[str]=mapped_column(String(64),unique=True,index=True); expires_at: Mapped[datetime]=mapped_column(DateTime(timezone=True)); last_activity_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now); revoked: Mapped[bool]=mapped_column(Boolean,default=False); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now); updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now,onupdate=now)
class FlowRun(Base):
    __tablename__="flow_runs"; id: Mapped[str]=mapped_column(String(36),primary_key=True,default=lambda:str(uuid.uuid4())); correlation_id: Mapped[str]=mapped_column(String(100),unique=True,index=True); execution_mode: Mapped[str]=mapped_column(String(40)); state: Mapped[str]=mapped_column(String(80),index=True); payload: Mapped[dict]=mapped_column(JSON,default=dict); created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now); updated_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now,onupdate=now)
class AuditLog(Base):
    __tablename__="audit_logs"; id: Mapped[str]=mapped_column(String(36),primary_key=True,default=lambda:str(uuid.uuid4())); correlation_id: Mapped[str]=mapped_column(String(100),index=True); actor: Mapped[str]=mapped_column(String(80)); action: Mapped[str]=mapped_column(String(100),index=True); severity: Mapped[str]=mapped_column(String(20)); entity_type: Mapped[str]=mapped_column(String(80)); entity_id: Mapped[str]=mapped_column(String(100)); details: Mapped[dict]=mapped_column(JSON,default=dict); occurred_at: Mapped[datetime]=mapped_column(DateTime(timezone=True),default=now,index=True)

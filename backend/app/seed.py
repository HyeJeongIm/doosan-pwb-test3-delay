from __future__ import annotations
import bcrypt
from sqlalchemy import select
from .database import SessionLocal
from .models import User
def seed():
 db=SessionLocal()
 try:
  if not db.scalar(select(User).where(User.username=="planner")):
   db.add_all([User(username="planner",password_hash=bcrypt.hashpw(b"planner123!",bcrypt.gensalt(rounds=12)).decode(),role="생산계획 담당자"),User(username="manager",password_hash=bcrypt.hashpw(b"manager123!",bcrypt.gensalt(rounds=12)).decode(),role="생산계획 책임자")]); db.commit()
 finally: db.close()

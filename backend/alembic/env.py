from __future__ import annotations
import os
from alembic import context
from sqlalchemy import create_engine
from app.database import Base
from app import models
config=context.config
target_metadata=Base.metadata
def run_migrations_online():
 url=os.getenv("DATABASE_URL","sqlite:///./app.db")
 engine=create_engine(url,connect_args={"check_same_thread":False} if url.startswith("sqlite") else {})
 with engine.connect() as connection:
  context.configure(connection=connection,target_metadata=target_metadata,render_as_batch=True)
  with context.begin_transaction(): context.run_migrations()
run_migrations_online()

from __future__ import annotations
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base, get_db
from app.main import app

@pytest.fixture()
def test_db():
    engine=create_engine("sqlite:///:memory:",connect_args={"check_same_thread":False},poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session=sessionmaker(bind=engine)()
    try: yield session
    finally: session.close(); Base.metadata.drop_all(engine)

@pytest.fixture()
def client(test_db):
    def override():
        try: yield test_db
        finally: pass
    app.dependency_overrides[get_db]=override
    yield app
    app.dependency_overrides.clear()

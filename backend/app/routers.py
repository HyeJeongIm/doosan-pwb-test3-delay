from __future__ import annotations
from fastapi import APIRouter, Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from .database import get_db
from .schemas import ApprovalRequest, AuditOut, FlowOut, LoginRequest, LoginResponse, Page, RunRequest, UserOut
from .services import AuthService, FlowService, _aware
router=APIRouter(prefix="/api/v1"); security=HTTPBearer()
def current_user(credentials:HTTPAuthorizationCredentials=Depends(security),db:Session=Depends(get_db)): return AuthService(db).user_from_token(credentials.credentials)
@router.post("/auth/login",response_model=LoginResponse)
def login(body:LoginRequest,request:Request,db:Session=Depends(get_db)):
 token,user=AuthService(db).login(body.username,body.password,request.state.correlation_id); return {"access_token":token,"user":user}
@router.get("/me",response_model=UserOut)
def me(user=Depends(current_user)): return user
@router.post("/flows",response_model=FlowOut)
def start_flow(body:RunRequest,db:Session=Depends(get_db),user=Depends(current_user)):
 result=FlowService(db).start(body.execution_mode,body.correlation_id,user.username); return {"correlation_id":body.correlation_id,"execution_mode":body.execution_mode,"state":result["state"],"plan_changed":result.get("plan_changed",False),"result":result}
@router.post("/flows/{correlation_id}/approval",response_model=FlowOut)
def approval(correlation_id:str,body:ApprovalRequest,db:Session=Depends(get_db),user=Depends(current_user)):
 result=FlowService(db).approve(correlation_id,body.decision,user.role); return {"correlation_id":correlation_id,"execution_mode":"승인","state":result["state"],"plan_changed":False,"result":result}
@router.get("/flows/{correlation_id}",response_model=FlowOut)
def flow(correlation_id:str,db:Session=Depends(get_db),user=Depends(current_user)):
 row=FlowService(db).repo.by_correlation(correlation_id)
 if not row: from fastapi import HTTPException; raise HTTPException(404,"처리 이력이 없습니다.")
 return {"correlation_id":row.correlation_id,"execution_mode":row.execution_mode,"state":row.state,"plan_changed":row.payload.get("plan_changed",False),"result":row.payload}
@router.get("/flows/{correlation_id}/history",response_model=Page)
def history(correlation_id:str,page:int=1,page_size:int=20,db:Session=Depends(get_db),user=Depends(current_user)):
 rows=FlowService(db).history(correlation_id); items=[{"correlation_id":x.correlation_id,"actor":x.actor,"action":x.action,"severity":x.severity,"entity_type":x.entity_type,"entity_id":x.entity_id,"details":x.details,"occurred_at":_aware(x.occurred_at).isoformat()} for x in rows]; return {"items":items[(page-1)*page_size:page*page_size],"total":len(items),"page":page,"page_size":page_size}

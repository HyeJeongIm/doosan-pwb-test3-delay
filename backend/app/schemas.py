from __future__ import annotations
from typing import Any, Literal
from pydantic import BaseModel, Field
Mode=Literal["분석","승인","승인 후 가용시간 변경"]
class LoginRequest(BaseModel): username: str=Field(min_length=1,max_length=80); password: str=Field(min_length=8,max_length=128)
class UserOut(BaseModel): id:str; username:str; role:str
class LoginResponse(BaseModel): access_token:str; token_type:Literal["bearer"]="bearer"; user:UserOut
class RunRequest(BaseModel): execution_mode:Mode; correlation_id:str=Field(default="CORR-MO-601-001",min_length=1,max_length=100)
class ApprovalRequest(BaseModel): decision:Literal["APPROVED","REJECTED"]; decision_comment:str|None=Field(default=None,max_length=500)
class FlowOut(BaseModel): correlation_id:str; execution_mode:str; state:str; plan_changed:bool=False; result:dict[str,Any]
class Page(BaseModel): items:list[Any]; total:int; page:int; page_size:int
class AuditOut(BaseModel): correlation_id:str; actor:str; action:str; severity:str; entity_type:str; entity_id:str; details:dict[str,Any]

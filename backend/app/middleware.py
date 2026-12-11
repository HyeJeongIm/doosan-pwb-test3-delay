from __future__ import annotations
import uuid
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
class CorrelationMiddleware(BaseHTTPMiddleware):
 async def dispatch(self,request:Request,call_next):
  cid=request.headers.get("X-Correlation-ID") or str(uuid.uuid4()); request.state.correlation_id=cid
  response=await call_next(request); response.headers["X-Correlation-ID"]=cid; return response
async def value_error_handler(request:Request,exc:ValueError): return JSONResponse(status_code=400,content={"detail":"요청 값이 올바르지 않습니다.","status_code":400})
async def generic_error_handler(request:Request,exc:Exception): return JSONResponse(status_code=500,content={"detail":"서버 처리 중 오류가 발생했습니다.","status_code":500})

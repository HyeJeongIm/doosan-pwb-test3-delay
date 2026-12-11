from __future__ import annotations
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .middleware import CorrelationMiddleware, generic_error_handler, value_error_handler
from .routers import router
from .seed import seed
@asynccontextmanager
async def lifespan(app:FastAPI):
 if settings.seed_demo: seed()
 yield
app=FastAPI(title="두산 라인 재배치 지원",version="1.0.0",lifespan=lifespan)
app.add_middleware(CorrelationMiddleware); app.add_middleware(CORSMiddleware,allow_origins=settings.cors_origins_list,allow_credentials=True,allow_methods=["GET","POST"],allow_headers=["Authorization","Content-Type","X-Correlation-ID"])
async def validation_error_handler(request: Request, exc: RequestValidationError): return JSONResponse(status_code=422,content={"detail":"요청 형식 또는 값이 올바르지 않습니다.","status_code":422})
app.add_exception_handler(ValueError,value_error_handler); app.add_exception_handler(RequestValidationError,validation_error_handler); app.add_exception_handler(Exception,generic_error_handler); app.include_router(router)
@app.get("/health")
def health(): return {"status":"ok"}

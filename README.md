# doosan-pwb-test3-delay

> **MO-601 시나리오 시연 앱입니다.** Process Studio Blueprint(Production Line Rebalancing Agents)로 설계하고 IBM Product Workbench가 생성했습니다.
> 외부 시스템(SAP PP/MM·APS·MES·설비보전·그룹웨어 메신저)과 Agent 계산은 MO-601 시나리오 데이터로 대신합니다.
> 화면의 숫자(가능 60개·부족 60개, 분할안 120,000원, 최대 108개·부족 12개 등)는 계산 결과가 아니라 `backend/app/adapters.py`에 적힌 시나리오 값이며, 다른 주문을 넣어도 같은 결과가 나옵니다.

두산 Test3 (생산 납기 지연 자동화) - MO-601 생산라인 재배치 지원 앱 (FastAPI + React). 외부 연동은 모두 모의(Mock)이며 실제 작업지시/통지는 전송하지 않습니다.

## Windows에서 실행

필요한 것: [Git for Windows](https://git-scm.com/download/win)(Git Bash 포함), [Python 3.11 이상](https://www.python.org/downloads/), [Node.js 22.12 이상](https://nodejs.org/)

```
git clone https://github.com/HyeJeongIm/doosan-pwb-test3-delay.git
cd doosan-pwb-test3-delay
start.bat
```

- 명령 프롬프트(cmd)에서는 `start.bat`, PowerShell에서는 `.\start.bat`으로 실행합니다.
- `start.bat`은 Git Bash로 `start.sh`를 실행합니다. 처음에는 패키지 설치로 몇 분 걸릴 수 있습니다.
- 브라우저에서 http://127.0.0.1:5173 을 엽니다. 서버 상태는 http://127.0.0.1:9000/health 입니다.
- Windows 방화벽 허용 창이 뜨면 취소해도 내 PC에서 여는 데는 문제없습니다.
- 종료: 실행한 창에서 Ctrl+C를 누르고 창을 닫습니다. (`stop.bat`은 화면 서버를 끄지 못할 수 있습니다.)
- 창이 아무 말 없이 닫히면 `python --version`(3.11 이상), `node --version`(22.12 이상)을 확인하세요.
- macOS/Linux에서는 `sh start.sh`로 실행합니다(실행 권한이 없어 `./start.sh`는 거부될 수 있습니다).

## 로컬 실행

### 1) start.sh (Python 3.11+, Node 22.12+)
```
./start.sh          # Windows: start.bat
```
- UI: http://127.0.0.1:5173 · API 상태: http://127.0.0.1:9000/health
- 계정: 담당자 `planner` / `planner123!`, 책임자 `manager` / `manager123!`
- 종료: `./stop.sh`

### 2) Docker Compose
```
export JWT_SECRET_KEY=원하는-비밀키
docker compose up --build      # UI: http://localhost
```

### 3) 수동 실행 (백엔드)
```
cd backend
python -m venv .venv && ./.venv/bin/pip install ".[dev]"
cp dev.env .env
./.venv/bin/alembic upgrade head
./.venv/bin/python -c "from app.seed import seed; seed()"
./.venv/bin/uvicorn app.main:app --port 9000
```

## 테스트
```
cd backend && ./.venv/bin/python -m pytest tests/
cd frontend && npm install && npx vitest --run
```

## MO-601 데모 순서
1. `planner`로 로그인합니다.
2. 실행 모드 **분석**: 비교안 3개 중 추천 `PLAN-601-LA60-LB60`(L-A 60 + L-B 60, 납기 2026-12-18 16:00, 추가비용 120,000원)과 승인 카드가 표시되며 상태는 `승인 대기`, 계획은 변경되지 않습니다.
3. 실행 모드 **승인**: `승인 대기`로 시작합니다. `manager`(생산계획 책임자)로 로그인해 승인하면 모의 시뮬레이션(SIM-601)과 모의 작업지시/품질 안내가 생성되고 상태가 `종료`가 됩니다. 담당자 계정의 승인은 403입니다.
4. 실행 모드 **승인 후 가용시간 변경**: 승인 후 재검증이 실패하여 `반영 불가`가 됩니다(가능 수량 108, 부족 12, 다음 출고 2026-12-22 16:00).
5. 이력 조회(`/api/v1/flows/{correlation_id}/history`)에서 감사 로그를 확인합니다.

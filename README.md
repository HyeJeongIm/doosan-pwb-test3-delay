# doosan-pwb-test3-delay

> **MO-601 시나리오 시연 앱입니다.** Process Studio Blueprint(Production Line Rebalancing Agents)로 설계하고 IBM Product Workbench가 생성했습니다.
> 외부 시스템(SAP PP/MM·APS·MES·설비보전·그룹웨어 메신저)과 Agent 계산은 MO-601 시나리오 데이터로 대신합니다.
> 화면의 숫자(가능 60개·부족 60개, 분할안 120,000원, 최대 108개·부족 12개 등)는 계산 결과가 아니라 `backend/app/adapters.py`에 적힌 시나리오 값이며, 다른 주문을 넣어도 같은 결과가 나옵니다.

두산 Test3 (생산 납기 지연 자동화) - MO-601 생산라인 재배치 지원 앱 (FastAPI + React). 외부 연동은 모두 모의(Mock)이며 실제 작업지시/통지는 전송하지 않습니다.

## 실행

필요한 것: Git, Python 3.11 이상, Node.js 22.12 이상

```
git clone https://github.com/HyeJeongIm/doosan-pwb-test3-delay.git
cd doosan-pwb-test3-delay
sh start.sh          # Windows: start.bat
```
- 처음 실행할 때는 패키지 설치로 몇 분 걸립니다.
- UI: http://127.0.0.1:5173 · API 상태: http://127.0.0.1:9000/health
- 계정: 담당자 `planner` / `planner123!`, 책임자 `manager` / `manager123!`
- 종료: 실행한 터미널에서 Ctrl+C
- 시작하자마자 끝나면 `python3 --version`(3.11 이상)과 `node --version`(22.12 이상)을 확인하세요.

## 다른 실행 방법

### Docker Compose
```
export JWT_SECRET_KEY=원하는-비밀키
docker compose up --build      # UI: http://localhost
```

### 수동 실행 (백엔드)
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
- frontend 단위 테스트는 화면 표시용 함수(`frontend/src/lib/utils.ts`, `frontend/src/lib/view-model.ts`)의 시각 형식·안 이름·단계 상태·막대 비율·이력 변환 검증을 포함합니다.
- 화면 흐름 검증은 backend(9000)와 frontend(5200)를 띄운 뒤 루트에서 `npx playwright test`로 실행합니다.

## 화면 구성
- **로그인**: 가운데 400px 카드에 서비스 이름과 한 줄 설명, 입력 칸 2개, '로그인' 버튼이 있습니다. 오류는 비밀번호 칸 아래에 나옵니다. 카드 아래 '시연용 계정'의 담당자·책임자 버튼을 누르면 입력 칸이 채워집니다(비밀번호 기본값은 비어 있음).
- **요약 줄**: 대상 주문(MO-601), 현재 상태 배지, 다음에 할 일 한 문장을 맨 위에 보여 줍니다.
- **진행 단계**: 7단계가 가로로 표시되고, 단계마다 완료 / 진행 중 / 중단 / 대기가 색과 글자로 구분됩니다.
- **회복안 실행**: 실행 모드를 고르면 그 모드가 무엇을 하는지 설명 한 줄이 아래에 나옵니다.
- **Agent 계산 결과**: 가능 수량과 부족 수량을 전체(가능+부족) 대비 막대와 숫자로 보여 주고, 후보 라인과 제외 라인(사유)을 항목 이름과 값으로 나눠 보여 줍니다. 계산 원문(예: `floor((360−60)/5)=60`)은 '계산 근거 보기'를 펼쳐야 보입니다.
- **후보 비교**: 안 이름은 한국어(원안 유지 / L-B 전량 이관 / L-A·L-B 분할), 시각은 `12/18(금) 16:00` 형식(KST)입니다. 추가 비용은 가로 막대, 납기는 '준수'(초록)·'초과'(빨강) 배지로 보이고 추천안 행이 강조됩니다.
- **승인 요청 카드**: 변경 전·후 라인별 수량을 막대로 나란히 보여 줍니다. 책임자에게는 승인(채움)·반려(테두리) 버튼이, 담당자에게는 '생산계획 책임자 승인 대기 중' 안내와 비활성 버튼이 보입니다.
- **처리 이력**: 최신 기록이 위에 오는 타임라인입니다. 유형별 아이콘·색, 한국어 이름, 누가(사용자 이름 또는 역할), 언제(`12/18(금) 16:00`, KST)를 보여 줍니다. 가장 최근 '분석 실행'부터의 기록을 '이번 실행'으로 기본 표시하고, 이전 기록은 '이전 실행 보기'로 엽니다(추가 API 호출 없음). 화면은 왼쪽 사이드바 없이 상단 고정 헤더와 최대 1200px 본문으로 구성됩니다. 원래 이름(`flow_started` 등)과 등급(INFO 등)은 항목을 눌러 펼친 상세에만 나옵니다.

막대와 비율은 모두 API 응답 값에서 계산하며(차트 라이브러리 없이 CSS로 그림), 처리 이력 응답에는 `occurred_at`(오프셋 포함 ISO 8601) 필드가 추가되었습니다. 그 밖의 API 경로와 응답 값(`PLAN-601-LA60-LB60`, `2026-12-18T16:00:00+09:00` 등)은 그대로입니다.

## MO-601 데모 순서
1. `planner`로 로그인합니다.
2. 실행 모드 **분석**: 비교안 3개 중 추천 'L-A·L-B 분할'(`PLAN-601-LA60-LB60`, L-A 60 + L-B 60, 납기 12/18(금) 16:00, 추가비용 120,000원)과 승인 카드가 표시되며 상태는 `승인 대기`, 계획은 변경되지 않습니다. 진행 단계는 5번 '재배치안 승인'이 진행 중으로 표시됩니다.
3. 실행 모드 **승인**: `승인 대기`로 시작합니다. `manager`(생산계획 책임자)로 로그인해 승인하면 모의 시뮬레이션(SIM-601)과 모의 작업지시/품질 안내가 생성되고 상태가 `종료`가 됩니다. 담당자 계정에는 승인·반려 버튼 대신 '생산계획 책임자 승인 대기 중' 안내가 보이고, API로 직접 승인을 보내도 403입니다.
4. 실행 모드 **승인 후 가용시간 변경**: 승인 후 재검증이 실패하여 `반영 불가`가 됩니다(가능 수량 108, 부족 12, 다음 출고 2026-12-22 16:00).
5. 이력 조회(`/api/v1/flows/{correlation_id}/history`)에서 감사 로그를 확인합니다.

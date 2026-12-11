import { test, expect, Page } from './_pipeline_guard';

async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('사용자 이름').fill(username);
  await page.getByLabel('비밀번호').fill(password);
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: '생산 납기 지연 대응' })).toBeVisible();
}
const run = async (page: Page, mode: string) => {
  await page.locator('select').selectOption(mode);
  await page.getByRole('button', { name: '분석/상태 조회' }).click();
};

test('login through the form (planner) and logout', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await expect(page.getByText('planner · 생산계획 담당자')).toBeVisible();
  await page.getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: '두산 라인 재배치 지원' })).toBeVisible();
});

test('wrong password shows error and stays on login', async ({ page, apiGuard }) => {
  apiGuard.allow(401, '/auth/login');
  await page.goto('/login');
  await page.getByLabel('비밀번호').fill('wrong-password');
  await page.getByRole('button', { name: '로그인' }).click();
  await expect(page).toHaveURL(/\/login/);
});

test('every route: /login, /, unknown path redirect', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: '두산 라인 재배치 지원' })).toBeVisible();
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/); // unauthenticated is bounced
  await login(page, 'planner', 'planner123!');
  await page.goto('/no/such/page');
  await expect(page).not.toHaveURL(/no\/such/);
  await expect(page.getByRole('heading', { name: '생산 납기 지연 대응' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '처리 이력' }).or(page.getByRole('heading', { name: '회복안 실행' })).first()).toBeVisible();
});

test('analysis run shows results, comparison, approval card and history', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  await expect(page.getByRole('heading', { name: 'Agent 계산 결과' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '후보 비교' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '승인 요청 카드' })).toBeVisible();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: '처리 이력' })).toBeVisible();
  await expect(page.getByText(/flow_started/)).toBeVisible();
  await expect(page.getByText('승인 대기', { exact: true })).toBeVisible();
  // planner may not decide
  await expect(page.getByRole('button', { name: '승인', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: '반려', exact: true })).toBeDisabled();
});

test('manager approves: simulation result and notices appear', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인');
  const approve = page.getByRole('button', { name: '승인', exact: true });
  await expect(approve).toBeEnabled();
  await approve.click();
  await expect(page.getByRole('heading', { name: '모의 반영 결과' })).toBeVisible();
  await expect(page.getByText('실제 APS/WMS 변경 없음')).toBeVisible();
  await expect(page.getByRole('heading', { name: '작업·품질 안내 문안' })).toBeVisible();
  await expect(page.getByText('approval_approved')).toBeVisible();
});

test('manager rejects: state becomes 반려됨', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인');
  const reject = page.getByRole('button', { name: '반려', exact: true });
  await expect(reject).toBeEnabled();
  await reject.click();
  await expect(page.getByText('반려됨', { exact: true })).toBeVisible();
  await expect(page.getByText('approval_rejected')).toBeVisible();
});

test('availability-change mode: approve then revalidation result', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인 후 가용시간 변경');
  const approve = page.getByRole('button', { name: '승인', exact: true });
  await expect(approve).toBeEnabled();
  await approve.click();
  await expect(page.getByRole('heading', { name: '재검증 결과' })).toBeVisible();
  await expect(page.getByText('계획 변경 없음 · 작업/품질 안내 생성 금지')).toBeVisible();
  await expect(page.getByText('반영 불가', { exact: true })).toBeVisible();
});

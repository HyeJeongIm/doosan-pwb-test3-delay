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

// 같은 correlation_id를 재사용해 이력이 누적되므로 항상 최신(맨 위) 항목만 펼친다.
// 승인/반려는 상태를 먼저 갱신한 뒤 이력을 다시 불러오므로, 기대하는 한국어 이름이 맨 위에 올 때까지 기다린 뒤 누른다.
const expandLatestHistory = async (page: Page, label: string) => {
  const latest = page.locator('.timeline .tl-toggle').first();
  await expect(latest).toContainText(label);
  await latest.click();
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
  // 원래 이름과 등급은 기본 화면(DOM)에 없고, 항목을 눌러 펼쳐야 보인다.
  await expect(page.getByText(/flow_started/)).toHaveCount(0);
  await expect(page.getByText('INFO', { exact: true })).toHaveCount(0);
  await expandLatestHistory(page, '분석 실행');
  await expect(page.getByText(/flow_started/)).toBeVisible();
  await expect(page.getByText('INFO', { exact: true })).toBeVisible();
  await expect(page.getByText('승인 대기', { exact: true })).toBeVisible();
  await expect(page.getByText('생산계획 책임자 승인 대기 중')).toBeVisible();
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
  await expect(page.getByText('approval_approved')).toHaveCount(0);
  await expandLatestHistory(page, '승인 완료');
  await expect(page.getByText('approval_approved')).toBeVisible();
});

test('manager rejects: state becomes 반려됨', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인');
  const reject = page.getByRole('button', { name: '반려', exact: true });
  await expect(reject).toBeEnabled();
  await reject.click();
  await expect(page.getByText('반려됨', { exact: true })).toBeVisible();
  await expect(page.getByText('approval_rejected')).toHaveCount(0);
  await expandLatestHistory(page, '반려');
  await expect(page.getByText('approval_rejected')).toBeVisible();
  await expect(page.getByRole('button', { name: '반려', exact: true })).toHaveCount(0);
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

test('login screen: demo account buttons fill the inputs, password starts empty', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('비밀번호')).toHaveValue('');
  await expect(page.getByRole('heading', { name: '시연용 계정' })).toBeVisible();
  await page.getByRole('button', { name: '책임자', exact: true }).click();
  await expect(page.getByLabel('사용자 이름')).toHaveValue('manager');
  await expect(page.getByLabel('비밀번호')).toHaveValue('manager123!');
  await page.getByRole('button', { name: '담당자', exact: true }).click();
  await expect(page.getByLabel('사용자 이름')).toHaveValue('planner');
  await expect(page.getByLabel('비밀번호')).toHaveValue('planner123!');
});

test('history shows 5 items, then the rest on demand (no extra API call needed)', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  for (let i = 0; i < 6; i++) {
    await run(page, '분석');
    await expect(page.getByRole('heading', { name: '처리 이력' })).toBeVisible();
  }
  const toggles = page.locator('.timeline .tl-toggle');
  await expect(toggles).toHaveCount(5);
  await page.getByRole('button', { name: /이전 이력 더 보기/ }).click();
  expect(await toggles.count()).toBeGreaterThan(5);
});

for (const width of [1280, 768]) {
  test(`dashboard has no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await login(page, 'planner', 'planner123!');
    await run(page, '분석');
    await expect(page.getByRole('heading', { name: '승인 요청 카드' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

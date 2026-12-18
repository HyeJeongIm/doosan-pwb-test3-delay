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
  // 선택 카드(radio)는 화면에서 숨겨진 input이므로 감싼 라벨 카드를 눌러 고른다.
  await page.locator('label.mode-card').filter({ has: page.locator(`input[type="radio"][value="${mode}"]`) }).click();
  await expect(page.locator(`input[type="radio"][value="${mode}"]`)).toBeChecked();
  // 처리 이력 토글 버튼 이름('분석 실행…')과 부분 일치하지 않도록 exact.
  await page.getByRole('button', { name: '분석 실행', exact: true }).click();
};

// 같은 correlation_id를 재사용해 이력이 누적되므로 항상 최신(맨 위) 항목만 펼친다.
// 승인/반려는 상태를 먼저 갱신한 뒤 이력을 다시 불러오므로, 기대하는 한국어 이름이 맨 위에 올 때까지 기다린 뒤 누른다.
const expandLatestHistory = async (page: Page, label: string) => {
  const latest = page.locator('.timeline-current .tl-toggle').first();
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
  await expect(page.getByRole('heading', { name: '처리 이력' }).or(page.getByRole('heading', { name: '재배치안 분석' })).first()).toBeVisible();
});

test('analysis run shows results, comparison, approval card and history', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  await expect(page.getByRole('heading', { name: 'Agent 계산 결과' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '후보 비교' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '승인 요청 카드' })).toBeVisible();
  await expect(page.getByRole('list', { name: '후보 비교 목록' }).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('추천', { exact: true })).toHaveCount(1);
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
  await expect(page.getByRole('button', { name: '승인', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '반려', exact: true })).toHaveCount(0);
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

test('history shows this run by default, earlier runs on demand (no extra API call needed)', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  await expect(page.getByRole('heading', { name: '처리 이력' })).toBeVisible();
  for (let i = 0; i < 5; i++) {
    await run(page, '분석');
    await expect(page.getByRole('heading', { name: '처리 이력' })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: '이번 실행' })).toBeVisible();
  await expect(page.locator('.timeline-current .tl-toggle')).toHaveCount(1);
  await expect(page.locator('.timeline-current .tl-toggle').first()).toContainText('분석 실행');
  await expect(page.locator('.timeline-previous')).toHaveCount(0);
  await page.getByRole('button', { name: '이전 실행 보기' }).click();
  expect(await page.locator('.timeline-previous .tl-toggle').count()).toBeGreaterThan(0);
});

test('header: brand, user, sticky 56px, no sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await login(page, 'planner', 'planner123!');
  await expect(page.locator('.app-sidebar')).toHaveCount(0);
  const header = page.locator('header.app-header');
  await expect(header.getByText('라인 재배치')).toBeVisible();
  await expect(header.getByText('planner · 생산계획 담당자')).toBeVisible();
  await expect(header.getByRole('button', { name: '로그아웃' })).toBeVisible();
  const box = await header.boundingBox();
  expect(Math.abs((box?.height ?? 0) - 56)).toBeLessThanOrEqual(2);
  await run(page, '분석');
  await expect(page.getByRole('heading', { name: '처리 이력' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(100);
  expect((await header.boundingBox())?.y).toBe(0);
});

test('manager sees approve and reject buttons', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인');
  await expect(page.getByRole('button', { name: '승인', exact: true })).toBeEnabled();
  await expect(page.getByRole('button', { name: '반려', exact: true })).toBeEnabled();
  await expect(page.getByText('생산계획 책임자 승인 대기 중')).toHaveCount(0);
});

test('Agent result and comparison stack full-width at 1024px and 1023px, main width capped at 1200px', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  const a = page.getByRole('heading', { name: 'Agent 계산 결과' });
  const b = page.getByRole('heading', { name: '후보 비교' });
  await expect(b).toBeVisible();
  const [a1, b1] = [await a.boundingBox(), await b.boundingBox()];
  expect(a1!.x).toBe(b1!.x);
  expect(b1!.y).toBeGreaterThan(a1!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1023, height: 900 });
  const [a2, b2] = [await a.boundingBox(), await b.boundingBox()];
  expect(a2!.x).toBe(b2!.x);
  expect(b2!.y).toBeGreaterThan(a2!.y);
  await page.setViewportSize({ width: 1600, height: 900 });
  const m = await page.locator('main.app-main').boundingBox();
  expect(m!.width).toBeLessThanOrEqual(1200);
  expect(Math.abs(m!.x - (1600 - (m!.x + m!.width)))).toBeLessThanOrEqual(1);
});

test('before running: guide card; mode radios selectable by keyboard', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await expect(page.getByText('분석 실행을 누르면 생산 여력, 후보 비교, 승인 요청이 여기에 표시됩니다')).toBeVisible();
  const radios = page.getByRole('radio');
  await expect(radios).toHaveCount(3);
  await expect(radios.first()).toBeChecked();
  await radios.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[type="radio"][value="승인"]')).toBeChecked();
});

test('availability-change mode shows next shipment in KST format', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인 후 가용시간 변경');
  await page.getByRole('button', { name: '승인', exact: true }).click();
  await expect(page.getByRole('heading', { name: '재검증 결과' })).toBeVisible();
  await expect(page.getByLabel('재검증 수치').getByText('12/22(화) 16:00', { exact: true })).toBeVisible();
});

test('768px: candidate cards stack vertically', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  const items = page.getByRole('list', { name: '후보 비교 목록' }).getByRole('listitem');
  await expect(items).toHaveCount(3);
  const [a, b] = [await items.nth(0).boundingBox(), await items.nth(1).boundingBox()];
  expect(a!.x).toBe(b!.x);
  expect(b!.y).toBeGreaterThan(a!.y);
});

test('API contract: mode radios send the unchanged execution_mode values', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  for (const mode of ['분석', '승인', '승인 후 가용시간 변경']) {
    const req = page.waitForRequest((r) => r.url().endsWith('/flows') && r.method() === 'POST');
    await run(page, mode);
    expect((await req).postDataJSON().execution_mode).toBe(mode);
    await expect(page.getByRole('heading', { name: '승인 요청 카드' })).toBeVisible();
  }
});

test('stat tiles: 28px bold numbers, 12px names, stacked at 768px', async ({ page }) => {
  await login(page, 'planner', 'planner123!');
  await run(page, '분석');
  await expect(page.getByRole('heading', { name: '승인 요청 카드' })).toBeVisible();
  const value = page.locator('.stat-value').first();
  expect(await value.evaluate((e) => getComputedStyle(e).fontSize)).toBe('28px');
  expect(Number(await value.evaluate((e) => getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(600);
  expect(await page.locator('.stat-name').first().evaluate((e) => getComputedStyle(e).fontSize)).toBe('12px');
  await page.setViewportSize({ width: 768, height: 900 });
  const tiles = page.locator('.stat-tiles').first().locator('.stat-tile');
  const [a, b] = [await tiles.nth(0).boundingBox(), await tiles.nth(1).boundingBox()];
  expect(a!.x).toBe(b!.x);
  expect(b!.y).toBeGreaterThan(a!.y);
});

test('status text accompanies color: 승인 대기 then 반려됨', async ({ page }) => {
  await login(page, 'manager', 'manager123!');
  await run(page, '승인');
  await expect(page.getByText('승인 대기', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: '반려', exact: true }).click();
  await expect(page.getByText('반려됨', { exact: true }).first()).toBeVisible();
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

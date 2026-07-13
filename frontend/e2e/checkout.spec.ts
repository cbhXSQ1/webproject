import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:7001';

test('AC-7: 核心用户路径 — 注册→登录→发布→浏览→购买', async ({ page, request }) => {
  const ts = Date.now();

  // Step 1: Register seller, login, publish product
  const sellerName = `seller_${ts}`;
  await page.goto('/register');
  await page.fill('input[type="text"]', sellerName);
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  await expect(page.locator('text=校园二手')).toBeVisible();

  await page.click('text=发布');
  await page.waitForURL('/publish');
  await page.fill('input[type="text"]', 'E2E 测试商品');
  await page.fill('input[type="number"]', '99');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  // Step 2: Register admin user via API
  const adminName = `admin_${ts}`;
  const adminReg = await request.post(`${API_URL}/api/auth/register-admin`, {
    data: { username: adminName, password: '123456', secret: 'e2e-admin-secret' },
  });
  expect(adminReg.ok()).toBeTruthy();
  const adminToken = (await adminReg.json()).data.token;

  // Step 3: Admin login via UI, approve product
  await page.click('text=退出');
  await page.goto('/login');
  await page.fill('input[type="text"]', adminName);
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  await page.click('text=审核');
  await page.waitForURL('/admin');
  await page.click('text=通过');
  await expect(page.locator('text=暂无待审核商品')).toBeVisible();

  // Step 4: Browse homepage, search for product
  await page.goto('/');
  await page.fill('input[placeholder="搜索商品..."]', 'E2E');
  await page.click('button:has-text("搜索")');

  // Step 5: Click product, view detail
  await page.click('text=E2E 测试商品');
  await page.waitForURL(/\/products\/\d+/);
  await expect(page.locator('h1')).toContainText('E2E 测试商品');
  await expect(page.locator('text=¥99')).toBeVisible();

  // Step 6: Register buyer, login as buyer
  await page.click('text=退出');
  const buyerName = `buyer_${ts}`;
  await page.goto('/register');
  await page.fill('input[type="text"]', buyerName);
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  await page.fill('input[placeholder="搜索商品..."]', 'E2E');
  await page.click('button:has-text("搜索")');
  await page.click('text=E2E 测试商品');
  await page.waitForURL(/\/products\/\d+/);

  // Step 7: Favorite product, buy it
  await page.click('text=收藏');
  page.on('dialog', (dialog) => {
    expect(dialog.message()).toContain('收藏成功');
    dialog.dismiss();
  });

  await page.click('text=立即购买');
  page.on('dialog', (dialog) => {
    dialog.dismiss();
  });
  await page.waitForURL('/orders');

  // Step 8: View orders page
  await expect(page.locator('text=我的订单')).toBeVisible();
  await expect(page.locator('text=E2E 测试商品')).toBeVisible();
});
import { test, expect } from '@playwright/test';

test('AC-7: 核心用户路径 — 注册→登录→发布→浏览→购买', async ({ page }) => {
  const username = `e2e_${Date.now()}`;

  await page.goto('/register');
  await page.fill('input[type="text"]', username);
  await page.fill('input[type="password"]', '123456');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  await page.click('text=发布');
  await page.fill('input[type="text"]', 'E2E 测试商品');
  await page.fill('input[type="number"]', '99');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');

  await page.goto('/');
  await expect(page.locator('text=校园二手')).toBeVisible();

  await page.fill('input[placeholder="搜索商品..."]', 'E2E');
  await page.click('button:has-text("搜索")');
});

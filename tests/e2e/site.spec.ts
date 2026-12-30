import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const FULL = 'http://127.0.0.1:4173';
const EMPTY = 'http://127.0.0.1:4174';
const PAGES = [
  ['首页', `${FULL}/`],
  ['首页-空', `${EMPTY}/`],
  ['列表', `${FULL}/notes/`],
  ['列表-空', `${EMPTY}/notes/`],
  ['文章', `${FULL}/notes/kitchen-sink/`],
  ['标签', `${FULL}/notes/tags/${encodeURIComponent('C++ 笔记')}/`],
  ['404', `${FULL}/no-such-page/`],
] as const;

for (const width of [320, 375, 600, 1280])
  for (const [name, url] of PAGES)
    test(`${name} ${width}px：不溢出、无报错、无障碍`, async ({ page }, info) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => r.status() >= 400 && r.url() !== url && errors.push(`${r.status()} ${r.url()}`));
      await page.setViewportSize({ width, height: 2400 });
      await page.goto(url, { waitUntil: 'networkidle' });

      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      // 三份稿纸只显示一份，且红笔不能跑出屏幕
      await expect(page.locator('.sheet:visible')).toHaveCount(1);
      const outside = await page.locator('.pen:visible').evaluateAll((els) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1; }).map((e) => e.textContent));
      expect(outside).toEqual([]);
      expect(errors).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
      await page.screenshot({ path: `tests/.out/shots/${info.title.split('：')[0].replace(' ', '-')}.png` });
    });

test('批注开关可以用键盘操作，收起后正文还在', async ({ page }) => {
  await page.goto(`${EMPTY}/`);
  const toggle = page.getByRole('switch', { name: '红笔批注' });
  const pens = page.locator('.pen:visible');
  expect(await pens.count()).toBeGreaterThan(5);
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).not.toBeChecked();
  await expect(pens).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '自我介绍' })).toBeAttached();
  await page.keyboard.press('Space');
  await expect(pens).not.toHaveCount(0);
});

test('从首页走到文章，再从标签回到列表', async ({ page }) => {
  await page.goto(`${FULL}/`);
  await page.getByRole('link', { name: /^测试/ }).click();
  await expect(page).toHaveURL(/kitchen-sink/);
  await page.getByRole('link', { name: '前端' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('标签：前端');
  await page.getByRole('link', { name: '全部笔记' }).click();
  await expect(page.locator('time')).toHaveCount(7);
  await page.getByRole('link', { name: '中文文件名' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('中文文件名');
});

test('网址打错时返回 404 页，并能回首页', async ({ page }) => {
  const response = await page.goto(`${FULL}/notes/nope/`);
  expect(response?.status()).toBe(404);
  await page.getByRole('link', { name: '回首页' }).click();
  await expect(page).toHaveURL(`${FULL}/`);
});

test('小屏上代码块和表格能用键盘横向滚动', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(`${FULL}/notes/kitchen-sink/`);
  for (const box of [page.locator('.prose pre'), page.locator('.table-scroll')]) {
    await box.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => box.evaluate((e) => e.scrollLeft)).toBeGreaterThan(0);
  }
});

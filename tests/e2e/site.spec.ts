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
  ['错题本', `${FULL}/mistakes/`],
  ['错题本-空', `${EMPTY}/mistakes/`],
  ['404', `${FULL}/no-such-page/`],
] as const;

for (const width of [320, 375, 600, 1280])
  for (const [name, url] of PAGES)
    test(`${name} ${width}px：不溢出、无报错、无障碍`, async ({ page }, info) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('response', (r) => r.status() >= 400 && r.url() !== url && errors.push(`${r.status()} ${r.url()}`));
      await page.setViewportSize({ width, height: 3200 });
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

test('点项目名会新开标签页，原页面不动', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'ok' }));
  await page.goto(`${EMPTY}/`);
  const [opened] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'chernolll.github.io' }).click()]);
  await opened.waitForLoadState();
  expect(opened.url()).toBe('https://github.com/chernolll/chernolll.github.io');
  await expect(page).toHaveURL(`${EMPTY}/`);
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

test.describe('草稿纸', () => {
  type Page = import('@playwright/test').Page;
  /** 画布上有颜色的像素数 */
  const inked = (page: Page) => page.locator('scratch-pad canvas').evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
    return n;
  });
  const drag = async (page: Page) => {
    const canvas = page.locator('scratch-pad canvas');
    await canvas.scrollIntoViewIfNeeded();
    const box = (await canvas.boundingBox())!;
    await page.mouse.move(box.x + 40, box.y + 60);
    await page.mouse.down();
    await page.mouse.move(box.x + 200, box.y + 100, { steps: 8 });
    await page.mouse.up();
  };

  test('画、撤销、擦掉全部、橡皮，刷新后还在', async ({ page }) => {
    await page.goto(`${EMPTY}/`);
    const undo = page.getByRole('button', { name: '撤销' });
    await expect(undo).toBeDisabled();
    await drag(page);
    const line = await inked(page);
    expect(line).toBeGreaterThan(100);

    await page.reload();
    await expect.poll(() => inked(page)).toBe(line);

    await page.getByRole('button', { name: '擦掉全部' }).click();
    expect(await inked(page)).toBe(0);
    await undo.click();
    expect(await inked(page)).toBe(line);

    await page.getByText('橡皮', { exact: true }).click();
    await drag(page);
    expect(await inked(page)).toBeLessThan(line / 4);
  });

  test('存储内容损坏时照样能用', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('scratch-pad', '{坏了'));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${EMPTY}/`);
    await drag(page);
    expect(await inked(page)).toBeGreaterThan(100);
    expect(errors).toEqual([]);
  });

  test.describe('触屏', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 800 } });
    test('点开始之前手指滑过不会画，也不挡滚动', async ({ page }) => {
      await page.goto(`${EMPTY}/`);
      const canvas = page.locator('scratch-pad canvas');
      await canvas.scrollIntoViewIfNeeded();
      const touch = async () => {
        const box = (await canvas.boundingBox())!;
        const cdp = await page.context().newCDPSession(page);
        const at = (x: number, y: number) => [{ x: box.x + x, y: box.y + y }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(40, 40) });
        for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(40 + i * 15, 40 + i * 4) });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      await touch();
      expect(await inked(page)).toBe(0);
      await page.getByRole('button', { name: '点这里开始画' }).tap();
      await touch();
      expect(await inked(page)).toBeGreaterThan(50);
      // 画完后的第一次点击不能被浏览器吞掉
      await touch();
      const undo = page.getByRole('button', { name: '撤销' });
      await undo.tap();
      await undo.tap();
      await expect.poll(() => inked(page)).toBe(0); // 触摸变成点击要一点时间
      await touch();
      await page.getByRole('button', { name: '画完了' }).tap();
      await expect(page.getByRole('button', { name: '点这里开始画' })).toBeVisible();
    });
  });
});

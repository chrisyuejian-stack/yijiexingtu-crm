import { test, expect } from '@playwright/test';
import { createHarness, controller } from './helpers.mjs';

const IOS_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const WECHAT_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.48(0x1800302b) NetType/WIFI Language/zh_CN';

async function newAuthedContext(browser, info, extra = {}) {
  const ctx = await browser.newContext({
    baseURL: info.project.use.baseURL,
    viewport: info.project.use.viewport,
    isMobile: info.project.use.isMobile,
    hasTouch: info.project.use.hasTouch,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    ...extra,
  });
  const session = await ctx.request.post('/__e2e/session?role=supervisor', { headers: controller() });
  expect(session.ok()).toBeTruthy();
  return ctx;
}

test('SCN-017 顶部 PWA 安装提示栏：Android 一键安装、iOS Safari 三步引导、微信引导、14 天关闭与 standalone 隐藏', async ({ browser, request }, info) => {
  const h = await createHarness(browser, request, info, 'attendance', ['supervisor']);
  const m = h.manifest;
  const mobile = info.project.name === 'mobile';
  const extraContexts = [];

  try {
    await test.step('01 Android/桌面原生 beforeinstallprompt：点击主按钮调用 prompt() 并自动隐藏', async () => {
      const p = await h.go('supervisor');
      // 桌面无 beforeinstallprompt 且非 iOS/Android/微信时静默不打扰
      await expect(p.locator('[data-pwa-banner]')).toHaveCount(0);

      await p.evaluate(() => {
        window.__pwaPromptCalls = 0;
        const ev = new Event('beforeinstallprompt', { cancelable: true });
        ev.prompt = async () => {
          window.__pwaPromptCalls += 1;
        };
        ev.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
        window.dispatchEvent(ev);
      });

      const banner = p.locator('[data-pwa-banner]');
      await expect(banner).toBeVisible();
      await expect(banner).toHaveAttribute('data-pwa-env', 'native');

      // 常规文档流置顶，位于 .v-head 之上，且不造成横向溢出
      const bannerBox = await banner.boundingBox();
      const headBox = await p.locator('.v-head').boundingBox();
      expect(bannerBox).toBeTruthy();
      expect(headBox).toBeTruthy();
      expect(bannerBox.y + bannerBox.height).toBeLessThanOrEqual(headBox.y + 2);
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();

      const btnName = mobile ? '一键安装' : '安装应用';
      await banner.getByRole('button', { name: btnName, exact: true }).click();
      await expect(banner).toHaveCount(0);
      expect(await p.evaluate(() => window.__pwaPromptCalls)).toBe(1);
    });

    await test.step('02 iPhone Safari：展示三步视觉引导抽屉，关闭后按 slug 持久化 14 天不重弹', async () => {
      const ctx = await newAuthedContext(browser, info, { userAgent: IOS_SAFARI_UA });
      extraContexts.push(ctx);
      const p = await ctx.newPage();

      // 登录页不展示安装条（避免误装根应用）
      await p.goto(`/${m.slug}/login`);
      await expect(p.locator('[data-pwa-banner]')).toHaveCount(0);

      await p.goto(`/${m.slug}/app/`);
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      const banner = p.locator('[data-pwa-banner]');
      await expect(banner).toBeVisible();
      await expect(banner).toHaveAttribute('data-pwa-env', 'ios-safari');
      expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();

      // 手机端验证不遮挡底栏
      if (mobile) {
        const tabbarBox = await p.locator('.v-tabbar').boundingBox();
        expect(tabbarBox).toBeTruthy();
        expect(tabbarBox.y + tabbarBox.height).toBeLessThanOrEqual(info.project.use.viewport.height + 1);
      }

      await banner.getByRole('button', { name: '安装步骤', exact: true }).click();
      const guide = p.locator('[data-pwa-guide="ios-safari"]');
      await expect(guide).toBeVisible();
      await expect(guide.locator('.v-pwa-step')).toHaveCount(3);
      await expect(guide.locator('svg.v-pwa-svg').first()).toBeVisible();
      await guide.getByRole('button', { name: '我知道了', exact: true }).click();
      await expect(guide).toBeHidden();

      // 点击关闭并验证 14 天冷却持久化
      await banner.getByRole('button', { name: '关闭安装提示', exact: true }).click();
      await expect(banner).toHaveCount(0);
      const stored = await p.evaluate((slug) => localStorage.getItem('yjxt_pwa_dismiss:' + slug), m.slug);
      expect(stored).toBeTruthy();
      expect(typeof JSON.parse(stored).at).toBe('number');

      await p.reload();
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');
      await expect(p.locator('[data-pwa-banner]')).toHaveCount(0);

      // 手机端「更多」菜单保留随时手动唤起安装引导
      if (mobile) {
        await p.locator('.v-tabbar').getByRole('button', { name: '更多', exact: true }).click();
        await p.locator('.v-more-sheet').getByRole('button', { name: '安装到桌面', exact: true }).click();
        await expect(p.locator('[data-pwa-guide="ios-safari"]')).toBeVisible();
      }
    });

    await test.step('03 微信内置浏览器：展示复制链接与右上角引导，不触发原生安装', async () => {
      const ctx = await newAuthedContext(browser, info, { userAgent: WECHAT_UA });
      extraContexts.push(ctx);
      const p = await ctx.newPage();

      await p.goto(`/${m.slug}/app/`);
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      const banner = p.locator('[data-pwa-banner]');
      await expect(banner).toBeVisible();
      await expect(banner).toHaveAttribute('data-pwa-env', 'wechat');
      await expect(banner.getByRole('button', { name: '复制链接', exact: true })).toBeVisible();
      await banner.getByRole('button', { name: '打开步骤', exact: true }).click();
      const guide = p.locator('[data-pwa-guide="wechat"]');
      await expect(guide).toBeVisible();
      await expect(guide).toContainText('右上角');
      await guide.getByRole('button', { name: '我知道了', exact: true }).click();
    });

    await test.step('04 已安装 standalone 模式：永不展示安装提示栏', async () => {
      const ctx = await newAuthedContext(browser, info, { userAgent: IOS_SAFARI_UA });
      extraContexts.push(ctx);
      await ctx.addInitScript(() => {
        Object.defineProperty(navigator, 'standalone', { configurable: true, get: () => true });
      });
      const p = await ctx.newPage();
      await p.goto(`/${m.slug}/app/`);
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');
      await expect(p.locator('[data-pwa-banner]')).toHaveCount(0);
    });

    await h.healthy();
  } finally {
    for (const ctx of extraContexts) await ctx.close().catch(() => {});
    await h.close();
  }
});

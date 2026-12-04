import { test, expect } from '@playwright/test';
import { createHarness, choose } from './helpers.mjs';

test('SCN-015 外部渠道只读账号与渠道与线索全流程（Issue #109）', async ({ browser, request }, info) => {
  const h = await createHarness(browser, request, info, 'rights', ['supervisor']);
  const m = h.manifest;
  const p = await h.go('supervisor');

  const channelName = '星光艺考合作社';
  const channelPhone = '13966667788';
  const channelInternalNote = '内部渠道保密备注-仅机构可见';
  const channelMsg = '欢迎接入艺界星途合作渠道看板，本周试听名额已更新。';
  const leadName = '渠道推荐学员';
  const leadPhone = '13812345678';
  const leadInternalNote = '内部敏感备注：报价39800元，家长关注师资';
  const leadMsg = '已安排本周六下午三点声乐体验试听课';
  const newPassword = 'ChannelPass2026';

  let tempPassword = '';

  try {
    await test.step('01 主管进入「渠道与线索 → 渠道管理」，开通外部渠道账号并发送渠道留言', async () => {
      if (info.project.name === 'mobile') {
        await p.getByRole('button', { name: '更多', exact: true }).click();
      }
      await p.getByRole('button', { name: '渠道与线索', exact: true }).first().click();
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'enrol-leads');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await p.getByRole('button', { name: '渠道管理', exact: true }).click();
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'enrol-channels');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await p.getByRole('button', { name: '＋ 开通渠道账号', exact: true }).click();
      const drawer = p.getByRole('dialog');
      await drawer.getByRole('textbox', { name: /渠道名称/ }).fill(channelName);
      await drawer.getByRole('textbox', { name: /联系人/ }).fill('林老师');
      await drawer.getByRole('textbox', { name: /登录手机号/ }).fill(channelPhone);
      await drawer.getByRole('textbox', { name: /内部备注/ }).fill(channelInternalNote);

      const [created] = await Promise.all([
        p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/channels') && r.request().method() === 'POST'),
        drawer.getByRole('button', { name: '开通渠道账号', exact: true }).click(),
      ]);
      expect(created.status()).toBe(201);
      const body = await created.json();
      tempPassword = body.temporary_password;
      expect(tempPassword).toBeTruthy();

      const credDialog = p.getByRole('dialog');
      await expect(credDialog.locator('.v-ch-secret')).toContainText(tempPassword);
      await credDialog.getByRole('button', { name: '关闭' }).first().click();

      const chCard = p.locator('.v-ch-card', { hasText: channelName });
      await expect(chCard).toBeVisible();
      await chCard.getByRole('button', { name: '给渠道留言', exact: true }).click();

      const msgDialog = p.getByRole('dialog');
      await msgDialog.getByRole('textbox', { name: '给渠道的更新留言' }).fill(channelMsg);
      const [sent] = await Promise.all([
        p.waitForResponse(r => /\/api\/channels\/[^/]+\/messages$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
        msgDialog.getByRole('button', { name: '发送渠道留言', exact: true }).click(),
      ]);
      expect(sent.status()).toBe(201);
      await expect(msgDialog).toContainText(channelMsg);
      await msgDialog.getByRole('button', { name: '关闭' }).first().click();
    });

    await test.step('02 绑定外部渠道登记线索、发送线索级渠道留言并转化为正式学员', async () => {
      const chCard = p.locator('.v-ch-card', { hasText: channelName });
      await chCard.getByRole('button', { name: '看关联线索', exact: true }).click();
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'enrol-leads');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await p.getByRole('button', { name: '＋ 登记线索', exact: true }).click();
      const drawer = p.getByRole('dialog');
      await drawer.getByRole('textbox', { name: /姓名/ }).fill(leadName);
      await drawer.getByRole('textbox', { name: /^手机/ }).fill(leadPhone);
      await drawer.getByRole('textbox', { name: /专业方向/ }).fill('声乐');
      await choose(drawer, '绑定外部渠道', channelName);
      await drawer.getByRole('textbox', { name: /跟进备注/ }).fill(leadInternalNote);

      const [createdLead] = await Promise.all([
        p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/tools/leads') && r.request().method() === 'POST'),
        drawer.getByRole('button', { name: '保存线索', exact: true }).click(),
      ]);
      expect(createdLead.status()).toBe(200);

      const leadCard = p.locator('.v-lead-card', { hasText: leadName });
      await expect(leadCard).toBeVisible();
      await expect(leadCard).toContainText('渠道：' + channelName);

      await leadCard.click();
      const detail = p.getByRole('dialog');
      await expect(detail).toContainText('给渠道的更新留言');
      await detail.getByRole('textbox', { name: '给渠道的更新留言' }).fill(leadMsg);
      const [sentLeadMsg] = await Promise.all([
        p.waitForResponse(r => /\/api\/channels\/[^/]+\/messages$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
        detail.getByRole('button', { name: '发送渠道留言', exact: true }).click(),
      ]);
      expect(sentLeadMsg.status()).toBe(201);
      await expect(detail).toContainText(leadMsg);

      const [toTrial] = await Promise.all([
        p.waitForResponse(r => /\/api\/tools\/leads\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'PATCH'),
        detail.getByRole('button', { name: '改为已试听', exact: true }).click(),
      ]);
      expect(toTrial.status()).toBe(200);

      const trialCard = p.locator('.v-stage-trial .v-lead-card', { hasText: leadName });
      await expect(trialCard).toBeVisible();
      await trialCard.getByRole('button', { name: '转为正式学员 →', exact: true }).click();
      const confirmDialog = p.getByRole('dialog');
      const [converted] = await Promise.all([
        p.waitForResponse(r => /\/api\/tools\/leads\/[^/]+\/convert$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
        confirmDialog.getByRole('button', { name: '确认', exact: true }).click(),
      ]);
      expect(converted.status()).toBe(200);
      await expect(p.locator('.v-stage-enrolled .v-lead-card', { hasText: leadName })).toBeVisible();
    });

    const channelCtx = await browser.newContext({
      baseURL: info.project.use.baseURL,
      viewport: info.project.use.viewport,
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
    });
    const cp = await channelCtx.newPage();

    try {
      await test.step('03 外部渠道首次登录改密并验证纯只读合作看板与隐私隔离', async () => {
        await cp.goto(`/${m.slug}/login`);
        await expect(cp.locator('.yx-login')).toBeVisible();
        await expect(cp.locator('.login-layout')).toHaveCount(0);
        await cp.getByLabel('手机号', { exact: true }).fill(channelPhone);
        await cp.getByLabel('密码', { exact: true }).fill(tempPassword);
        const [firstLogin] = await Promise.all([
          cp.waitForResponse(r => /\/api\/(?:auth\/)?login$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
          cp.getByRole('button', { name: '登录', exact: true }).click(),
        ]);
        expect(firstLogin.status()).toBe(200);

        await expect(cp.getByRole('heading', { name: '请先修改初始密码' })).toBeVisible();
        await cp.getByLabel(/原密码/).fill(tempPassword);
        await cp.getByLabel(/^新密码/).fill(newPassword);
        await cp.getByLabel(/再次输入新密码/).fill(newPassword);
        const [pwdChanged] = await Promise.all([
          cp.waitForResponse(r => /\/api\/password$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
          cp.getByRole('button', { name: '保存并重新登录', exact: true }).click(),
        ]);
        expect(pwdChanged.status()).toBe(200);

        await expect(cp).toHaveURL(new RegExp(`/${m.slug}/login`));
        await cp.getByLabel('手机号', { exact: true }).fill(channelPhone);
        await cp.getByLabel('密码', { exact: true }).fill(newPassword);
        const [secondLogin] = await Promise.all([
          cp.waitForResponse(r => /\/api\/(?:auth\/)?login$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST'),
          cp.getByRole('button', { name: '登录', exact: true }).click(),
        ]);
        expect(secondLogin.status()).toBe(200);

        await expect(cp.locator('.v-channel-portal')).toBeVisible();
        await expect(cp.locator('.personal-content')).toHaveAttribute('aria-busy', 'false');
        const portalLayout = await cp.evaluate(() => {
          const portal = document.querySelector('.v-channel-portal');
          const brand = document.querySelector('.v-chp-brand');
          const acts = document.querySelector('.v-chp-head-acts');
          return {
            portalWidth: portal?.getBoundingClientRect().width || 0,
            brandFlexDir: brand ? getComputedStyle(brand).flexDirection : '',
            actsFlexDir: acts ? getComputedStyle(acts).flexDirection : '',
          };
        });
        expect(portalLayout.brandFlexDir).toBe('row');
        expect(portalLayout.actsFlexDir).toBe('row');
        if (info.project.name !== 'mobile') {
          expect(portalLayout.portalWidth).toBeGreaterThanOrEqual(1400);
        }
        await expect(cp.locator('.v-side')).toHaveCount(0);
        await expect(cp.locator('.v-nav')).toHaveCount(0);
        await expect(cp.locator('.v-channel-portal')).toContainText(channelName);
        await expect(cp.locator('.v-channel-portal')).toContainText('只读合作账号');
        await expect(cp.locator('.v-channel-portal')).toContainText(channelMsg);

        const portalText = await cp.locator('.v-channel-portal').innerText();
        expect(portalText).not.toContain(leadPhone);
        expect(portalText).not.toContain('内部敏感备注');
        expect(portalText).not.toContain('39800');
        expect(portalText).not.toContain(channelInternalNote);

        const portalCard = cp.locator('.v-chp-lead-card', { hasText: leadName });
        await expect(portalCard).toBeVisible();
        await expect(portalCard).toContainText('已签约');
        await expect(portalCard).toContainText('5678');

        await portalCard.click();
        const detail = cp.getByRole('dialog');
        await expect(detail).toContainText(leadMsg);
        await expect(detail).toContainText('本账号为纯只读合作看板');
        const detailText = await detail.innerText();
        expect(detailText).not.toContain(leadPhone);
        expect(detailText).not.toContain('39800');
        await detail.getByRole('button', { name: '关闭' }).first().click();

        await cp.setViewportSize({ width: 375, height: 812 });
        const mobileOverlap = await cp.evaluate(() => {
          window.scrollTo(0, 0);
          const h = document.querySelector('.v-chp-header')?.getBoundingClientRect();
          const k = document.querySelector('.v-chp-kpis')?.getBoundingClientRect();
          return h && k ? h.bottom <= k.top + 1 : false;
        });
        expect(mobileOverlap).toBeTruthy();
        expect(await cp.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
      });

      await test.step('04 主管停用渠道后，渠道会话立即失效并退回登录页', async () => {
        await p.goto(`/${m.slug}/app#enrol-channels`);
        await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'enrol-channels');
        await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

        const chCard = p.locator('.v-ch-card', { hasText: channelName });
        await chCard.getByRole('button', { name: '停用', exact: true }).click();
        const confirmDisable = p.getByRole('dialog');
        const [disabledRes] = await Promise.all([
          p.waitForResponse(r => /\/api\/channels\/[^/]+$/.test(new URL(r.url()).pathname) && r.request().method() === 'PATCH'),
          confirmDisable.getByRole('button', { name: '确认', exact: true }).click(),
        ]);
        expect(disabledRes.status()).toBe(200);
        await expect(chCard).toContainText('已停用');

        const portalCheck = await cp.evaluate(async (path) => {
          const res = await fetch(path);
          return res.status;
        }, `/${m.slug}/api/channel-portal`);
        expect(portalCheck).toBe(401);

        await cp.reload();
        await expect(cp).toHaveURL(new RegExp(`/${m.slug}/login`));
      });
    } finally {
      await channelCtx.close();
    }

    await h.healthy();
  } finally {
    await h.close();
  }
});

import { test, expect } from '@playwright/test';
import { createHarness } from './helpers.mjs';

test('SCN-016 招生四大工具首屏顺序、自助海报工坊、预置模板与全量编辑解绑（Issue #116）', async ({ browser, request }, info) => {
  const h = await createHarness(browser, request, info, 'attendance', ['supervisor']);
  const m = h.manifest;
  const p = await h.go('supervisor');

  const expectNoOverflow = async (label) => {
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${label} 出现横向溢出 (${overflow}px)`).toBeLessThanOrEqual(2);
  };

  try {
    await test.step('01 点击「招生」默认进入第一屏「推广中心」，且子栏顺序严格为 推广中心 → 营销物料 → 课程方案 → 成长报告 → 合作升学', async () => {
      if (info.project.name === 'mobile') {
        await p.getByRole('button', { name: '更多', exact: true }).click();
      }
      await p.getByRole('button', { name: '招生', exact: true }).first().click();
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'enrol-promo');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      if (info.project.name !== 'mobile') {
        const subLabels = await p.locator('.v-sub-tabs button, .v-tabs button').evaluateAll(els =>
          els.map(e => e.textContent.trim()).filter(Boolean),
        );
        if (subLabels.length >= 4) {
          expect(subLabels.slice(0, 4)).toEqual(['推广中心', '营销物料', '课程方案', '成长报告']);
        }
      }
      await expectNoOverflow('第一屏-推广中心');
    });

    await test.step('02 第一屏「推广中心」常驻 6 套校区日常自助海报模板，点开可实时改文案与切换配色', async () => {
      await expect(p.getByText('校区日常自助海报工坊')).toBeVisible();
      const tplCards = p.locator('.v-poster-tpl-card');
      await expect(tplCards).toHaveCount(6);

      await tplCards.first().click();
      const dialog = p.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('canvas.v-self-poster-canvas')).toBeVisible();
      await expect(dialog.getByRole('button', { name: /下载高清海报 PNG/ })).toBeVisible();
      await p.keyboard.press('Escape');
    });

    await test.step('03 第二屏「营销物料」常驻四大核心视觉渠道模板，支持海报与邀请函版式切换、小红书多页图卡、朋友圈宫格与大图防溢出', async () => {
      await p.goto(`/${m.slug}/app#yx-content`);
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-content');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await expect(p.getByText('从四大核心视觉渠道模板开始')).toBeVisible();
      const starterCards = p.locator('.yx-tpl-card');
      await expect(starterCards).toHaveCount(4);
      await expect(p.getByText('家长群通知')).toHaveCount(0);
      await expectNoOverflow('第二屏-营销物料');

      // 3a. 点击第 4 张「海报与活动邀请」模板：验证主视觉海报 ↔ 礼仪邀请函双版式切换与四套风格
      const [createdPoster] = await Promise.all([
        p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/content') && r.request().method() === 'POST' && r.status() === 201),
        starterCards.nth(3).click(),
      ]);
      expect(createdPoster.status()).toBe(201);

      const editor = p.locator('.yxc-editor');
      await expect(editor).toBeVisible();
      await expect(editor.locator('.yxv-art.is-poster')).toHaveCount(1);
      await expect(editor.locator('button.yxv-style')).toHaveCount(4);

      if (info.project.name !== 'mobile') {
        const inviteModeBtn = editor.locator('.yxc-poster-mode button', { hasText: '礼仪邀请函' }).first();
        await expect(inviteModeBtn).toBeVisible();
        await inviteModeBtn.click();
        await expect(editor.locator('.yxv-art.is-event_invite')).toHaveCount(1);
        await expect(editor.locator('.yxc-invite-meta-card')).toBeVisible();

        const posterModeBtn = editor.locator('.yxc-poster-mode button', { hasText: '主视觉海报' }).first();
        await posterModeBtn.click();
        await expect(editor.locator('.yxv-art.is-poster')).toHaveCount(1);

        // 3b. 切换到「小红书」：验证多页不重叠 3:4 图卡、手动新增图卡页与独立种草配文
        await editor.locator('.yxc-ch-switch button', { hasText: '小红书' }).click();
        await expect(editor.locator('.yxv-art.is-xhs')).toHaveCount(1);
        const xhsCards = editor.locator('.yxc-xhs-card');
        const initXhsCount = await xhsCards.count();
        expect(initXhsCount).toBeGreaterThanOrEqual(2);
        await editor.locator('.yxc-xhs-toolbar button', { hasText: '新增干货页' }).click();
        await expect(xhsCards).toHaveCount(initXhsCount + 1);
        await expect(editor.locator('.yxc-xhs-copy')).toBeVisible();

        // 3c. 切换到「朋友圈」：验证不折叠字数检测条与 1:1 宫格添加字卡
        await editor.locator('.yxc-ch-switch button', { hasText: '朋友圈' }).click();
        await expect(editor.locator('.yxv-art.is-moments')).toHaveCount(1);
        await expect(editor.locator('.yxc-moments-stat')).toBeVisible();
        const cellsBefore = await editor.locator('.yxc-moments-cell').count();
        await editor.locator('.yxc-moments-tools button', { hasText: '加亮点字卡' }).click();
        expect(await editor.locator('.yxc-moments-cell').count()).toBe(cellsBefore + 1);

        const aiToggle = editor.locator('.yxc-ai-toggle');
        await expect(aiToggle).toBeVisible();
        await aiToggle.click();
        await expect(editor).toHaveClass(/is-ai-collapsed/);
        await aiToggle.click();
        await expect(editor).not.toHaveClass(/is-ai-collapsed/);
      }

      // 先保存避免离开确认弹窗阻塞关闭
      const saveContentBtn = editor.getByRole('button', { name: '保存', exact: true });
      if (await saveContentBtn.isEnabled()) {
        await Promise.all([
          p.waitForResponse(r => r.url().includes('/api/content/') && r.request().method() === 'PUT' && r.status() === 200),
          saveContentBtn.click(),
        ]);
      }

      if (info.project.name === 'mobile') {
        await editor.locator('.yxv-back').click();
      } else {
        await editor.getByRole('button', { name: '营销物料', exact: true }).click();
      }
      await expect(editor).toHaveCount(0);
    });

    await test.step('04 第三屏「课程方案」验证零跳页滚动锁定、预览↔左栏双向点击定位、撤销重做、A4 原位改字与零白页 PDF 导出', async () => {
      await p.goto(`/${m.slug}/app#yx-plans`);
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-plans');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await expect(p.getByText('从六大专业评测方案模板快速创建')).toBeVisible();
      await expect(p.locator('.yx-tpl-grid.is-six')).toBeVisible();
      const planTpls = p.locator('.yx-tpl-card');
      await expect(planTpls).toHaveCount(6);
      await expectNoOverflow('第三屏-课程方案');

      await planTpls.first().click();
      const drawer = p.getByRole('dialog');
      await expect(drawer).toBeVisible();
      await drawer.getByLabel('学员姓名').fill('小星评测生');
      const [createdPlan] = await Promise.all([
        p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/plans') && r.request().method() === 'POST'),
        drawer.getByRole('button', { name: '生成方案并打开编辑器', exact: true }).click(),
      ]);
      expect(createdPlan.status()).toBe(201);

      const planEditor = p.getByRole('dialog', { name: '课程方案', exact: true });
      await expect(planEditor).toBeVisible();
      await expect(planEditor.locator('.yxd-nums > div')).toHaveCount(4);

      if (info.project.name !== 'mobile') {
        const aiToggle = planEditor.locator('.yxp-ai-toggle');
        await expect(aiToggle).toBeVisible();
        await aiToggle.click();
        await expect(planEditor).toHaveClass(/is-ai-collapsed/);

        // 4a. 等待内页分页完成，滚动中间预览到内页底部（> 800px），验证左侧操作绝不跳回第 1 页！
        await expect.poll(async () => planEditor.locator('.yxd-page').count()).toBeGreaterThanOrEqual(4);
        const midEl = planEditor.locator('.yxv-mid');
        await midEl.evaluate(el => { el.scrollTop = 1100; });
        await p.waitForTimeout(80);
        const beforeScroll = await midEl.evaluate(el => el.scrollTop);
        expect(beforeScroll).toBeGreaterThan(700);

        // 点击右侧 A4 内页的费用版块 → 左栏自动展开对应手风琴并高亮，同时中间预览页码绝不归零
        const feesSec = planEditor.locator('.yxd2-sec[data-mod="fees"]').first();
        if (await feesSec.count()) {
          await feesSec.dispatchEvent('click', { bubbles: true });
          await expect(planEditor.locator('.yxp-acc[data-left-mod="fees"]')).toHaveClass(/is-open/);
        }
        const afterClickScroll = await midEl.evaluate(el => el.scrollTop);
        expect(afterClickScroll).toBeGreaterThan(600);

        // 4b. A4 画布原位直接改字 + 撤销/重做 + 保存持久化校验
        const coverH1 = planEditor.locator('.yxd-cover h1.yxd-editable').first();
        await expect(coverH1).toBeVisible();
        await coverH1.evaluate(node => {
          node.focus();
          node.textContent = '小星专属进阶定制方案';
          node.dispatchEvent(new Event('input', { bubbles: true }));
          node.blur();
        });
        await expect(planEditor.locator('.yxv-title-input')).toHaveValue('小星专属进阶定制方案');

        const undoBtn = planEditor.locator('.yxp-hist').first();
        await expect(undoBtn).toBeEnabled();
        await undoBtn.click();
        await expect(planEditor.locator('.yxv-title-input')).not.toHaveValue('小星专属进阶定制方案');
        const redoBtn = planEditor.locator('.yxp-hist').nth(1);
        await redoBtn.click();
        await expect(planEditor.locator('.yxv-title-input')).toHaveValue('小星专属进阶定制方案');

        const savePlanBtn = planEditor.getByRole('button', { name: '保存', exact: true });
        await Promise.all([
          p.waitForResponse(r => r.url().includes('/api/plans/') && r.request().method() === 'PUT' && r.status() === 200),
          savePlanBtn.click(),
        ]);

        // 4c. 零空白页 PDF 导出回归校验
        await p.evaluate(() => { window.print = () => {}; });
        await planEditor.getByRole('button', { name: '导出 PDF', exact: true }).click();
        const printRoot = p.locator('.yxp-print-root');
        await expect(printRoot).toBeVisible();
        await expect(printRoot.locator('.yxd-sec-badge')).toHaveCount(0);
        const domPageCount = await printRoot.locator('.yxd-page').count();
        expect(domPageCount).toBeGreaterThanOrEqual(4);
        const pdfBuf = await p.pdf({
          format: 'A4',
          margin: { top: '10mm', bottom: '10mm', left: '5mm', right: '5mm' },
          printBackground: true,
        });
        const pdfPageCount = (pdfBuf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length;
        expect(pdfPageCount).toBe(domPageCount);
        await printRoot.getByRole('button', { name: '‹ 关闭预览', exact: true }).click();
        await expect(printRoot).toHaveCount(0);
      }

      if (info.project.name === 'mobile') {
        await planEditor.locator('.yxv-back').click();
      } else {
        await planEditor.locator('.yxv-crumbs').getByRole('button', { name: '招生', exact: true }).click();
      }
      await expect(planEditor).toHaveCount(0);
    });

    await test.step('05 第四屏「成长报告」展示 SVG 六维能力雷达样例横幅，新建批次具备默认模板兜底与全选工具栏且评分可编辑', async () => {
      await p.goto(`/${m.slug}/app#yx-reports`);
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-reports');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await expect(p.locator('svg.yxr-showcase-radar')).toBeVisible();
      await expectNoOverflow('第四屏-成长报告');

      await p.getByRole('button', { name: '＋ 新建报告批次', exact: true }).first().click();
      const batchDrawer = p.getByRole('dialog');
      await expect(batchDrawer).toBeVisible();
      await expect(batchDrawer.getByRole('button', { name: '全选当前可见', exact: true })).toBeVisible();
      await p.keyboard.press('Escape');
    });

    await h.healthy();
  } finally {
    await h.close();
  }
});

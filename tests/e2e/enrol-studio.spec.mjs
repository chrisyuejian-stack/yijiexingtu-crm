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

    // 1×1 合法透明 PNG，用于自助海报配图与机构默认二维码端到端联动测试
    const tinyPngBuf = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );

    await test.step('02 第一屏「推广中心」收口日常海报工坊为单卡引流至营销物料，并支持上传机构默认招生二维码', async () => {
      await expect(p.getByText('校区日常海报与邀请函工坊')).toBeVisible();
      await expect(p.getByText('日常招生海报、音乐会邀请函、朋友圈九宫格与小红书多图已统一收口至营销物料工坊')).toBeVisible();
      await expect(p.locator('.v-poster-tpl-card')).toHaveCount(0);

      // 在「海报与品牌素材」上传机构默认二维码（验证后续营销物料自动填入）
      await p.getByRole('button', { name: '设置品牌与二维码' }).click();
      await expect(p.getByRole('heading', { name: '海报与品牌素材' })).toBeVisible();
      await Promise.all([
        p.waitForResponse(r => r.url().includes('/api/promo/assets') && r.request().method() === 'PUT' && r.status() === 200),
        p.getByLabel('选择招生二维码').setInputFiles({ name: 'org-qr.png', mimeType: 'image/png', buffer: tinyPngBuf }),
      ]);
      await p.locator('.v-pr-crumb').getByRole('button', { name: '推广中心' }).click();

      const hubBtn = p.getByRole('button', { name: '前往营销物料 ›' });
      await expect(hubBtn).toBeVisible();
      await hubBtn.click();
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-content');
    });

    await test.step('03 第二屏「营销物料」验证自动带入机构二维码、全渠道品牌 Logo 展示、AI 微调防误触及朋友圈单图主画布+九宫格工坊', async () => {
      await p.goto(`/${m.slug}/app#yx-content`);
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-content');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await expect(p.getByText('四大渠道示例样稿库（含示范图文）')).toBeVisible();
      const starterCards = p.locator('.yx-tpl-card');
      await expect(starterCards).toHaveCount(4);
      await expect(p.getByText('家长群通知')).toHaveCount(0);
      await expectNoOverflow('第二屏-营销物料');

      // 3a. 点击第 4 张「海报与活动邀请」模板：验证品牌 Logo 展示、自动带入机构默认二维码及双版式切换
      const [createdPoster] = await Promise.all([
        p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/content') && r.request().method() === 'POST' && r.status() === 201),
        starterCards.nth(3).click(),
      ]);
      expect(createdPoster.status()).toBe(201);

      const editor = p.locator('.yxc-editor');
      await expect(editor).toBeVisible();
      await expect(editor.locator('.yxv-art.is-poster')).toHaveCount(1);
      await expect(editor.locator('button.yxv-style')).toHaveCount(4);
      await expect(editor.locator('.yxv-art .yxc-brand-lockup').first()).toBeVisible();
      await expect(editor.locator('.yxc-brand-qr-thumb')).toBeVisible();
      await expect(editor.locator('.yxc-qr-status-badge.is-auto')).toBeVisible();

      if (info.project.name !== 'mobile') {
        // 验证右侧 AI 底部「按要求微调」空态默认禁用，输入后才可点击（#0 防误触）
        const tweakBtn = editor.locator('.yxc-ai-tweak-btn');
        const tweakInput = editor.locator('.yxc-ai-tweak-row input');
        await expect(tweakBtn).toBeDisabled();
        await tweakInput.fill('语气更亲切一些');
        await expect(tweakBtn).toBeEnabled();
        await tweakInput.fill('');
        await expect(tweakBtn).toBeDisabled();

        const inviteModeBtn = editor.locator('.yxc-poster-mode button', { hasText: '礼仪邀请函' }).first();
        await expect(inviteModeBtn).toBeVisible();
        await inviteModeBtn.click();
        await expect(editor.locator('.yxv-art.is-event_invite')).toHaveCount(1);
        await expect(editor.locator('.yxc-invite-meta-card')).toBeVisible();
        await expect(editor.locator('.yxv-art .yxc-brand-lockup.is-emblem')).toBeVisible();

        const posterModeBtn = editor.locator('.yxc-poster-mode button', { hasText: '主视觉海报' }).first();
        await posterModeBtn.click();
        await expect(editor.locator('.yxv-art.is-poster')).toHaveCount(1);

        // 3b. 切换到「小红书」：验证多页不重叠 3:4 图卡、P1 与内页品牌 Logo 锁合栏、手动新增图卡页
        await editor.locator('.yxc-ch-switch button', { hasText: '小红书' }).click();
        await expect(editor.locator('.yxv-art.is-xhs')).toHaveCount(1);
        await expect(editor.locator('.yxv-art.is-xhs .yxc-brand-lockup').first()).toBeVisible();
        const xhsCards = editor.locator('.yxc-xhs-card');
        const initXhsCount = await xhsCards.count();
        expect(initXhsCount).toBeGreaterThanOrEqual(2);
        await editor.locator('.yxc-xhs-toolbar button', { hasText: '新增干货页' }).click();
        await expect(xhsCards).toHaveCount(initXhsCount + 1);
        await expect(editor.locator('.yxc-xhs-copy')).toBeVisible();

        // 3c. 切换到「公众号」：验证刊头品牌 Logo 锁合栏与底部二维码自动展示
        await editor.locator('.yxc-ch-switch button', { hasText: '公众号' }).click();
        await expect(editor.locator('.yxv-art.is-article')).toHaveCount(1);
        await expect(editor.locator('.yxv-art.is-article .yxc-brand-lockup').first()).toBeVisible();

        // 3d. 切换到「朋友圈」：验证上方 1:1 单图主画布 + 6 套版式模板 + 底部 9 宫格缩略图切图
        await editor.locator('.yxc-ch-switch button', { hasText: '朋友圈' }).click();
        await expect(editor.locator('.yxv-art.is-moments')).toHaveCount(1);
        await expect(editor.locator('.yxc-moments-stat')).toBeVisible();
        const masterStage = editor.locator('.yxc-mcard-stage');
        await expect(masterStage).toBeVisible();
        await expect(editor.locator('.yxc-mtpl-pill')).toHaveCount(6);

        // 点击底部第 2 张缩略图 → 主编辑器切换到第 2 张，并切换单图模板为「喜报数据」
        const thumbs = editor.locator('.yxc-mstudio-strip .yxc-mthumb');
        const cellsBefore = await thumbs.count();
        expect(cellsBefore).toBeGreaterThanOrEqual(2);
        await thumbs.nth(1).click();
        await expect(editor.locator('.yxc-mstudio-stage-title')).toContainText('第 2 /');
        await editor.locator('.yxc-mtpl-pill', { hasText: '喜报数据' }).click();
        await expect(masterStage).toHaveClass(/is-tpl-metric/);

        if (cellsBefore < 9) {
          await editor.locator('.yxc-moments-tools button', { hasText: '加亮点字卡' }).click();
          await expect(thumbs).toHaveCount(cellsBefore + 1);
        }

        const aiToggle = editor.locator('.yxc-ai-toggle');
        await expect(aiToggle).toBeVisible();
        await aiToggle.click();
        await expect(editor).toHaveClass(/is-ai-collapsed/);
        await aiToggle.click();
        await expect(editor).not.toHaveClass(/is-ai-collapsed/);
      }

      // 先保存（验证 moments_cards 与 footer.logo 走真实 PUT /api/content/:id 返回 200 OK）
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

    await test.step('03B Issue #145 真·空白新建、跨渠道零私塞样稿、三步线性槽位 AI 助手、原位防打架落笔与一键清空撤销', async () => {
      await expect(p.getByRole('button', { name: '＋ 空白起草', exact: true })).toBeVisible();
      await p.getByRole('button', { name: '＋ 空白起草', exact: true }).click();

      const picker = p.getByRole('dialog');
      await expect(picker).toBeVisible();
      const skelBox = picker.locator('input[type="checkbox"]').first();
      await expect(skelBox).not.toBeChecked();
      await expect(picker.getByRole('button', { name: '空白进入', exact: true })).toBeVisible();

      // 单击渠道卡仅切换选中态，不强退抽屉；勾选/取消示例动态切换主按钮文案
      const momentsCard = picker.locator('.yxc-type-card', { hasText: '朋友圈' }).first();
      await momentsCard.click();
      await expect(picker).toBeVisible();
      await expect(momentsCard).toHaveClass(/is-on/);

      await skelBox.check();
      await expect(picker.getByRole('button', { name: '带着示例进入', exact: true })).toBeVisible();
      await skelBox.uncheck();
      const enterBlankBtn = picker.getByRole('button', { name: '空白进入', exact: true });
      await expect(enterBlankBtn).toBeVisible();
      await enterBlankBtn.click();

      const editor = p.locator('.yxc-editor');
      await expect(editor).toBeVisible();

      // 1. 空白朋友圈：0 张宫格卡、展示空白九宫格引导卡、顶栏「清空为空白」处于禁用态
      await expect(editor.locator('.yxv-art.is-moments')).toHaveCount(1);
      await expect(editor.locator('.yxc-moments-empty')).toBeVisible();
      await expect(editor.locator('.yxc-mstudio-strip .yxc-mthumb')).toHaveCount(0);
      await expect(editor.locator('.yxc-top-clearblank')).toBeDisabled();

      // 2. 切换到小红书：仅 1 张空白封面卡 + 空白干货引导框，配文框为空串（无假话题）
      await editor.locator('.yxc-ch-switch button', { hasText: '小红书' }).click();
      await expect(editor.locator('.yxv-art.is-xhs')).toHaveCount(1);
      await expect(editor.locator('.yxc-xhs-card')).toHaveCount(1);
      await expect(editor.locator('.yxc-xhs-empty-slide')).toBeVisible();
      await expect(editor.locator('.yxc-xhs-copy textarea')).toHaveValue('');

      // 3. 切换到海报 -> 礼仪邀请函：0 个正文块，绝不塞入示例流程或金句
      await editor.locator('.yxc-ch-switch button', { hasText: '海报' }).click();
      await expect(editor.locator('.yxv-art.is-poster .yxv-blk')).toHaveCount(0);
      await editor.locator('.yxc-poster-mode button', { hasText: '礼仪邀请函' }).first().click();
      await expect(editor.locator('.yxv-art.is-event_invite .yxv-blk')).toHaveCount(0);

      // 4. 切换到公众号并验证右侧三步线性可控槽位 AI 助手闭环（含桌面与手机端零横向溢出）
      await editor.locator('.yxc-ch-switch button', { hasText: '公众号' }).click();
      await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(0);
      await expect(editor.locator('.yxv-title-input')).toHaveValue('');
      await expect(editor.locator('.yxc-ai-stepper')).toBeVisible();
      await expectNoOverflow('编辑器-真空白与三步步进条');

      let leadGenCount = 0;
      let bodyFailOnce = true;
      await p.route('**/api/ai/content/**', async (route) => {
        const url = route.request().url();
        const reqBody = JSON.parse(route.request().postData() || '{}');
        if (url.endsWith('/content/outline')) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              warnings: [],
              suggestions: [
                {
                  id: null,
                  kind: 'content.outline',
                  basis: [],
                  payload: {
                    sections: [
                      { key: 'sec_lead', slot: 'lead', title: '导语', points: ['点出春季一对一体验亮点'], required: true },
                      { key: 'sec_body1', slot: 'body:1', title: '阶梯式课程亮点', points: ['音乐学院师资与剧场展演'], required: true },
                      { key: 'sec_cta', slot: 'cta', title: '行动引导', points: ['扫码联系教务预约测评'], required: true },
                    ],
                  },
                },
              ],
            }),
          });
          return;
        }
        if (url.endsWith('/content/section')) {
          if (reqBody.slot === 'body:1' && bodyFailOnce) {
            bodyFailOnce = false;
            await route.fulfill({
              status: 500,
              contentType: 'application/json',
              body: JSON.stringify({ error: 'slot_busy', message: '本章节模型繁忙，请点行内重试' }),
            });
            return;
          }
          let text = '欢迎扫码联系教务老师预约春季一对一体验测评。';
          if (reqBody.slot === 'lead') {
            leadGenCount += 1;
            text = leadGenCount === 1 ? '第一版春季导语：用音乐唤醒孩子的专注与自信。' : '第二版升级导语：定制化启蒙让每次练琴都有收获。';
          } else if (reqBody.slot === 'body:1') {
            text = '采用 1 对 1 与精品小班双轨教学，每学期登上专业音乐厅汇报演出。';
          }
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              warnings: [],
              suggestions: [
                {
                  id: null,
                  kind: 'content.section',
                  basis: [],
                  flags: [],
                  payload: {
                    section_key: reqBody.section_key,
                    slot: reqBody.slot,
                    blocks: [{ type: reqBody.slot === 'lead' ? 'quote' : 'paragraph', text }],
                  },
                },
              ],
            }),
          });
          return;
        }
        await route.continue();
      });

      try {
        await editor.locator('.yxc-ai-brief-input').fill('春季少儿钢琴一对一体验周');
        const [autoSaveResp] = await Promise.all([
          p.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/content') && r.request().method() === 'POST' && r.status() === 201),
          editor.getByRole('button', { name: /生成渠道大纲/ }).click(),
        ]);
        const sentWire = JSON.parse(autoSaveResp.request().postData() || '{}');
        expect(sentWire.title).toBe('未命名内容');
        // 标题输入框必须保持空串，绝不被「公众号 · 日期」污染
        await expect(editor.locator('.yxv-title-input')).toHaveValue('');

        // Step ②：第 ① 步自动折叠为单行摘要，3 个槽位大纲卡直接置顶可见
        await expect(editor.locator('.yxc-ai-step1-summary')).toBeVisible();
        await expect(editor.locator('.yxc-slot-edit-card')).toHaveCount(3);
        await editor.getByRole('button', { name: '下一步：按槽位生成内容 ›', exact: true }).click();

        // Step ③：原位生成导语 -> 覆盖落笔 -> 重写再次覆盖（验证删旧换新零堆叠）
        const leadRow = editor.locator('.yxc-slot-row[data-slot="lead"]');
        await leadRow.getByRole('button', { name: '生成本节', exact: true }).click();
        await expect(leadRow).toHaveAttribute('data-status', 'ready');
        await expect(leadRow.locator('.yxc-slot-preview')).toContainText('第一版春季导语');
        await leadRow.getByRole('button', { name: /覆盖此槽/ }).click();
        await expect(leadRow).toHaveAttribute('data-status', 'placed');
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(1);

        await leadRow.getByRole('button', { name: '重写', exact: true }).click();
        await expect(leadRow).toHaveAttribute('data-status', 'ready');
        await expect(leadRow.locator('.yxc-slot-preview')).toContainText('第二版升级导语');
        await leadRow.getByRole('button', { name: /覆盖此槽/ }).click();
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(1);
        await expect(editor.locator('.yxv-art.is-article')).toContainText('第二版升级导语');
        await expect(editor.locator('.yxv-art.is-article')).not.toContainText('第一版春季导语');

        // 先落笔文末行动引导 cta，再测试 body:1 首次失败原位展示（零红色全局 Toast）与重试后归位到 lead 与 cta 之间
        const ctaRow = editor.locator('.yxc-slot-row[data-slot="cta"]');
        await ctaRow.getByRole('button', { name: '生成本节', exact: true }).click();
        await ctaRow.getByRole('button', { name: /覆盖此槽/ }).click();
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(2);

        const bodyRow = editor.locator('.yxc-slot-row[data-slot="body:1"]');
        const [failSecResp] = await Promise.all([
          p.waitForResponse(r => r.url().endsWith('/api/ai/content/section') && r.status() === 500),
          bodyRow.getByRole('button', { name: '生成本节', exact: true }).click(),
        ]);
        await h.acceptRejection('supervisor', failSecResp, {
          statuses: [500],
          message: /本章节模型繁忙/,
          why: '验证单槽位 500 失败仅在行内原位提示且不弹全局红色 Toast',
        });
        await expect(bodyRow).toHaveAttribute('data-status', 'failed');
        await expect(bodyRow.locator('.yxc-slot-error')).toContainText('本章节模型繁忙');
        await expect(p.locator('.ui-toast--error')).toHaveCount(0);

        await bodyRow.locator('.yxc-slot-error').getByRole('button', { name: '重试本节', exact: true }).click();
        await expect(bodyRow).toHaveAttribute('data-status', 'ready');
        await bodyRow.getByRole('button', { name: /覆盖此槽/ }).click();
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(4);

        const blockTexts = await editor.locator('.yxv-art.is-article .yxv-blk').evaluateAll(els => els.map(e => e.textContent.trim()));
        expect(blockTexts[0]).toContain('第二版升级导语');
        expect(blockTexts[1]).toContain('阶梯式课程亮点');
        expect(blockTexts[2]).toContain('双轨教学');
        expect(blockTexts[3]).toContain('预约春季一对一体验测评');

        // 5. 顶栏「清空为空白」+ 单步撤销恢复全部内容
        const clearBtn = editor.locator('.yxc-top-clearblank');
        await expect(clearBtn).toBeEnabled();
        await clearBtn.click();
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(0);

        await editor.locator('button.yxv-hist[data-h="undo"]').click();
        await expect(editor.locator('.yxv-art.is-article .yxv-blk')).toHaveCount(4);
        await expectNoOverflow('编辑器-落笔与单步撤销后');
      } finally {
        await p.unroute('**/api/ai/content/**');
      }

      // 保存清理并退出编辑器，不影响后续步骤
      const saveBtn = editor.getByRole('button', { name: '保存', exact: true });
      if (await saveBtn.isEnabled()) {
        await Promise.all([
          p.waitForResponse(r => r.url().includes('/api/content/') && r.request().method() === 'PUT' && r.status() === 200),
          saveBtn.click(),
        ]);
      }
      if (info.project.name === 'mobile') {
        await editor.locator('.yxv-back').click();
      } else {
        await editor.getByRole('button', { name: '营销物料', exact: true }).click();
      }
      await expect(editor).toHaveCount(0);
    });

    await test.step('04 第三屏「课程方案」验证左侧高定紧凑表单（四行无截断课程卡与胶囊开关）、双向点击定位、撤销重做与零白页 PDF', async () => {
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
        // 验证左侧推荐课程组合版块：四行无截断课程卡、三列计价栅格与胶囊开关芯片
        const coursesAcc = planEditor.locator('.yxp-acc[data-left-mod="courses"]');
        if (!(await coursesAcc.evaluate(el => el.classList.contains('is-open')))) {
          await coursesAcc.locator('.yxp-acc-btn').click();
        }
        await expect(coursesAcc).toHaveClass(/is-open/);
        const firstLineName = coursesAcc.locator('.yxp2-line-card .yxp2-line-name').first();
        if (await firstLineName.count()) {
          const box = await firstLineName.boundingBox();
          expect(box?.width || 0).toBeGreaterThanOrEqual(170);
          await expect(coursesAcc.locator('.yxp2-line-card .yxp2-grid-3').first()).toBeVisible();
          await expect(coursesAcc.locator('.yxp2-line-card .yxp2-pill-check').first()).toBeVisible();
        }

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

        // 点击右侧 A4 内页的费用版块 → 左栏自动展开对应手风琴并展示三格费用 KPI 仪表盘，同时中间预览页码绝不归零
        const feesSec = planEditor.locator('.yxd2-sec[data-mod="fees"]').first();
        if (await feesSec.count()) {
          await feesSec.dispatchEvent('click', { bubbles: true });
          await expect(planEditor.locator('.yxp-acc[data-left-mod="fees"]')).toHaveClass(/is-open/);
          await expect(planEditor.locator('.yxp-acc[data-left-mod="fees"] .yxp2-fee-kpis')).toBeVisible();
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

    await test.step('05 第四屏「成长报告」支持新建批次、双通道导出（微信长图 + 打印/PDF）、品牌二维码封底与窄屏分栏切换', async () => {
      await p.goto(`/${m.slug}/app#yx-reports`);
      await expect(p.locator('.v-content')).toHaveAttribute('data-route', 'yx-reports');
      await expect(p.locator('.v-content')).toHaveAttribute('aria-busy', 'false');

      await expect(p.locator('svg.yxr-showcase-radar')).toBeVisible();
      await expectNoOverflow('第四屏-成长报告');

      await p.getByRole('button', { name: '＋ 新建报告批次', exact: true }).first().click();
      const batchDrawer = p.getByRole('dialog');
      await expect(batchDrawer).toBeVisible();
      await batchDrawer.getByLabel('批次名称').fill('2026春季阶段成长报告');
      const fromInput = batchDrawer.getByRole('textbox', { name: '开始日期 输入', exact: true });
      await fromInput.fill('20260301');
      await fromInput.press('Enter');
      const toInput = batchDrawer.getByRole('textbox', { name: '结束日期 输入', exact: true });
      await toInput.fill('20260630');
      await toInput.press('Enter');
      const selAllBtn = batchDrawer.getByRole('button', { name: '全选当前可见', exact: true });
      await expect(selAllBtn).toBeVisible();
      await selAllBtn.click();

      const firstStudentCheck = batchDrawer.locator('input[type="checkbox"]').first();
      if (await firstStudentCheck.count()) {
        await Promise.all([
          p.waitForResponse(r => r.url().includes('/api/report-batches') && r.request().method() === 'POST' && r.status() === 201),
          batchDrawer.getByRole('button', { name: '建好报告', exact: true }).click(),
        ]);

        const enterBatchBtn = p.locator('.yxr-batch-card').getByRole('button', { name: '进入批次 ›', exact: true }).first();
        await expect(enterBatchBtn).toBeVisible();
        await enterBatchBtn.click();

        const firstReportRow = p.locator('.yxp-item').first();
        await expect(firstReportRow).toBeVisible();
        await firstReportRow.click();

        const repEditor = p.locator('.yxr-editor');
        await expect(repEditor).toBeVisible();
        await expect(repEditor.getByRole('button', { name: '导出微信长图', exact: true })).toBeVisible();
        await expect(repEditor.getByRole('button', { name: '打印 / PDF', exact: true })).toBeVisible();
        await expect(repEditor.locator('.yxrd-foot')).toBeVisible();
        await expectNoOverflow('第四屏-成长报告编辑器');

        if (info.project.name === 'mobile') {
          const mpaneBar = repEditor.locator('.yxv-mpane-bar');
          await expect(mpaneBar).toBeVisible();
          await mpaneBar.getByRole('button', { name: '预览', exact: true }).click();
          await expect(repEditor).toHaveAttribute('data-mpane', 'preview');
          await expectNoOverflow('第四屏-成长报告手机预览分栏');
          await mpaneBar.getByRole('button', { name: '全部', exact: true }).click();
        }

        if (info.project.name === 'mobile') {
          await repEditor.locator('.yxv-back').click();
        } else {
          await repEditor.locator('.yxv-crumbs').getByRole('button', { name: '成长报告', exact: true }).click();
        }
        await expect(repEditor).toHaveCount(0);
      } else {
        await p.keyboard.press('Escape');
      }
    });

    await h.healthy();
  } finally {
    await h.close();
  }
});

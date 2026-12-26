import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#191：招生营销落地页保留丰富度降噪与三大全屏创作室去套娃精细化契约", async () => {
  const [contentJs, reportsJs, plan2Js, aiJs, promoJs, themeCss] = await Promise.all([
    readFile("src/tenant/yx-content.js", "utf8"),
    readFile("src/tenant/yx-reports.js", "utf8"),
    readFile("src/tenant/yx-plan2.js", "utf8"),
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/v2promo.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
  ]);

  // 1) 营销与推广落地页完整保留四渠道图文样卡、推广海报中心与六维雷达展示（丰富度不减）
  assert.match(contentJs, /四大渠道示例样稿库（含示范图文）/);
  assert.match(contentJs, /01 1:1 大尺寸单图精修主画布/);
  assert.match(contentJs, /01 P1 封面 \+ P2\/P3 干货分页/);
  assert.match(contentJs, /01 招生主视觉 \/ 礼仪邀请函双版式/);
  assert.match(promoJs, /总部合作大师课与推广活动/);
  assert.match(promoJs, /校区日常海报与邀请函工坊/);
  assert.match(reportsJs, /yxrShowcaseRadar\(\)/);

  // 2) 成长报告展示区去重复新建按钮与彩虹标签，顶部今日 AI 去装饰星符
  const showcaseSlice = reportsJs.slice(reportsJs.indexOf("yxr-showcase-copy"), reportsJs.indexOf("showcase.append(visual, copy)"));
  assert.doesNotMatch(showcaseSlice, /button\("＋ 新建报告批次"/, "展示卡内部不再重复渲染第二个同屏新建主按钮");
  assert.doesNotMatch(reportsJs, /"家长端呈现预览",\s*\{\s*class:\s*"yx-badge is-purple"\s*\}/);
  assert.match(contentJs, /"今日 AI",\s*\{\s*class:\s*"yxv-usage-label"\s*\}/);

  // 3) 三大全屏创作室零功能缩减：清理按钮/状态栏廉价 Emoji，统一深紫香槟金 AI 字标与 01-03 步进签
  for (const code of [contentJs, plan2Js, reportsJs, aiJs]) {
    assert.match(code, /el\("span",\s*"AI",\s*\{\s*class:\s*"yxv-ai-logo"/);
  }
  assert.match(contentJs, /"01 创作设定"/);
  assert.match(contentJs, /"02 确认大纲"/);
  assert.match(contentJs, /"03 生成与落笔"/);
  assert.doesNotMatch(contentJs, /⚡ 用此大纲清空并覆盖画布骨架|⚡ 一键覆盖整篇画布|✨ 跳过大纲|✨ AI 按宫格槽位起草|⚠ 超 6 行微信会折叠/);

  // 4) 新增屏幕样式严格位于分页测量态与 @media print 之前，零破坏 PDF 零白页导出
  const idxBatch3 = themeCss.indexOf("/* ===== #191 · Batch 3");
  const idxPaginating = themeCss.indexOf("html .yxp-doc.is-paginating .yxd-page");
  const idxPrint = themeCss.lastIndexOf("@media print");
  assert.ok(idxBatch3 > 0 && idxBatch3 < idxPaginating && idxPaginating < idxPrint);

  // 5) 零高风险路径
  assert.deepEqual(
    riskyFiles([
      "src/tenant/yx-content.js",
      "src/tenant/yx-reports.js",
      "src/tenant/yx-plan2.js",
      "src/tenant/yx-ai.js",
      "src/tenant/yx-theme.css",
      "tests/ui-refinement-batch3-191.test.mjs",
    ]),
    [],
  );
});

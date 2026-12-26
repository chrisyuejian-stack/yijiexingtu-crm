import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#192：报价课程与阶段全宽防撞字、AI 设置抽屉化、品牌预览卡去重与财务收款三列栅格契约", async () => {
  const [homeJs, settingsJs, v2aJs, v2fJs, themeCss] = await Promise.all([
    readFile("src/tenant/yx-home.js", "utf8"),
    readFile("src/tenant/yx-settings.js", "utf8"),
    readFile("src/tenant/v2a.js", "utf8"),
    readFile("src/tenant/v2f.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
  ]);

  // 1) 报价课程与阶段设置释放 100% 全宽：AI 改设置与五种计价方式收纳为页头抽屉触发器，零 -44px 负边距撞字
  const settingsPageSlice = homeJs.slice(homeJs.indexOf("async function yxSettingsPage"), homeJs.indexOf("async function yxAiUsagePage"));
  assert.doesNotMatch(settingsPageSlice, /yxs-split-side/, "yxSettingsPage 不再使用常驻 360px 右侧边栏挤压 8 列价目表");
  assert.match(settingsPageSlice, /button\("计价方式说明"/);
  assert.match(settingsPageSlice, /button\("AI 一句话改设置"/);
  assert.match(settingsJs, /const headActs = body\.querySelector\?\.\("\.yxs-head-acts"\)/);
  assert.match(themeCss, /html \.yxs-course-top\s*\{\s*margin-top:\s*0;/);

  // 2) 机构设置 · 机构信息：yxsBrandEditor 接管单一品牌预览卡，消除上下两张重复品牌卡叠放
  assert.match(v2aJs, /if \(typeof yxsBrandEditor === "function"\)[\s\S]*await yxsBrandEditor\(body,\s*\(\) => institution\(c, "brand"\),\s*b\);\s*return;/);
  assert.match(settingsJs, /async function yxsBrandEditor\(body,\s*again,\s*renewalBrand\)/);

  // 3) 财务收款页三张统计卡合并为单一三列栅格，报表页清除内部开发标记（#92）
  const paymentsSlice = v2fJs.slice(v2fJs.indexOf("async function payments(c)"), v2fJs.indexOf("const methods ="));
  assert.doesNotMatch(paymentsSlice, /is-standing/, "收款页待收统计卡并入主三列 KPI 栅格，不再拆成 2+1 孤行");
  assert.doesNotMatch(v2fJs, /（#92）|\(#92\)/);

  // 4) 新增屏幕样式严格位于分页测量态与 @media print 之前，且零高风险路径
  const idxBatch4 = themeCss.indexOf("/* ===== #192 · Batch 4");
  const idxPaginating = themeCss.indexOf("html .yxp-doc.is-paginating .yxd-page");
  const idxPrint = themeCss.lastIndexOf("@media print");
  assert.ok(idxBatch4 > 0 && idxBatch4 < idxPaginating && idxPaginating < idxPrint);

  assert.deepEqual(
    riskyFiles([
      "src/tenant/yx-home.js",
      "src/tenant/yx-settings.js",
      "src/tenant/v2a.js",
      "src/tenant/v2f.js",
      "src/tenant/yx-theme.css",
      "tests/ui-refinement-batch4-192.test.mjs",
    ]),
    [],
  );
});

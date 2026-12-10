import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#164：暖纸深茄紫配色统一、空顶栏隐藏、移动端 2x2 网格与零撞色契约", async () => {
  const [yxTheme, v2Css, v2fJs, v2todayJs] = await Promise.all([
    readFile("src/tenant/yx-theme.css", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
    readFile("src/tenant/v2f.js", "utf8"),
    readFile("src/tenant/v2today.js", "utf8"),
  ]);

  const theme162 = yxTheme.slice(yxTheme.indexOf("/* #162"));
  const polish164 = v2Css.slice(v2Css.indexOf("#164 · 暖纸磨砂一级/二级页面与移动端排版对齐"));
  assert.ok(theme162.length > 500, "yx-theme.css 应包含 #162 暖纸主题段落");
  assert.ok(polish164.length > 500, "v2.css 应包含 #164 页面与移动端对齐段落");

  // 1) 杜绝顶栏空灰条与丑陋灰盒
  assert.match(theme162, /html \.v-head-tabs:empty\s*\{\s*display:\s*none;\s*\}/);
  assert.doesNotMatch(theme162, /background:\s*#eae3d9/i, "顶栏分页不应使用米灰外盒");

  // 2) 员工端统一深茄紫+暖纸+皇室紫+暖琥珀，不让 --theme 藏蓝混入员工端抽屉/徽章造成撞色
  assert.match(theme162, /--yx-amber:\s*#f6a54a/i);
  assert.match(theme162, /--ui-neutral-bg:\s*#ebe4d9/i);
  assert.match(theme162, /html \.v-personal\s*\{[^}]*--ui-primary:\s*var\(--theme,\s*var\(--ui-primary\)\)/);
  assert.match(theme162, /html \.v-tabbar\s*\{[^}]*rgba\(255,\s*253,\s*249,\s*0\.96\)/);
  assert.doesNotMatch(polish164, /fq-logo|fantasme|杭州校区|#e8352e/i);

  // 3) 移动端今天页 2x2 KPI 网格、课表 6 色组、学员/教师 3px 皇室紫选中条与页签换行
  assert.match(polish164, /\.v-frame \.v-td-metrics\s*\{[\s\S]*grid-template-columns:\s*repeat\(4,/);
  assert.match(polish164, /@media\s*\(max-width:\s*760px\)[\s\S]*\.v-frame \.v-td-metrics\s*\{[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(polish164, /\.v-frame \.v-c0\b[\s\S]*\.v-frame \.v-c5\b/);
  assert.match(polish164, /\.v-frame \.v-list-row\.is-on\b[\s\S]*inset 3px 0 0 var\(--yx-violet/);
  assert.match(polish164, /\.v-frame \.v-ptabs\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(polish164, /\.v-frame \.v-inner-tabs\s*\{[^}]*flex-wrap:\s*nowrap/);

  // 4) 财务月度四步结账概览条 + 今天页后端 snooze 同步
  assert.match(v2fJs, /class:\s*"v-fin-steps"/);
  assert.match(v2todayJs, /api\("todo\/snooze",\s*"POST"/);

  // 5) 零高风险路径
  assert.deepEqual(
    riskyFiles([
      "src/tenant/yx-theme.css",
      "src/tenant/v2.css",
      "src/tenant/v2f.js",
      "src/tenant/v2today.js",
      "tests/fengqin-ui-polish-164.test.mjs",
    ]),
    [],
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#187：深紫暖纸去 AI 感底座、一二级菜单线性图标与通用抽屉/弹窗去套娃契约", async () => {
  const [iconsSvg, uiJs, uiCss, appJs, yxTheme, v2Css] = await Promise.all([
    readFile("src/ui/icons.svg", "utf8"),
    readFile("src/ui/components.js", "utf8"),
    readFile("src/ui/components.css", "utf8"),
    readFile("src/tenant/app.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
  ]);

  // 1) 一级导航补齐线性图标，顶栏全局“新建”降噪为次级描边按钮
  for (const id of ["sun", "inbox", "target", "compass", "award", "sliders", "spark"]) {
    assert.ok(iconsSvg.includes(`id="${id}"`), `icons.svg 缺少 ${id}`);
  }
  assert.match(appJs, /item\.querySelector\("\.ui-button-face"\)\?\.prepend\(UI\.icon\(g\.icon\)\)/);
  const createSlice = appJs.slice(appJs.indexOf("if (create.length)"), appJs.indexOf("let unreadBadge"));
  assert.doesNotMatch(createSlice, /ui-button--primary/, "顶栏快速新建不应再与页面主按钮争抢深紫实心样式");

  // 2) 抽屉随路由 hashchange 自动收起、个人端浮层自动继承机构 --theme
  assert.match(uiJs, /classList\.add\("is-personal-overlay"\)/);
  assert.match(uiJs, /if \(kind === "drawer"\)\s*globalThis\.addEventListener\?\.\("hashchange",\s*onHashChange\)/);
  assert.match(uiJs, /globalThis\.removeEventListener\?\.\("hashchange",\s*onHashChange\)/);

  // 3) 消除伪斜体中文、背景光斑、抽屉顶部/左侧荧光紫条与底部 .v-form-foot 裁字
  const eyebrowRule = yxTheme.slice(yxTheme.indexOf("html .yx-num"), yxTheme.indexOf("html .v-side .v-nav .v-nav-item,"));
  assert.doesNotMatch(eyebrowRule, /font-style:\s*italic|--yx-italic/, "汉字眉题与数字不应使用西文斜体衬线");

  const theme162 = yxTheme.slice(yxTheme.indexOf("/* #162"));
  assert.match(theme162, /html \.ui-overlay--modal\s*\{/);
  assert.match(theme162, /html \.v-frame\s*\{\s*background:\s*#f4efe8;\s*\}/);
  assert.match(theme162, /html \.v-side \.v-nav \.v-nav-item\[aria-current="page"\] \.ui-button-face::after\s*\{\s*display:\s*none;\s*\}/);
  assert.match(theme162, /html \.ui-overlay--drawer \.ui-sheet-body \.v-form-foot\s*\{[\s\S]*margin:\s*auto -24px 0;[\s\S]*padding:\s*14px 24px;/);
  assert.doesNotMatch(theme162, /border-top:\s*3px solid var\(--yx-violet\)/);

  // 4) 面板内空态去虚线套娃框；移动端更多与 PWA 弹窗修复为底部暖纸抽屉
  assert.match(uiCss, /:is\(\.v-panel,\s*\.ui-panel,\s*\.panel,\s*\.v-detail,\s*\.ui-sheet-body\)\s+\.ui-empty\s*\{\s*border:\s*0;/);
  assert.doesNotMatch(v2Css, /--ui-ink\b|--ui-ink-2\b|\.v-pwa-sheet \.ui-modal\b/);
  assert.match(v2Css, /:is\(\.v-pwa-sheet,\s*\.v-more-sheet\)\.ui-overlay--modal \.ui-sheet/);

  // 5) 零高风险路径，确保自动合并畅通
  assert.deepEqual(
    riskyFiles([
      "src/ui/icons.svg",
      "src/ui/components.js",
      "src/ui/components.css",
      "src/tenant/app.js",
      "src/tenant/yx-theme.css",
      "src/tenant/v2.css",
      "tests/fengqin-ui-polish-164.test.mjs",
      "tests/ui-refinement-batch1-187.test.mjs",
    ]),
    [],
  );
});

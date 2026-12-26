import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("#197：营销与招生全套编辑器按钮去双框、顶栏防叠字、工具条去重与 AI 首屏回归门禁", async () => {
  const [contentJs, plan2Js, themeCss, v2Css] = await Promise.all([
    readFile("src/tenant/yx-content.js", "utf8"),
    readFile("src/tenant/yx-plan2.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
  ]);

  // 1. 顶栏去重「备选标题」（保留 AI Step 1 .yxc-step1-ver-btn）并在「更多」菜单保留新建空白入口
  assert.doesNotMatch(contentJs, /yxc-top-ver-btn/, "顶栏面包屑内不应再塞入重复的备选标题深色按钮");
  assert.match(contentJs, /yxc-step1-ver-btn/, "右侧 AI Step 1 必须保留备选标题快捷按钮");
  assert.match(contentJs, /新建空白画布/, "顶栏「更多」菜单应提供新建空白画布入口供窄屏使用");

  // 2. 左栏与中栏去重：移除冗余双页签、重复九宫格下载与常驻横幅说明条，保留全部核心编辑能力
  assert.doesNotMatch(contentJs, /\["brand",\s*"品牌与模板"\]/, "左栏不应再渲染冗余的品牌与模板顶层页签");
  assert.match(contentJs, /去品牌与图库/, "品牌素材卡内必须保留去品牌与图库快捷跳转");
  assert.doesNotMatch(contentJs, /yxc-scenario-guide/, "画布上方不应常驻占据高度的教程横幅");
  assert.doesNotMatch(contentJs, /yxc-mstudio-dlall/, "套系栏不应重复渲染顶栏已有的下载整套九宫格按钮");

  // 3. 右侧 AI Step 1：场景折叠切换与重点/目标字数同基线对齐
  assert.match(contentJs, /yxc-scene-more-chip/, "AI Step 1 场景胶囊应支持默认精简展示与展开全部切换");
  assert.match(contentJs, /yxc-brief-len-col/, "AI Step 1 目标字数应与重点输入框同行同高对齐");

  // 4. 课程方案编辑器右栏默认高度收敛，防止裁切底部说明文字
  assert.match(plan2Js, /rows:\s*"5"/, "方案助手咨询原话输入框应采用紧凑 5 行高度以确保首屏完整显示");

  // 5. CSS 双重边框根治、XHS 卡面微按钮样式与分页/打印位置红线
  const paginatingIdx = themeCss.indexOf("html .yxp-doc.is-paginating .yxd-page");
  const printIdx = themeCss.lastIndexOf("@media print");
  assert.ok(paginatingIdx > 0 && printIdx > paginatingIdx, "yx-theme.css 分页与打印锚点必须存在");

  for (const sel of [
    "html .ui-button.yxc-ai-toggle",
    "html .ui-button.yxp-ai-toggle",
    "html .yxc-editor .yxv-toolbar",
    "html .yxv-art.is-xhs .yxc-xhs-pt-del",
    "html .yxv-art.is-xhs .yxc-xhs-pt-actions button",
    "html .yxc-step1-ver-btn > .ui-button-face",
    "html .yxv-brief .yxc-brief-len-col",
    "html .yxd-sec-badge {",
  ]) {
    const idx = themeCss.lastIndexOf(sel);
    assert.ok(idx > 0 && idx < paginatingIdx, `规则 ${sel} 必须位于 .is-paginating 与 @media print 之前`);
  }

  assert.match(themeCss, /html\s+\.ui-button\.yxs-tab\s*\{/, ".yxs-tab 外层 .ui-button 必须重置边框与背景防止双层框");
  assert.match(v2Css, /\.v-studio-theme-pill\s*\{[^}]*height:\s*30px/s, "自助海报工坊弹窗主题胶囊应紧凑对齐");
});

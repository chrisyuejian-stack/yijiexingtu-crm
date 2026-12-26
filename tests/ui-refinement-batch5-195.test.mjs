import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

test("#195：根登录页深紫编辑风与邀请试用入口、个人手机端窄屏底栏/改密去套娃与控制台侧栏防裁切契约", async () => {
  const [yxJs, yxCss, c3Js, growthJs, v2Css, conJs, conCss] = await Promise.all([
    readFile("src/tenant/yx.js", "utf8"),
    readFile("src/tenant/yx.css", "utf8"),
    readFile("src/tenant/c3.js", "utf8"),
    readFile("src/tenant/yx-growth.js", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
    readFile("src/console/app.js", "utf8"),
    readFile("src/console/app.css", "utf8"),
  ]);

  // 1) 根登录页：去除星座连线与红/紫/青撞色胶囊，升级为 01-03 香槟金编辑目录、暖纸悬浮卡片与规范化 /trial 入口
  const loginFn = yxJs.slice(yxJs.indexOf("function yxLoginPage()"), yxJs.indexOf("function yxLoginForm("));
  assert.doesNotMatch(loginFn, /yxStarfield\(\)|yx-tag--coral/);
  assert.match(loginFn, /yx-login-caps/);
  assert.match(loginFn, /"01",\s*"教务排课与课时财务"/);
  assert.match(yxJs, /href:\s*"\/trial",\s*class:\s*"yx-login-trial-link"/);
  assert.match(yxCss, /\.yx-login-card\s*\{[\s\S]*background:\s*#fffdf9;[\s\S]*border:\s*1px solid #e3dacd;/);

  // 2) 个人手机端：点名页反馈切换按钮与发给家长的话标题去除装饰星符，抽屉内改密表单去面板嵌套边框
  assert.doesNotMatch(c3Js, /✦ 切换到四段式家校反馈/);
  assert.match(c3Js, /"切换到四段式家校反馈（选曲目 · 表现词 · AI 整理） ›"/);
  assert.match(growthJs, /el\("span",\s*"AI",\s*\{\s*class:\s*"yxv-ai-logo yxg-spark"/);
  assert.match(v2Css, /\.ui-sheet-body > form\.panel\.narrow\s*\{\s*border:\s*0;/);

  // 3) 平台运营控制台：侧栏 .cx-nav 可滚动保证“退出登录”永不裁切，抽屉吸顶头部与背景点击关闭，清理过时 Cloudflare Pages 密钥文案
  assert.match(conCss, /\.cx-nav\s*\{[\s\S]*flex:\s*1 1 auto;[\s\S]*min-height:\s*0;[\s\S]*overflow-y:\s*auto;/);
  assert.match(conCss, /\.drawer > \.cx-drawer-head\s*\{[\s\S]*position:\s*sticky;/);
  assert.match(conJs, /class:\s*"row cx-drawer-head"/);
  assert.doesNotMatch(conJs, /Cloudflare Pages 的 Secret/);

  // 4) 零高风险路径
  assert.deepEqual(
    riskyFiles([
      "src/tenant/yx.js",
      "src/tenant/yx.css",
      "src/tenant/c3.js",
      "src/tenant/yx-growth.js",
      "src/tenant/v2.css",
      "src/console/app.js",
      "src/console/app.css",
      "tests/ui-refinement-batch5-195.test.mjs",
    ]),
    [],
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { blocks as validateBlocks, prepareContent, momentsCardTemplates } from "../src/server/content-document.js";
import { subjectPacks } from "../src/server/subject-packs.js";
const VALID_SUBJECT = Object.keys(subjectPacks)[0];

test("#137 & #134：朋友圈渠道规范化与 9 宫格同步严格剥离 <> 并裁剪至服务端契约上限（20000 / 3000 / 1000）", async () => {
  const contentJs = await readFile("src/tenant/yx-content.js", "utf8");
  const ctx = vm.createContext({
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    JSON,
    Date,
    Boolean,
    Promise,
    URL,
    globalThis: {},
    window: {},
    document: { createElement: () => ({}), querySelector: () => null },
    el: () => ({ append() {}, addEventListener() {}, classList: { add() {}, toggle() {} }, style: { setProperty() {} }, dataset: {} }),
    button: () => ({ classList: { add() {} } }),
    notice: () => {},
    api: async () => null,
    enabled: () => true,
    brand: { display_name: "艺界星途" },
    me: { user: { name: "陈老师" } },
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(contentJs, ctx);

  // 1. Grok #134 复现用例 1 & 2 & 3：两段 12000 字合并 + 两格 2000 字表格行合并 + HTML 尖括号
  const doc = {
    type: "moments",
    subject: VALID_SUBJECT,
    title: "春季招生特辑",
    text_format: "inline_v1",
    article: { footer: { qr: false, address: true, logo: true } },
    blocks: [
      { type: "paragraph", text: "甲".repeat(12000) + "<img src=x onerror=alert(1)>" },
      { type: "quote", text: "乙".repeat(12000) },
      {
        type: "table",
        rows: [
          ["栏目", "详情"],
          ["丙".repeat(2000), "丁".repeat(2000) + "<script>alert(1)</script>"],
        ],
      },
    ],
  };

  ctx.yxcMomentsNormalize(doc);
  assert.equal(doc.blocks[0].type, "paragraph");
  assert.ok(!/[<>]/.test(doc.blocks[0].text), "合并段落必须剥离尖括号");
  assert.ok([...doc.blocks[0].text].length <= 20000, "合并段落可见字符不得超过 20000");
  assert.equal(doc.blocks[1].type, "list");
  assert.ok(!/[<>]/.test(doc.blocks[1].items[0]), "表格转换列表项必须剥离尖括号");
  assert.ok([...doc.blocks[1].items[0]].length <= 3000, "列表项字符不得超过 3000");

  // 直接送入服务端 content-document.js 严格校验（inline_v1 与 plain 双模式），必须零 422 通过
  const checkedBlocks = validateBlocks(doc.blocks, { textFormat: "inline_v1" });
  assert.equal(checkedBlocks.length, 2);
  const checkedPlain = validateBlocks(doc.blocks, { textFormat: "plain" });
  assert.equal(checkedPlain.length, 2);

  // 2. 6 套朋友圈单图版式模板与 moments_cards 结构化同步校验（对齐 #136/#138 后端契约）
  const st = {
    doc: {
      type: "moments",
      subject: VALID_SUBJECT,
      title: "少儿钢琴春季体验周",
      text_format: "inline_v1",
      article: null,
      blocks: [],
    },
    scenes: [],
    styles: [],
    profile: { contact_phone: "400-880-9920", address: "南山中心校区" },
    brandInfo: { name: "艺界星途音乐中心", logo: "data:image/png;base64,iVBORw0KGgo=", qr_url: "/api/promo/images/qr_demo" },
  };
  const cards = ctx.yxcMomentsEnsureCards(st);
  assert.ok(Array.isArray(cards) && cards.length >= 4 && cards.length <= 9);
  for (const tpl of momentsCardTemplates) {
    const sample = ctx.yxcMomentsDefaultCard(tpl, st.doc, ctx.yxcArticleView(st));
    assert.equal(sample.tpl, tpl);
  }
  cards[0].kicker = "🎉🎹🔥".repeat(12);
  cards[0].title = "✨舞台高光时刻🎹".repeat(14);
  ctx.yxcMomentsSync(st, "首行钩子不折叠<tag>\n第二行核心卖点\n第三行扫码预约");
  const prepared = prepareContent(
    {
      type: "moments",
      text_format: "inline_v1",
      subject: VALID_SUBJECT,
      title: st.doc.title,
      article: st.doc.article,
      blocks: st.doc.blocks,
    },
    null,
    { pack_id: "stp_content_coral", pack_version: "1.0.0" },
  );
  assert.equal(prepared.article.footer.logo, true);
  assert.equal(prepared.article.moments_cards.length, cards.length);
  assert.ok(!prepared.blocks[0].text.includes("<tag>") && prepared.blocks[0].text.includes("tag"));
});

test("#137：AI 微调防误触、全渠道品牌 Logo/自动二维码、自助海报照片高度手调与方案左侧四行紧凑表单静态契约", async () => {
  const [contentJs, promoJs, plan2Js, reportsJs, aiJs, themeCss] = await Promise.all([
    readFile("src/tenant/yx-content.js", "utf8"),
    readFile("src/tenant/v2promo.js", "utf8"),
    readFile("src/tenant/yx-plan2.js", "utf8"),
    readFile("src/tenant/yx-reports.js", "utf8"),
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
  ]);

  // 0. AI 底部局部微调防误触
  for (const code of [contentJs, reportsJs, aiJs]) {
    assert.match(code, /按要求微调/);
    assert.match(code, /disabled\s*=\s*!/);
  }

  // 1. 校区日常自助海报照片框手调高度 + 焦点拖拽 + 铺满/完整全图
  assert.match(promoJs, /drawAdjustablePhoto/);
  assert.match(promoJs, /v-studio-photo-ctrl/);
  assert.match(promoJs, /完整全图（不裁切）/);
  assert.match(promoJs, /exportMode:\s*true/);

  // 2 & 3. 营销物料自动带入机构二维码 + 全渠道品牌 Logo + 朋友圈单图主画布 + 9 宫格导航 + 模板 AI
  assert.match(contentJs, /已自动带入机构默认二维码|已自动填入机构默认二维码|已自动带入机构二维码/);
  assert.match(contentJs, /yxcBrandLockupDom/);
  assert.match(contentJs, /yxcDrawBrandLockup/);
  assert.match(contentJs, /content\/moments-cards/);
  assert.match(contentJs, /yxc-mcard-stage/);
  assert.match(contentJs, /yxc-mstudio-strip/);

  // 4. 课程方案左侧编辑器高定四行课程卡与胶囊开关
  assert.match(plan2Js, /yxp2-line-card/);
  assert.match(plan2Js, /yxp2-line-originbar/);
  assert.match(plan2Js, /yxp2-grid-3/);
  assert.match(plan2Js, /yxp2-pill-check/);
  assert.match(plan2Js, /yxp2-fee-kpis/);
  assert.doesNotMatch(plan2Js, /el\("div",\s*null,\s*\{\s*class:\s*"yxp2-modbar"\s*\}\)/);

  // CSS 关键选择器完整性
  for (const sel of [".v-studio-photo-ctrl", ".yxc-brand-lockup", ".yxc-mcard-stage", ".yxc-mstudio-strip", ".yxp2-line-card", ".yxp2-pill-check", ".yxp2-fee-kpis"]) {
    assert.ok(themeCss.includes(sel), `yx-theme.css 缺少选择器 ${sel}`);
  }
});

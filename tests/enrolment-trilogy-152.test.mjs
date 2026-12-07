import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { riskyFiles } from "../scripts/automerge-policy.mjs";
import { AD_TERMS } from "../src/server/content-flags.js";
import { subjectPacks } from "../src/server/subject-packs.js";

const VALID_SUBJECT = Object.keys(subjectPacks)[0];

function makeDomNode(tag = "div") {
  const listeners = {};
  return {
    tagName: String(tag).toUpperCase(),
    textContent: "",
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    title: "",
    dataset: {},
    attrs: {},
    style: {
      props: {},
      setProperty(k, v) {
        this.props[k] = v;
      },
      removeProperty(k) {
        delete this.props[k];
      },
    },
    classList: {
      set: new Set(),
      add(...cls) {
        cls.forEach((c) => c && this.set.add(c));
      },
      remove(...cls) {
        cls.forEach((c) => this.set.delete(c));
      },
      toggle(c, force) {
        if (force === undefined) {
          if (this.set.has(c)) {
            this.set.delete(c);
            return false;
          }
          this.set.add(c);
          return true;
        }
        if (force) this.set.add(c);
        else this.set.delete(c);
        return Boolean(force);
      },
      contains(c) {
        return this.set.has(c);
      },
    },
    children: [],
    append(...kids) {
      for (const k of kids) {
        if (k != null) this.children.push(k);
      }
    },
    prepend(...kids) {
      this.children.unshift(...kids.filter((k) => k != null));
    },
    replaceChildren(...kids) {
      this.children = kids.filter((k) => k != null);
    },
    addEventListener(ev, fn) {
      (listeners[ev] ||= []).push(fn);
    },
    trigger(ev, eventObj = {}) {
      return Promise.all((listeners[ev] || []).map((fn) => fn(eventObj)));
    },
    setAttribute(k, v) {
      this.attrs[k] = String(v);
      if (k === "class") {
        this.classList.set.clear();
        String(v).split(/\s+/).forEach((c) => c && this.classList.add(c));
      }
    },
    getAttribute(k) {
      return this.attrs[k] ?? null;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    scrollIntoView() {},
    focus() {},
    remove() {},
  };
}

function createBaseVm(overrides = {}) {
  const toasts = [];
  const store = new Map();
  const uiMock = {
    icon: () => makeDomNode("svg"),
    confirm: async () => true,
    toast: () => {},
    empty: () => makeDomNode("div"),
    actionMenu: () => ({ element: makeDomNode("div") }),
    segmented: () => ({ element: makeDomNode("div") }),
    drawer: () => ({ body: makeDomNode("div"), foot: makeDomNode("div"), close() {} }),
    openDrawer: () => ({ body: makeDomNode("div"), foot: makeDomNode("div"), close() {} }),
  };
  const ctx = vm.createContext({
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    WeakMap,
    RegExp,
    JSON,
    Date,
    Boolean,
    Promise,
    URL,
    Error,
    AbortController,
    crypto: globalThis.crypto,
    setTimeout,
    clearTimeout,
    encodeURIComponent,
    decodeURIComponent,
    base: "/demo/",
    location: { hash: "", pathname: "/demo/app", origin: "https://edu.yijiexingtu.com" },
    sessionStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    navigator: { clipboard: { writeText: async () => {} } },
    document: {
      title: "",
      createElement: (t) => makeDomNode(t),
      createElementNS: (_ns, t) => makeDomNode(t),
      createTextNode: (txt) => ({ nodeType: 3, data: String(txt), textContent: String(txt) }),
      querySelector: () => null,
      querySelectorAll: () => [],
      body: makeDomNode("body"),
    },
    root: makeDomNode("main"),
    el: (tag, text, attrs = {}) => {
      const n = makeDomNode(tag);
      if (text != null) n.textContent = String(text);
      if (attrs) {
        n.attrs = { ...attrs };
        if (attrs.class) String(attrs.class).split(/\s+/).forEach((c) => c && n.classList.add(c));
        if (attrs.value != null) n.value = String(attrs.value);
      }
      return n;
    },
    button: (label, onClick, kind = "") => {
      const n = makeDomNode("button");
      n.textContent = String(label ?? "");
      n.onClick = onClick;
      n.kind = kind;
      n.addEventListener("click", onClick);
      return n;
    },
    notice: (msg, tone = "error", opt) => {
      toasts.push({ msg, tone, opt });
    },
    UI: uiMock,
    ChannelUI: uiMock,
    ChannelV2: {
      link: (label, fn) => {
        const b = makeDomNode("button");
        b.textContent = label;
        b.onClick = fn;
        b.addEventListener("click", fn);
        return b;
      },
    },
    yxClone: (v) => JSON.parse(JSON.stringify(v)),
    yxInlinePlain: (v) => (typeof v === "string" ? v : Array.isArray(v) ? v.map((x) => x?.text || x || "").join("") : ""),
    yxExportName: (prefix, title) => `${prefix}-${title}`,
    yxIsTeacher: () => false,
    api: async () => ({}),
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ suggestions: [], warnings: [] }) }),
    enabled: () => true,
    brand: { display_name: "星途音乐中心", logo: "https://edu.yijiexingtu.com/logo.png", primary_color: "#6a35b8" },
    me: { user: { id: "u1", name: "陈老师", roles: ["supervisor"] }, policy: { modules: {}, settings: {} }, permissions: {} },
    ...overrides,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  return { ctx, toasts, store };
}

function collectNodes(node, pred, out = []) {
  if (!node || typeof node !== "object") return out;
  if (pred(node)) out.push(node);
  for (const ch of node.children || []) collectNodes(ch, pred, out);
  return out;
}

test("#152 营销物料：朋友圈全篇 AI 草稿槽位携带 canonical slot 字段、16 项极限词对账与全渠道改写标签", async () => {
  const [aiJs, contentJs] = await Promise.all([
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-content.js", "utf8"),
  ]);
  let capturedDraftBody = null;
  const { ctx } = createBaseVm({
    fetch: async (url, init) => {
      if (String(url).includes("content/draft")) {
        capturedDraftBody = JSON.parse(init.body || "{}");
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          suggestions: [{ id: "sg_m1", payload: { slots: [] } }],
          warnings: [],
        }),
      };
    },
  });
  vm.runInContext(aiJs, ctx);
  vm.runInContext(contentJs, ctx);

  // 1. 朋友圈 yxcAiGenerateAllSlots 请求 content/draft 时每个 slots[i] 必须携带规范 slot 键，防止触发 422
  const stMoments = {
    isBlank: true,
    dirty: false,
    refs: "",
    tone: "balanced",
    ai: { seq: 0, job: null },
    outline: null,
    outlineChannel: null,
    doc: {
      id: "cnt_m1",
      type: "moments",
      subject: VALID_SUBJECT,
      title: "",
      brief: "春季开放日",
      sources: { profile: true, course_ids: [], gallery_tags: [], prices: false },
      blocks: [],
      article: { moments_cards: [], footer: { qr: true, address: true, logo: true } },
    },
  };
  await ctx.yxcAiGenerateAllSlots(stMoments, { rerender: () => {} });
  assert.ok(capturedDraftBody && Array.isArray(capturedDraftBody.slots) && capturedDraftBody.slots.length >= 2);
  for (const ws of capturedDraftBody.slots) {
    assert.equal(typeof ws.slot, "string", "每个 wireSlot 必须携带非空 slot 键");
    assert.ok(ws.slot.length > 0);
    assert.equal(typeof ws.key, "string");
  }
  assert.ok(capturedDraftBody.slots.some((x) => x.slot.startsWith("card:")));
  assert.ok(capturedDraftBody.slots.some((x) => x.slot === "caption"));

  // 2. 前端 YXC_BANNED / yxcLiveFlags 必须完整覆盖服务端 AD_TERMS 16 个广告合规词及常见校区极限词
  assert.equal(AD_TERMS.length, 16);
  for (const term of [...AD_TERMS, "稳过", "保证录取", "零风险", "最优秀", "顶尖", "权威", "百分之百", "状元"]) {
    const flags = ctx.yxcLiveFlags({
      doc: { type: "article", title: "", blocks: [{ type: "paragraph", text: "本课程拥有" + term + "保障" }] },
    });
    assert.ok(flags.some((f) => f.quote === term), `前端 yxcLiveFlags 必须检出极限词: ${term}`);
  }

  // 3. 四渠道当前选中局部改写上下文解析准确（含朋友圈单张方图与小红书 P1 封面）
  const mRw = ctx.yxcResolveRewriteContext({
    mCardIdx: 0,
    rewriteMomentsTarget: "card",
    doc: { type: "moments", title: "", blocks: [], article: { moments_cards: [{ tpl: "cover", title: "春季开放日", body: "欢迎预约" }] } },
  });
  assert.match(mRw.labelShort, /第 1 张方图/);
  const xhsRw = ctx.yxcResolveRewriteContext({
    xhsSlideIdx: -1,
    xhsRewriteTarget: "cover",
    doc: { type: "xhs", title: "选班避坑", blocks: [] },
  });
  assert.match(xhsRw.labelShort, /P1 封面/);
});

test("#152 营销物料：左侧工具轨道点击当前页支持关闭编辑器且透出机构品牌 Logo，空机构档案给予温和高亮提醒", async () => {
  const [aiJs, contentJs] = await Promise.all([
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-content.js", "utf8"),
  ]);
  let closedCount = 0;
  const { ctx } = createBaseVm({
    brand: { display_name: "星途校区", logo: "https://edu.yijiexingtu.com/campus-logo.png" },
  });
  vm.runInContext(aiJs, ctx);
  vm.runInContext(contentJs, ctx);

  const rail = ctx.yxvRail(() => {
    closedCount += 1;
  }, "yx-content");
  const logoImgs = collectNodes(rail, (n) => n.tagName === "IMG");
  assert.equal(logoImgs.length, 1, "配置了 brand.logo 时左侧工具栏顶部应展示真实 Logo 图片");
  assert.equal(logoImgs[0].attrs.src, "https://edu.yijiexingtu.com/campus-logo.png");

  const activeNavBtns = collectNodes(rail, (n) => n.tagName === "BUTTON" && n.classList.contains("is-on"));
  assert.equal(activeNavBtns.length, 1);
  await activeNavBtns[0].trigger("click");
  assert.equal(closedCount, 1, "在编辑器内点击当前激活工具图标应退出编辑器回到列表");

  // 空机构档案友好提醒横幅
  assert.equal(ctx.yxcIsProfileEmpty({ profile: { introduction: "", highlights: [] } }), true);
  assert.equal(ctx.yxcIsProfileEmpty({ profile: { introduction: "十年专注少儿钢琴教学", highlights: [] } }), false);
});

test("#152 成长报告：RBAC 矩阵权限严格受控（修复教师越权）、雷达图零裁切与残缺上期折线、AI 依据过滤与分批起草续传(#149)", async () => {
  const [aiJs, reportsJs] = await Promise.all([
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-reports.js", "utf8"),
  ]);

  // 1. 当角色权限矩阵关闭老师 growth_reports.write 时，yxrCanWrite() 必须返回 false
  const { ctx: teacherDeniedCtx } = createBaseVm({
    yxIsTeacher: () => true,
    enabled: () => false,
    me: {
      user: { id: "t1", teacher_id: "tch_1", roles: ["teacher"] },
      policy: { modules: { growth_reports: true }, settings: {} },
      permissions: { growth_reports: ["read"] },
    },
  });
  vm.runInContext(aiJs, teacherDeniedCtx);
  vm.runInContext(reportsJs, teacherDeniedCtx);
  assert.equal(teacherDeniedCtx.yxrCanWrite(), false, "权限矩阵撤回教师 growth_reports:write 后必须禁止编辑");

  // 2. 默认允许教师填写本人成长报告时返回 true，但对非本人报告（teacher_id 不匹配）返回 false
  const { ctx } = createBaseVm({
    yxIsTeacher: () => true,
    enabled: () => false,
    me: {
      user: { id: "t1", teacher_id: "tch_1", roles: ["teacher"] },
      policy: { modules: { growth_reports: true }, settings: {} },
      permissions: { growth_reports: ["read", "write"] },
    },
  });
  vm.runInContext(aiJs, ctx);
  vm.runInContext(reportsJs, ctx);
  assert.equal(ctx.yxrCanWrite({ teacher_id: "tch_1" }), true);
  assert.equal(ctx.yxrCanWrite({ teacher_id: "tch_other" }), false, "教师回退分支不得跨老师越权编辑他人报告");

  // 3. yxrRadar 留足左右安全边距 viewBox="-44 -6 388 262"，且上期仅部分维度有分时画开放 polyline 而非拉向 0 分圆心
  const dims = [
    { key: "d1", name: "双手协调能力" },
    { key: "d2", name: "视奏与识谱力" },
    { key: "d3", name: "音乐表现张力" },
    { key: "d4", name: "节奏稳定控制" },
    { key: "d5", name: "课后练习习惯" },
  ];
  const scores = new Map([
    ["d1", { value: 88, previous: 75 }],
    ["d2", { value: 85, previous: 72 }],
    ["d3", { value: 90, previous: null }],
    ["d4", { value: 84, previous: 70 }],
    ["d5", { value: 86, previous: null }],
  ]);
  const svg = ctx.yxrRadar(dims, scores, true);
  assert.equal(svg.attrs.viewBox, "-44 -6 388 262");
  const prevPolylines = collectNodes(svg, (n) => n.tagName === "POLYLINE" && n.classList.contains("is-prev"));
  assert.ok(prevPolylines.length >= 1, "部分上期分数缺失时应使用开放 polyline 绘制已有连续段，不把缺失项画成 0 分");

  // 4. yx-ai.js yxAiWarnings 保留「找不到依据 / 人工核对」警告横幅，不静默吞掉
  const warnBox = ctx.yxAiWarnings(["生成的评语中有 1 处找不到依据，请人工核对后再采用"]);
  assert.ok(warnBox, "找不到依据的后端警告必须渲染为可见提示节点");
  const warnTexts = collectNodes(warnBox, (n) => Boolean(n.textContent)).map((n) => n.textContent).join(" ");
  assert.match(warnTexts, /人工核对/);

  // 5. yxrRunBatchDraft 按 4 人分波请求、持久化 sessionStorage 并支持 pending_suggestion 回水（#149 双保险）
  const waveSizes = [];
  const { ctx: batchCtx, store } = createBaseVm({
    fetch: async (_url, init) => {
      const body = JSON.parse(init.body || "{}");
      waveSizes.push(body.student_ids.length);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          processed: body.student_ids,
          skipped: [],
          warnings: [],
          suggestions: body.student_ids.map((sid) => ({
            id: "sg_" + sid,
            target: { report_id: "rp_" + sid },
            payload: { overall_comment: "阶段进步明显" },
          })),
        }),
      };
    },
  });
  vm.runInContext(aiJs, batchCtx);
  vm.runInContext(reportsJs, batchCtx);

  const targets = Array.from({ length: 6 }, (_, i) => ({
    id: `rp_s${i + 1}`,
    student_id: `s${i + 1}`,
    progress: "not_started",
  }));
  const sugs = {};
  const { agg, aborted } = await batchCtx.yxrRunBatchDraft({
    batchId: "b_test_149",
    targets,
    sugs,
    progressHost: makeDomNode("div"),
  });
  assert.equal(aborted, false);
  assert.deepEqual(waveSizes, [4, 2], "6 位学员应按 4 + 2 分波请求防超时");
  assert.equal(agg.processed.length, 6);
  assert.ok(store.get("yxr_sugs_b_test_149"), "建议应持久化写入 sessionStorage");
  for (const t of targets) {
    assert.equal(batchCtx.yxrNeedsAiDraft(t, sugs), false, "已有待审核 AI 草稿的学员不应再次被选入重复计费");
  }
  assert.equal(batchCtx.yxrNeedsAiDraft({ id: "rp_saved_draft", progress: "draft" }, {}), false, "已保存草稿不应因缺少 has_texts 字段陷入无限待起草循环");

  // 模拟跨设备或新标签页打开：后端在 batch.reports[i].pending_suggestion 或 batch.pending_suggestions 返回待审核草稿时自动回水
  const freshSugs = {};
  batchCtx.yxrHydrateBatchSugs(
    {
      id: "b_server_149",
      pending_suggestions: { rp_srv_map: { id: "sg_srv_map", payload: {} } },
      reports: [{ id: "rp_srv_1", progress: "not_started", pending_suggestion: { id: "sg_srv_1", payload: { overall_comment: "服务端回显草稿" } } }],
    },
    freshSugs,
  );
  assert.equal(freshSugs.rp_srv_1?.id, "sg_srv_1");
  assert.equal(freshSugs.rp_srv_map?.id, "sg_srv_map");
});

test("#152 跨模块闭环与公开分享页：/s/r_... 免登录成长报告路由、课程方案 v2 AI 折叠与 422 自愈、线索/学员档案联动与安全路径守卫", async () => {
  const [plansJs, plan2Js, homeJs, v2tJs, v2pJs, c2Js, c3Js, growthJs, css] = await Promise.all([
    readFile("src/tenant/yx-plans.js", "utf8"),
    readFile("src/tenant/yx-plan2.js", "utf8"),
    readFile("src/tenant/yx-home.js", "utf8"),
    readFile("src/tenant/v2t.js", "utf8"),
    readFile("src/tenant/v2p.js", "utf8"),
    readFile("src/tenant/c2.js", "utf8"),
    readFile("src/tenant/c3.js", "utf8"),
    readFile("src/tenant/yx-growth.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
  ]);

  // 1. 公开分享页 yxSharePage 识别 /s/r_... 或 report render_data 并调用 yxReportDocument
  let reportDocCalled = 0;
  let planDocCalled = 0;
  const { ctx } = createBaseVm({
    location: { pathname: "/s/r_demoToken123", origin: "https://edu.yijiexingtu.com", hash: "" },
    yxReportDocument: (rd) => {
      reportDocCalled += 1;
      const d = makeDomNode("article");
      d.textContent = rd.title || "";
      return d;
    },
    yxPlanDocument: () => {
      planDocCalled += 1;
      return makeDomNode("article");
    },
    fetch: async (url) => {
      assert.equal(url, "/api/share/r_demoToken123");
      return {
        ok: true,
        status: 200,
        json: async () => ({
          doc_type: "report",
          render_data: { title: "春季钢琴成长报告", dimensions_snapshot: [{ key: "d1", name: "手型" }] },
          manifest: {},
        }),
      };
    },
  });
  vm.runInContext(plansJs, ctx);
  await ctx.yxSharePage();
  assert.equal(reportDocCalled, 1, "/s/r_... 必须渲染成长报告文档");
  assert.equal(planDocCalled, 0);

  // 2. 课程方案 v2：AI 4 参数幂等与取消信号（false, { signal }）、顶部折叠摘要、_baseVer 422 自愈与非阻塞首次发送 Toast
  assert.match(plan2Js, /new AbortController\(\)/);
  assert.equal((plan2Js.match(/false,\s*\{\s*signal\s*\}/g) || []).length, 3, "plan/brief、plan/adjust、plan/polish 必须显式传 false, { signal } 保护幂等键与取消信号");
  assert.match(plan2Js, /yxp2-brief-collapsed/);
  assert.match(plan2Js, /version_conflict/);
  assert.doesNotMatch(plansJs, /void yxpShare\(st\)/, "首次发送不得自动弹出顶层模态框遮挡编辑器");

  // 3. 跨模块联动钩子：c2 parseStudentHash 支持 reports 页签、线索抽屉委托 yxhRenderLeadPlans、点名页一键切换四段式家校反馈、课后反馈 48h 窗口合并
  assert.match(c2Js, /plans\|repertoire\|reports\|more/);
  assert.match(homeJs, /async function yxhRenderLeadPlans\(/);
  assert.match(v2tJs, /yxhRenderLeadPlans\(/);
  assert.match(v2pJs, /\["reports",\s*"成长报告",/);
  assert.match(c3Js, /切换到四段式家校反馈/);
  assert.match(growthJs, /window_items/);
  assert.match(growthJs, /标为已完成/);

  // 4. CSS 顺序守卫：所有新增屏幕样式必须严格位于 .is-paginating 与末尾 @media print 之前，且家长端 .yx-parent 具备自适应防裁切规则
  const idxParentFluid = css.indexOf("html .yx-parent .yxp-doc {");
  const idxPlans152 = css.indexOf("html .yxp2-ai-flight");
  const idxContent152 = css.indexOf("html .yxc-mobile-save-wrap");
  const idxPaginating = css.indexOf("html .yxp-doc.is-paginating .yxd-page");
  const idxPrint = css.lastIndexOf("@media print");
  assert.ok(idxParentFluid > 0 && idxParentFluid < idxPaginating);
  assert.ok(idxPlans152 > 0 && idxPlans152 < idxPaginating);
  assert.ok(idxContent152 > 0 && idxContent152 < idxPaginating);
  assert.ok(idxPaginating < idxPrint);

  // 5. 自动合并高风险路径零触碰
  const touched = [
    "src/tenant/c2.js",
    "src/tenant/c3.js",
    "src/tenant/v2p.js",
    "src/tenant/v2t.js",
    "src/tenant/yx-ai.js",
    "src/tenant/yx-content.js",
    "src/tenant/yx-growth.js",
    "src/tenant/yx-home.js",
    "src/tenant/yx-plan2.js",
    "src/tenant/yx-plans.js",
    "src/tenant/yx-reports.js",
    "src/tenant/yx-theme.css",
    "tests/enrolment-trilogy-152.test.mjs",
    "tests/e2e/enrol-studio.spec.mjs",
  ];
  assert.deepEqual(riskyFiles(touched), []);
});

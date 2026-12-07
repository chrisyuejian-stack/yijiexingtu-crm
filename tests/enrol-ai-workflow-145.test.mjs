import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { blocks as validateBlocks, prepareContent } from "../src/server/content-document.js";
import { subjectPacks } from "../src/server/subject-packs.js";

const VALID_SUBJECT = Object.keys(subjectPacks)[0];

async function createContentVm(overrides = {}) {
  const [aiJs, contentJs] = await Promise.all([
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-content.js", "utf8"),
  ]);

  const toasts = [];
  const makeNode = (tag = "div") => ({
    tagName: String(tag).toUpperCase(),
    textContent: "",
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    dataset: {},
    style: { setProperty() {} },
    classList: {
      add() {},
      remove() {},
      toggle() {},
      contains() {
        return false;
      },
    },
    children: [],
    append(...kids) {
      this.children.push(...kids);
    },
    replaceChildren(...kids) {
      this.children = [...kids];
    },
    addEventListener() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    remove() {},
  });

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
    base: "/",
    globalThis: {},
    window: {},
    document: {
      createElement: (t) => makeNode(t),
      createTextNode: (txt) => ({ nodeType: 3, data: String(txt), textContent: String(txt) }),
      querySelector: () => null,
      querySelectorAll: () => [],
      body: makeNode("body"),
    },
    el: (tag, text, attrs = {}) => {
      const n = makeNode(tag);
      if (text != null) n.textContent = String(text);
      if (attrs?.value != null) n.value = String(attrs.value);
      n.attrs = attrs;
      return n;
    },
    button: (label, onClick, kind = "") => {
      const n = makeNode("button");
      n.textContent = label;
      n.onClick = onClick;
      n.kind = kind;
      return n;
    },
    notice: (msg, tone = "error", opt) => {
      toasts.push({ msg, tone, opt });
    },
    UI: {
      confirm: async () => true,
      toast: () => {},
      empty: () => makeNode("div"),
      actionMenu: () => ({ element: makeNode("div") }),
      segmented: () => ({ element: makeNode("div") }),
      openDrawer: () => ({ body: makeNode("div"), foot: makeNode("div"), close() {} }),
    },
    ChannelV2: {
      link: (label, fn) => {
        const b = makeNode("button");
        b.textContent = label;
        b.onClick = fn;
        return b;
      },
    },
    yxClone: (v) => JSON.parse(JSON.stringify(v)),
    api: async () => null,
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ suggestions: [], warnings: [] }) }),
    enabled: () => true,
    brand: { display_name: "艺界星途" },
    me: { user: { name: "陈老师" } },
    ...overrides,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(aiJs, ctx);
  vm.runInContext(contentJs, ctx);
  return { ctx, toasts };
}

test("#145：真·空白新建守卫 —— 四大渠道空白初始化与切换零私塞样稿，且首帧撤销返回 100% 纯空白", async () => {
  const { ctx } = await createContentVm();

  // 1. 朋友圈空白画布：0 张九宫格、0 正文块，归一化绝不回填 6 张示范卡
  const stMoments = {
    isBlank: true,
    doc: {
      type: "moments",
      subject: VALID_SUBJECT,
      title: "",
      blocks: [],
      article: { moments_cards: [], footer: { qr: true, address: true, logo: true } },
    },
    scenes: [],
    styles: [],
  };
  ctx.yxcHistInit(stMoments);
  ctx.yxcNormalizeForChannel(stMoments.doc, stMoments);
  const cards = ctx.yxcMomentsEnsureCards(stMoments);
  assert.equal(cards.length, 0, "空白朋友圈画布必须保持 0 张九宫格");
  assert.equal(stMoments.doc.blocks.length, 0, "空白朋友圈画布必须保持 0 段配文");

  // 写入内容后执行单步撤销，必须回到真·空白（0 张宫格、isBlank=true），绝不回退到样稿
  stMoments.isBlank = false;
  stMoments.doc.article.moments_cards = [ctx.yxcMomentsEmptyCard("cover")];
  stMoments.doc.article.moments_cards[0].title = "春季开放日";
  ctx.yxcMomentsSync(stMoments, "春季开放日报名开启");
  ctx.yxcHistCommit(stMoments);
  assert.equal(stMoments.doc.article.moments_cards.length, 1);

  ctx.yxcHistGo(stMoments, true, () => {}, () => {});
  assert.equal(stMoments.isBlank, true, "撤销回首帧必须恢复 isBlank=true");
  assert.equal(stMoments.doc.article.moments_cards.length, 0, "撤销回首帧必须保持 0 张宫格");
  assert.equal(stMoments.doc.blocks.length, 0, "撤销回首帧必须保持 0 段正文");

  // 2. 小红书空白画布：0 张内页图卡、空配文，绝不私塞「核心亮点速览」或「#艺术启蒙」标签
  const stXhs = {
    isBlank: true,
    doc: {
      type: "xhs",
      subject: VALID_SUBJECT,
      title: "",
      blocks: [],
      article: { footer: { qr: true, address: true, logo: true } },
    },
    scenes: [],
    styles: [],
  };
  ctx.yxcNormalizeForChannel(stXhs.doc, stXhs);
  const xhsModel = ctx.yxcXhsParse(stXhs.doc);
  assert.equal(xhsModel.isBlank, true);
  assert.equal(xhsModel.slides.length, 0, "空白小红书不得私塞 P2 干货卡");
  assert.equal(xhsModel.caption, "", "空白小红书不得私塞种草话题配文");
  assert.equal(stXhs.doc.blocks.length, 0);

  // 3. 海报 <-> 礼仪邀请函 空白切换：0 块保持 0 块，绝不塞入样稿金句或流程表
  const stPoster = {
    isBlank: true,
    outline: [{ key: "poster:0:kicker", slot: "kicker", title: "导语副标", status: "idle" }],
    outlineChannel: "poster",
    doc: {
      type: "poster",
      subject: VALID_SUBJECT,
      title: "",
      blocks: [],
      style: { pack_id: "stp_content_obsidian", pack_version: "1.0.0" },
      article: { theme: "stp_content_obsidian", footer: { qr: true, address: true, logo: true } },
    },
  };
  ctx.yxcSwitchPosterLayout(stPoster, "invite", () => {}, () => {});
  assert.equal(stPoster.doc.type, "event_invite");
  assert.equal(stPoster.doc.blocks.length, 0, "空白海报切到礼仪邀请函必须保持 0 块");
  assert.equal(stPoster.outline, null, "跨版式切换必须清空不匹配的旧渠道大纲");

  ctx.yxcSwitchPosterLayout(stPoster, "poster", () => {}, () => {});
  assert.equal(stPoster.doc.type, "poster");
  assert.equal(stPoster.doc.blocks.length, 0, "切回主视觉海报仍保持 0 块");
});

test("#145：全渠道规范槽位映射（yxcInferSlot）与跨渠道大纲防串味清理", async () => {
  const { ctx } = await createContentVm();

  // 1. 公众号无 slot 标签大纲确定性映射
  const usedArt = new Set();
  assert.equal(ctx.yxcInferSlot("article", { title: "开篇导语" }, 0, 4, usedArt), "lead");
  usedArt.add("lead");
  assert.equal(ctx.yxcInferSlot("article", { title: "课程体系与师资" }, 1, 4, usedArt), "body:1");
  usedArt.add("body:1");
  assert.equal(ctx.yxcInferSlot("article", { title: "学员舞台成果" }, 2, 4, usedArt), "body:2");
  usedArt.add("body:2");
  assert.equal(ctx.yxcInferSlot("article", { title: "文末预约行动引导" }, 3, 4, usedArt), "cta");

  // 2. 小红书、朋友圈、海报、邀请函槽位映射
  const usedXhs = new Set();
  assert.equal(ctx.yxcInferSlot("xhs", { title: "封面吸睛钩子" }, 0, 4, usedXhs), "cover");
  usedXhs.add("cover");
  assert.equal(ctx.yxcInferSlot("xhs", { title: "P2 选课避坑指南" }, 1, 4, usedXhs), "slide:0");
  usedXhs.add("slide:0");
  assert.equal(ctx.yxcInferSlot("xhs", { title: "笔记配文与话题标签" }, 3, 4, usedXhs), "caption");

  const usedInv = new Set();
  assert.equal(ctx.yxcInferSlot("event_invite", { title: "诚挚邀约致辞" }, 0, 4, usedInv), "invite");
  usedInv.add("invite");
  assert.equal(ctx.yxcInferSlot("event_invite", { title: "举办时间与音乐厅地点" }, 1, 4, usedInv), "when_where");
  usedInv.add("when_where");
  assert.equal(ctx.yxcInferSlot("event_invite", { title: "当日活动流程安排" }, 2, 4, usedInv), "agenda");
  usedInv.add("agenda");
  assert.equal(ctx.yxcInferSlot("event_invite", { title: "席位预留方式" }, 3, 4, usedInv), "rsvp");

  // 3. 渠道切换时自动作废旧渠道大纲并更新各渠道智能默认字数
  const st = {
    isBlank: true,
    aiStep: 3,
    lenByType: { ...ctx.YXC_DEFAULT_LEN },
    len: 1000,
    outline: [{ key: "article:0:lead", slot: "lead", title: "导语", status: "ready", draftBlocks: [{ type: "paragraph", text: "旧公众号草稿" }] }],
    outlineChannel: "article",
    doc: { type: "article", title: "", blocks: [], article: { footer: { qr: true, address: true, logo: true } } },
  };
  ctx.yxcSyncChannelSwitch(st, "moments");
  assert.equal(st.doc.type, "moments");
  assert.equal(st.outline, null, "从公众号切到朋友圈必须清空旧公众号大纲");
  assert.equal(st.aiStep, 1, "大纲作废后回到第 ① 步设定");
  assert.ok(st.outlineNotice.includes("重新生成大纲"), "应展示切换渠道重算大纲提示");
  assert.equal(ctx.yxcGetLen(st), 100, "朋友圈默认字数应自动切为 100 字短文案");
});

test("#145：yxcPlaceSlot 四大渠道精准防打架落笔 —— 覆盖删旧、逆序归位、保留配图与邀请函双列表格", async () => {
  const { ctx } = await createContentVm();

  // 1. 公众号：逆序落笔（先落 cta -> 再落 lead -> 最后落 body:1）严格按大纲顺序归位，再次 replace 精准替换不堆叠
  const stArt = {
    isBlank: true,
    slotTitles: {},
    unsupported: [],
    flags: [],
    doc: {
      type: "article",
      subject: VALID_SUBJECT,
      title: "",
      blocks: [],
      applied_suggestion_ids: [],
    },
  };
  const rows = ctx.yxcEnsureSlotOutline(stArt);
  const [leadRow, bodyRow, ctaRow] = rows;

  ctaRow.draftBlocks = [{ type: "paragraph", text: "欢迎扫码联系教务老师预约春季测评。" }];
  ctaRow.suggestionId = "sug_cta_1";
  ctx.yxcPlaceSlot(stArt, ctaRow, "replace");

  leadRow.draftBlocks = [{ type: "quote", text: "第一版导语：每个孩子都有独特的音乐感知力。" }];
  leadRow.suggestionId = "sug_lead_1";
  ctx.yxcPlaceSlot(stArt, leadRow, "replace");

  bodyRow.title = "阶梯式课程亮点";
  bodyRow.draftBlocks = [{ type: "paragraph", text: "小班精细化指导，兼顾基础基本功与舞台表现力。" }];
  bodyRow.suggestionId = "sug_body_1";
  ctx.yxcPlaceSlot(stArt, bodyRow, "replace");

  assert.equal(stArt.doc.blocks.length, 4);
  assert.match(stArt.doc.blocks[0].text, /第一版导语/, "导语必须排在第 1 位");
  assert.equal(stArt.doc.blocks[1].type, "heading");
  assert.equal(stArt.doc.blocks[1].text, "阶梯式课程亮点", "核心章节标题必须排在导语之后、行动引导之前");
  assert.match(stArt.doc.blocks[3].text, /预约春季测评/, "行动引导必须保持在文末");

  // 再次重写导语并点「覆盖此槽」：旧导语必须被替换，绝不堆出两段导语；再测「追加在此槽后」
  leadRow.draftBlocks = [{ type: "quote", text: "第二版导语：用一场春日音乐会开启孩子的艺术之旅。" }];
  ctx.yxcPlaceSlot(stArt, leadRow, "replace");
  assert.equal(stArt.doc.blocks.length, 4, "覆盖导语不得增加总块数");
  assert.match(stArt.doc.blocks[0].text, /第二版导语/);
  assert.doesNotMatch(JSON.stringify(stArt.doc.blocks), /第一版导语/, "旧导语必须被干净清除");

  bodyRow.draftBlocks = [{ type: "paragraph", text: "每学期期末均举办剧场汇报演出。" }];
  ctx.yxcPlaceSlot(stArt, bodyRow, "append");
  assert.equal(stArt.doc.blocks.length, 5, "追加在此槽后应在核心章节末尾插入新段");
  assert.match(stArt.doc.blocks[3].text, /汇报演出/);
  assert.match(stArt.doc.blocks[4].text, /预约春季测评/, "追加到核心章节后不得越过文末行动引导");

  // 2. 小红书：覆盖 slide:0 保留既有配图 imageId 与底部配文 caption，互不误伤
  const stXhs = {
    isBlank: false,
    slotTitles: {},
    unsupported: [],
    flags: [],
    doc: {
      type: "xhs",
      subject: VALID_SUBJECT,
      title: "少儿钢琴启蒙避坑指南",
      blocks: [],
      applied_suggestion_ids: [],
    },
  };
  ctx.yxcXhsSync(stXhs.doc, {
    coverHook: "零基础家长必看",
    slides: [{ title: "旧干货标题", imageId: "gal_keep_p2", items: ["旧要点一"], text: "" }],
    caption: "原有小红书种草正文 #少儿钢琴",
  });
  const xhsRows = ctx.yxcEnsureSlotOutline(stXhs);
  const slide0Row = xhsRows.find((r) => r.slot === "slide:0");
  slide0Row.title = "P2 三大选琴核心指标";
  slide0Row.draftBlocks = [{ type: "list", ordered: false, items: ["触键配重灵敏均匀", "音色温润不刺耳", "售后调律服务完善"] }];
  ctx.yxcPlaceSlot(stXhs, slide0Row, "replace");

  const parsedAfterSlide = ctx.yxcXhsParse(stXhs.doc);
  assert.equal(parsedAfterSlide.slides[0].imageId, "gal_keep_p2", "覆盖小红书干货页必须保留用户已选配图");
  assert.equal(parsedAfterSlide.slides[0].title, "三大选琴核心指标");
  assert.equal(parsedAfterSlide.slides[0].items.length, 3);
  assert.equal(parsedAfterSlide.caption, "原有小红书种草正文 #少儿钢琴", "覆盖图卡页绝不能冲掉笔记配文");

  // 3. 礼仪邀请函：覆盖 agenda 槽位必须保持规范双列 table，绝不退化为普通段落
  const stInvite = {
    isBlank: true,
    slotTitles: {},
    unsupported: [],
    flags: [],
    doc: {
      type: "event_invite",
      subject: VALID_SUBJECT,
      title: "春季师生音乐会邀请函",
      blocks: [],
      applied_suggestion_ids: [],
    },
  };
  const invRows = ctx.yxcEnsureSlotOutline(stInvite);
  const agendaRow = invRows.find((r) => r.slot === "agenda");
  agendaRow.draftBlocks = [
    { type: "paragraph", text: "14:00｜嘉宾签到与序厅导览\n14:30｜学员室内乐重奏展演\n15:30｜导师一对一交流茶歇" },
  ];
  ctx.yxcPlaceSlot(stInvite, agendaRow, "replace");
  assert.equal(stInvite.doc.blocks.length, 1);
  assert.equal(stInvite.doc.blocks[0].type, "table", "邀请函流程槽位必须生成 table 结构");
  assert.equal(stInvite.doc.blocks[0].rows.length, 4);
  assert.deepEqual([...stInvite.doc.blocks[0].rows[1]], ["14:00", "嘉宾签到与序厅导览"]);
  assert.equal(validateBlocks(stInvite.doc.blocks, { textFormat: "inline_v1" }).length, 1);

  // 4. 朋友圈：checklist 卡与非 checklist 卡字段互斥清理，同时保留上传配图与裁切焦点
  const stMom = {
    isBlank: false,
    slotTitles: {},
    unsupported: [],
    flags: [],
    doc: {
      type: "moments",
      subject: VALID_SUBJECT,
      title: "周末体验营",
      blocks: [{ type: "paragraph", text: "周末美育体验开放报名" }],
      article: {
        moments_cards: [
          { tpl: "cover", kicker: "旧眉题", title: "旧封面", body: "旧正文", badge: "", items: ["脏残留项"], image_id: "gal_m0", pan_y: 32, fit: "contain" },
          { tpl: "checklist", kicker: "", title: "旧清单", body: "脏正文残留", badge: "", items: ["旧项"], image_id: "gal_m1", pan_y: 68, fit: "cover" },
        ],
      },
      applied_suggestion_ids: [],
    },
  };
  const momRows = ctx.yxcEnsureSlotOutline(stMom);
  const card0Row = momRows.find((r) => r.slot === "card:0");
  card0Row.draftCard = { tpl: "cover", kicker: "春季专场", title: "少儿声乐启蒙课", body: "周六下午 6 人精品体验", badge: "限6席", items: ["不应保留"] };
  ctx.yxcPlaceSlot(stMom, card0Row, "replace");
  assert.equal(stMom.doc.article.moments_cards[0].image_id, "gal_m0", "覆盖宫格卡必须保留原图 image_id");
  assert.equal(stMom.doc.article.moments_cards[0].pan_y, 32, "覆盖宫格卡必须保留 pan_y");
  assert.equal(stMom.doc.article.moments_cards[0].fit, "contain", "覆盖宫格卡必须保留 fit");
  assert.equal(stMom.doc.article.moments_cards[0].items.length, 0, "非 checklist 卡必须清空 items");

  const card1Row = momRows.find((r) => r.slot === "card:1");
  card1Row.draftCard = { tpl: "checklist", kicker: "四大亮点", title: "为什么家长青睐", body: "不应保留的脏正文", badge: "口碑课程", items: ["音乐学院师资", "启发式互动教学", "期末剧场登台"] };
  ctx.yxcPlaceSlot(stMom, card1Row, "replace");
  assert.equal(stMom.doc.article.moments_cards[1].body, "", "checklist 卡必须清空 body");
  assert.equal(stMom.doc.article.moments_cards[1].items.length, 3);
  assert.equal(stMom.doc.article.moments_cards[1].image_id, "gal_m1");
});

test("#145：单航道 AI 并发锁、AbortSignal 中止、整篇生成逐槽容错降级与静默防污染保存", async () => {
  let writeCalls = 0;
  let lastWireBody = null;
  let aiRoutesCalled = [];

  const { ctx, toasts } = await createContentVm({
    fetch: async (url, init) => {
      if (init?.signal?.aborted) {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      }
      const route = String(url);
      aiRoutesCalled.push(route);
      if (route.endsWith("/content/draft")) {
        return {
          ok: false,
          status: 502,
          json: async () => ({ error: "ai_bad_output", message: "整篇草稿超时，触发逐槽降级" }),
        };
      }
      if (route.endsWith("/content/section")) {
        const reqBody = JSON.parse(init.body || "{}");
        if (reqBody.slot === "body:1") {
          return {
            ok: false,
            status: 500,
            json: async () => ({ error: "custom_slot_busy", message: "该章节生成繁忙，请重试" }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({
            warnings: [],
            suggestions: [
              {
                id: "sug_" + reqBody.section_key,
                kind: "content.section",
                basis: [],
                flags: [],
                payload: {
                  blocks: [{ type: "paragraph", text: "生成内容：" + reqBody.section_title }],
                },
              },
            ],
          }),
        };
      }
      return { ok: true, status: 200, json: async () => ({ suggestions: [], warnings: [] }) };
    },
    api: async (path, method, body) => {
      if (path === "content" && method === "POST") {
        writeCalls++;
        lastWireBody = body;
        await new Promise((r) => setTimeout(r, 20));
        return {
          id: "cnt_blank_145",
          version: 1,
          updated_at: "2026-12-06T12:00:00Z",
          ...body,
        };
      }
      return null;
    },
  });

  // 1. AbortController 立即中止 yxAi 且不重试
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(
    () => ctx.yxAi("content/outline", { content_id: "cnt_1" }, false, { signal: ac.signal }),
    (err) => err?.name === "AbortError" || err?.code === "aborted",
  );

  // 2. 静默防重入保存：空白标题不拼凑「公众号 · 日期」污染输入框，线上发送「未命名内容」，applied_suggestion_ids 裁剪 <= 30
  const st = {
    isBlank: true,
    dirty: true,
    ai: { job: null, seq: 0 },
    scenes: [{ id: "sc_1", name: "春季招生活动" }],
    styles: [],
    unsupported: [],
    flags: [],
    slotTitles: {},
    refs: "",
    tone: "balanced",
    lenByType: { ...ctx.YXC_DEFAULT_LEN },
    doc: {
      type: "moments",
      subject: VALID_SUBJECT,
      scene: "sc_1",
      title: "",
      brief: "周末钢琴体验课",
      sources: { profile: true, course_ids: [], gallery_tags: [], prices: false },
      blocks: [],
      article: { moments_cards: [], footer: { qr: true, address: true, logo: true } },
      applied_suggestion_ids: Array.from({ length: 42 }, (_, i) => "sug_old_" + i),
    },
  };

  await Promise.all([ctx.yxcSave(st, { silent: true }), ctx.yxcSave(st, { silent: true })]);
  assert.equal(writeCalls, 1, "并发 yxcSave 必须复用同一个 Promise，只发 1 次写入请求");
  assert.equal(lastWireBody.title, "未命名内容", "线上请求体必须以『未命名内容』满足非空契约");
  assert.equal(st.doc.title, "", "编辑器内空白文档标题必须保持空串，绝不私塞『朋友圈 · 日期』");
  assert.equal(st.isBlank, true, "保存空朋友圈物料后仍保持真·空白标记");
  assert.ok(Array.isArray(st.doc.article.moments_cards) && st.doc.article.moments_cards.length === 0, "保存空朋友圈物料后 moments_cards 保持空数组，不触发 6 宫格回填");
  assert.equal(lastWireBody.applied_suggestion_ids.length, 30, "applied_suggestion_ids 必须严格限制在 30 条以内");
  assert.equal(toasts.length, 0, "silent 保存绝不弹出『已保存』全局 Toast");

  // 送入服务端 prepareContent 严格校验零 422
  const serverChecked = prepareContent(lastWireBody, null, { pack_id: "stp_content_coral", pack_version: "1.0.0" });
  assert.equal(serverChecked.applied_suggestion_ids.length, 30);

  // 3. 单航道并发锁验证：已有飞行任务时第二次启动返回 null
  const job1 = ctx.yxcStartAiJob(st, "测试生成槽位", "lead", () => {});
  assert.ok(job1 && job1.token === 1);
  const job2 = ctx.yxcStartAiJob(st, "并发重入点击", "cta", () => {});
  assert.equal(job2, null, "飞行中再次点击任何 AI 生成按钮必须被单航道锁拦截");
  ctx.yxcFinishAiJob(st, job1.token, () => {});
  assert.equal(st.ai.job, null);

  // 4. 整篇生成降级与逐槽容错隔离：content/draft 502 后自动降级逐槽生成，body:1 失败仅标在行内且绝不清空成功的 lead 与 cta
  st.doc.type = "article";
  ctx.yxcEnsureSlotOutline(st);
  await ctx.yxcAiGenerateAllSlots(st, { fresh: true, mark: () => {}, rerender: () => {} });
  assert.ok(aiRoutesCalled.some((u) => u.endsWith("/content/draft")), "应优先尝试整篇 draft 接口");
  assert.ok(aiRoutesCalled.some((u) => u.endsWith("/content/section")), "draft 失败后应自动降级到逐槽 section 接口");

  const [rLead, rBody, rCta] = st.outline;
  assert.equal(rLead.status, "ready");
  assert.equal(rBody.status, "failed", "失败槽位必须原位标记为 failed");
  assert.match(rBody.errorMsg, /繁忙|未完成/);
  assert.equal(rCta.status, "ready", "相邻成功槽位的草稿必须完好保留");
  assert.equal(toasts.filter((t) => t.tone === "error").length, 0, "行内已承接槽位错误时绝不弹顶部红色报错 Toast");
});

test("#145：CSP 零危险 DOM API 静态门禁与 yx-theme.css 样式位置红线", async () => {
  const [contentJs, aiJs, themeCss] = await Promise.all([
    readFile("src/tenant/yx-content.js", "utf8"),
    readFile("src/tenant/yx-ai.js", "utf8"),
    readFile("src/tenant/yx-theme.css", "utf8"),
  ]);

  for (const [name, src] of [
    ["src/tenant/yx-content.js", contentJs],
    ["src/tenant/yx-ai.js", aiJs],
  ]) {
    const stripped = src.replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(stripped, /\.(?:innerHTML|outerHTML|insertAdjacentHTML)\b/, `${name} 严禁使用 innerHTML/outerHTML/insertAdjacentHTML`);
    assert.doesNotMatch(stripped, /\bdocument\.write\s*\(|\beval\s*\(/, `${name} 严禁使用 document.write 或 eval`);
    assert.doesNotMatch(stripped, /\.setAttribute\(\s*["']style["']/, `${name} 严禁使用 setAttribute("style", ...)`);
  }

  const paginatingIdx = themeCss.indexOf("html .yxp-doc.is-paginating .yxd-page");
  const printIdx = themeCss.lastIndexOf("@media print");
  assert.ok(paginatingIdx > 0 && printIdx > paginatingIdx, "yx-theme.css 分页与打印锚点应存在");

  for (const sel of [
    ".yxc-ai-stepper",
    ".yxc-ai-step1-summary",
    ".yxc-slot-row",
    ".yxc-slot-preview",
    ".yxc-moments-empty",
    ".yxc-xhs-empty-slide",
    ".yxc-top-newblank",
    ".yxc-top-clearblank",
  ]) {
    const idx = themeCss.indexOf(sel);
    assert.ok(idx > 0 && idx < paginatingIdx, `选择器 ${sel} 必须位于 .is-paginating 与 @media print 之前`);
  }
});

test("#145 红队回归：空白朋友圈落笔配文与保存不灌入 6 张样卡、数字章节标题不互吞、全篇覆盖清残余、yxAi 保留服务端中文错误与 ai_delivered 幂等键", async () => {
  const seenKeys = [];
  let callNum = 0;
  const { ctx } = await createContentVm({
    fetch: async (_url, init) => {
      callNum++;
      seenKeys.push(init?.headers?.["Idempotency-Key"]);
      if (callNum === 1) {
        return {
          ok: false,
          status: 429,
          json: async () => ({ error: "今天的快速 AI次数已用完，明天0点恢复", code: "ai_quota_exceeded" }),
        };
      }
      if (callNum === 2) {
        return {
          ok: false,
          status: 502,
          json: async () => ({ error: "响应中途断开", code: "ai_delivered" }),
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({ suggestions: [{ id: "sg_replayed", payload: { sections: [] } }], warnings: [] }),
      };
    },
  });

  // 1) 空白朋友圈仅落笔 caption 且经 yxcCleanArticleMeta 序列化后，仍保持 0 张卡
  const mSt = {
    isBlank: true,
    doc: {
      type: "moments",
      subject: VALID_SUBJECT,
      title: "",
      text_format: "inline_v1",
      blocks: [],
      article: { theme: "stp_content_coral", footer: { qr: true, address: true, logo: true }, moments_cards: [] },
    },
    scenes: [],
    styles: [],
    outline: [
      {
        key: "m_cap",
        slot: "caption",
        title: "发圈短配文",
        status: "ready",
        draftBlocks: [{ type: "quote", text: "不带花括号引号的首行钩子" }],
      },
    ],
  };
  ctx.yxcPlaceSlot(mSt, mSt.outline[0], "replace");
  assert.equal(mSt.doc.blocks[0].text, "不带花括号引号的首行钩子");
  assert.equal(ctx.yxcMomentsEnsureCards(mSt).length, 0, "仅落笔短配文后不得灌入 6 张招生样卡");
  const cleanedArt = ctx.yxcCleanArticleMeta(mSt.doc.article);
  assert.ok(Array.isArray(cleanedArt.moments_cards) && cleanedArt.moments_cards.length === 0, "空数组 moments_cards 经保存清洗后必须保持 [] 而非 null");
  mSt.doc.article = cleanedArt;
  assert.equal(ctx.yxcMomentsEnsureCards(mSt).length, 0, "保存写回后重新渲染仍须保持 0 张卡");

  // 2) 公众号数字章节标题「新第一章 / 新第二章」精准各自覆盖旧模板第 1、2 章，不互吞不堆叠
  const aSt = {
    isBlank: false,
    doc: {
      type: "article",
      subject: VALID_SUBJECT,
      title: "旧样稿",
      text_format: "inline_v1",
      blocks: [
        { type: "quote", text: "旧导语" },
        { type: "heading", level: 2, text: "旧模板一" },
        { type: "paragraph", text: "旧正文一" },
        { type: "heading", level: 2, text: "旧模板二" },
        { type: "paragraph", text: "旧正文二" },
        { type: "paragraph", text: "欢迎扫码联系顾问预约体验" },
      ],
      article: { theme: "stp_article", footer: { qr: true, address: true, logo: true } },
    },
    outline: [
      { key: "k1", slot: "body:1", title: "新第一章", status: "ready", draftBlocks: [{ type: "paragraph", text: "第一章全新内容" }] },
      { key: "k2", slot: "body:2", title: "新第二章", status: "ready", draftBlocks: [{ type: "paragraph", text: "第二章全新内容" }] },
    ],
  };
  ctx.yxcPlaceSlot(aSt, aSt.outline[0], "replace");
  ctx.yxcPlaceSlot(aSt, aSt.outline[1], "replace");
  const h2Texts = aSt.doc.blocks.filter((b) => b.type === "heading").map((b) => b.text);
  assert.deepEqual(h2Texts, ["新第一章", "新第二章"], "两章标题应独立保留且替换掉旧模板一、旧模板二");
  assert.ok(!JSON.stringify(aSt.doc.blocks).includes("旧正文"), "旧模板正文不得残留");

  // 全篇一键覆盖（仅 1 章大纲覆盖多章旧稿）不残留多余旧章节
  aSt.outline = [
    { key: "lead", slot: "lead", title: "导语", status: "ready", draftBlocks: [{ type: "quote", text: "精简新导语" }] },
    { key: "b1", slot: "body:1", title: "唯一核心章", status: "ready", draftBlocks: [{ type: "paragraph", text: "唯一章节正文" }] },
    { key: "cta", slot: "cta", title: "行动引导", status: "ready", draftBlocks: [{ type: "paragraph", text: "扫码预留名额" }] },
  ];
  ctx.yxcPlaceAllReadySlots(aSt, false);
  assert.deepEqual(
    Array.from(aSt.doc.blocks.filter((b) => b.type === "heading").map((b) => b.text)),
    ["唯一核心章"],
    "全篇一键覆盖后不得残留超出新大纲章节数的旧章节",
  );

  // 3) yxAi 准确提取 { error, code } 中文消息并在 ai_delivered 时复用幂等键无损取回
  await assert.rejects(
    () => ctx.yxAi("content/outline", { content_id: "cnt_q" }, false),
    (err) => err.code === "ai_quota_exceeded" && err.message.includes("今天的快速 AI次数已用完"),
  );
  await assert.rejects(
    () => ctx.yxAi("content/outline", { content_id: "cnt_d" }, false),
    (err) => err.code === "ai_delivered" && err.message.includes("不会重复计次"),
  );
  const replayed = await ctx.yxAi("content/outline", { content_id: "cnt_d" }, false);
  assert.equal(seenKeys[1], seenKeys[2], "ai_delivered 后再次点击必须复用同一 Idempotency-Key 回放已结算结果");
  assert.equal(replayed.suggestions[0].id, "sg_replayed");
});


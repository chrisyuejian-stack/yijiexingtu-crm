// 艺界星途 · 营销物料工坊（四大核心视觉渠道：公众号 / 朋友圈 / 小红书 / 海报［含活动邀请函］）
// 列表：四大渠道模板画廊 + 降噪教学日历场景卡 + 物料卡片库。
// 编辑器：左“渠道与海报版式切换 / 视觉风格 / 封面与本单联系信息”，中“四种贴合真实发布习惯的场景画布”，右“可折叠 AI 内容助手”。

const YXC_TYPES = [
  ["article", "公众号"],
  ["moments", "朋友圈"],
  ["xhs", "小红书"],
  ["poster", "海报"],
];
const YXC_STATUS = { draft: ["草稿", "muted"], ready: ["待发布", "warn"], copied: ["已复制", "ok"], published: ["已发布", "ok"] };
const YXC_BLOCKS = [
  ["paragraph", "段落"],
  ["heading", "小标题"],
  ["quote", "导语"],
  ["image", "图片"],
  ["list", "分条列表"],
  ["table", "表格"],
  ["divider", "分隔线"],
];
const YXC_REWRITE = [
  ["polish", "润色"],
  ["shorten", "缩短"],
  ["expand", "扩写"],
  ["warmer", "更亲切"],
  ["professional", "更专业"],
  ["list", "改成列表"],
  ["table", "改成表格"],
];
const YXC_FACT = { ok: ["一致", "is-ok"], match: ["一致", "is-ok"], mismatch: ["不一致", "is-bad"], needs_confirm: ["请确认", "is-warn"], missing: ["请确认", "is-warn"] };
const YXC_TONES = [
  ["formal", "严谨"],
  ["balanced", "平衡"],
  ["lively", "活泼"],
  ["playful", "有梗"],
];
const YXC_FLAG = { ad_law: ["广告法", "is-bad"], banned: ["禁用词", "is-bad"], fact_mismatch: ["和资料不符", "is-bad"], needs_confirm: ["请确认", "is-warn"], privacy: ["学员隐私", "is-warn"], placeholder: ["待填", "is-warn"] };
const YXC_CREATIVE = ["outline", "section", "versions", "rewrite", "moments-cards", "draft"];
const YXC_DEFAULT_LEN = { article: 1000, xhs: 400, moments: 100, poster: 160, event_invite: 220 };
const YXC_CHANNEL_SLOTS = {
  article: [
    { slot: "lead", label: "导语", required: true },
    { slot: "body:1", label: "核心章节", required: true },
    { slot: "cta", label: "行动引导", required: true },
  ],
  moments: [
    { slot: "caption", label: "朋友圈短配文", required: true },
    { slot: "card:0", label: "第 1 格 · 海报主视觉", tpl: "cover", required: true },
    { slot: "card:1", label: "第 2 格 · 要点清单", tpl: "checklist", required: true },
    { slot: "card:2", label: "第 3 格 · 实拍图文", tpl: "photo_caption", required: false },
    { slot: "card:3", label: "第 4 格 · 口碑金句", tpl: "quote", required: false },
    { slot: "card:4", label: "第 5 格 · 喜报数据", tpl: "metric", required: false },
    { slot: "card:5", label: "第 6 格 · 扫码预约", tpl: "qr_end", required: true },
  ],
  xhs: [
    { slot: "cover", label: "3:4 封面钩子", required: true },
    { slot: "slide:0", label: "P2 核心干货页", required: true },
    { slot: "slide:1", label: "P3 进阶要点页", required: false },
    { slot: "caption", label: "笔记配文与话题", required: true },
  ],
  poster: [
    { slot: "kicker", label: "导语副标", required: true },
    { slot: "points", label: "核心卖点清单", required: true },
    { slot: "cta", label: "扫码行动号召", required: true },
  ],
  event_invite: [
    { slot: "invite", label: "诚挚邀约导语", required: true },
    { slot: "when_where", label: "时间与场馆", required: true },
    { slot: "agenda", label: "活动流程表", required: true },
    { slot: "rsvp", label: "席位预约引导", required: true },
  ],
};
const YXC_EN = { article: "公众号专栏", moments: "朋友圈动态", xhs: "小红书笔记", poster: "视觉海报", poster_text: "视觉海报", event_invite: "海报 · 邀请函", group_notice: "历史通知" };
const YXC_ICON = { article: "book", moments: "users", xhs: "edit", poster: "eye", poster_text: "eye", group_notice: "bell", event_invite: "calendar" };
// 广告法常见违禁说法（完整覆盖服务端 AD_TERMS 16 词与前端扩展提醒，最终以人工审稿为准）
const YXC_BANNED = [
  "最好的",
  "最好",
  "最强",
  "最佳",
  "最优",
  "最优秀",
  "最专业",
  "最权威",
  "最顶级",
  "最先进",
  "第一",
  "唯一",
  "保过",
  "包过",
  "稳过",
  "保录",
  "保证录取",
  "零风险",
  "100%",
  "百分之百",
  "百分百",
  "国家级",
  "顶级",
  "顶尖",
  "权威",
  "状元",
  "保证",
  "首选",
  "万能",
  "绝对",
];
const YXC_SUBJECT_NAMES = {
  music_interest: "音乐 · 兴趣",
  music_exam: "音乐 · 艺考",
  art_interest: "美术 · 兴趣",
  art_exam: "美术 · 艺考",
  dance_interest: "少儿舞蹈形体",
  calligraphy_art: "书法国画",
  vocal_host: "声乐与语言主持",
};
const yxcListState = { type: "", status: "", author: "", q: "", tplCollapsed: false, sceneCollapsed: false };

const YXC_CH_TONE = { article: "is-purple", xhs: "is-rose", moments: "is-amber", poster: "is-blue", poster_text: "is-blue", event_invite: "is-green", group_notice: "is-slate" };
const YXC_ST_BADGE = { draft: ["草稿", "is-slate"], ready: ["待发布", "is-amber"], copied: ["已复制", "is-blue"], published: ["已发布", "is-green"] };

const YXC_MOMENTS_TPLS = [
  { id: "cover", label: "海报主视觉", short: "主视觉", desc: "大字主标题与副标导语" },
  { id: "photo_caption", label: "实拍图文", short: "实拍图", desc: "66%高清实拍与杂志图注" },
  { id: "checklist", label: "要点清单", short: "清单卡", desc: "01–04 编号卖点清单" },
  { id: "quote", label: "口碑金句", short: "金句卡", desc: "家长口碑与教学理念" },
  { id: "metric", label: "喜报数据", short: "数据卡", desc: "高对比奖项或席位焦点" },
  { id: "qr_end", label: "扫码预约", short: "扫码卡", desc: "品牌Logo与机构二维码" },
];

const YXC_MOMENTS_SUITES = [
  { id: "enrol6", label: "招生 6 宫格", fullLabel: "春季/日常招生 6 宫格", slots: ["cover", "checklist", "photo_caption", "metric", "quote", "qr_end"] },
  { id: "photo9", label: "实拍 9 宫格", fullLabel: "课堂实拍纪实 9 宫格", slots: ["cover", "photo_caption", "photo_caption", "quote", "photo_caption", "checklist", "photo_caption", "photo_caption", "qr_end"] },
  { id: "goodnews4", label: "喜报 4 宫格", fullLabel: "考级演出喜报 4 宫格", slots: ["cover", "metric", "photo_caption", "qr_end"] },
  { id: "trial3", label: "邀约 3 宫格", fullLabel: "体验课轻量邀约 3 宫格", slots: ["cover", "checklist", "qr_end"] },
];

const YXC_STYLE_PRESETS = [
  {
    id: "stp_article",
    name: "极简画廊",
    desc: "美术馆画册留白",
    version: "1.0.0",
    primary: "#23425E",
    ink: "#1E242B",
    paper: "#FAF8F5",
    surface: "#FFFFFF",
    accent: "#B8956A",
    muted: "#68707A",
    border: "#E4DFD7",
    heroBg: "linear-gradient(135deg, #23425E 0%, #355C7D 100%)",
    heroEnd: "#355C7D",
    heroInk: "#FFFFFF",
  },
  {
    id: "stp_content_salon",
    name: "黑金音乐厅",
    desc: "曜石黑金双框",
    version: "1.0.0",
    primary: "#1C1926",
    ink: "#1D1B22",
    paper: "#FCFBF8",
    surface: "#FFFFFF",
    accent: "#C9A55C",
    muted: "#6E6878",
    border: "#E5DEC9",
    heroBg: "linear-gradient(135deg, #171520 0%, #2C2538 100%)",
    heroEnd: "#2C2538",
    heroInk: "#FAF3E3",
  },
  {
    id: "stp_content_coral",
    name: "元气珊瑚集",
    desc: "暖珊瑚活力种草",
    version: "1.0.0",
    primary: "#C84B61",
    ink: "#2B1E22",
    paper: "#FFF9F7",
    surface: "#FFFFFF",
    accent: "#F08A5D",
    muted: "#7A636A",
    border: "#F2DCE0",
    heroBg: "linear-gradient(135deg, #C84B61 0%, #E2705B 100%)",
    heroEnd: "#E2705B",
    heroInk: "#FFFFFF",
  },
  {
    id: "stp_content_sage",
    name: "森系美育志",
    desc: "松石鼠尾草书卷",
    version: "1.0.0",
    primary: "#235E4E",
    ink: "#1D2A24",
    paper: "#F7FAF8",
    surface: "#FFFFFF",
    accent: "#2F7A62",
    muted: "#5F736B",
    border: "#D7E5DF",
    heroBg: "linear-gradient(135deg, #235E4E 0%, #3B826E 100%)",
    heroEnd: "#3B826E",
    heroInk: "#FFFFFF",
  },
];

const YXC_DEFAULT_PACK = {
  article: "stp_article",
  moments: "stp_content_coral",
  xhs: "stp_content_coral",
  poster: "stp_content_salon",
  event_invite: "stp_content_sage",
};

const YXC_CHANNEL_META = {
  article: { label: "公众号专栏", ratio: "富文本长图文", hint: "刊头眉题 + 编号章节 + 行内高亮与名片卡，支持一键富文本复制到公众号", packId: "stp_article" },
  moments: { label: "朋友圈动态", ratio: "单图精修 + 九宫格", hint: "上方 1:1 大图精修 + 6 套方图模板 + 底部九宫格导航，支持 AI 按模板槽位填词", packId: "stp_content_coral" },
  xhs: { label: "小红书笔记", ratio: "1–9 页 3:4 图卡 + 配文", hint: "P1–P9 多页 3:4 图卡自由增删改字（零重叠）+ 独立种草配文与话题标签", packId: "stp_content_coral" },
  poster: { label: "视觉海报与邀请函", ratio: "9:16 海报 / 礼仪函", hint: "一键切换「主视觉海报（招生/喜报）」与「礼仪邀请函（演出/开放日）」，直出高清竖图", packId: "stp_content_salon" },
};

const YXC_STARTERS = [
  {
    type: "article",
    packId: "stp_article",
    styleLabel: "极简画廊",
    thumb: "is-obsidian",
    tag: "微信公众号专栏",
    miniLines: ["01 科学的阶段成长体系", "02 课堂实景与师资陪伴", "03 潜能测评与试听邀约"],
    miniFoot: "刊头眉题 · 双章节拆解 · 顾问名片卡",
    title: "公众号深度推文",
    desc: "痛点共鸣导语 + 阶段体系与师资拆解 + 底部顾问名片，一键复制到公众号",
    cta: "一键起草推文 ›",
    docTitle: "春季招生 · 为什么学艺术重在阶段体系",
    article: { column: "美育专栏 · 春季特辑", theme: "stp_article", footer: { qr: true, address: true, logo: true } },
    blocks: [
      { type: "quote", text: "很多家长在给孩子挑选艺术班时都会问：同样是每周一节课，为什么有的孩子越学越自信、舞台表现力稳步提升？答案往往不在盲目堆砌时长，而在清晰可见的阶段成长体系。" },
      { type: "heading", text: "科学的阶段成长体系", level: 2 },
      { type: "paragraph", text: "我们按孩子的年龄特点与认知规律拆解学习路径：从启蒙期的兴趣唤醒与审美感知，到进阶期的基本功扎实训练，再到展演阶段的综合表现力打磨，每一阶段都有明确目标与作品沉淀。" },
      { type: "heading", text: "课堂实景与师资陪伴", level: 2 },
      { type: "list", ordered: false, items: ["专业全职师资团队执教，具备丰富一线少儿美育与舞台指导经验", "一对一与精品小班精细反馈，每节课同步练习要点，家校沟通透明省心", "定期举办阶段音乐沙龙、画展与汇报展演，让孩子的点滴进步被看见"] },
      { type: "paragraph", text: "【春季体验预约】本周开放一对一艺术潜能测评与试听体验，欢迎扫码联系顾问老师预留时段。" },
    ],
  },
  {
    type: "moments",
    packId: "stp_content_coral",
    styleLabel: "元气珊瑚集",
    thumb: "is-coral",
    tag: "朋友圈九宫格",
    miniLines: ["01 1:1 大尺寸单图精修主画布", "02 6 套单图版式 + 4 套宫格组合", "03 AI 按宫格槽位填词 + 逐张导出"],
    miniFoot: "1080×1080 标准方图 · 高互动发圈",
    title: "朋友圈九宫格高转化快讯",
    desc: "单图精修主舞台 + 底部九宫格导航 + 6 套版式模板，文案复制与方图下载两步即发",
    cta: "生成发圈快讯 ›",
    docTitle: "新学期体验课开放 · 课堂高光瞬间",
    article: {
      column: "课堂高光瞬间",
      theme: "stp_content_coral",
      footer: { qr: true, address: true, logo: true },
      moments_cards: [
        { tpl: "cover", kicker: "课堂高光瞬间", title: "新学期艺术体验课温暖开放", body: "在专注倾听与鼓励表达中，让每一次登台都从容发光", badge: "本周限额预约", items: [], image_id: null, pan_y: 50, fit: "cover" },
        { tpl: "checklist", kicker: "核心亮点", title: "为什么孩子们喜欢这堂课", body: "", badge: "体系化美育", items: ["一对一潜能测评定制启蒙路径", "每次课后同步练习要点，陪练更省心", "定期沙龙展演，自然建立舞台自信"], image_id: null, pan_y: 50, fit: "cover" },
        { tpl: "photo_caption", kicker: "课堂实景", title: "专注投入的课堂高光", body: "老师耐心示范引导，保护孩子对艺术的好奇心与热爱", badge: "实拍纪实", items: [], image_id: null, pan_y: 50, fit: "cover" },
        { tpl: "metric", kicker: "精品教学保障", title: "小班精细指导与一对一测评", body: "按年龄与性格特点分层教学，保障课堂高频互动反馈", badge: "限 12 席", items: [], image_id: null, pan_y: 50, fit: "cover" },
        { tpl: "quote", kicker: "家长真实反馈", title: "孩子现在每周主动盼着去上课，回家练习也更有章法了！", body: "看得见的阶段目标，让家长陪伴更安心", badge: "—— 在读学员家长", items: [], image_id: null, pan_y: 50, fit: "cover" },
        { tpl: "qr_end", kicker: "体验预约通道", title: "扫码添加顾问 · 锁定一对一体验时段", body: "私信留「年龄+意向方向」或长按识别二维码咨询课表", badge: "长按识别二维码预约", items: [], image_id: null, pan_y: 50, fit: "cover" },
      ],
    },
    blocks: [
      { type: "paragraph", text: "专注的眼神，是课堂上动人的风景 ✨\n很多家长问几岁开始学合适？其实当孩子愿意静下心倾听与表达，就是好的起点。\n本周新开时段仅余少量体验名额，私信留「年龄+方向」为您预留一对一测评时段 👇" },
      { type: "list", ordered: false, items: ["一对一潜能测评｜结合年龄与性格特点定制启蒙路径"] },
      { type: "list", ordered: false, items: ["课后透明反馈｜每次课同步练习要点，回家陪练更省心"] },
      { type: "list", ordered: false, items: ["舞台自信养成｜定期沙龙展演，记录每一次成长蜕变"] },
    ],
  },
  {
    type: "xhs",
    packId: "stp_content_coral",
    styleLabel: "元气珊瑚集",
    thumb: "is-rose",
    tag: "小红书 3:4 多页卡",
    miniLines: ["01 P1 封面 + P2/P3 干货分页", "02 最多 9 页自由增删不重叠", "03 独立种草配文与热门话题"],
    miniFoot: "1080×1440 高清多卡打包导出",
    title: "小红书 3:4 多页种草卡",
    desc: "预置 P1 封面 + P2/P3 分页干货图卡（可自由加页换图）+ 独立种草配文与话题标签",
    cta: "生成种草笔记 ›",
    docTitle: "选艺术班不踩坑！进门看这 4 个细节",
    article: { column: "选班避坑指南", theme: "stp_content_coral", footer: { qr: true, address: true, logo: true } },
    blocks: [
      { type: "quote", text: "陪孩子试听了多家机构才明白：真正值得长期坚持的课堂看这 4 点" },
      { type: "divider" },
      { type: "heading", level: 2, text: "进门先看老师引导与阶段目标" },
      {
        type: "list",
        ordered: true,
        items: [
          "看老师会不会引导：不是生硬纠正动作，而是先保护孩子的表达欲与好奇心",
          "看课程有没有阶段目标：每学期学什么、达到什么程度，规划清清楚楚",
        ],
      },
      { type: "divider" },
      { type: "heading", level: 2, text: "再看课后反馈与舞台展示机会" },
      {
        type: "list",
        ordered: true,
        items: [
          "看课后有没有专业反馈：上完课同步具体练习要点，家长回家陪练不焦虑",
          "看展示机会多不多：定期汇报演出与作品展，帮孩子自然建立舞台自信",
        ],
      },
      { type: "divider" },
      { type: "heading", level: 3, text: "小红书配文" },
      {
        type: "paragraph",
        text: "很多家长在给孩子挑艺术启蒙或进阶班时容易犯难，其实真正决定孩子能不能坐得住、学得久的，往往就是上面这 4 个课堂细节 ✨\n\n准备带娃试听的家长建议先收藏对照看看～如果你也在选班，欢迎在评论区留言「年龄+意向方向」，或私信预约本周一对一艺术潜能测评与试听课 👇\n\n#艺术启蒙 #少儿美育 #琴童日常 #选班不踩坑",
      },
    ],
  },
  {
    type: "poster",
    packId: "stp_content_salon",
    styleLabel: "黑金音乐厅",
    thumb: "is-plum",
    tag: "9:16 海报 · 邀请函",
    miniLines: ["01 招生主视觉 / 礼仪邀请函双版式", "02 亮点卡片与时间场馆流程单", "03 底部专属二维码与地址转化"],
    miniFoot: "1080×1920 海报与礼仪邀请函一键切换",
    title: "9:16 视觉海报与活动邀请",
    desc: "合一承载「招生喜报主视觉海报」与「演出/开放日礼仪邀请函」，支持一键切换版式导出",
    cta: "生成视觉海报 ›",
    docTitle: "唤醒舞台自信 · 春季艺术潜能测评周",
    article: { column: "春季招生特辑", event_time: "周六至周日 · 限额预约", theme: "stp_content_salon", footer: { qr: true, address: true, logo: true } },
    blocks: [
      { type: "quote", text: "在专业陪伴中唤醒热爱，让每一次登台都闪耀从容光芒" },
      { type: "list", ordered: false, items: ["一对一艺术潜能测评与学习规划面谈", "全职导师亲授精品体验课（45 分钟）", "定制个人阶段成长路径与练习指导建议"] },
      { type: "paragraph", text: "面向 4–14 岁少儿及青少年开放，每时段限约 6 组家庭，长按下方二维码联系顾问老师锁定测评席位。" },
    ],
  },
];

function yxcSliceCp(val, max) {
  const str = String(val ?? "");
  if (!max || str.length <= max) return str;
  const cp = [...str];
  let units = 0;
  const out = [];
  for (let i = 0; i < cp.length && i < max; i++) {
    const ch = cp[i];
    if (units + ch.length > max) break;
    out.push(ch);
    units += ch.length;
  }
  return out.join("");
}

function yxcPlainClamp(val, maxCp) {
  const clean = String(val ?? "").replace(/\r\n?/g, "\n").replace(/[<>]/g, "");
  return maxCp ? yxcSliceCp(clean, maxCp) : clean;
}

function yxcSafeInline(val, maxCp = 20000) {
  const stripped = String(val ?? "").replace(/\r\n?/g, "\n").replace(/[<>]/g, "");
  const plain = typeof yxInlinePlain === "function" ? yxInlinePlain(stripped) : stripped;
  if ([...plain].length <= maxCp && stripped.length <= maxCp) return stripped;
  const cps = [...plain];
  let hi = Math.min(cps.length, maxCp);
  const escFn = typeof yxInlineEsc === "function" ? yxInlineEsc : (s) => s;
  let out = escFn(cps.slice(0, hi).join(""));
  while (out.length > maxCp && hi > 0) {
    hi = Math.max(0, hi - Math.max(1, Math.ceil((out.length - maxCp) / 2)));
    out = escFn(cps.slice(0, hi).join(""));
  }
  return out;
}

function yxcNormType(t) {
  if (t === "poster" || t === "poster_text" || t === "event_invite") return "poster";
  return YXC_TYPES.some((x) => x[0] === t) ? t : "article";
}

function yxcPosterLayout(doc) {
  return doc?.type === "event_invite" ? "invite" : "poster";
}

function yxcTypeName(t) {
  if (t === "poster_text") return "海报";
  if (t === "event_invite") return "海报·邀请函";
  if (t === "group_notice") return "历史通知";
  return (YXC_TYPES.find((x) => x[0] === t) || [t, t])[1];
}

function yxcMergedStyles(apiStyles) {
  const hasRemote = Array.isArray(apiStyles) && apiStyles.length > 0;
  const byId = new Map((apiStyles || []).map((s) => [s.id, s]));
  const basePresets = hasRemote ? YXC_STYLE_PRESETS.filter((p) => byId.has(p.id)) : YXC_STYLE_PRESETS;
  const merged = basePresets.map((p) => {
    const remote = byId.get(p.id);
    const rc = remote?.manifest?.tokens?.color || {};
    return {
      ...p,
      version: remote?.version || p.version,
      manifest: remote?.manifest || null,
      primary: p.primary || rc.primary,
      ink: p.ink || rc.ink,
      paper: p.paper || rc.paper,
    };
  });
  for (const r of apiStyles || []) {
    if (!YXC_STYLE_PRESETS.some((p) => p.id === r.id)) {
      const rc = r.manifest?.tokens?.color || {};
      merged.push({
        id: r.id,
        name: r.name || r.id,
        desc: "平台扩展风格",
        version: r.version || "1.0.0",
        manifest: r.manifest || null,
        primary: rc.primary || "#23425E",
        ink: rc.ink || "#1E242B",
        paper: rc.paper || "#FAF8F5",
        surface: "#FFFFFF",
        accent: "#B8956A",
        muted: "#68707A",
        border: "#E4DFD7",
        heroBg: "linear-gradient(135deg, " + (rc.primary || "#23425E") + " 0%, #355C7D 100%)",
        heroEnd: "#355C7D",
        heroInk: "#FFFFFF",
      });
    }
  }
  return merged;
}

function yxcActivePackId(doc) {
  return doc?.article?.theme || doc?.style?.pack_id || YXC_DEFAULT_PACK[doc?.type] || YXC_DEFAULT_PACK[yxcNormType(doc?.type)] || "stp_article";
}

function yxcActivePack(st) {
  const list = yxcMergedStyles(st?.styles);
  const id = yxcActivePackId(st?.doc);
  return list.find((s) => s.id === id) || list[0] || YXC_STYLE_PRESETS[0];
}

function yxcDenoiseScenes(rawScenes, keepId) {
  const map = new Map();
  for (const x of rawScenes || []) {
    if (!x) continue;
    const nm = String(x.name || "").trim();
    if (!nm || nm.includes("家长群")) continue;
    const key = nm.replace(/\s+/g, " ");
    if (!map.has(key)) {
      map.set(key, {
        ...x,
        name: nm,
        course_ids: [...(x.course_ids || [])],
        months: x.months ? [...x.months] : undefined,
      });
    } else {
      const prev = map.get(key);
      if (keepId && x.id === keepId) prev.id = x.id;
      prev.course_ids = [...new Set([...(prev.course_ids || []), ...(x.course_ids || [])])];
      if (x.months?.length) prev.months = [...new Set([...(prev.months || []), ...x.months])];
      if (!prev.required?.length && x.required?.length) prev.required = [...x.required];
    }
  }
  return [...map.values()];
}

function yxcIsInviteScene(x) {
  const nm = String(x?.name || "");
  if (/演出|音乐会|汇演|开放日|画展|沙龙|展演|雅集/.test(nm)) return true;
  return Array.isArray(x?.recommended_types) && x.recommended_types.includes("event_invite");
}

function yxcSceneRecTypes(x) {
  if (Array.isArray(x?.recommended_types) && x.recommended_types.length) {
    const valid = x.recommended_types.map(yxcNormType).filter((t, i, a) => YXC_TYPES.some((k) => k[0] === t) && a.indexOf(t) === i);
    if (valid.length) return valid.slice(0, 2);
  }
  const nm = String(x?.name || "");
  if (/演出|音乐会|汇演|开放日|画展|沙龙|展演|雅集/.test(nm)) return ["poster", "moments"];
  if (/体验|试听|考级|喜报|成绩|集训|寒假|暑假|招生|测评|开营/.test(nm)) return ["poster", "moments"];
  if (/教师|师资|老师/.test(nm)) return ["article", "xhs"];
  return ["article", "xhs"];
}

function yxcScenePoints(x) {
  if (Array.isArray(x?.required) && x.required.length) return x.required.filter(Boolean).slice(0, 4);
  const nm = String(x?.name || "");
  if (/演出|音乐会|汇演|开放日|画展|沙龙|展演/.test(nm)) return ["活动亮点", "时间场馆", "流程安排", "席位预约"];
  if (/考级|测评|集训|喜报|成绩/.test(nm)) return ["阶段目标", "备考安排", "导师指导", "预约咨询"];
  return ["活动亮点", "时间场馆", "预约报名"];
}

function yxcSceneStarter(x, chType) {
  const nm = String(x?.name || "主题活动").trim();
  const norm = yxcNormType(chType || yxcSceneRecTypes(x)[0]);
  const type = chType === "event_invite" || (norm === "poster" && yxcIsInviteScene(x)) ? "event_invite" : norm;
  const packId = YXC_DEFAULT_PACK[type] || "stp_article";
  const pts = yxcScenePoints(x);
  let blocks = [];
  if (type === "event_invite") {
    blocks = [
      { type: "quote", text: "诚挚邀请您与家人莅临「" + nm + "」，共同见证孩子们的阶段成长与艺术风采。" },
      {
        type: "table",
        rows: [
          ["时段", "环节安排"],
          ["14:30", pts[0] || "嘉宾签到与入场导览"],
          ["15:00", pts[1] || "主题展演与课堂体验"],
          ["16:15", pts[2] || "导师交流与课程咨询"],
        ],
      },
      { type: "paragraph", text: "为保障现场体验，烦请长按下方二维码联系顾问老师预留出席席位。" },
    ];
  } else if (type === "poster") {
    blocks = [
      { type: "quote", text: "专注少儿与青少年美育成长 · 「" + nm + "」现已开放预约" },
      { type: "list", ordered: false, items: pts.map((p) => p + "：点击补充本机构特色亮点与具体安排") },
      { type: "paragraph", text: "名额有限，欢迎扫码联系顾问老师了解详情并锁定专属时段。" },
    ];
  } else if (type === "moments") {
    blocks = [
      { type: "paragraph", text: "【" + nm + "】温暖开启 ✨\n每一次认真投入的练习，都在悄悄积蓄发光的力量。\n欢迎私信或扫码联系顾问老师，获取本期详细安排与名额说明 👇" },
      ...pts.slice(0, 4).map((p) => ({ type: "list", ordered: false, items: [p + "｜点击补充这张方图上的细节亮点"] })),
    ];
  } else if (type === "xhs") {
    const half = Math.ceil(pts.length / 2) || 1;
    const firstPts = pts.slice(0, half).map((p) => p + "：补充真实课堂细节或家长关心的要点");
    const restPts = pts.slice(half).map((p) => p + "：补充阶段收获或预约方式说明");
    blocks = [
      { type: "quote", text: "整理了一份超实用的「" + nm + "」重点指南，建议家长们先收藏！" },
      { type: "divider" },
      { type: "heading", level: 2, text: "核心亮点速览" },
      { type: "list", ordered: true, items: firstPts.length ? firstPts : ["核心亮点：补充真实课堂细节"] },
      ...(restPts.length
        ? [
            { type: "divider" },
            { type: "heading", level: 2, text: "参与方式与预约指南" },
            { type: "list", ordered: true, items: restPts },
          ]
        : []),
      { type: "divider" },
      { type: "heading", level: 3, text: "小红书配文" },
      { type: "paragraph", text: "围绕「" + nm + "」帮家长们把关键安排整理在上方图卡里啦 ✨\n想了解具体时段或预约体验课，欢迎在评论区留言或私信咨询～\n\n#艺术启蒙 #少儿美育 #校区活动" },
    ];
  } else {
    blocks = [{ type: "quote", text: "围绕「" + nm + "」，为您梳理本期核心亮点、阶段安排与报名方式。" }];
    for (const p of pts) {
      blocks.push({ type: "heading", text: p, level: 2 }, { type: "paragraph", text: "在此补充「" + p + "」的具体安排、师资亮点或课堂细节，也可用右侧 AI 助手一键生成。" });
    }
  }
  const momentsCards =
    type === "moments"
      ? [
          { tpl: "cover", kicker: yxcSliceCp("专题 · " + nm, 30), title: yxcSliceCp(nm, 80), body: "每一次认真投入的练习，都在悄悄积蓄发光的力量", badge: "本期开放预约", items: [], image_id: null, pan_y: 50, fit: "cover" },
          { tpl: "checklist", kicker: "本期重点安排", title: yxcSliceCp(nm + " · 核心亮点", 80), body: "", badge: "精选干货", items: pts.slice(0, 4).map((p) => yxcSliceCp(p + "：补充具体安排与师资亮点", 80)), image_id: null, pan_y: 50, fit: "cover" },
          { tpl: "photo_caption", kicker: "现场高光记录", title: "专注投入的艺术瞬间", body: "点击上方图片区域上传课堂实拍或往期精彩照片", badge: "实景记录", items: [], image_id: null, pan_y: 50, fit: "cover" },
          { tpl: "qr_end", kicker: "咨询与名额预约", title: "扫码联系顾问老师 · 获取详细安排", body: "长按识别二维码或直接私信顾问预留时段", badge: "长按识别二维码预约", items: [], image_id: null, pan_y: 50, fit: "cover" },
        ]
      : undefined;
  return {
    type,
    packId,
    subject: x?.subject,
    scene: x?.id || null,
    title: nm,
    blocks,
    article: {
      column: yxcSliceCp((type === "event_invite" ? "诚挚邀约 · " : "专题 · ") + nm, 20),
      event_time: type === "event_invite" || type === "poster" ? "本周末 · 预约开放中" : "",
      theme: packId,
      footer: { qr: true, address: true, logo: true },
      ...(momentsCards ? { moments_cards: momentsCards } : {}),
    },
  };
}

function yxcHydrateDoc(doc) {
  if (!doc) return doc;
  if (doc.type === "poster_text") doc.type = "poster";
  if (doc.article?.theme && (!doc.style || doc.style.pack_id !== doc.article.theme)) {
    doc.style = { pack_id: doc.article.theme, pack_version: doc.style?.pack_version || "1.0.0" };
  }
  return doc;
}

async function yxcWriteContent(id, body, version) {
  const saved = id ? await api("content/" + encodeURIComponent(id), "PUT", { ...body, version }) : await api("content", "POST", body);
  const hydrated = yxcHydrateDoc(saved);
  if (hydrated?.article && body?.article) {
    if (body.article.moments_cards !== undefined && hydrated.article.moments_cards === undefined) {
      hydrated.article.moments_cards = yxClone(body.article.moments_cards);
    }
    if (body.article.footer?.logo !== undefined && hydrated.article.footer && hydrated.article.footer.logo === undefined) {
      hydrated.article.footer.logo = body.article.footer.logo;
    }
  }
  return hydrated;
}

function yxcSubjectLabel(sub) {
  if (!sub) return "";
  const key = typeof sub === "string" ? sub : sub.key || "";
  if (typeof sub === "object" && sub.name) return sub.name;
  if (typeof YXS_SUBJECT === "object" && YXS_SUBJECT?.[key]) return YXS_SUBJECT[key];
  return YXC_SUBJECT_NAMES[key] || key;
}

function yxcPhotoStorageKey(docId) {
  return "yxc_photo_" + (docId || "draft");
}

function yxcDefaultPhotoCfg(scope) {
  const defH = scope === "event_invite" ? 360 : scope === "xhs_cover" ? 500 : scope === "xhs_slide" ? 310 : 420;
  return { fit: "cover", height: defH, panX: 50, panY: 50, customH: false };
}

function yxcLoadPhotoLayout(st) {
  if (!st) return {};
  const key = yxcPhotoStorageKey(st.doc?.id);
  try {
    const raw = globalThis.localStorage?.getItem?.(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        st.photoLayout = parsed;
        return parsed;
      }
    }
  } catch {}
  st.photoLayout ||= {};
  return st.photoLayout;
}

function yxcSavePhotoLayout(st) {
  if (!st?.photoLayout) return;
  const key = yxcPhotoStorageKey(st.doc?.id);
  try {
    globalThis.localStorage?.setItem?.(key, JSON.stringify(st.photoLayout));
  } catch {}
}

function yxcGetPhotoLayout(st, scope, slideIdx = 0, imgId = "") {
  const def = yxcDefaultPhotoCfg(scope);
  const root = st?.photoLayout || yxcLoadPhotoLayout(st) || {};
  const slotKey = scope === "xhs_slide" ? "xhs_slide:" + (imgId || slideIdx) : scope;
  const raw = root[slotKey];
  if (!raw || typeof raw !== "object") return def;
  const minH = scope === "xhs_slide" ? 200 : 260;
  const maxH = scope === "xhs_slide" ? 480 : 620;
  return {
    fit: raw.fit === "contain" ? "contain" : "cover",
    height: Number.isFinite(Number(raw.height)) ? Math.max(minH, Math.min(maxH, Math.round(Number(raw.height)))) : def.height,
    panX: Number.isFinite(Number(raw.panX)) ? Math.max(0, Math.min(100, Math.round(Number(raw.panX)))) : 50,
    panY: Number.isFinite(Number(raw.panY)) ? Math.max(0, Math.min(100, Math.round(Number(raw.panY)))) : 50,
    customH: Boolean(raw.customH),
  };
}

function yxcSetPhotoLayout(st, scope, patch, slideIdx = 0, imgId = "") {
  if (!st) return yxcDefaultPhotoCfg(scope);
  st.photoLayout ||= yxcLoadPhotoLayout(st) || {};
  const slotKey = scope === "xhs_slide" ? "xhs_slide:" + (imgId || slideIdx) : scope;
  const cur = yxcGetPhotoLayout(st, scope, slideIdx, imgId);
  const next = {
    ...cur,
    ...patch,
    ...(patch && "height" in patch && !("customH" in patch) ? { customH: true } : {}),
  };
  st.photoLayout[slotKey] = next;
  yxcSavePhotoLayout(st);
  return next;
}

function yxcSetBtnLabel(btn, text) {
  const face = btn?.querySelector?.(".ui-button-face > span:last-child") || btn;
  if (face) face.textContent = text;
}

function yxcOpenNewPicker(onClose) {
  const view = UI.drawer({ title: "新建营销物料 · 选择渠道与空白/示例进入" });
  let selType = "article";
  let selPack = YXC_DEFAULT_PACK[selType];
  let selSubject = "";
  let manualPack = false;
  let useStarter = false;
  let activePacks = YXC_STYLE_PRESETS;

  const launch = async (type, packId) => {
    const tpl = useStarter ? YXC_STARTERS.find((x) => x.type === type) : null;
    await view.close?.();
    await yxContentEditor(null, onClose, {
      type,
      packId,
      ...(selSubject ? { subject: selSubject } : {}),
      isBlank: !tpl,
      ...(tpl
        ? { title: tpl.docTitle, blocks: yxClone(tpl.blocks), article: { ...yxClone(tpl.article), theme: packId } }
        : { blocks: [], article: { theme: packId, footer: { qr: true, address: true, logo: true }, ...(type === "moments" ? { moments_cards: [] } : {}) } }),
    });
  };

  const wrap = el("div", null, { class: "yxc-picker-wrap" });
  const subSec = el("div", null, { class: "yxv-sec yxc-picker-subject" });
  subSec.hidden = true;
  const subLabel = el("label", null, { class: "yxv-field" });
  subLabel.append(el("small", "所属学科（决定可选报价课程与教学日历场景）", { class: "yxv-label" }));
  const subSelect = el("select", null, { "aria-label": "所属学科" });
  subSelect.addEventListener("change", () => {
    selSubject = subSelect.value;
  });
  subLabel.append(subSelect);
  subSec.append(subLabel);
  api("settings/subjects")
    .then((subs) => {
      if (!Array.isArray(subs) || !subs.length || !subSec.isConnected) return;
      selSubject = subs[0].key || "";
      if (subs.length > 1) {
        subSelect.replaceChildren();
        for (const s of subs) subSelect.append(el("option", yxcSubjectLabel(s), { value: s.key }));
        subSelect.value = selSubject;
        subSec.hidden = false;
      }
    })
    .catch(() => {});

  const packSec = el("div", null, { class: "yxv-sec" });
  packSec.append(el("small", "1. 选择视觉风格包（进入编辑器后可随时切换）", { class: "yxv-label" }));
  const packBar = el("div", null, { class: "yxv-styles yxc-pack-pills" });
  let packBtns = [];
  const syncPacks = () => {
    for (const [id, btn] of packBtns) {
      const on = id === selPack;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
  };
  const renderPackBar = (list) => {
    activePacks = list.length ? list : YXC_STYLE_PRESETS;
    if (!activePacks.some((p) => p.id === selPack)) selPack = activePacks[0].id;
    packBar.replaceChildren();
    packBtns = [];
    for (const p of activePacks) {
      const b = el("button", null, { type: "button", class: "yxv-style", "aria-pressed": "false" });
      const sw = el("span", null, { class: "yxv-style-sw" });
      for (const c of [p.paper, p.primary, p.accent]) {
        const dot = el("i");
        dot.style.setProperty("background", c);
        sw.append(dot);
      }
      const txt = el("span", p.name);
      b.append(sw, txt);
      b.addEventListener("click", () => {
        selPack = p.id;
        manualPack = true;
        syncPacks();
      });
      packBtns.push([p.id, b]);
      packBar.append(b);
    }
    syncPacks();
  };
  renderPackBar(YXC_STYLE_PRESETS);
  api("styles?doc_type=article")
    .then((r) => {
      if (Array.isArray(r?.items) && r.items.length && packBar.isConnected) {
        renderPackBar(yxcMergedStyles(r.items));
      }
    })
    .catch(() => {});
  packSec.append(packBar);

  const chSec = el("div", null, { class: "yxv-sec" });
  chSec.append(el("small", "2. 选择目标视觉渠道（默认空白画布，勾选下方可带入示例）", { class: "yxv-label" }));
  const grid = el("div", null, { class: "yxc-type-picker" });
  const chCards = [];
  const syncCards = () => {
    for (const [k, card, goSpan, shortName] of chCards) {
      const on = k === selType;
      card.classList.toggle("is-on", on);
      card.setAttribute("aria-pressed", String(on));
      goSpan.textContent = on ? "✓ 已选：" + shortName + "画布" : "点击选择" + shortName + "渠道";
    }
  };
  for (const [k, shortName] of YXC_TYPES) {
    const meta = YXC_CHANNEL_META[k];
    const card = el("button", null, { type: "button", class: "yxc-type-card" + (k === selType ? " is-on" : ""), "aria-pressed": String(k === selType) });
    const top = el("div", null, { class: "yxc-type-card-top" });
    const ic = el("span", null, { class: "yxc-type-icon" });
    ic.append(UI.icon(YXC_ICON[k] || "edit"));
    top.append(ic, el("strong", meta.label), el("span", meta.ratio, { class: "yx-badge " + (YXC_CH_TONE[k] || "is-purple") }));
    const desc = el("p", meta.hint, { class: "v-muted yxc-type-desc" });
    const goSpan = el("span", k === selType ? "✓ 已选：" + shortName + "画布" : "点击选择" + shortName + "渠道", { class: "yx-tpl-cta" });
    card.append(top, desc, goSpan);
    card.addEventListener("click", () => {
      selType = k;
      if (!manualPack) selPack = activePacks.some((p) => p.id === meta.packId) ? meta.packId : activePacks[0].id;
      syncCards();
      syncPacks();
    });
    card.addEventListener("dblclick", () => {
      selType = k;
      if (!manualPack) selPack = activePacks.some((p) => p.id === meta.packId) ? meta.packId : activePacks[0].id;
      syncCards();
      syncPacks();
      launch(selType, selPack);
    });
    chCards.push([k, card, goSpan, shortName]);
    grid.append(card);
  }
  chSec.append(grid);

  const foot = el("div", null, { class: "yxv-row yxc-picker-foot" });
  const skelLabel = el("label", null, { class: "yxs-check" });
  const skelBox = el("input", null, { type: "checkbox" });
  skelBox.checked = useStarter;
  const enterBtn = button("空白进入", () => launch(selType, selPack), "primary");
  enterBtn.classList.add("yxc-picker-enter");
  skelBox.addEventListener("change", () => {
    useStarter = skelBox.checked;
    yxcSetBtnLabel(enterBtn, useStarter ? "带着示例进入" : "空白进入");
  });
  skelLabel.append(skelBox, el("span", "同时带入该渠道示例章节与文案"));
  foot.append(skelLabel, el("span", null, { class: "v-spacer" }), enterBtn);

  wrap.append(subSec, packSec, chSec, foot);
  view.body.append(wrap);
}

// ---------- 列表 ----------
async function yxContentPage(c) {
  const st = yxcListState;
  const [all, scenes, accounts] = await Promise.all([
    api("content?limit=200"),
    api("content/scenes").catch(() => ({ items: [] })),
    enabled("accounts") ? api("accounts?limit=200").catch(() => ({ items: [] })) : { items: [] },
  ]);
  const people = new Map((accounts.items || []).map((x) => [x.id, x.name]));
  if (me.user?.id) people.set(me.user.id, me.user.name);
  c.replaceChildren();
  c.classList.add("yx-page", "yxv-content");
  const openNew = () => yxcOpenNewPicker(() => yxContentPage(c));
  const inPage = !!c.closest?.(".v-content") && typeof vHead !== "undefined" && !!vHead?.bar;
  if (inPage) {
    vHead.bar(
      el("span", "招生内容工坊", { class: "yx-eyebrow v-bar-eyebrow" }),
      enabled("ai", "use") ? yxvUsageMeter() : null,
      el("span", "事实只取机构档案与勾选资料", { class: "v-muted v-bar-hint" }),
    );
    vHead.actions(enabled("content", "write") ? button("＋ 新建内容", openNew, "primary") : null);
  } else {
    const top = el("div", null, { class: "yxv-top" });
    const intro = el("div");
    intro.append(el("p", "招生内容工坊", { class: "yx-eyebrow" }), el("p", "公众号、朋友圈、小红书、视觉海报与邀请函。事实只取机构档案和你勾选的资料。", { class: "v-muted" }));
    const right = el("div", null, { class: "yxv-top-right" });
    if (enabled("ai", "use")) right.append(yxvUsageMeter());
    if (enabled("content", "write")) right.append(button("＋ 新建内容", openNew, "primary"));
    top.append(intro, right);
    c.append(top);
  }
  const items = all.items || [];
  // 1. 顶部 KPI 概览条（聚焦四大核心视觉渠道）
  const kpis = el("div", null, { class: "yx-studio-kpis" });
  const draftCount = items.filter((x) => x.status === "draft").length;
  const doneCount = items.filter((x) => ["ready", "copied", "published"].includes(x.status)).length;
  const pubCount = items.filter((x) => x.status === "published").length;
  const artCount = items.filter((x) => x.type === "article").length;
  const momentsCount = items.filter((x) => x.type === "moments").length;
  const xhsCount = items.filter((x) => x.type === "xhs").length;
  const posterAllCount = items.filter((x) => x.type === "poster" || x.type === "poster_text" || x.type === "event_invite").length;
  for (const [label, val, sub] of [
    ["全部营销物料", String(items.length), "草稿 " + draftCount + " · 覆盖 4 大视觉渠道"],
    ["已定稿与发布", String(doneCount), "已发布 " + pubCount + " · 待发/已复制 " + (doneCount - pubCount)],
    ["公众号与小红书图文", String(artCount + xhsCount), "公众号 " + artCount + " · 小红书 " + xhsCount],
    ["朋友圈与视觉海报", String(momentsCount + posterAllCount), "朋友圈 " + momentsCount + " · 海报/邀请函 " + posterAllCount],
  ]) {
    const card = el("div", null, { class: "yx-studio-kpi" });
    card.append(el("span", label, { class: "yx-studio-kpi-label" }), el("strong", val, { class: "yx-studio-kpi-val yx-num" }), el("small", sub, { class: "yx-studio-kpi-sub" }));
    kpis.append(card);
  }
  c.append(kpis);

  if (enabled("content", "write") && globalThis.__yxcPromoDraft?.title) {
    const draft = globalThis.__yxcPromoDraft;
    const handoff = el("section", null, { class: "v-panel v-promo-hub-card", "aria-label": "合作活动推文草稿" });
    const copyBox = el("div", null, { class: "v-promo-hub-copy" });
    const titleRow = el("div", null, { class: "v-promo-hub-title" });
    titleRow.append(el("h3", "合作活动推文起草 · " + draft.title), globalThis.ChannelV2?.chip ? globalThis.ChannelV2.chip("推广中心联动", "info") : el("span", "推广中心联动", { class: "yx-badge is-blue" }));
    copyBox.append(titleRow, el("p", draft.summary || "已带入合作大师课/讲座标题与摘要，可一键进入公众号推文画布继续润色发布。", { class: "v-muted" }));
    const actBox = el("div", null, { class: "v-promo-hub-act" });
    const cleanSummary = String(draft.summary || "").replace(/[<>]/g, "").slice(0, 1000);
    actBox.append(
      button("暂不使用", () => {
        globalThis.__yxcPromoDraft = null;
        handoff.remove();
      }),
      button(
        "起草公众号推文 ›",
        async () => {
          globalThis.__yxcPromoDraft = null;
          await yxContentEditor(null, () => yxContentPage(c), {
            type: "article",
            packId: YXC_DEFAULT_PACK.article,
            isBlank: false,
            title: String(draft.title || "").replace(/[<>]/g, "").slice(0, 120),
            blocks: cleanSummary ? [{ type: "quote", text: cleanSummary }, { type: "paragraph", text: "" }] : [{ type: "paragraph", text: "" }],
            article: { theme: YXC_DEFAULT_PACK.article, footer: { qr: true, address: true, logo: true } },
          });
        },
        "primary",
      ),
    );
    handoff.append(copyBox, actBox);
    c.append(handoff);
  }

  // 2. 常驻 4 大核心视觉渠道示例样稿库（可折叠，并附空白起草直达）
  if (enabled("content", "write")) {
    const tplSec = el("section", null, { class: "yx-tpl-section" + (st.tplCollapsed ? " is-collapsed" : "") });
    const tplHead = el("div", null, { class: "yx-tpl-head" });
    const tplGrid = el("div", null, { class: "yx-tpl-grid is-four" });
    tplGrid.hidden = !!st.tplCollapsed;
    const renderTplHead = () => {
      const blankHeadBtn = button("＋ 空白起草", openNew);
      blankHeadBtn.classList.add("yx-tpl-blank-head");
      const toggleBtn = button(st.tplCollapsed ? "展开 4 套样稿" : "收起样稿", () => {
        st.tplCollapsed = !st.tplCollapsed;
        tplSec.classList.toggle("is-collapsed", st.tplCollapsed);
        tplGrid.hidden = st.tplCollapsed;
        renderTplHead();
      });
      toggleBtn.classList.add("yx-tpl-toggle");
      toggleBtn.setAttribute("aria-expanded", String(!st.tplCollapsed));
      tplHead.replaceChildren(
        el("h2", "四大渠道示例样稿库（含示范图文）"),
        el("span", "需要示范结构可点卡片「使用示例样稿」；需要纯净空画布可点「空白起草」", { class: "v-muted" }),
        el("span", null, { class: "v-spacer" }),
        blankHeadBtn,
        toggleBtn,
      );
    };
    renderTplHead();

    let creating = false;
    for (const tpl of YXC_STARTERS) {
      const card = el("div", null, { class: "yx-tpl-card", role: "button", tabindex: "0" });
      const thumb = el("div", null, { class: "yx-tpl-thumb " + tpl.thumb });
      const miniHead = el("div", null, { class: "yx-tpl-mini-head" });
      miniHead.append(el("span", tpl.tag, { class: "yx-tpl-mini-tag" }), el("span", tpl.styleLabel, { class: "yx-tpl-mini-style" }));
      const lines = el("div", null, { class: "yx-tpl-mini-lines" });
      for (const ln of tpl.miniLines) lines.append(el("span", ln, { class: "yx-tpl-mini-line" }));
      thumb.append(miniHead, lines, el("span", tpl.miniFoot, { class: "yx-tpl-mini-foot" }));
      const meta = el("div", null, { class: "yx-tpl-meta" });
      const footRow = el("div", null, { class: "yx-tpl-card-acts" });
      const sampleCta = el("span", "使用示例样稿 ›", { class: "yx-tpl-cta" });
      const blankQuickBtn = el("button", "空白起草", { type: "button", class: "yx-tpl-blank-btn" });
      blankQuickBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        yxContentEditor(null, () => yxContentPage(c), {
          type: tpl.type,
          packId: tpl.packId,
          isBlank: true,
          blocks: [],
          article: {
            theme: tpl.packId,
            footer: { qr: true, address: true, logo: true },
            ...(tpl.type === "moments" ? { moments_cards: [] } : {}),
          },
        });
      });
      footRow.append(sampleCta, blankQuickBtn);
      meta.append(el("strong", tpl.title, { class: "yx-tpl-title" }), el("p", tpl.desc, { class: "yx-tpl-desc" }), footRow);
      card.append(thumb, meta);
      const startSample = async () => {
        if (creating) return;
        creating = true;
        try {
          const subs = await api("settings/subjects").catch(() => []);
          const subject = subs[0]?.key || "music_interest";
          const created = await yxcWriteContent(null, {
            text_format: "inline_v1",
            type: tpl.type,
            subject,
            scene: null,
            title: tpl.docTitle,
            brief: "",
            sources: { profile: true, course_ids: [], gallery_tags: [], prices: false },
            blocks: yxcClean(yxClone(tpl.blocks)),
            applied_suggestion_ids: [],
            style: { pack_id: tpl.packId, pack_version: "1.0.0" },
            article: yxClone(tpl.article),
          });
          await yxContentEditor(created.id, () => yxContentPage(c));
        } catch (e) {
          notice(e.message || "创建营销物料失败");
        } finally {
          creating = false;
        }
      };
      card.addEventListener("click", (e) => {
        if (e.target.closest?.(".yx-tpl-blank-btn")) return;
        startSample();
      });
      card.addEventListener("keydown", (e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.target.closest?.(".yx-tpl-blank-btn")) {
          e.preventDefault();
          startSample();
        }
      });
      tplGrid.append(card);
    }
    tplSec.append(tplHead, tplGrid);
    c.append(tplSec);

    // 3. 降噪去重后的教学日历与场景卡片（过滤家长群，合并重复学科场景，点击显式带入该场景结构）
    const sceneList = yxcDenoiseScenes((scenes.items || []).filter((x) => x.months?.length || x.subject));
    if (sceneList.length) {
      const h = el("div", null, { class: "yxv-sec-head" });
      const grid = el("div", null, { class: "yxv-scenes is-denoised" });
      grid.hidden = !!st.sceneCollapsed;
      const renderSceneHead = () => {
        const scToggle = button(st.sceneCollapsed ? "展开场景" : "收起场景", () => {
          st.sceneCollapsed = !st.sceneCollapsed;
          grid.hidden = st.sceneCollapsed;
          renderSceneHead();
        });
        scToggle.classList.add("yx-tpl-toggle");
        scToggle.setAttribute("aria-expanded", String(!st.sceneCollapsed));
        h.replaceChildren(
          el("h2", "按教学日历与场景节点起草"),
          el("span", "已合并多学科重复场景，点选即带入该场景推荐渠道与章节框架", { class: "v-muted" }),
          el("span", null, { class: "v-spacer" }),
          scToggle,
        );
      };
      renderSceneHead();

      const now = new Date().getMonth() + 1;
      for (const x of sceneList) {
        const recTypes = yxcSceneRecTypes(x);
        const card = el("button", null, { type: "button", class: "yxv-scene is-card" });
        const topRow = el("div", null, { class: "yxv-scene-top" });
        if (x.months?.length) {
          const next = [...x.months].sort((a, b) => ((a - now + 12) % 12) - ((b - now + 12) % 12))[0];
          topRow.append(el("span", next + "月节点", { class: "yxv-scene-badge is-cal" }));
        } else {
          topRow.append(el("span", "高频场景", { class: "yxv-scene-badge" }));
        }
        topRow.append(el("span", "推荐：" + recTypes.map(yxcTypeName).join(" · "), { class: "yxv-scene-rec" }));
        const titleEl = el("strong", x.name, { class: "yxv-scene-title" });
        const pts = el("div", null, { class: "yxv-scene-points" });
        for (const pt of yxcScenePoints(x)) pts.append(el("span", pt, { class: "yxv-scene-chip" }));
        const act = el("span", "带入该场景结构 ›", { class: "yxv-link" });
        card.append(topRow, titleEl, pts, act);
        card.addEventListener("click", () => yxContentEditor(null, () => yxContentPage(c), yxcSceneStarter(x, recTypes[0])));
        grid.append(card);
      }
      c.append(h, grid);
    }
  }

  // 4. 营销物料视觉卡片库 & 实时搜索筛选
  const box = el("div", null, { class: "v-panel yxv-table-box" });
  const bar = el("div", null, { class: "yxv-filter" });
  const tabs = el("div", null, { class: "yxv-seg" });
  const tabBtns = [];
  const matchType = (x, k) => (!k ? true : k === "poster" ? x.type === "poster" || x.type === "poster_text" || x.type === "event_invite" : x.type === k);
  for (const [k, t] of [["", "全部"], ...YXC_TYPES]) {
    const n = k ? items.filter((x) => matchType(x, k)).length : items.length;
    const b = el("button", null, { type: "button", "aria-pressed": String(st.type === k), "data-type": k });
    b.append(t + " ", el("span", String(n), { class: "v-muted" }));
    b.addEventListener("click", () => {
      st.type = k;
      for (const btn of tabBtns) btn.setAttribute("aria-pressed", String(btn.dataset.type === st.type));
      renderCards();
    });
    tabBtns.push(b);
    tabs.append(b);
  }
  const q = el("input", null, { type: "search", placeholder: "搜内容标题", "aria-label": "搜索内容", class: "yxv-search" });
  q.value = st.q;
  q.addEventListener("input", () => {
    st.q = q.value.trim();
    renderCards();
  });
  q.addEventListener("change", () => {
    st.q = q.value.trim();
    renderCards();
  });
  const ss = el("select", null, { "aria-label": "状态" });
  ss.append(el("option", "状态：全部", { value: "" }));
  for (const [k, [t]] of Object.entries(YXC_STATUS)) ss.append(el("option", "状态：" + t, { value: k }));
  ss.value = st.status;
  ss.addEventListener("change", () => {
    st.status = ss.value;
    renderCards();
  });
  const au = el("select", null, { "aria-label": "作者" });
  au.append(el("option", "作者：全部", { value: "" }));
  for (const id of [...new Set(items.map((x) => x.author_id).filter(Boolean))]) au.append(el("option", "作者：" + (people.get(id) || "同事"), { value: id }));
  au.value = st.author;
  au.addEventListener("change", () => {
    st.author = au.value;
    renderCards();
  });
  bar.append(tabs, el("span", null, { class: "v-spacer" }), q, ss, au);
  const listHost = el("div");
  box.append(bar, listHost);

  let cachedMeta = null;
  const loadListMeta = async () => {
    if (cachedMeta) return cachedMeta;
    cachedMeta = await yxcLoadBrandBundle();
    return cachedMeta;
  };

  const sceneName = (id) => {
    const nm = (scenes.items || []).find((x) => x.id === id)?.name || "";
    return nm.includes("家长群") ? "" : nm;
  };
  function renderCards() {
    const kw = st.q.toLowerCase();
    const rows = items.filter((x) => {
      if (st.type && !matchType(x, st.type)) return false;
      if (st.status && x.status !== st.status) return false;
      if (st.author && x.author_id !== st.author) return false;
      if (!kw) return true;
      const ex = x.excerpt || x.summary || (Array.isArray(x.blocks) ? yxcText(x.blocks) : "");
      return String(x.title || "").toLowerCase().includes(kw) || String(ex).toLowerCase().includes(kw);
    });
    listHost.replaceChildren();
    if (!rows.length) {
      listHost.append(el("p", items.length ? "没有符合筛选条件的内容。" : "还没有营销物料。可点选上方四大视觉渠道模板一键生成，或点右上角“＋ 新建内容”。", { class: "v-muted v-pad" }));
      return;
    }
    const cards = el("div", null, { class: "yx-content-cards" });
    for (const d of rows) {
      const card = el("article", null, { class: "yx-content-card", tabindex: "0" });
      const topRow = el("div", null, { class: "yx-content-card-top" });
      const badgeLabel = d.type === "group_notice" ? yxcTypeName(d.type) : YXC_EN[d.type] || yxcTypeName(d.type);
      const chBadge = el("span", badgeLabel, { class: "yx-badge " + (YXC_CH_TONE[d.type] || "is-purple") });
      const stInfo = YXC_ST_BADGE[d.status] || [d.status || "草稿", "is-slate"];
      const stBadge = el("span", stInfo[0], { class: "yx-badge " + stInfo[1] });
      const scName = d.scene ? sceneName(d.scene) : "";
      topRow.append(chBadge, ...(scName ? [el("span", scName, { class: "yx-badge is-slate" })] : []), el("span", null, { class: "v-spacer" }), stBadge);

      const titleEl = el("h3", d.title || "（未命名）", { class: "yx-content-card-title" });
      const rawEx = d.excerpt || d.summary || (Array.isArray(d.blocks) ? yxcText(d.blocks) : "") || d.brief || "";
      const cleanEx = String(rawEx).replace(/\s+/g, " ").trim() || "暂无正文摘要，点击“打开编辑”补充内容或使用 AI 起草。";
      const excerptEl = el("p", cleanEx, { class: "yx-content-card-excerpt" });

      const foot = el("div", null, { class: "yx-content-card-foot" });
      const meta = el("small", (people.get(d.author_id) || "同事") + " · " + yxhAgo(d.updated_at), { class: "v-muted" });
      const acts = el("div", null, { class: "yxv-btnrow" });
      const open = () => yxContentEditor(d.id, () => yxContentPage(c));
      const copyBtn = button("复制文案", async (e) => {
        e?.stopPropagation?.();
        try {
          const [rawFull, info] = await Promise.all([Array.isArray(d.blocks) ? Promise.resolve(d) : api("content/" + encodeURIComponent(d.id)), loadListMeta()]);
          const full = yxcHydrateDoc(yxClone(rawFull));
          const tmpSt = { doc: full, scenes: scenes.items || [], styles: [], profile: info.profile, brandInfo: info.brandInfo, extraBrand: info.extraBrand };
          const txt = yxcComposeCopyText(tmpSt);
          if (!txt) return notice("正文还是空的，请先打开编辑补充内容");
          const isArt = yxcNormType(full.type) === "article";
          await yxcCopyText(txt, isArt ? yxcWxHtml(tmpSt, yxcArticleView(tmpSt).footer) : null);
        } catch (err) {
          notice(err.message || "复制失败");
        }
      });
      const editBtn = button(
        "打开编辑",
        (e) => {
          e?.stopPropagation?.();
          open();
        },
        "primary",
      );
      acts.append(copyBtn, editBtn);
      foot.append(meta, el("span", null, { class: "v-spacer" }), acts);

      card.append(topRow, titleEl, excerptEl, foot);
      card.addEventListener("click", (e) => {
        if (e.target.closest?.("button")) return;
        open();
      });
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.target.closest?.("button")) open();
      });
      cards.append(card);
    }
    listHost.append(cards);
  }
  renderCards();
  c.append(box);
  const pendingOpen = await globalThis.ChannelTrialCoach?.consumeOpen?.("yx-content");
  if (pendingOpen?.id && typeof yxContentEditor === "function") {
    st.type = "";
    st.status = "";
    st.author = "";
    st.q = "";
    renderCards();
    let exists = items.some((x) => x.id === pendingOpen.id);
    if (!exists) {
      try {
        const fetched = await api("content/" + encodeURIComponent(pendingOpen.id));
        exists = !!fetched?.id;
      } catch {
        exists = false;
      }
    }
    if (exists) void yxContentEditor(pendingOpen.id, () => yxContentPage(c));
    else globalThis.ChannelTrialCoach?.showMissing?.(c, "yx-content");
  }
}

// 今日 AI：快速 / 深度两条小进度条
function yxvUsageMeter() {
  const box = el("div", null, { class: "yxv-usage" });
  box.append(el("span", "今日 AI", { class: "yxv-usage-label" }));
  yxAiUsage().then((u) => {
    if (!u) return box.remove();
    for (const [k, t] of [
      ["fast", "快速"],
      ["deep", "深度"],
    ]) {
      const g = el("span", null, { class: "yxv-usage-item" });
      const bar = el("span", null, { class: "yxv-usage-bar" }),
        fill = el("span");
      fill.style.setProperty("width", Math.min(100, (u[k].used / Math.max(1, u[k].limit)) * 100) + "%");
      bar.append(fill);
      g.append(t + " ", el("b", String(u[k].used)), el("span", " / " + u[k].limit, { class: "v-muted" }), bar);
      box.append(g);
    }
  });
  return box;
}

const yxcBlockSlotMap = new WeakMap();

function yxcSlotChannel(type) {
  if (type === "event_invite") return "event_invite";
  if (type === "poster" || type === "poster_text") return "poster";
  if (type === "moments") return "moments";
  if (type === "xhs") return "xhs";
  return "article";
}

function yxcIsDocEmpty(doc) {
  if (!doc) return true;
  if (String(doc.title || "").trim()) return false;
  if (Array.isArray(doc.article?.moments_cards) && doc.article.moments_cards.length > 0) return false;
  if (Array.isArray(doc.blocks) && doc.blocks.length > 0) {
    if (doc.blocks.length === 1 && doc.blocks[0]?.type === "paragraph" && !String(doc.blocks[0].text || "").trim()) return true;
    return false;
  }
  return true;
}

function yxcGetLen(st) {
  const ch = yxcSlotChannel(st?.doc?.type);
  const byType = st?.lenByType?.[ch];
  if (Number.isFinite(byType) && byType > 0) return byType;
  return YXC_DEFAULT_LEN[ch] || 1000;
}

function yxcSetLen(st, val) {
  const ch = yxcSlotChannel(st?.doc?.type);
  st.lenByType ||= { ...YXC_DEFAULT_LEN };
  const n = Math.max(0, Number(val) || 0);
  st.lenByType[ch] = n;
  st.len = n;
}

function yxcDismissErrorToasts() {
  if (typeof document?.querySelectorAll !== "function") return;
  for (const t of document.querySelectorAll(".ui-toast--error")) {
    const closeBtn = t.querySelector?.(".ui-toast-close");
    if (closeBtn) closeBtn.click();
    else t.remove?.();
  }
}

function yxcLiveUnsupported(st) {
  const doc = st?.doc;
  if (!doc || !Array.isArray(st.unsupported) || !st.unsupported.length) return [];
  const text = (doc.title || "") + "\n" + yxcText(doc.blocks) + "\n" + yxcMomentsCardsText(doc);
  return st.unsupported.filter((q) => q && text.includes(q));
}

function yxcInferMomentsTpl(sec, cardIdx = 0) {
  if (sec?.tpl && YXC_MOMENTS_TPLS.some((x) => x.id === sec.tpl)) return sec.tpl;
  const t = String(sec?.title || sec?.label || "").trim();
  if (/主视觉|封面|首图/.test(t)) return "cover";
  if (/清单|亮点|要点|卖点/.test(t)) return "checklist";
  if (/实拍|照片|课堂|作品|纪实/.test(t)) return "photo_caption";
  if (/口碑|家长|金句|评价|反馈/.test(t)) return "quote";
  if (/喜报|数据|席位|名额|成果/.test(t)) return "metric";
  if (/扫码|预约|行动|联系|二维码/.test(t)) return "qr_end";
  const rot = ["cover", "checklist", "photo_caption", "quote", "metric", "qr_end"];
  return rot[cardIdx % rot.length];
}

function yxcInferSlot(type, sec, idx = 0, total = 1, usedSlots = null) {
  const ch = yxcSlotChannel(type);
  const used = usedSlots instanceof Set ? usedSlots : new Set(Array.isArray(usedSlots) ? usedSlots : []);
  const raw = String(sec?.slot || "").trim();
  const t = String(sec?.title || sec?.label || sec?.key || "").trim();
  const take = (s) => {
    used.add(s);
    return s;
  };

  if (ch === "article") {
    if (raw === "lead" && !used.has("lead")) return take("lead");
    if (raw === "cta" && !used.has("cta")) return take("cta");
    if (/^body:(?:[1-9]|1[0-2])$/.test(raw) && !used.has(raw)) return take(raw);
    if (!raw || raw === "body") {
      if (raw !== "body" && !used.has("lead") && (/导语|引言|开篇|引入|前言/.test(t) || (idx === 0 && total >= 3 && !/行动|预约|报名|结尾|咨询/.test(t)))) {
        return take("lead");
      }
      if (raw !== "body" && !used.has("cta") && (/行动|引导|号召|预约|报名|咨询|结尾|联系|试听邀约|测评邀约/.test(t) || (idx === total - 1 && total >= 2 && used.size > 0))) {
        return take("cta");
      }
    }
    for (let b = 1; b <= 12; b++) {
      if (!used.has("body:" + b)) return take("body:" + b);
    }
    return take("body:12");
  }

  if (ch === "moments") {
    if (raw === "caption" && !used.has("caption")) return take("caption");
    if (/^card:[0-8]$/.test(raw) && !used.has(raw)) return take(raw);
    if (!raw && !used.has("caption") && (/配文|钩子|短文|前\s*3\s*行/.test(t) || (idx === 0 && !/格|宫格|主视觉|清单|实拍|金句|喜报|扫码/.test(t)))) {
      return take("caption");
    }
    for (let c = 0; c <= 8; c++) {
      if (!used.has("card:" + c)) return take("card:" + c);
    }
    return take("card:8");
  }

  if (ch === "xhs") {
    if (raw === "cover" && !used.has("cover")) return take("cover");
    if (raw === "caption" && !used.has("caption")) return take("caption");
    if (/^slide:[0-7]$/.test(raw) && !used.has(raw)) return take(raw);
    if (!raw && !used.has("cover") && (/封面|钩子|3[:：]4|首图/.test(t) || (idx === 0 && total >= 3 && !/干货|要点|配文|话题|#/.test(t)))) {
      return take("cover");
    }
    if (!raw && !used.has("caption") && (/配文|话题|标签|#|笔记正文|互动引导/.test(t) || (idx === total - 1 && total >= 3 && used.size >= 2))) {
      return take("caption");
    }
    for (let s = 0; s <= 7; s++) {
      if (!used.has("slide:" + s)) return take("slide:" + s);
    }
    return take("slide:7");
  }

  if (ch === "poster") {
    if (raw === "title" && !used.has("title")) return take("title");
    if (raw === "kicker" && !used.has("kicker")) return take("kicker");
    if (raw === "points" && !used.has("points")) return take("points");
    if (raw === "cta" && !used.has("cta")) return take("cta");
    if (!raw) {
      if (/^(海报)?主标题$/.test(t) && total >= 4 && !used.has("title")) return take("title");
      if (/导语|副标|引言|钩子|眉题/.test(t) && !used.has("kicker")) return take("kicker");
      if (/卖点|亮点|核心|清单|特色|课程|优势/.test(t) && !used.has("points")) return take("points");
      if (/行动|号召|扫码|预约|报名|咨询|联系|锁定/.test(t) && !used.has("cta")) return take("cta");
    }
    for (const fb of ["kicker", "points", "cta"]) {
      if (!used.has(fb)) return take(fb);
    }
    return take("points");
  }

  if (raw === "title" && !used.has("title")) return take("title");
  if (raw === "invite" && !used.has("invite")) return take("invite");
  if (raw === "when_where" && !used.has("when_where")) return take("when_where");
  if (raw === "agenda" && !used.has("agenda")) return take("agenda");
  if (raw === "rsvp" && !used.has("rsvp")) return take("rsvp");
  if (!raw) {
    if (/邀请|邀约|导语|致辞|引言/.test(t) && !used.has("invite")) return take("invite");
    if (/时间|场馆|地点|地址|日期/.test(t) && !used.has("when_where")) return take("when_where");
    if (/流程|议程|安排|节目|环节/.test(t) && !used.has("agenda")) return take("agenda");
    if (/预约|席位|报名|回执|rsvp|扫码|咨询/i.test(t) && !used.has("rsvp")) return take("rsvp");
  }
  for (const fb of ["invite", "when_where", "agenda", "rsvp"]) {
    if (!used.has(fb)) return take(fb);
  }
  return take("rsvp");
}

function yxcSyncChannelSwitch(st, nextType) {
  const doc = st.doc;
  if (!doc) return;
  const prevCh = yxcSlotChannel(doc.type);
  const nextCh = yxcSlotChannel(nextType);
  if (st.ai?.job) {
    st.ai.job.controller?.abort();
    st.ai.job = null;
  }
  const keepBlank = !!st.isBlank && yxcIsDocEmpty(doc);
  doc.type = nextType;
  if (keepBlank) {
    st.isBlank = true;
    doc.blocks = [];
    if (yxcNormType(nextType) === "moments") {
      yxcArt(st).moments_cards = [];
    }
  } else {
    yxcNormalizeForChannel(doc, st);
  }
  if (st.outline && (st.outlineChannel || prevCh) !== nextCh) {
    st.outline = null;
    st.outlineChannel = null;
    st.titleSuggestion = "";
    st.aiStep = 1;
    st.outlineNotice = "已切换渠道，请按新渠道重新生成大纲结构";
  }
  st.sel = null;
  st.results = [];
  st.slotAnchors = {};
  st.len = yxcGetLen(st);
}

// ---------- 编辑器 ----------
async function yxContentEditor(id, onClose, preset) {
  yxDisposeEditors();
  const shell = el("div", null, { class: "yxp-editor yxc-editor yxv-editor ui-root", role: "dialog", "aria-modal": "true", "aria-label": "招生内容" });
  document.body.append(shell);
  shell.append(UI.tableSkeleton());
  const st = {
    doc: null,
    dirty: false,
    isBlank: false,
    scenes: [],
    courses: [],
    tags: [],
    gallery: [],
    styles: [],
    results: [],
    undo: [],
    subjects: [],
    leads: [],
    targetLeadId: "",
    photoLayout: null,
    sel: null,
    mCardIdx: 0,
    xhsSlideIdx: 0,
    xhsRewriteTarget: "slide",
    rewriteMomentsTarget: "card",
    titleVersions: null,
    showAllCourses: false,
    showAllTags: false,
    tab: "article",
    aiTab: "draft",
    aiStep: 1,
    aiCollapsed: false,
    ai: { job: null, seq: 0 },
    outline: null,
    outlineChannel: null,
    outlineNotice: "",
    titleSuggestion: "",
    slotAnchors: {},
    slotTitles: {},
    srcExpanded: false,
    aiFocusKey: null,
    aiScrollTopZero: false,
    canvasFocusSel: false,
    savingPromise: null,
    unsupported: [],
    flags: [],
    tone: "balanced",
    refs: "",
    lenByType: { ...YXC_DEFAULT_LEN },
    len: 1000,
    savedAt: null,
    extraBrand: null,
  };
  shell.yxDispose = () => {
    st.closed = true;
    if (st.ai?.job) {
      st.ai.job.controller?.abort();
      st.ai.job = null;
    }
    clearTimeout(st.qTimer);
    st.qSeq = (st.qSeq || 0) + 1;
  };
  const close = async () => {
    if (st.dirty && !(await UI.confirm({ title: "有未保存的修改，确定离开？", consequence: "离开后这些修改会丢失。", danger: true }))) return;
    shell.yxDispose?.();
    shell.remove();
    await onClose?.();
  };
  shell.addEventListener("keydown", (e) => yxEditorEscape(e, shell) && close());
  try {
    const subjects = await api("settings/subjects").catch(() => []);
    st.subjects = subjects;
    if (id) {
      st.doc = yxcHydrateDoc(await api("content/" + encodeURIComponent(id)));
      st.savedAt = st.doc.updated_at;
      const savedEmpty =
        (!st.doc.blocks || !st.doc.blocks.length) &&
        !(Array.isArray(st.doc.article?.moments_cards) && st.doc.article.moments_cards.length) &&
        (!st.doc.title || st.doc.title === "未命名内容");
      if (savedEmpty) {
        st.isBlank = true;
        if (st.doc.title === "未命名内容") st.doc.title = "";
        if (yxcNormType(st.doc.type) === "moments" && st.doc.article) st.doc.article.moments_cards = [];
      }
    } else {
      const initType = preset?.type === "event_invite" ? "event_invite" : yxcNormType(preset?.type || "article");
      const packId = preset?.packId || preset?.article?.theme || YXC_DEFAULT_PACK[initType] || "stp_article";
      const hasPresetContent = Boolean(preset?.blocks?.length || preset?.article?.moments_cards?.length || String(preset?.title || "").trim());
      st.isBlank = preset?.isBlank !== undefined ? Boolean(preset.isBlank) : !hasPresetContent;
      st.doc = {
        type: initType,
        subject: preset?.subject || subjects[0]?.key || "music_interest",
        scene: preset?.scene || null,
        title: preset?.title || "",
        brief: "",
        sources: { profile: true, course_ids: [], gallery_tags: [], prices: false },
        blocks: preset?.blocks ? yxClone(preset.blocks) : [],
        status: "draft",
        applied_suggestion_ids: [],
        style: { pack_id: packId, pack_version: "1.0.0" },
        article: {
          column: "",
          header_image_id: null,
          author: "",
          publish_date: null,
          event_time: "",
          contact_name: "",
          contact_phone: "",
          address: "",
          qr_image_id: null,
          ...(yxcNormType(initType) === "moments" && st.isBlank ? { moments_cards: [] } : {}),
          ...(preset?.article ? yxClone(preset.article) : {}),
          theme: packId,
          footer: { qr: true, address: true, logo: true, ...(preset?.article?.footer || {}) },
        },
      };
      if (hasPresetContent) st.dirty = true;
    }
    yxcLoadPhotoLayout(st);
    st.len = yxcGetLen(st);
    await yxcLoadRefs(st);
    st.styles = await api("styles?doc_type=article")
      .then((r) => r.items || [])
      .catch(() => []);
    if (!id && st.styles.length && !st.styles.some((s) => s.id === st.doc.style?.pack_id)) {
      const fb = st.styles[0];
      st.doc.style = { pack_id: fb.id, pack_version: fb.version || "1.0.0" };
      if (st.doc.article) st.doc.article.theme = fb.id;
    }
  } catch (e) {
    shell.replaceChildren(UI.empty({ text: e.message, action: { label: "关闭", onSelect: close } }));
    return;
  }
  const render = () => shell.isConnected && yxcRender(shell, st, close, render);
  render();
}

function yxcStartAiJob(st, label, slotKey, rerender) {
  st.ai ||= { job: null, seq: 0 };
  if (st.ai.job) return null;
  const token = ++st.ai.seq;
  const controller = typeof AbortController === "function" ? new AbortController() : { signal: null, abort() {} };
  const reqType = yxcSlotChannel(st.doc?.type);
  st.ai.job = { token, label: label || "AI 生成中", slotKey: slotKey || null, reqType, controller };
  rerender?.();
  return st.ai.job;
}

function yxcIsJobValid(st, token, reqType) {
  return !st?.closed && st?.ai?.job?.token === token && yxcSlotChannel(st?.doc?.type) === reqType;
}

function yxcFinishAiJob(st, token, rerender) {
  if (st?.ai?.job?.token === token) {
    st.ai.job = null;
    rerender?.();
  }
}

function yxcAiBtn(st, text, run, kind = "", opts = {}) {
  const b = yxAiButton(text, run, kind);
  if (st?.ai?.job) {
    b.disabled = true;
    if (opts.slotKey && st.ai.job.slotKey === opts.slotKey) {
      yxcSetBtnLabel(b, "生成中…");
      b.classList.add("is-running");
    }
  }
  return b;
}

async function yxcRun(st, action, extra, label, rerender, fresh) {
  const job = yxcStartAiJob(st, label || action, extra?.section_key || null, rerender);
  if (!job) return;
  try {
    if (!st.doc.id || st.dirty) await yxcSave(st, { silent: true });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    const wireExtra = { ...extra };
    delete wireExtra._rewriteTarget;
    delete wireExtra._rewriteKey;
    const body = { content_id: st.doc.id, ...wireExtra, ...(st.aiDeep ? { tier: "deep" } : {}) };
    if (typeof body.instruction === "string") body.instruction = yxcSliceCp(body.instruction.replace(/[<>]/g, ""), 10000);
    if (YXC_CREATIVE.includes(action)) {
      body.tone = st.tone || "balanced";
      if (st.refs.trim()) body.references = yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000);
    }
    const res = await yxAi("content/" + action, body, fresh, { signal: job.controller.signal });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    yxcDismissErrorToasts();
    const key = action + JSON.stringify(extra._rewriteKey ?? extra.section_key ?? extra.block_index ?? "");
    st.results = [{ key, action, extra, label, res }, ...st.results.filter((r) => r.key !== key)];
    if (action === "outline" && res.suggestions[0]) {
      yxcHydrateOutlineFromSections(st, res.suggestions[0].payload.sections, res.suggestions[0]);
    }
  } finally {
    yxcFinishAiJob(st, job.token, rerender);
  }
}

async function yxcFetchTitleVersions(st, mark, rerender) {
  st.aiCollapsed = false;
  st.aiTab = "draft";
  st.aiStep = 1;
  const job = yxcStartAiJob(st, "生成 3 个备选标题与钩子", "versions", rerender);
  if (!job) return;
  try {
    if (!st.doc.id || st.dirty) await yxcSave(st, { silent: true });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    const briefPart = st.doc.brief?.trim() ? "；核心重点：" + st.doc.brief.trim() : "";
    const res = await yxAi(
      "content/versions",
      {
        content_id: st.doc.id,
        instruction: yxcSliceCp(("生成 3 个不同切入点的标题与开头钩子" + briefPart).replace(/[<>]/g, ""), 9000),
        count: 3,
        tone: st.tone || "balanced",
        ...(st.refs?.trim() ? { references: yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000) } : {}),
        ...(st.aiDeep ? { tier: "deep" } : {}),
      },
      true,
      { signal: job.controller.signal },
    );
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    yxcDismissErrorToasts();
    const sg = res?.suggestions?.[0];
    const vers = sg?.payload?.versions || {};
    const items = [];
    for (const [k, tag] of [
      ["short", "精炼切入"],
      ["medium", "痛点共鸣"],
      ["long", "故事场景"],
    ]) {
      const raw = yxInlinePlain(vers[k] || "").trim();
      if (!raw) continue;
      const lines = raw
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      let first = (lines[0] || raw).replace(/^(?:标题[一二三1-3]?[：:]\s*|【[^】]{1,8}】\s*)/, "").replace(/^[《「“"]|[》」”"]$/g, "").trim();
      let hook = lines.slice(1).join(" ").replace(/^(?:开头钩子|导语|钩子)[：:]\s*/, "").trim();
      if ([...first].length > 36 && !hook) {
        const sp = first.split(/[。！？!?\n]/);
        if (sp[0] && [...sp[0]].length >= 4 && [...sp[0]].length <= 42) {
          hook = sp.slice(1).join("。").trim();
          first = sp[0].trim();
        }
      }
      const cleanTitle = yxcPlainClamp(first, 80);
      if (cleanTitle) items.push({ key: k, tag, title: cleanTitle, hook: yxcPlainClamp(hook, 120) });
    }
    st.titleVersions = items.length ? { sg, items } : null;
    if (!items.length) notice("本次未生成可用备选标题，可补充一句话重点后再试");
  } catch (e) {
    if (e?.name !== "AbortError" && e?.code !== "aborted") notice(e?.message || "备选标题生成失败");
  } finally {
    yxcFinishAiJob(st, job.token, rerender);
  }
}

function yxcRecordSuggestionMeta(st, sg) {
  if (!sg) return;
  const doc = st.doc;
  for (const b of sg.basis || []) {
    if (b.type === "unsupported" && b.text && !st.unsupported.includes(b.text)) st.unsupported.push(b.text);
  }
  for (const f of sg.flags || []) {
    if (f.kind !== "ad_law" && f.kind !== "placeholder" && !st.flags.some((x) => x.kind === f.kind && x.quote === f.quote)) st.flags.push(f);
  }
  if (sg.id) {
    doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sg.id])].slice(-30);
  }
}

function yxcAdopt(st, sg, apply, mark, rerender, entry) {
  yxcHistCommit(st);
  st.isBlank = false;
  apply();
  if (entry) st.results = st.results.filter((r) => r !== entry);
  yxcRecordSuggestionMeta(st, sg);
  mark();
  yxcHistCommit(st);
  rerender();
}

function yxcSectionDone(doc, title) {
  const i = doc.blocks.findIndex((b) => b.type === "heading" && b.text.trim() === String(title).trim());
  return i >= 0 && !!doc.blocks[i + 1] && doc.blocks[i + 1].type !== "heading";
}

function yxcMomentsCardsText(doc) {
  const cards = doc?.article?.moments_cards;
  if (!Array.isArray(cards) || !cards.length) return "";
  return cards
    .map((c) => [c?.kicker, c?.title, c?.body, c?.badge, ...(Array.isArray(c?.items) ? c.items : [])].filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n");
}

function yxcBanned(doc) {
  const text = (doc?.title || "") + "\n" + yxcText(doc?.blocks) + "\n" + yxcMomentsCardsText(doc);
  return YXC_BANNED.filter((w) => {
    if (!text.includes(w)) return false;
    if (w === "最好") return text.replaceAll("最好的", "").includes("最好");
    if (w === "顶级") return text.replaceAll("最顶级", "").includes("顶级");
    return true;
  });
}

function yxcFocusOffendingItem(st, shell, needle, rerender) {
  const doc = st?.doc;
  if (!doc || !needle) return;
  const pulse = (node) => {
    if (!node) return;
    node.classList?.remove("is-just-placed");
    node.classList?.add("is-just-placed");
    node.scrollIntoView?.({ block: "center", behavior: "smooth" });
  };
  if (String(doc.title || "").includes(needle)) {
    const tInp = shell?.querySelector?.(".yxv-title-input");
    if (tInp) {
      tInp.focus?.();
      pulse(tInp);
      return;
    }
  }
  const nType = yxcNormType(doc.type);
  if (nType === "moments") {
    if (yxcMomentsGetCaption(doc).includes(needle)) {
      const box = shell?.querySelector?.(".yxc-moments-copycard");
      pulse(box);
      box?.querySelector?.("textarea")?.focus?.();
      return;
    }
    const cards = Array.isArray(doc.article?.moments_cards) ? doc.article.moments_cards : [];
    const cIdx = cards.findIndex((c) => [c?.kicker, c?.title, c?.body, c?.badge, ...(c?.items || [])].filter(Boolean).join("\n").includes(needle));
    if (cIdx >= 0) {
      st.mCardIdx = cIdx;
      st.canvasFocusSel = "card:" + cIdx;
      rerender?.();
      return;
    }
  } else if (nType === "xhs") {
    const xm = yxcXhsParse(doc);
    if (String(xm.coverHook || "").includes(needle)) {
      st.xhsSlideIdx = -1;
      pulse(shell?.querySelector?.(".yxc-xhs-card.is-cover"));
      return;
    }
    const sIdx = xm.slides.findIndex((s) => (String(s.title || "") + "\n" + (s.items || []).join("\n")).includes(needle));
    if (sIdx >= 0) {
      st.xhsSlideIdx = sIdx;
      st.xhsRewriteTarget = "slide";
      st.canvasFocusSel = "slide:" + sIdx;
      rerender?.();
      return;
    }
    if (String(xm.caption || "").includes(needle)) {
      st.xhsRewriteTarget = "caption";
      const copyBox = shell?.querySelector?.(".yxc-xhs-copy");
      pulse(copyBox);
      copyBox?.querySelector?.("textarea")?.focus?.();
      return;
    }
  } else {
    const bIdx = (doc.blocks || []).findIndex((b) => yxcText([b]).includes(needle));
    if (bIdx >= 0) {
      st.sel = bIdx;
      st.canvasFocusSel = true;
      rerender?.();
    }
  }
}

function yxcRefreshTopChecks(st, bar, shell, rerender) {
  const checks = bar?.querySelector?.(".yxv-checks");
  if (!checks || !st?.doc) return;
  const doc = st.doc;
  checks.replaceChildren();
  const mkJumpBadge = (text, cls, titleText, needle) => {
    if (!needle) {
      const sp = el("span", text, { class: cls });
      if (titleText) sp.title = titleText;
      return sp;
    }
    const btn = el("button", text, { type: "button", class: cls + " yxc-check-jump" });
    if (titleText) btn.title = titleText + "（点击定位到画布对应位置）";
    btn.addEventListener("click", () => yxcFocusOffendingItem(st, shell, needle, rerender));
    return btn;
  };
  const liveMiss = yxcLiveUnsupported(st);
  if (liveMiss.length) checks.append(mkJumpBadge(liveMiss.length + " 处没有依据", "yx-dot is-warn", liveMiss.join("、"), liveMiss[0]));
  const holes = yxcHoles(doc);
  if (holes.length) checks.append(mkJumpBadge("待填 " + holes.length + " 处", "yx-dot is-warn", holes.join("、"), holes[0]));
  const live = yxcLiveFlags(st);
  if (live.length) {
    checks.append(
      mkJumpBadge(
        live.length + " 处提醒",
        "yx-dot is-warn",
        live.map((f) => f.text + "：" + f.quote).join("\n"),
        live[0]?.quote || "",
      ),
    );
  }
  const banned = yxcBanned(doc);
  if (banned.length) {
    checks.append(mkJumpBadge("广告法用词 " + banned.length + " 处", "yx-dot is-bad", "请改掉：" + banned.join("、"), banned[0]));
  } else {
    checks.append(el("span", "广告法用词 0 处", { class: "yx-dot is-ok" }));
  }
}

async function yxcConfirmCleanBeforeOut(st, actionLabel = "继续") {
  if (!st?.doc) return true;
  const banned = yxcBanned(st.doc);
  const holes = yxcHoles(st.doc);
  if (!banned.length && !holes.length) return true;
  if (typeof UI === "undefined" || typeof UI.confirm !== "function") return true;
  const parts = [];
  if (holes.length) parts.push("待填项 " + holes.length + " 处（" + holes.slice(0, 3).join("、") + (holes.length > 3 ? "…" : "") + "）");
  if (banned.length) parts.push("风险词 " + banned.length + " 处（" + banned.slice(0, 5).join("、") + (banned.length > 5 ? "…" : "") + "）");
  return Boolean(
    await UI.confirm({
      title: "还有待填项或风险词，确定继续？",
      consequence: "当前内容仍有 " + parts.join("；") + "。建议核查修改后发布，也可继续" + actionLabel + "。",
      confirmLabel: "继续" + actionLabel,
    }),
  );
}

function yxcTopActions(st, rerender) {
  const norm = yxcNormType(st.doc.type);
  const onExp = () => yxcLongImage(st).catch((e) => notice(e.message || "图片导出失败"));
  const onCopy = () => yxcCopy(st, rerender);
  if (norm === "poster") {
    const isInvite = yxcPosterLayout(st.doc) === "invite";
    return [
      button(isInvite ? "复制邀约话术" : "复制转发话术", onCopy),
      button(isInvite ? "导出高清邀请函" : "导出 9:16 海报", onExp, "primary"),
    ];
  }
  if (norm === "xhs") {
    const totalCards = 1 + yxcXhsParse(st.doc).slides.length;
    return [
      button("导出全部图卡（" + totalCards + "张）", () => yxcExportXhsDeck(st).catch((e) => notice(e.message || "图卡导出失败"))),
      button("复制种草配文", onCopy, "primary"),
    ];
  }
  if (norm === "moments") {
    const mCells = yxcMomentsEnsureCards(st).length;
    const dlBtn = button("下载宫格配图（" + mCells + "张）", () => yxcExportMomentsGrid(st).catch((e) => notice(e.message || "配图导出失败")));
    dlBtn.disabled = mCells === 0;
    return [dlBtn, button("复制发圈文案", onCopy, "primary")];
  }
  return [button("导出专栏长图", onExp), button("复制到公众号", onCopy, "primary")];
}

function yxcNormalizeForChannel(doc, st) {
  if (!doc) return;
  if (st?.isBlank && yxcIsDocEmpty(doc)) {
    if (yxcNormType(doc.type) === "moments" && doc.article) doc.article.moments_cards = [];
    doc.blocks = [];
    return;
  }
  const norm = yxcNormType(doc.type);
  if (norm === "moments") {
    yxcMomentsNormalize(doc, st);
    if (st) yxcMomentsEnsureCards(st);
  } else if (norm === "xhs") {
    if (doc.blocks?.length) yxcXhsSync(doc, yxcXhsParse(doc));
  }
}

function yxcClearToBlank(st, mark, rerender) {
  const doc = st.doc;
  if (!doc) return;
  if (st.ai?.job) {
    st.ai.job.controller?.abort();
    st.ai.job = null;
  }
  yxcHistCommit(st);
  doc.title = "";
  doc.blocks = [];
  if (doc.article) {
    doc.article.moments_cards = yxcNormType(doc.type) === "moments" ? [] : null;
    doc.article.column = "";
    doc.article.event_time = "";
  }
  st.isBlank = true;
  st.sel = null;
  st.mCardIdx = 0;
  st.outline = null;
  st.outlineChannel = null;
  st.outlineNotice = "";
  st.titleSuggestion = "";
  st.titleVersions = null;
  st.results = [];
  st.slotAnchors = {};
  st.slotTitles = {};
  st.aiStep = 1;
  mark();
  yxcHistCommit(st);
  rerender();
  notice("已清空为空白画布", "success", {
    duration: 5000,
    action: { label: "↶ 撤销", onSelect: () => yxcHistGo(st, true, mark, rerender) },
  });
}

async function yxcResetToNewBlank(st, rerender) {
  if (st.dirty) {
    const ok = await UI.confirm({
      title: "当前有未保存修改，确定新建空白物料？",
      consequence: "当前未保存的修改将会丢弃，并在当前渠道打开一张全新空白画布。",
      danger: true,
    });
    if (!ok) return;
  }
  if (st.ai?.job) {
    st.ai.job.controller?.abort();
    st.ai.job = null;
  }
  const prev = st.doc || {};
  const keepType = prev.type || "article";
  const packId = yxcActivePackId(prev);
  st.doc = {
    type: keepType,
    subject: prev.subject || st.subjects?.[0]?.key || "music_interest",
    scene: null,
    title: "",
    brief: "",
    sources: { profile: true, course_ids: [], gallery_tags: [], prices: false },
    blocks: [],
    status: "draft",
    applied_suggestion_ids: [],
    style: { pack_id: packId, pack_version: prev.style?.pack_version || "1.0.0" },
    article: {
      column: "",
      header_image_id: null,
      author: "",
      publish_date: null,
      event_time: "",
      contact_name: "",
      contact_phone: "",
      address: "",
      qr_image_id: null,
      ...(yxcNormType(keepType) === "moments" ? { moments_cards: [] } : {}),
      theme: packId,
      footer: { qr: true, address: true, logo: true },
    },
  };
  st.isBlank = true;
  st.dirty = false;
  st.savedAt = null;
  st.sel = null;
  st.mCardIdx = 0;
  st.outline = null;
  st.outlineChannel = null;
  st.outlineNotice = "";
  st.titleSuggestion = "";
  st.titleVersions = null;
  st.results = [];
  st.flags = [];
  st.unsupported = [];
  st.slotAnchors = {};
  st.slotTitles = {};
  st.aiStep = 1;
  st.len = yxcGetLen(st);
  yxcLoadPhotoLayout(st);
  yxcHistInit(st);
  rerender();
  notice("已打开全新空白画布", "success");
}

function yxcRender(shell, st, close, rerender) {
  const V = globalThis.ChannelV2,
    doc = st.doc,
    ro = !enabled("content", "write");
  const prevLeftScroll = shell.querySelector(".yxv-left")?.scrollTop ?? 0;
  const prevMidScroll = shell.querySelector(".yxv-mid")?.scrollTop ?? 0;
  const prevAiScroll = shell.querySelector(".yxv-ai-body")?.scrollTop ?? 0;

  if (!yxcIsDocEmpty(doc)) st.isBlank = false;
  // 先为初始文档拍照（在 yxcMomentsEnsureCards 自动补卡前建栈，支持 Ctrl+Z 撤销自动生成的宫格卡）
  if (!st.hist) yxcHistInit(st);
  const wasCleanHist = st.hist && yxcSnap(st) === st.hist.cur;
  const hadLegacyNoMomentsCards = !ro && !st.isBlank && yxcNormType(doc.type) === "moments" && !Array.isArray(doc.article?.moments_cards);

  if (!ro && !st.isBlank) {
    const nType = yxcNormType(doc.type);
    if (nType === "moments") {
      yxcMomentsNormalize(doc, st);
      yxcMomentsEnsureCards(st);
    } else if (nType === "xhs") {
      const xm = yxcXhsParse(doc);
      if (!xm.isCanonical && doc.blocks?.length) yxcXhsSync(doc, xm);
    }
  }
  if (hadLegacyNoMomentsCards && Array.isArray(doc.article?.moments_cards) && doc.article.moments_cards.length) {
    yxcHistCommit(st);
  } else if (wasCleanHist) {
    st.hist.cur = yxcSnap(st);
  }
  shell.classList.toggle("is-ai-collapsed", !!st.aiCollapsed);

  const bar = el("header", null, { class: "yxp-bar yxv-bar" });
  const mark = (fromHist) => {
    if (!fromHist && !yxcIsDocEmpty(doc)) st.isBlank = false;
    st.dirty = true;
    saved.textContent = "有未保存的修改";
    saved.classList.add("is-dirty");
    save.disabled = false;
    if (clearBlankBtn) clearBlankBtn.disabled = yxcIsDocEmpty(doc);
    yxcRefreshTopChecks(st, bar, shell, rerender);
    if (!fromHist) yxcHistSoon(st, () => yxcHistButtons(st));
    yxcHistButtons(st);
  };
  shell.onkeydown = (e) => {
    if (ro || !(e.metaKey || e.ctrlKey)) return;
    const k = e.key.toLowerCase();
    if (k !== "z" && k !== "y") return;
    if (e.target.closest?.("input, textarea, select")) return;
    e.preventDefault();
    yxcHistGo(st, k === "z" && !e.shiftKey, mark, rerender);
  };
  shell.replaceChildren();
  shell.append(yxvRail(close, "yx-content"));
  const main = el("div", null, { class: "yxv-main" });
  shell.append(main);

  // 顶栏：面包屑、标题与备选标题、类型、保存状态、新建空白/清空为空白、实时检查徽章与导出操作
  const crumbs = el("nav", null, { class: "yxv-crumbs", "aria-label": "位置" });
  const back = button("‹ 返回", close);
  back.classList.add("yxv-back");
  crumbs.append(back, V.link("招生", close), el("span", "›", { "aria-hidden": "true" }), V.link("营销物料", close), el("span", "›", { "aria-hidden": "true" }));
  for (const x of [...crumbs.children].slice(1)) x.classList.add("yxv-crumb");
  const title = el("input", null, { type: "text", class: "yxv-title-input", "aria-label": "内容标题", value: doc.title || "", placeholder: "给这份营销物料起个吸睛标题", maxlength: "80" });
  title.disabled = ro;
  title.addEventListener("input", () => {
    doc.title = title.value;
    if (title.value.trim()) st.isBlank = false;
    mark();
    for (const h of shell.querySelectorAll(".yxv-art-title")) {
      if (document.activeElement !== h) h.replaceChildren(title.value || "未命名标题");
    }
  });
  crumbs.append(title);
  if (!ro && enabled("ai", "use")) {
    const verBtn = yxcAiBtn(st, "备选标题", () => yxcFetchTitleVersions(st, mark, rerender), "", { slotKey: "versions" });
    verBtn.classList.add("yxc-top-ver-btn");
    verBtn.title = "用 AI 生成 3 个不同切入点的备选标题";
    crumbs.append(verBtn);
  }
  const typeTag = el("span", YXC_EN[doc.type] || yxcTypeName(doc.type), { class: "yxv-tag" });
  const saved = el("span", st.dirty ? "有未保存的修改" : st.savedAt ? "已保存 " + String(st.savedAt).slice(11, 16) : "还没保存", { class: "yxv-saved" + (st.dirty ? " is-dirty" : "") });
  const save = button("保存", () =>
    yxcSave(st)
      .then(() => ((st.savedAt = st.doc.updated_at), rerender()))
      .catch((e) => notice(e.message)),
  );
  save.disabled = !st.dirty;

  let newBlankBtn = null;
  let clearBlankBtn = null;
  if (!ro) {
    newBlankBtn = button("＋ 新建空白", () => yxcResetToNewBlank(st, rerender));
    newBlankBtn.classList.add("yxc-top-newblank");
    clearBlankBtn = button("清空为空白", () => yxcClearToBlank(st, mark, rerender));
    clearBlankBtn.classList.add("yxc-top-clearblank");
    clearBlankBtn.disabled = yxcIsDocEmpty(doc);
  }

  const checks = el("span", null, { class: "yxv-checks" });
  const menu =
    doc.id && !ro
      ? UI.actionMenu({
          label: "更多",
          items: [
            ...(doc.status !== "ready" ? [{ label: "标为待发布", onSelect: () => yxcStatus(st, "ready", rerender) }] : []),
            ...(doc.status !== "published" ? [{ label: "标为已发布（只做记录）", onSelect: () => yxcStatus(st, "published", rerender) }] : []),
            ...(doc.status !== "draft" ? [{ label: "改回草稿", onSelect: () => yxcStatus(st, "draft", rerender) }] : []),
            { label: "删除", danger: true, onSelect: () => yxcDelete(st, shell, close) },
          ],
        }).element
      : null;
  bar.append(
    crumbs,
    typeTag,
    saved,
    el("span", null, { class: "v-spacer" }),
    checks,
    ...(ro ? [] : [newBlankBtn, clearBlankBtn, save]),
    ...(menu ? [menu] : []),
    ...yxcTopActions(st, rerender),
  );
  yxcRefreshTopChecks(st, bar, shell, rerender);
  main.append(bar);
  void globalThis.ChannelTrialCoach?.mountEditor?.(main, bar, {
    kind: "content",
    id: doc.id,
    docType: doc.type,
    saveBtn: save,
    onClose: close,
  });

  const canAiPane = !ro && enabled("ai", "use");
  st.mpane ||= "all";
  st.mpaneScroll ||= {};
  shell.dataset.mpane = st.mpane;
  const mpaneBar = el("nav", null, { class: "yxv-mpane-bar", "aria-label": "窄屏视图切换" });
  const body = el("div", null, { class: "yxv-body" });
  body.dataset.mpane = st.mpane;
  const mpaneOpts = [["all", "全部"], ["edit", "设置"], ["preview", "画布"], ...(canAiPane ? [["ai", "助手"]] : [])];
  const syncMpaneBtns = () => {
    for (const btn of mpaneBar.querySelectorAll("button")) {
      const on = btn.dataset.pane === st.mpane;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
  };
  for (const [pk, pl] of mpaneOpts) {
    const pb = el("button", pl, { type: "button", "data-pane": pk, "aria-pressed": String(st.mpane === pk), class: st.mpane === pk ? "is-on" : "" });
    pb.addEventListener("click", () => {
      if (st.mpane === pk) return;
      st.mpaneScroll[st.mpane] = body.scrollTop;
      st.mpane = pk;
      if (pk === "ai" && st.aiCollapsed) {
        st.aiCollapsed = false;
        shell.classList.remove("is-ai-collapsed");
        right.hidden = false;
        if (!right.children?.length && !right.childElementCount) yxcPanel(right, st, mark, rerender);
      }
      shell.dataset.mpane = pk;
      body.dataset.mpane = pk;
      syncMpaneBtns();
      body.scrollTop = st.mpaneScroll[pk] || 0;
    });
    mpaneBar.append(pb);
  }

  const left = el("div", null, { class: "yxv-left", role: "region", "aria-label": "物料设置" }),
    mid = el("div", null, { class: "yxv-mid", role: "main", "aria-label": "视觉画布" }),
    right = el("div", null, { class: "yxv-ai", role: "complementary", "aria-label": "内容助手" });
  right.hidden = !!st.aiCollapsed;
  body.append(left, mid, right);
  main.append(mpaneBar, body);

  const syncCanvasOnly = () => {
    const sc = mid.scrollTop;
    mid.replaceChildren();
    yxcCanvas(mid, st, ro, mark, rerender);
    mid.scrollTop = sc;
  };
  yxcLeft(left, st, ro, mark, rerender, syncCanvasOnly);
  yxcCanvas(mid, st, ro, mark, rerender);
  if (!st.aiCollapsed) {
    if (!ro && enabled("ai", "use")) yxcPanel(right, st, mark, rerender);
    else right.append(el("p", ro ? "你的账号只能查看内容。" : "你的账号没有使用 AI 的权限。", { class: "v-muted v-pad" }));
  }

  const focusKey = st.aiFocusKey;
  const resetAiTop = st.aiScrollTopZero;
  const focusCanvas = st.canvasFocusSel;
  st.aiFocusKey = null;
  st.aiScrollTopZero = false;
  st.canvasFocusSel = false;

  left.scrollTop = prevLeftScroll;
  if (!focusCanvas) mid.scrollTop = prevMidScroll;
  const aiBody = right.querySelector(".yxv-ai-body");
  if (aiBody) {
    if (resetAiTop) aiBody.scrollTop = 0;
    else if (!focusKey) aiBody.scrollTop = prevAiScroll;
  }
  requestAnimationFrame(() => {
    if (left.isConnected) left.scrollTop = prevLeftScroll;
    if (mid.isConnected) {
      if (focusCanvas) {
        const nType = yxcNormType(doc.type);
        let targetEl = null;
        if (nType === "moments") {
          targetEl = focusCanvas === "caption" ? mid.querySelector(".yxc-moments-copycard") : mid.querySelector(".yxc-mcard-stage") || mid.querySelector(".yxc-moments-shell");
        } else if (nType === "xhs") {
          if (focusCanvas === "caption") targetEl = mid.querySelector(".yxc-xhs-copy");
          else if (typeof focusCanvas === "string" && focusCanvas.startsWith("slide:")) {
            const sIdx = (parseInt(focusCanvas.split(":")[1], 10) || 0) + 1;
            targetEl = mid.querySelectorAll(".yxc-xhs-card")?.[sIdx] || mid.querySelector(".yxc-xhs-card");
          } else targetEl = mid.querySelector(".yxc-xhs-card.is-cover") || mid.querySelector(".yxc-xhs-card");
        } else if (st.sel != null) {
          targetEl = mid.querySelector('.yxv-blk[data-index="' + st.sel + '"]');
        }
        if (targetEl) {
          targetEl.classList?.add("is-just-placed");
          targetEl.scrollIntoView?.({ block: "center", behavior: "smooth" });
        }
      } else {
        mid.scrollTop = prevMidScroll;
      }
    }
    if (aiBody?.isConnected) {
      if (resetAiTop) {
        aiBody.scrollTop = 0;
      } else if (focusKey) {
        const safeKey = String(focusKey).replace(/"/g, '\\"');
        const focusRow = aiBody.querySelector?.('[data-outline-key="' + safeKey + '"]');
        if (focusRow) focusRow.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
        else aiBody.scrollTop = prevAiScroll;
      } else {
        aiBody.scrollTop = prevAiScroll;
      }
    }
  });
}

// 编辑器左侧窄条：自动识别当前所在招生工作室路由并展示机构 Logo
function yxvRail(close, currentRoute) {
  const studioRe = /^(yx-content|yx-plans|yx-reports|yx-feedback)$/;
  const rawHash = String(globalThis.location?.hash || "").replace(/^#/, "").split(/[/?]/)[0];
  const activeRoute = studioRe.test(String(currentRoute || "")) ? String(currentRoute) : studioRe.test(rawHash) ? rawHash : "yx-content";
  const rail = el("nav", null, { class: "yxv-rail", "aria-label": "返回" });
  const logo = el("span", null, { class: "yxv-rail-logo" });
  const fallbackMono = yxcSliceCp(brand?.display_name || "艺", 1);
  if (brand?.logo && !brand?.is_platform) {
    const lgImg = el("img", null, { src: brand.logo, alt: brand.display_name || "" });
    lgImg.style.setProperty("width", "100%");
    lgImg.style.setProperty("height", "100%");
    lgImg.style.setProperty("object-fit", "contain");
    lgImg.style.setProperty("border-radius", "inherit");
    lgImg.addEventListener("error", () => {
      lgImg.remove();
      logo.textContent = fallbackMono;
    });
    logo.append(lgImg);
  } else {
    logo.textContent = fallbackMono;
  }
  rail.append(logo);
  for (const [ic, t, hash] of [
    ["home", "今天", "today"],
    ["calendar", "课表", "schedule-week"],
    ["user", "学员", "students"],
    ["link", "招生", activeRoute],
    ["wallet", "财务", "finance-income"],
  ]) {
    const isCurrentStudio = hash === activeRoute;
    const b = el("button", null, {
      type: "button",
      class: "yxv-rail-btn" + (isCurrentStudio ? " is-on" : ""),
      title: t,
      "aria-label": t,
      ...(isCurrentStudio ? { "aria-current": "page" } : {}),
    });
    b.append(UI.icon(ic));
    b.addEventListener("click", async () => {
      await close();
      if (isCurrentStudio) return;
      if (!document.querySelector(".yxp-editor") && globalThis.location) {
        const curHash = String(location.hash || "").replace(/^#/, "");
        if (curHash !== hash) location.hash = hash;
      }
    });
    rail.append(b);
  }
  return rail;
}

function yxcSection(parent, title, extra) {
  const s = el("section", null, { class: "yxv-sec" });
  const h = el("div", null, { class: "yxv-sec-h" });
  h.append(el("h3", title));
  if (extra) h.append(extra);
  s.append(h);
  parent.append(s);
  return s;
}

function yxcIsMomentsAllCardsEmpty(cards) {
  if (!Array.isArray(cards) || !cards.length) return true;
  return cards.every((c) => !c?.kicker && !c?.title && !c?.body && !c?.badge && !(Array.isArray(c?.items) && c.items.some(Boolean)));
}

function yxcBuildSubjectSelect(st, ro, mark, rerender, ariaLabel = "所属学科") {
  const doc = st.doc;
  const subs = Array.isArray(st.subjects) ? [...st.subjects] : [];
  if (doc?.subject && !subs.some((s) => s?.key === doc.subject)) {
    subs.unshift({ key: doc.subject, name: yxcSubjectLabel(doc.subject) });
  }
  if (!subs.length) return null;
  const sel = el("select", null, { "aria-label": ariaLabel, class: "yxc-subject-select" });
  for (const s of subs) {
    sel.append(el("option", yxcSubjectLabel(s), { value: s.key }));
  }
  sel.value = doc.subject || subs[0].key;
  sel.disabled = Boolean(ro || st.ai?.job);
  sel.addEventListener("change", () => {
    const nextSub = sel.value;
    if (!nextSub || nextSub === doc.subject) return;
    doc.subject = nextSub;
    mark();
    yxcLoadRefs(st)
      .then(() => {
        if (doc.scene && !st.scenes.some((x) => x.id === doc.scene)) doc.scene = null;
        rerender();
      })
      .catch(() => rerender());
  });
  return sel;
}

function yxcPhotoDomScale(scope) {
  return scope === "xhs_slide" ? 0.27 : scope === "xhs_cover" ? 0.25 : 0.52;
}

function yxcBuildPhotoCtrl(st, target, ro, rerender, syncCanvasOnly, multiTargets = null) {
  if (ro || !target) return null;
  const { scope, si = 0, imgId = "", domKey } = target;
  const initCfg = yxcGetPhotoLayout(st, scope, si, imgId);
  const defCfg = yxcDefaultPhotoCfg(scope);

  const photoCtrl = el("div", null, { class: "v-studio-photo-ctrl yxc-photo-ctrl", "aria-label": "配图构图与高度调节" });
  if (Array.isArray(multiTargets) && multiTargets.length > 1) {
    const pickRow = el("label", null, { class: "yxv-field" });
    pickRow.append(el("small", "当前调节图卡", { class: "v-muted" }));
    const tSel = el("select", null, { "aria-label": "选择要调节构图的图卡" });
    for (const mt of multiTargets) {
      tSel.append(el("option", mt.label, { value: String(mt.si) }));
    }
    tSel.value = String(si);
    tSel.addEventListener("change", () => {
      st.xhsSlideIdx = Number(tSel.value);
      rerender();
    });
    pickRow.append(tSel);
    photoCtrl.append(pickRow);
  }

  const ctrlTop = el("div", null, { class: "v-studio-photo-ctrl-top" });
  const fitGroup = el("div", null, { class: "v-studio-photo-fits", role: "group", "aria-label": "照片显示模式" });
  const isContainInit = initCfg.fit === "contain";
  const fitCoverBtn = el("button", "智能铺满", {
    type: "button",
    class: "v-studio-fit-pill" + (!isContainInit ? " is-on" : ""),
    "aria-pressed": String(!isContainInit),
  });
  const fitContainBtn = el("button", "完整全图（不裁切）", {
    type: "button",
    class: "v-studio-fit-pill" + (isContainInit ? " is-on" : ""),
    "aria-pressed": String(isContainInit),
  });
  const syncFitBtns = (fit) => {
    const isC = fit === "contain";
    fitCoverBtn.classList.toggle("is-on", !isC);
    fitCoverBtn.setAttribute("aria-pressed", String(!isC));
    fitContainBtn.classList.toggle("is-on", isC);
    fitContainBtn.setAttribute("aria-pressed", String(isC));
  };
  fitCoverBtn.addEventListener("click", () => {
    yxcSetPhotoLayout(st, scope, { fit: "cover" }, si, imgId);
    syncFitBtns("cover");
    if (syncCanvasOnly) syncCanvasOnly();
    else rerender();
  });
  fitContainBtn.addEventListener("click", () => {
    yxcSetPhotoLayout(st, scope, { fit: "contain" }, si, imgId);
    syncFitBtns("contain");
    if (syncCanvasOnly) syncCanvasOnly();
    else rerender();
  });
  fitGroup.append(fitCoverBtn, fitContainBtn);

  const resetBtn = el("button", "重置构图", { type: "button", class: "v-studio-photo-reset" });
  ctrlTop.append(fitGroup, resetBtn);

  const slidersBox = el("div", null, { class: "v-studio-photo-sliders" });
  const makeSlider = (labelText, attrs, initReadout) => {
    const item = el("label", null, { class: "v-studio-slider-item" });
    const head = el("span", null, { class: "v-studio-slider-head" });
    const val = el("strong", initReadout, { class: "v-studio-slider-val" });
    head.append(el("span", labelText), val);
    const input = el("input", null, { type: "range", class: "v-studio-range", "aria-label": labelText, ...attrs });
    item.append(head, input);
    return { item, input, val };
  };

  const hMin = scope === "xhs_slide" ? "200" : "260";
  const hMax = scope === "xhs_slide" ? "480" : "620";
  const sHeight = makeSlider("照片框高度", { min: hMin, max: hMax, step: "4", value: String(initCfg.height) }, initCfg.height + " px");
  const sPanY = makeSlider("上下焦点", { min: "0", max: "100", step: "1", value: String(initCfg.panY) }, initCfg.panY + "%");
  const sPanX = makeSlider("左右焦点", { min: "0", max: "100", step: "1", value: String(initCfg.panX) }, initCfg.panX + "%");
  const row2 = el("div", null, { class: "v-studio-slider-row2" });
  row2.append(sPanY.item, sPanX.item);
  slidersBox.append(sHeight.item, row2);

  const applyLiveDom = (cfg) => {
    const fig = shellRef().querySelector?.('[data-photo-key="' + domKey + '"]');
    if (!fig) return;
    const domH = Math.round(cfg.height * yxcPhotoDomScale(scope));
    fig.style.setProperty("--yxc-photo-h", domH + "px");
    fig.style.setProperty("--yxc-pan-x", cfg.panX + "%");
    fig.style.setProperty("--yxc-pan-y", cfg.panY + "%");
  };

  sHeight.input.addEventListener("input", () => {
    const h = Number(sHeight.input.value) || defCfg.height;
    sHeight.val.textContent = h + " px";
    const next = yxcSetPhotoLayout(st, scope, { height: h, customH: true }, si, imgId);
    applyLiveDom(next);
  });
  sPanY.input.addEventListener("input", () => {
    const py = Number(sPanY.input.value);
    sPanY.val.textContent = py + "%";
    const next = yxcSetPhotoLayout(st, scope, { panY: py }, si, imgId);
    applyLiveDom(next);
  });
  sPanX.input.addEventListener("input", () => {
    const px = Number(sPanX.input.value);
    sPanX.val.textContent = px + "%";
    const next = yxcSetPhotoLayout(st, scope, { panX: px }, si, imgId);
    applyLiveDom(next);
  });

  resetBtn.addEventListener("click", () => {
    const reset = yxcSetPhotoLayout(st, scope, { fit: "cover", height: defCfg.height, panX: 50, panY: 50, customH: false }, si, imgId);
    sHeight.input.value = String(reset.height);
    sHeight.val.textContent = reset.height + " px";
    sPanY.input.value = "50";
    sPanY.val.textContent = "50%";
    sPanX.input.value = "50";
    sPanX.val.textContent = "50%";
    syncFitBtns("cover");
    if (syncCanvasOnly) syncCanvasOnly();
    else rerender();
  });

  photoCtrl.append(ctrlTop, slidersBox);
  return photoCtrl;
}

function yxcLeft(left, st, ro, mark, rerender, syncCanvasOnly) {
  const doc = st.doc;
  const normT = yxcNormType(doc.type);
  const tabs = el("div", null, { class: "yxv-seg yxv-seg-full", role: "tablist" });
  for (const [k, t] of [
    ["article", "物料设置"],
    ["brand", "品牌与模板"],
  ]) {
    const b = el("button", t, { type: "button", role: "tab", "aria-selected": String(st.tab === k), "aria-pressed": String(st.tab === k) });
    b.addEventListener("click", () => ((st.tab = k), rerender()));
    tabs.append(b);
  }
  left.append(tabs);

  if (st.tab === "brand") {
    const A0 = yxcArticleView(st);
    const s = yxcSection(left, "机构品牌默认项");
    const row = el("div", null, { class: "yxv-brandrow" });
    const sw = el("span", null, { class: "yxv-swatch" });
    sw.style.setProperty("background", yxcActivePack(st).primary);
    row.append(sw, el("span", A0.orgName + " · 当前画布主色"));
    s.append(
      row,
      el("p", (A0.logoSrc ? "已加载机构高清 Logo；" : "当前使用品牌简称徽章（" + A0.logoMark + "）；") + (A0.hasQr ? A0.qrSourceLabel + "。" : "机构尚未上传全局默认二维码。"), { class: "v-muted" }),
      el("p", "机构默认地址、电话、Logo 与全局二维码可在“机构设置 · 品牌与图库 / 机构档案”维护；单篇物料也可在“物料设置”页签里单独覆盖。", { class: "v-muted" }),
    );
    s.append(globalThis.ChannelV2.link("去品牌与图库", () => (location.hash = "inst-brand")));
    yxcStyles(yxcSection(left, "视觉风格模板", el("small", "4 套主题", { class: "v-muted" })), st, ro, mark, rerender);
    return;
  }

  // 1. 物料类型切换（四大核心视觉渠道 + 海报双版式 + 学科选择）
  const sCh = yxcSection(left, "物料类型");
  const chSwitch = el("div", null, { class: "yxc-ch-switch", role: "radiogroup", "aria-label": "物料类型" });
  for (const [k, t] of YXC_TYPES) {
    const on = normT === k;
    const b = el("button", t, { type: "button", class: "yxc-ch-btn" + (on ? " is-on" : ""), "aria-pressed": String(on) });
    b.disabled = ro;
    b.addEventListener("click", () => {
      if (on) return;
      yxcHistCommit(st);
      yxcSyncChannelSwitch(st, k);
      mark();
      yxcHistCommit(st);
      rerender();
    });
    chSwitch.append(b);
  }
  sCh.append(chSwitch);
  if (normT === "poster") {
    sCh.append(el("small", "海报版式切换（招生喜报 vs 礼仪邀请函）", { class: "v-muted" }), yxcMakePosterModeBar(st, ro, mark, rerender, true));
  }
  const leftSubSel = yxcBuildSubjectSelect(st, ro, mark, rerender, "所属学科");
  if (leftSubSel) {
    const subField = el("label", null, { class: "yxv-field yxc-left-subject" });
    subField.append(el("small", "所属学科（联动课程与场景）", { class: "v-muted" }), leftSubSel);
    sCh.append(subField);
  }

  // 2. 四套视觉风格模板
  yxcStyles(yxcSection(left, "视觉风格模板", el("small", "实时换肤", { class: "v-muted" })), st, ro, mark, rerender);

  // 3. 当前选中内容块控制 / 朋友圈单图文案与排版双联表单
  const s1 = el("section", null, { class: "yxv-sec" });
  const h1 = el("div", null, { class: "yxv-sec-h" });
  if (normT === "moments") {
    const mCards = yxcMomentsEnsureCards(st);
    if (!mCards.length) {
      h1.append(el("h3", "单图文案与排版 · 空白九宫格"));
      s1.append(h1);
      s1.append(el("p", "当前九宫格为 0 张方图空白画布。可点下方按钮新增空白方图，或用右侧 AI 按槽位生成。", { class: "v-muted" }));
      if (!ro) {
        s1.append(
          button("＋ 新增首张空白方图", () => {
            yxcHistCommit(st);
            st.isBlank = false;
            yxcArt(st).moments_cards = [yxcCleanMomentsCard({ tpl: "cover", kicker: "", title: "", body: "", badge: "", items: [] }, "cover")];
            st.mCardIdx = 0;
            yxcMomentsSync(st);
            mark();
            yxcHistCommit(st);
            rerender();
          }),
        );
      }
    } else {
      const mIdx = Math.max(0, Math.min(mCards.length - 1, st.mCardIdx || 0));
      st.mCardIdx = mIdx;
      const mCard = mCards[mIdx];
      h1.append(el("h3", "单图文案与排版 · 第 " + (mIdx + 1) + " / " + mCards.length + " 张"));
      s1.append(h1);
      const insp = el("div", null, { class: "yxc-mleft-inspector" });
      const addField = (label, ctrl) => {
        const f = el("label", null, { class: "yxv-field" });
        f.append(el("small", label, { class: "v-muted" }), ctrl);
        insp.append(f);
      };
      const tplSel = el("select", null, { "aria-label": "当前单图版式模板", "data-mfield": "tpl" });
      for (const tp of YXC_MOMENTS_TPLS) {
        tplSel.append(el("option", tp.label + " · " + tp.desc, { value: tp.id }));
      }
      tplSel.value = mCard.tpl;
      tplSel.disabled = ro;
      tplSel.addEventListener("change", () => {
        yxcHistCommit(st);
        yxcMomentsSwitchCardTpl(st, mIdx, tplSel.value);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      addField("第 " + (mIdx + 1) + " 张版式模板", tplSel);

      const mkCardInp = (field, val, ph, maxLen) => {
        const inp = el("input", null, { type: "text", value: val || "", placeholder: ph, maxlength: String(maxLen), "data-mfield": field });
        inp.disabled = ro;
        inp.addEventListener("input", () => {
          st.isBlank = false;
          mCard[field] = yxcPlainClamp(inp.value, maxLen).replace(/\s*\n\s*/g, " ");
          if (inp.value !== mCard[field]) inp.value = mCard[field];
          yxcMomentsSync(st);
          mark();
          if (syncCanvasOnly) syncCanvasOnly();
        });
        return inp;
      };
      addField("眉题 / 栏目胶囊", mkCardInp("kicker", mCard.kicker, "如：课堂高光瞬间 / 核心亮点", 30));
      addField("单图主标题", mkCardInp("title", mCard.title, "点击输入这张方图的主标题", 80));

      if (mCard.tpl === "checklist") {
        const itemsTa = yxcArea(
          (mCard.items || []).join("\n"),
          "要点清单（每行一条，最多4条）",
          (v) => {
            st.isBlank = false;
            mCard.items = String(v || "")
              .split("\n")
              .slice(0, 4)
              .map((x) => yxcPlainClamp(x, 80));
            yxcMomentsSync(st);
            mark();
            if (syncCanvasOnly) syncCanvasOnly();
          },
          ro,
          4,
          { maxLen: 340, stripAngles: true },
        );
        itemsTa.dataset.mfield = "items";
        itemsTa.placeholder = "每行一条核心要点（最多 4 条，每条不超过 80 字）";
        addField("要点清单（每行一条，最多 4 条）", itemsTa);
      } else {
        const bodyTa = yxcArea(
          mCard.body || "",
          "单图说明或图注文案",
          (v) => {
            st.isBlank = false;
            mCard.body = yxcPlainClamp(v, 300);
            yxcMomentsSync(st);
            mark();
            if (syncCanvasOnly) syncCanvasOnly();
          },
          ro,
          3,
          { maxLen: 300, stripAngles: true },
        );
        bodyTa.dataset.mfield = "body";
        bodyTa.placeholder = mCard.tpl === "qr_end" ? "如：顾问电话、微信号或校区地址" : "补充副标导语、实拍图注或细节说明";
        addField(mCard.tpl === "photo_caption" ? "实拍图注说明" : mCard.tpl === "qr_end" ? "预约联系方式说明" : "副标导语 / 补充说明", bodyTa);
      }

      const badgeLabel = mCard.tpl === "metric" ? "超大焦点数字 / 奖项" : mCard.tpl === "quote" ? "口碑署名" : mCard.tpl === "qr_end" ? "底部扫码引导语" : "左下角标胶囊";
      const badgePh = mCard.tpl === "metric" ? "如：98% / 一等奖 / 限 12 席" : mCard.tpl === "quote" ? "如：—— 学员家长真实反馈" : mCard.tpl === "qr_end" ? "长按识别二维码预约" : "如：本周体验开放";
      addField(badgeLabel, mkCardInp("badge", mCard.badge, badgePh, 30));
      s1.append(insp);
      s1.append(el("p", "可直接点击中间 1:1 大画布改字或拖拽照片焦点，也可在此表单修改，两侧实时同步。", { class: "v-muted" }));
    }
  } else {
    const b = st.sel != null ? doc.blocks[st.sel] : null;
    h1.append(el("h3", b ? "选中：" + (YXC_BLOCKS.find((x) => x[0] === b.type)?.[1] || "") : "选中：无"));
    s1.append(h1);
    if (b && !ro && (normT === "article" || normT === "poster")) {
      if (b.type === "heading") {
        const lvBar = el("div", null, { class: "yxv-seg yxv-seg-full" });
        for (const [lv, label] of [
          [2, "二级标题"],
          [3, "三级小标"],
        ]) {
          const lb = el("button", label, { type: "button", "aria-pressed": String((b.level || 2) === lv) });
          lb.addEventListener("click", () => {
            yxcHistCommit(st);
            b.level = lv;
            mark();
            yxcHistCommit(st);
            rerender();
          });
          lvBar.append(lb);
        }
        s1.append(lvBar);
      } else if (b.type === "list") {
        const ordBar = el("div", null, { class: "yxv-seg yxv-seg-full" });
        for (const [ord, label] of [
          [false, "无序列表"],
          [true, "编号列表"],
        ]) {
          const ob = el("button", label, { type: "button", "aria-pressed": String(!!b.ordered === ord) });
          ob.addEventListener("click", () => {
            yxcHistCommit(st);
            b.ordered = ord;
            mark();
            yxcHistCommit(st);
            rerender();
          });
          ordBar.append(ob);
        }
        s1.append(ordBar);
      }
      const mv = (d) => {
        const j = st.sel + d;
        if (j < 0 || j >= doc.blocks.length) return;
        yxcHistCommit(st);
        [doc.blocks[st.sel], doc.blocks[j]] = [doc.blocks[j], doc.blocks[st.sel]];
        st.sel = j;
        mark();
        yxcHistCommit(st);
        rerender();
      };
      const del = button("删除", () => {
        yxcHistCommit(st);
        doc.blocks.splice(st.sel, 1);
        st.sel = null;
        mark();
        yxcHistCommit(st);
        rerender();
      });
      del.classList.add("yxv-danger");
      const ops = el("div", null, { class: "yxv-btnrow" });
      if (b.type === "image") {
        ops.append(
          button("更换图片", () =>
            yxcPickImage(st, (imgId) => {
              yxcHistCommit(st);
              b.image_id = imgId;
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          ),
        );
      }
      ops.append(button("上移", () => mv(-1)), button("下移", () => mv(1)), del);
      s1.append(ops);
    }
    s1.append(
      el(
        "p",
        normT === "xhs"
          ? "在中间自由增删 P1–P9 图卡并点击卡面文字直接修改，下方独立编辑种草配文与话题。"
          : "点击画布中任意标题、段落、列表或表格即可直接编辑，顶部“插入”会加在选中块下方。",
        { class: "v-muted" },
      ),
    );
  }
  left.append(s1);

  // 4. 封面主图与本单联系信息（全部 4 大渠道全面开放）
  const A = yxcArticleView(st);
  const s2 = yxcSection(left, "封面主图与本单联系信息");
  const row = (label, input) => {
    const r = el("label", null, { class: "yxv-field" });
    r.append(el("small", label, { class: "v-muted" }), input);
    s2.append(r);
  };
  const txt = (val, ph, set, maxLen = 20) => {
    const i = el("input", null, { type: "text", value: val || "", placeholder: ph, maxlength: String(maxLen) });
    i.disabled = ro;
    i.addEventListener("input", () => {
      const clean = yxcSliceCp(i.value.replace(/[<>]/g, ""), maxLen);
      if (i.value !== clean) i.value = clean;
      set(clean);
      mark();
      if (syncCanvasOnly) syncCanvasOnly();
      else yxcRefreshMeta(st);
    });
    return i;
  };

  row("栏目 / 眉题", txt(doc.article?.column, A.columnDefault, (v) => (yxcArt(st).column = yxcSliceCp(v, 20)), 20));

  const hr = el("div", null, { class: "yxv-kv" });
  hr.append(el("small", normT === "moments" ? "九宫格实拍配图" : "主视觉图 / 封面图", { class: "v-muted" }));
  const hb = el("div", null, { class: "yxv-btnrow" });
  if (!ro) {
    if (normT === "moments") {
      const mCards = yxcMomentsEnsureCards(st);
      const hasEmptySlot = mCards.some((c) => c.tpl === "photo_caption" && !c.image_id);
      const addMPhoto = button("＋ 添加实拍图", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          const wasBlankOrEmpty = Boolean(st.isBlank) || yxcIsMomentsAllCardsEmpty(yxcArt(st).moments_cards);
          st.isBlank = false;
          const curCards = Array.isArray(yxcArt(st).moments_cards) ? yxcArt(st).moments_cards : yxcMomentsEnsureCards(st);
          yxcArt(st).moments_cards = curCards;
          const curActive = curCards[st.mCardIdx || 0];
          if (curActive && (curActive.tpl === "photo_caption" || curActive.tpl === "cover") && !curActive.image_id) {
            curActive.image_id = imgId;
          } else {
            const emptyIdx = curCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
            if (emptyIdx >= 0) {
              curCards[emptyIdx].image_id = imgId;
              st.mCardIdx = emptyIdx;
            } else if (curCards.length < 9) {
              const nextCard = wasBlankOrEmpty ? yxcMomentsEmptyCard("photo_caption") : yxcMomentsDefaultCard("photo_caption", doc, A);
              nextCard.image_id = imgId;
              const qrAt = curCards.findIndex((c) => c.tpl === "qr_end");
              const insAt = qrAt >= 0 ? qrAt : curCards.length;
              curCards.splice(insAt, 0, nextCard);
              st.mCardIdx = insAt;
            }
          }
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      addMPhoto.disabled = mCards.length >= 9 && !hasEmptySlot;
      hb.append(addMPhoto);
    } else {
      hb.append(
        button(A.headerId ? "更换主图" : "选择/上传主图", () =>
          yxcPickImage(st, (imgId) => {
            yxcHistCommit(st);
            yxcArt(st).header_image_id = imgId;
            mark();
            yxcHistCommit(st);
            rerender();
          }),
        ),
      );
      if (A.headerId) {
        hb.append(
          button("移除", () => {
            yxcHistCommit(st);
            yxcArt(st).header_image_id = null;
            mark();
            yxcHistCommit(st);
            rerender();
          }),
        );
      }
    }
  }
  hr.append(hb);
  s2.append(hr);

  // 海报 / 邀请函 / 小红书图卡配图高度、铺满/完整全图与焦点调节面板
  if (!ro && normT === "poster" && A.headerId) {
    const pScope = doc.type === "event_invite" ? "event_invite" : "poster";
    const ctrl = yxcBuildPhotoCtrl(st, { scope: pScope, si: 0, imgId: A.headerId, domKey: pScope }, ro, rerender, syncCanvasOnly);
    if (ctrl) s2.append(ctrl);
  } else if (!ro && normT === "xhs") {
    const xm = yxcXhsParse(doc);
    const xhsPhotoTargets = [];
    if (A.headerId) xhsPhotoTargets.push({ label: "P1 封面主图", scope: "xhs_cover", si: -1, imgId: A.headerId, domKey: "xhs_cover" });
    xm.slides.forEach((sl, idx) => {
      if (sl.imageId) xhsPhotoTargets.push({ label: "P" + (idx + 2) + " " + (sl.title ? yxcSliceCp(sl.title, 10) : "内页配图"), scope: "xhs_slide", si: idx, imgId: sl.imageId, domKey: "xhs_slide_" + idx });
    });
    if (xhsPhotoTargets.length) {
      const matchedTarget = xhsPhotoTargets.find((t) => t.si === st.xhsSlideIdx) || xhsPhotoTargets[0];
      const ctrl = yxcBuildPhotoCtrl(st, matchedTarget, ro, rerender, syncCanvasOnly, xhsPhotoTargets);
      if (ctrl) s2.append(ctrl);
    }
  }

  row("署名 / 主办方", txt(doc.article?.author, A.orgName || "机构名称", (v) => (yxcArt(st).author = yxcSliceCp(v, 20)), 20));

  const date = el("input", null, { type: "date", value: doc.article?.publish_date || "" });
  date.disabled = ro;
  date.addEventListener("change", () => {
    yxcArt(st).publish_date = date.value || null;
    mark();
    if (syncCanvasOnly) syncCanvasOnly();
    else yxcRefreshMeta(st);
  });
  row("日期（留空默认保存日期）", date);

  row("活动时段", txt(doc.article?.event_time, "如：周六 14:30–16:30", (v) => (yxcArt(st).event_time = v), 100));
  row("本单顾问称呼", txt(doc.article?.contact_name, me?.user?.name || "默认不显示或用经办人", (v) => (yxcArt(st).contact_name = v), 60));
  row("本单联系电话 / 微信", txt(doc.article?.contact_phone, st.profile?.contact_phone || "默认引用机构电话", (v) => (yxcArt(st).contact_phone = v), 60));
  row("本单校区 / 场馆地址", txt(doc.article?.address, st.profile?.address || "默认引用机构地址", (v) => (yxcArt(st).address = v), 200));

  // 机构品牌 Logo 与二维码自动带入预览卡
  const brandAssetCard = el("div", null, { class: "yxc-brand-asset-card" });
  const logoAssetRow = el("div", null, { class: "yxc-brand-asset-row is-logo" });
  const logoThumb = el("div", null, { class: "yxc-brand-asset-thumb" });
  const logoMono = el("span", A.logoMark, { class: "yxc-logo-monogram" });
  if (A.logoSrc) {
    logoMono.hidden = true;
    const lgIm = el("img", null, { src: A.logoSrc, alt: A.orgName, class: "yxc-brand-logo-img" });
    lgIm.style.setProperty("width", "100%");
    lgIm.style.setProperty("height", "100%");
    lgIm.style.setProperty("object-fit", "contain");
    lgIm.addEventListener("error", () => {
      lgIm.remove();
      logoMono.hidden = false;
    });
    logoThumb.append(lgIm, logoMono);
  } else {
    logoThumb.append(logoMono);
  }
  const logoMeta = el("div", null, { class: "yxc-brand-asset-meta" });
  logoMeta.append(el("strong", A.orgName), el("small", "全渠道自动展示机构 Logo", { class: "v-muted" }));
  logoAssetRow.append(logoThumb, logoMeta);

  const qrAssetRow = el("div", null, { class: "yxc-brand-asset-row is-qr" });
  const qrThumb = el("div", null, { class: "yxc-brand-qr-thumb" + (A.hasQr ? "" : " is-empty") });
  if (A.hasQr) {
    const qIm = el("img", null, { src: A.qrSrc, alt: "咨询二维码" });
    qIm.style.setProperty("width", "48px");
    qIm.style.setProperty("height", "48px");
    qIm.style.setProperty("object-fit", "contain");
    qrThumb.append(qIm);
  } else {
    qrThumb.append(el("span", "待传码"));
  }
  const qrMeta = el("div", null, { class: "yxc-brand-asset-meta" });
  const qrBadgeText = A.hasQr ? (A.isCustomQr ? "当前：本单专属二维码" : "已自动填入机构默认二维码") : "机构尚未上传默认码，点击上传本单二维码";
  const qrBadgeTone = A.hasQr ? (A.isCustomQr ? "is-custom" : "is-auto") : "is-missing";
  qrMeta.append(el("span", qrBadgeText, { class: "yxc-qr-status-badge " + qrBadgeTone }));
  if (!ro) {
    const qrBtns = el("div", null, { class: "yxv-btnrow" });
    qrBtns.append(
      button(A.hasQr ? "更换本单二维码" : "上传本单二维码", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = imgId;
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      ),
    );
    if (A.isCustomQr) {
      qrBtns.append(
        button("恢复机构默认码", () => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = null;
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
    }
    qrMeta.append(qrBtns);
  }
  qrAssetRow.append(qrThumb, qrMeta);
  brandAssetCard.append(logoAssetRow, qrAssetRow);
  s2.append(brandAssetCard);

  // 5. 底栏与品牌展示
  const s3 = yxcSection(left, "底栏与品牌展示");
  for (const [k, t, src] of [
    ["logo", "展示机构品牌 Logo", A.logoSrc ? "机构高清 Logo" : "品牌简称徽章"],
    ["qr", "显示二维码", A.isCustomQr ? "本单专属二维码" : A.hasQr ? "已自动带入机构二维码" : "待上传二维码"],
    ["address", "显示地址与电话", doc.article?.address || doc.article?.contact_phone ? "本单专属" : "默认机构档案"],
  ]) {
    const r = el("label", null, { class: "yxv-kv yxv-toggle" });
    const c = el("input", null, { type: "checkbox" });
    c.checked = A.footer[k] !== false;
    c.disabled = ro;
    c.addEventListener("change", () => {
      yxcHistCommit(st);
      const a = yxcArt(st);
      a.footer = { qr: true, address: true, logo: true, ...(a.footer || {}), [k]: c.checked };
      mark();
      yxcHistCommit(st);
      rerender();
    });
    const tx = el("span");
    tx.append(c, " " + t);
    r.append(tx, el("small", src, { class: "v-muted" }));
    s3.append(r);
  }
  const miss = [];
  if (A.footer.qr !== false && !A.hasQr) miss.push("尚未配置二维码（可点上方按钮直接上传）");
  if (A.footer.address !== false && !A.address && !A.contactPhone) miss.push("尚未填写本单或机构地址电话");
  s3.append(el("p", miss.length ? miss.join("；") + "。" : "画布与导出高清图均会自动同步机构品牌 Logo、二维码与联系信息。", { class: miss.length ? "yxv-note-warn" : "v-muted" }));

  // 6. 可选招生线索跟进联动（仅导出/复制时一键记入跟进，不写入正文与服务端文档）
  if (typeof enabled === "function" && enabled("leads") && enabled("followup", "create")) {
    const sLead = yxcSection(left, "招生线索跟进联动");
    const leadField = el("label", null, { class: "yxv-field" });
    leadField.append(el("small", "关联发给哪位线索（仅导出/复制时记一笔跟进，不写入正文）", { class: "v-muted" }));
    const leadSel = el("select", null, { "aria-label": "关联发给哪位线索" });
    leadSel.append(el("option", "不关联线索", { value: "" }));
    const stageLabels = globalThis.me?.labels?.lead_stages || { new: "新咨询", contacted: "跟进中", trial: "已试听", enrolled: "已转正" };
    for (const ld of (st.leads || []).filter((x) => x && x.stage !== "lost")) {
      const stg = stageLabels[ld.stage] || ld.stage || "";
      leadSel.append(el("option", ld.name + (stg ? " · " + stg : ""), { value: ld.id }));
    }
    leadSel.value = st.targetLeadId || "";
    leadSel.addEventListener("change", () => {
      st.targetLeadId = leadSel.value;
    });
    leadField.append(leadSel);
    sLead.append(leadField);
  }
}

const shellRef = () => document.querySelector(".yxv-editor") || document.body;

function yxcGalleryUrl(id) {
  return id ? base + "api/gallery/" + encodeURIComponent(id) + "/file" : "";
}

function yxcResolveAssetUrl(rawUrl) {
  const u = String(rawUrl || "").trim();
  if (!u) return "";
  if (/^(data:image\/|blob:|https?:\/\/|\/)/i.test(u)) return u;
  return base + u.replace(/^\/+/, "");
}

function yxcArticleView(st) {
  const doc = st.doc || {},
    a = doc.article;
  const scene = (st.scenes || []).find((x) => x.id === doc.scene);
  const legacyHead = a == null && doc.type === "article" && doc.blocks?.[0]?.type === "image" ? doc.blocks[0] : null;
  const sceneLabel = scene ? String(scene.name || "").trim() : yxcTypeName(doc.type);
  const columnDefault = yxcSliceCp((doc.type === "event_invite" ? "诚挚邀约 · " : "招生 · ") + sceneLabel, 20);

  let qrSrc = "";
  let isCustomQr = false;
  let qrSourceLabel = "尚未配置二维码";
  if (a?.qr_image_id) {
    qrSrc = yxcGalleryUrl(a.qr_image_id);
    isCustomQr = true;
    qrSourceLabel = "本单专属二维码";
  } else if (st.brandInfo?.qr_url) {
    qrSrc = yxcResolveAssetUrl(st.brandInfo.qr_url);
    isCustomQr = false;
    qrSourceLabel = "已自动带入机构二维码";
  } else if (st.brandInfo?.qr_image_id) {
    qrSrc = yxcGalleryUrl(st.brandInfo.qr_image_id);
    isCustomQr = false;
    qrSourceLabel = "已自动带入机构二维码";
  } else if (st.extraBrand?.qrUrl || globalThis.brand?.consultant_qr) {
    qrSrc = yxcResolveAssetUrl(st.extraBrand?.qrUrl || globalThis.brand?.consultant_qr);
    isCustomQr = false;
    qrSourceLabel = "已自动带入机构二维码";
  }

  const logoSrc = yxcResolveAssetUrl(st.brandInfo?.logo || globalThis.brand?.logo || st.extraBrand?.logoUrl || "");
  const orgName = yxcSliceCp(a?.author || st.brandInfo?.name || globalThis.brand?.display_name || st.extraBrand?.name || "艺术教育中心", 20);
  const logoMark = Array.from(orgName.replace(/\s+/g, "")).slice(0, 2).join("") || "艺星";

  return {
    legacyHead,
    headerId: a == null ? legacyHead?.image_id || null : a.header_image_id || null,
    columnDefault,
    column: yxcSliceCp(a?.column || columnDefault, 20),
    orgName,
    author: orgName,
    logoSrc,
    hasLogo: Boolean(logoSrc),
    logoMark,
    date: String(a?.publish_date || doc.updated_at || new Date().toISOString()).slice(0, 10).replaceAll("-", "."),
    eventTime: String(a?.event_time || "").trim(),
    contactName: String(a?.contact_name || "").trim(),
    contactPhone: String(a?.contact_phone || st.profile?.contact_phone || st.profile?.phone || "").trim(),
    address: String(a?.address || st.profile?.address || "").trim(),
    classHours: String(st.profile?.class_hours || "").trim(),
    qrOverrideId: a?.qr_image_id || null,
    qrId: a?.qr_image_id || st.brandInfo?.qr_image_id || null,
    qrSrc,
    hasQr: Boolean(qrSrc),
    isCustomQr,
    qrSourceLabel,
    theme: yxcActivePackId(doc),
    footer: { qr: a?.footer?.qr !== false, address: a?.footer?.address !== false, logo: a?.footer?.logo !== false },
  };
}

function yxcBrandLockupDom(AV, variantOrOpts = "bar") {
  const opts = typeof variantOrOpts === "string" ? { variant: variantOrOpts } : variantOrOpts || {};
  const variant = opts.variant || "bar";
  if (AV.footer?.logo === false && !opts.force) return null;
  const wrap = el("div", null, {
    class: "yxc-brand-lockup is-" + variant + (opts.inverse ? " is-inverse" : ""),
  });
  const badge = el("span", null, { class: "yxc-brand-badge" });
  const mono = el("span", AV.logoMark || "艺星", { class: "yxc-brand-monogram" });
  if (AV.logoSrc) {
    mono.hidden = true;
    const im = el("img", null, { src: AV.logoSrc, alt: AV.orgName || "机构 Logo", class: "yxc-brand-logo-img" });
    im.style.setProperty("width", "100%");
    im.style.setProperty("height", "100%");
    im.style.setProperty("max-height", "none");
    im.style.setProperty("object-fit", "contain");
    im.style.setProperty("display", "block");
    im.addEventListener("error", () => {
      im.remove();
      mono.hidden = false;
    });
    badge.append(im, mono);
  } else {
    badge.append(mono);
  }
  wrap.append(badge);
  if (!opts.badgeOnly) {
    const textWrap = el("span", null, { class: "yxc-brand-text" });
    if (opts.editableAuthor) {
      const { st, ro, mark } = opts.editableAuthor;
      const orgNode = yxcPlainEditable(
        "span",
        AV.orgName,
        "机构名称",
        (v) => {
          yxcArt(st).author = yxcSliceCp(v, 20);
          mark();
        },
        ro,
        "yxc-brand-orgname yxc-poster-brand",
        20,
      );
      textWrap.append(orgNode);
    } else {
      textWrap.append(el("span", AV.orgName, { class: "yxc-brand-orgname" }));
    }
    if (opts.subText) {
      textWrap.append(el("small", opts.subText, { class: "yxc-brand-sub" }));
    }
    wrap.append(textWrap);
  }
  return wrap;
}

function yxcArt(st) {
  const doc = st.doc;
  if (doc.article == null) {
    const legacy = doc.type === "article" && doc.blocks[0]?.type === "image" ? doc.blocks[0] : null;
    doc.article = {
      column: "",
      header_image_id: legacy?.image_id || null,
      author: "",
      publish_date: null,
      event_time: "",
      contact_name: "",
      contact_phone: "",
      address: "",
      qr_image_id: null,
      theme: yxcActivePackId(doc),
      footer: { qr: true, address: true, logo: true },
    };
    if (legacy) {
      doc.blocks.shift();
      if (st.sel != null) st.sel = st.sel > 0 ? st.sel - 1 : null;
    }
  } else {
    doc.article.footer = { qr: true, address: true, logo: true, ...(doc.article.footer || {}) };
  }
  return doc.article;
}

function yxcRefreshMeta(st) {
  const A = yxcArticleView(st);
  const m = shellRef().querySelector(".yxv-art-meta");
  if (m) m.textContent = A.author + " · " + A.date + (A.eventTime ? " · " + A.eventTime : "");
  for (const org of shellRef().querySelectorAll(".yxc-brand-orgname")) {
    if (document.activeElement !== org) org.textContent = A.orgName;
  }
  const e = shellRef().querySelector(".yxc-mast-col, .yxc-poster-pill");
  if (e && document.activeElement !== e) e.textContent = A.column;
}

function yxcStyles(sec, st, ro, mark, rerender) {
  const doc = st.doc;
  const grid = el("div", null, { class: "yxv-styles" });
  const list = yxcMergedStyles(st.styles);
  const activeId = yxcActivePackId(doc);
  for (const s of list) {
    const on = activeId === s.id;
    const b = el("button", null, { type: "button", class: "yxv-style" + (on ? " is-on" : ""), "aria-pressed": String(on), title: s.desc || s.name });
    const sw = el("span", null, { class: "yxv-style-sw" });
    for (const col of [s.paper, s.primary, s.accent]) {
      const i = el("i");
      i.style.setProperty("background", col || "#ddd");
      sw.append(i);
    }
    const tx = el("span", null, { class: "yxv-style-meta" });
    tx.append(el("strong", s.name), ...(s.desc ? [el("small", s.desc, { class: "v-muted" })] : []));
    b.append(sw, tx);
    b.disabled = ro;
    b.addEventListener("click", () => {
      if (on) return;
      yxcHistCommit(st);
      doc.style = { pack_id: s.id, pack_version: s.version || "1.0.0" };
      yxcArt(st).theme = s.id;
      mark();
      yxcHistCommit(st);
      rerender();
    });
    grid.append(b);
  }
  sec.append(grid);
}

function yxcExtractPoints(blocks, limit = 4) {
  const out = [];
  for (const b of blocks || []) {
    if (b.type === "list") {
      for (const it of b.items || []) {
        const clean = yxInlinePlain(it).trim();
        if (clean) out.push(clean);
      }
    } else if (b.type === "heading") {
      if (b.level === 3 && yxInlinePlain(b.text).trim() === "小红书配文") continue;
      const clean = yxInlinePlain(b.text).trim();
      if (clean) out.push(clean);
    } else if (b.type === "table") {
      for (const r of (b.rows || []).slice(1)) {
        const line = r.map((c) => yxInlinePlain(c).trim()).filter(Boolean).join(" · ");
        if (line) out.push(line);
      }
    }
    if (out.length >= limit) return out.slice(0, limit);
  }
  for (const b of blocks || []) {
    if (b.type === "quote" || b.type === "paragraph") {
      for (const ln of yxInlinePlain(b.text).split("\n")) {
        const clean = ln.trim();
        if (clean && !clean.startsWith("#") && !out.includes(clean)) out.push(yxcSliceCp(clean, 38));
        if (out.length >= limit) return out.slice(0, limit);
      }
    }
  }
  return out.length ? out.slice(0, limit) : ["专业导师团队全程陪伴指导", "阶段成长目标清晰可见", "欢迎私信或扫码预约一对一体验"];
}

// ---------- 四大渠道专属交互模型辅助（直改控件 / 朋友圈九宫格 / 小红书多卡 / 海报双版式） ----------
function yxcPlainEditable(tag, val, placeholder, onSet, ro, cls, maxLen = 120, multiline = false) {
  const cur = String(val ?? "");
  const node = el(tag, cur || placeholder, cls ? { class: cls } : undefined);
  if (multiline) node.style.setProperty("white-space", "pre-line");
  if (ro) return node;
  node.setAttribute("contenteditable", "true");
  node.setAttribute("spellcheck", "false");
  node.dataset.raw = cur;
  node.addEventListener("click", (e) => e.stopPropagation());
  node.addEventListener("drop", (e) => e.preventDefault());
  node.addEventListener("focus", () => {
    if (!String(node.dataset.raw || "") && node.textContent === placeholder) node.textContent = "";
  });
  node.addEventListener("blur", () => {
    if (!String(node.dataset.raw || "").trim()) node.textContent = placeholder;
  });
  node.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing) return;
    if (!multiline) {
      e.preventDefault();
      node.blur();
    } else if (typeof document.execCommand === "function") {
      e.preventDefault();
      document.execCommand("insertLineBreak");
    }
  });
  node.addEventListener("paste", (e) => {
    e.preventDefault();
    const raw = e.clipboardData?.getData("text/plain") || "";
    document.execCommand("insertText", false, multiline ? raw : raw.replace(/\s*\n\s*/g, " "));
  });
  node.addEventListener("input", () => {
    const rawTxt = multiline ? (node.innerText ?? node.textContent ?? "").replace(/\r\n?/g, "\n") : node.textContent || "";
    let next = rawTxt.replace(/[<>]/g, "");
    if (!multiline) next = next.replace(/\s*\n\s*/g, " ");
    if (maxLen) next = yxcSliceCp(next, maxLen);
    node.dataset.raw = next;
    onSet(next);
  });
  return node;
}

function yxcEditableTitle(st, ro, mark, placeholder, extraCls) {
  const doc = st.doc;
  const cls = "yxv-art-title" + (extraCls ? " " + extraCls : "");
  return yxcPlainEditable(
    "h1",
    doc.title || "",
    placeholder,
    (v) => {
      doc.title = v;
      const topInp = shellRef().querySelector(".yxv-title-input");
      if (topInp && topInp.value !== v) topInp.value = v;
      mark();
    },
    ro,
    cls,
    80,
    false,
  );
}

function yxcSwitchPosterLayout(st, targetMode, mark, rerender) {
  const doc = st.doc;
  const nextType = targetMode === "invite" ? "event_invite" : "poster";
  if (doc.type === nextType) return;
  if (st.ai?.job) {
    st.ai.job.controller?.abort();
    st.ai.job = null;
  }
  yxcHistCommit(st);
  const prevDefault = YXC_DEFAULT_PACK[doc.type] || "stp_content_salon";
  const curTheme = doc.article?.theme || doc.style?.pack_id;
  doc.type = nextType;
  if (!curTheme || curTheme === prevDefault) {
    const avail = yxcMergedStyles(st.styles);
    const wanted = YXC_DEFAULT_PACK[nextType] || "stp_content_salon";
    const chosen = avail.find((p) => p.id === wanted) || avail[0];
    const nextPack = chosen ? chosen.id : wanted;
    doc.style = { pack_id: nextPack, pack_version: chosen?.version || doc.style?.pack_version || "1.0.0" };
    yxcArt(st).theme = nextPack;
  }
  if (st.outline && st.outlineChannel && st.outlineChannel !== nextType) {
    st.outline = null;
    st.outlineChannel = null;
    st.titleSuggestion = "";
    st.aiStep = 1;
    st.outlineNotice = "已切换版式，请按新槽位重新生成大纲结构";
  }
  yxcNormalizeForChannel(doc, st);
  st.sel = null;
  st.slotAnchors = {};
  st.len = yxcGetLen(st);
  mark();
  yxcHistCommit(st);
  rerender();
}

function yxcMakePosterModeBar(st, ro, mark, rerender, compact = false) {
  const isInvite = yxcPosterLayout(st.doc) === "invite";
  const wrap = el("div", null, { class: "yxc-poster-mode" + (compact ? " is-compact" : ""), role: "group", "aria-label": "海报版式切换" });
  for (const [mode, label] of [
    ["poster", compact ? "主视觉海报" : "主视觉海报（招生 / 喜报）"],
    ["invite", compact ? "礼仪邀请函" : "礼仪邀请函（演出 / 开放日）"],
  ]) {
    const on = (mode === "invite") === isInvite;
    const b = el("button", label, {
      type: "button",
      class: "yxc-poster-mode-btn" + (on ? " is-on" : ""),
      "aria-pressed": String(on),
    });
    b.disabled = ro;
    b.addEventListener("click", () => yxcSwitchPosterLayout(st, mode, mark, rerender));
    wrap.append(b);
  }
  return wrap;
}

function yxcSplitCardText(raw) {
  const s = yxInlinePlain(raw || "").trim();
  const m = s.match(/^([^｜|：:\n]{1,14})[｜|：:]\s*([\s\S]*)$/);
  if (m) return { tag: m[1].trim() || "核心亮点", body: m[2].trim() || "点击修改方图亮点文案" };
  return { tag: "亮点聚焦", body: s || "点击修改方图亮点文案" };
}

function yxcMomentsFoldStat(raw) {
  const clean = String(raw || "").replace(/\r/g, "");
  const trimmed = clean.trim();
  const lines = trimmed ? clean.split("\n").length : 0;
  const chars = clean.replace(/\s/g, "").length;
  const warn = lines > 6 || chars > 110;
  return {
    lines,
    chars,
    warn,
    cls: "yxc-moments-stat " + (warn ? "is-warn" : "is-ok"),
    text: warn
      ? "提示：超 6 行微信会折叠为“全文”（" + lines + " 行 · " + chars + " 字）"
      : "✓ 展开不折叠（" + lines + " 行 · " + chars + " 字）",
  };
}

function yxcMomentsNormalize(doc, st) {
  if (!doc || yxcNormType(doc.type) !== "moments") return { copyIdx: 0, gridIdxs: [] };
  doc.blocks ||= [];
  const explicitEmptyCards = Array.isArray(doc.article?.moments_cards) && doc.article.moments_cards.length === 0;
  if ((st?.isBlank || explicitEmptyCards) && !doc.blocks.length && !doc.article?.header_image_id) {
    return { copyIdx: -1, gridIdxs: [] };
  }
  const maxGrid = Array.isArray(doc.article?.moments_cards) && doc.article.moments_cards.length ? 9 : doc.article?.footer?.qr === false ? 9 : 8;
  const alreadyNorm =
    !doc.article?.header_image_id &&
    doc.blocks.length >= 1 &&
    doc.blocks[0]?.type === "paragraph" &&
    doc.blocks.length - 1 <= maxGrid &&
    doc.blocks.slice(1).every((b) => (b.type === "image" && b.image_id) || (b.type === "list" && b.ordered === false && Array.isArray(b.items) && b.items.length === 1));
  if (alreadyNorm) {
    doc.blocks[0].text = yxcSafeInline(doc.blocks[0].text ?? "", 20000);
    for (let i = 1; i < doc.blocks.length; i++) {
      const b = doc.blocks[i];
      if (b.type === "image") {
        b.caption = yxcSafeInline(b.caption ?? "", 1000);
      } else if (b.type === "list") {
        const cleaned = yxcSafeInline(b.items?.[0] ?? "", 3000);
        b.items = [yxInlinePlain(cleaned).trim() ? cleaned : "亮点聚焦"];
      }
    }
    return {
      copyIdx: 0,
      gridIdxs: doc.blocks.slice(1).map((_, idx) => idx + 1),
    };
  }
  const copyLines = [];
  const gridBlocks = [];
  if (doc.article?.header_image_id) {
    gridBlocks.push({ type: "image", image_id: doc.article.header_image_id, caption: "" });
    doc.article.header_image_id = null;
  }
  for (const b of doc.blocks) {
    if (!b) continue;
    if (b.type === "image" && b.image_id) {
      gridBlocks.push({ type: "image", image_id: b.image_id, caption: yxcSafeInline(b.caption || "", 1000) });
    } else if (b.type === "list") {
      for (const it of b.items || []) {
        const clean = yxcSafeInline(String(it ?? "").trim(), 3000);
        if (yxInlinePlain(clean).trim()) gridBlocks.push({ type: "list", ordered: false, items: [clean] });
      }
    } else if (b.type === "table") {
      for (const r of (b.rows || []).slice(1)) {
        const ln = r
          .map((c) => yxInlinePlain(c).replace(/[<>]/g, "").trim())
          .filter(Boolean)
          .join("｜");
        const cleanLn = yxcSafeInline(ln, 3000);
        if (yxInlinePlain(cleanLn).trim()) gridBlocks.push({ type: "list", ordered: false, items: [cleanLn] });
      }
    } else if (b.type === "heading") {
      const clean = yxInlinePlain(b.text).replace(/[<>]/g, "").trim();
      if (clean === "小红书配文" || /^0\d\s+核心(干货|要点)/.test(clean)) continue;
      if (clean) copyLines.push(clean);
    } else if (b.type === "paragraph" || b.type === "quote") {
      const clean = yxInlinePlain(b.text || "").replace(/[<>]/g, "").trim();
      if (clean) copyLines.push(clean);
    }
  }
  const capped = gridBlocks.slice(0, maxGrid);
  const mergedCopy = yxcSafeInline(copyLines.join("\n"), 20000);
  doc.blocks = [{ type: "paragraph", text: mergedCopy }, ...capped];
  return {
    copyIdx: 0,
    gridIdxs: capped.map((_, idx) => idx + 1),
  };
}

const YXC_MOMENTS_TPL_IDS = new Set(YXC_MOMENTS_TPLS.map((x) => x.id));

function yxcCleanMomentsCard(raw, fallbackTpl = "cover", trimStrings = false) {
  const tpl = YXC_MOMENTS_TPL_IDS.has(raw?.tpl) ? raw.tpl : YXC_MOMENTS_TPL_IDS.has(fallbackTpl) ? fallbackTpl : "cover";
  const cleanLine = (v, max) => {
    const s = yxcPlainClamp(String(v ?? "").replace(/\s*\n\s*/g, " "), max);
    return trimStrings ? s.trim() : s;
  };
  const cleanMulti = (v, max) => {
    const s = yxcPlainClamp(String(v ?? ""), max);
    return trimStrings ? s.trim() : s;
  };
  const rawItems = Array.isArray(raw?.items) ? raw.items.slice(0, 4) : [];
  const items = rawItems.map((it) => cleanLine(it, 80));
  const finalItems = trimStrings ? items.filter(Boolean) : items;
  const imgRaw = typeof raw?.image_id === "string" ? raw.image_id.trim() : "";
  const panNum = Number(raw?.pan_y);
  return {
    tpl,
    kicker: cleanLine(raw?.kicker, 30),
    title: cleanLine(raw?.title, 80),
    body: cleanMulti(raw?.body, 300),
    badge: cleanLine(raw?.badge, 30),
    items: finalItems,
    image_id: imgRaw ? yxcSliceCp(imgRaw.replace(/[<>]/g, ""), 100) : null,
    pan_y: Number.isFinite(panNum) ? Math.max(0, Math.min(100, Math.round(panNum))) : 50,
    fit: raw?.fit === "contain" ? "contain" : "cover",
  };
}

function yxcMomentsEmptyCard(tpl = "cover") {
  return yxcCleanMomentsCard(
    {
      tpl,
      kicker: "",
      title: "",
      body: "",
      badge: "",
      items: [],
      image_id: null,
      pan_y: 50,
      fit: "cover",
    },
    tpl,
  );
}

function yxcMomentsDefaultCard(tpl, doc, AV) {
  const col = yxcPlainClamp(AV?.column || "课堂高光瞬间", 30);
  const docTitle = yxcPlainClamp(doc?.title || "唤醒热爱 · 见证每一次成长蜕变", 80);
  const contactLine = [
    AV?.contactName ? "顾问：" + AV.contactName : "",
    AV?.contactPhone ? "电话/微信：" + AV.contactPhone : "",
    AV?.address ? "校区：" + AV.address : "",
  ]
    .filter(Boolean)
    .join("\n");
  if (tpl === "photo_caption") {
    return yxcCleanMomentsCard({
      tpl: "photo_caption",
      kicker: "课堂实景纪实",
      title: "专注投入的课堂瞬间",
      body: "在耐心示范与温暖鼓励中，保护孩子的好奇心与表达欲",
      badge: "实拍记录",
    });
  }
  if (tpl === "checklist") {
    return yxcCleanMomentsCard({
      tpl: "checklist",
      kicker: "核心亮点速览",
      title: "为什么家长放心选择我们",
      body: "",
      badge: "体系化美育",
      items: ["一对一艺术潜能测评与学情规划", "全职导师精品小班精细化指导", "每次课后透明反馈与阶段沙龙展演"],
    });
  }
  if (tpl === "quote") {
    return yxcCleanMomentsCard({
      tpl: "quote",
      kicker: "家长口碑与初心",
      title: "孩子现在每周主动盼着来上课，登台表现也越来越大方自信！",
      body: "把扎实基本功融入审美启发，让每一次进步都被看见",
      badge: "—— 学员家长真实反馈",
    });
  }
  if (tpl === "metric") {
    return yxcCleanMomentsCard({
      tpl: "metric",
      kicker: "本期席位与教学保障",
      title: "精品小班与一对一体验预约开放",
      body: "按年龄与基础分层匹配导师，保障每节课高频互动指导",
      badge: "限 12 席",
    });
  }
  if (tpl === "qr_end") {
    return yxcCleanMomentsCard({
      tpl: "qr_end",
      kicker: "课程咨询与体验预约",
      title: "扫码联系顾问 · 预留一对一体验名额",
      body: contactLine || "私信留「年龄+意向方向」或长按识别二维码获取本季课表",
      badge: "长按识别二维码预约",
    });
  }
  return yxcCleanMomentsCard({
    tpl: "cover",
    kicker: col,
    title: docTitle,
    body: "以清晰可见的阶段成长体系，陪伴孩子从兴趣启蒙走向从容登台",
    badge: yxcPlainClamp(AV?.eventTime || "体验预约开放中", 30),
  });
}

function yxcMomentsGetCaption(doc) {
  if (!doc?.blocks?.length) return "";
  const b = doc.blocks.find((x) => x.type === "paragraph" || x.type === "quote");
  return b ? yxcPlainClamp(yxInlinePlain(b.text || ""), 20000) : "";
}

function yxcMomentsSync(st, nextCaption) {
  const doc = st.doc;
  if (!doc) return;
  const art = yxcArt(st);
  const cards = (Array.isArray(art.moments_cards) ? art.moments_cards : []).slice(0, 9).map((c) => yxcCleanMomentsCard(c, c?.tpl || "cover"));
  art.moments_cards = cards;
  const curCap = nextCaption !== undefined ? String(nextCaption) : yxcMomentsGetCaption(doc);
  const safeCap = yxcSafeInline(curCap, 20000);
  if (!cards.length) {
    if (yxInlinePlain(safeCap).trim()) {
      doc.blocks = [{ type: "paragraph", text: safeCap }];
    } else {
      doc.blocks = [];
    }
    return;
  }
  const gridBlocks = cards.map((c) => {
    if (c.image_id) {
      const cap = [c.title, c.body].map((s) => String(s || "").trim()).filter(Boolean).join("｜");
      return { type: "image", image_id: c.image_id, caption: yxcSafeInline(cap, 1000) };
    }
    if (c.tpl === "checklist") {
      const summary = [c.title || "核心亮点", ...(c.items || []).filter(Boolean)].join("｜");
      return { type: "list", ordered: false, items: [yxcSafeInline(summary || "核心亮点", 3000)] };
    }
    const summary = [c.badge || c.kicker || "亮点聚焦", c.title, c.body].map((s) => String(s || "").trim()).filter(Boolean).join("｜");
    return { type: "list", ordered: false, items: [yxcSafeInline(summary || "亮点聚焦", 3000)] };
  });
  doc.blocks = [{ type: "paragraph", text: safeCap }, ...gridBlocks];
}

function yxcMomentsEnsureCards(st) {
  const doc = st.doc;
  if (!doc) return [];
  const AV = yxcArticleView(st);
  const art = yxcArt(st);
  if (Array.isArray(art.moments_cards) && art.moments_cards.length) {
    art.moments_cards = art.moments_cards.slice(0, 9).map((c) => yxcCleanMomentsCard(c, c?.tpl || "cover"));
    if (!Number.isInteger(st.mCardIdx) || st.mCardIdx < 0 || st.mCardIdx >= art.moments_cards.length) {
      st.mCardIdx = 0;
    }
    return art.moments_cards;
  }

  const noGridBlocks = !doc.blocks?.length || (doc.blocks.length === 1 && doc.blocks[0]?.type === "paragraph");
  if (st.isBlank || (Array.isArray(art.moments_cards) && art.moments_cards.length === 0 && noGridBlocks && !doc.article?.header_image_id)) {
    art.moments_cards = [];
    st.mCardIdx = 0;
    return art.moments_cards;
  }

  yxcMomentsNormalize(doc, st);
  const lifted = [];
  const rest = (doc.blocks || []).slice(1);
  for (let i = 0; i < rest.length && lifted.length < 9; i++) {
    const b = rest[i];
    if (b.type === "image" && b.image_id) {
      const parsed = b.caption ? yxcSplitCardText(b.caption) : { tag: "专注投入的课堂瞬间", body: "真实课堂高光记录，见证每一次成长进步" };
      lifted.push(
        yxcCleanMomentsCard({
          tpl: "photo_caption",
          kicker: "课堂实景纪实",
          title: parsed.tag,
          body: parsed.body,
          badge: "实拍记录",
          image_id: b.image_id,
          pan_y: 50,
          fit: "cover",
        }),
      );
    } else if (b.type === "list") {
      const rawItems = (b.items || []).map((x) => yxInlinePlain(x).replace(/[<>]/g, "").trim()).filter(Boolean);
      if (rawItems.length >= 2) {
        lifted.push(
          yxcCleanMomentsCard({
            tpl: "checklist",
            kicker: "核心亮点速览",
            title: doc.title || "本期核心课程亮点",
            badge: "精选干货",
            items: rawItems.slice(0, 4),
          }),
        );
      } else if (rawItems.length === 1) {
        const raw = rawItems[0];
        const parts = raw.split(/[｜|]/).map((s) => s.trim()).filter(Boolean);
        const parsed = yxcSplitCardText(raw);
        if (!lifted.some((c) => c.tpl === "cover")) {
          lifted.push(
            yxcCleanMomentsCard({
              tpl: "cover",
              kicker: AV.column || parsed.tag,
              title: doc.title || parsed.tag,
              body: parts.length >= 3 ? parts.slice(2).join(" ") : parsed.body,
              badge: AV.eventTime || parsed.tag || "预约开放中",
            }),
          );
        } else if (/[“"「]|家长|妈妈|爸爸|口碑|反馈/.test(raw)) {
          lifted.push(
            yxcCleanMomentsCard({
              tpl: "quote",
              kicker: parsed.tag || "家长口碑",
              title: parsed.body,
              body: "看得见的阶段成长，让每一次坚持都有回响",
              badge: "—— 课堂真实反馈",
            }),
          );
        } else {
          const mNum = raw.match(/(\d+\s*[%％席名岁天期]|一等奖|金奖|特等奖|满分)/);
          if (mNum && !lifted.some((c) => c.tpl === "metric")) {
            lifted.push(
              yxcCleanMomentsCard({
                tpl: "metric",
                kicker: parsed.tag || "本期重点",
                title: parsed.body,
                body: "科学分层指导，保障每节课高质量互动体验",
                badge: mNum[1],
              }),
            );
          } else {
            const existCheck = lifted.find((c) => c.tpl === "checklist" && c.items.length < 4);
            if (existCheck) {
              existCheck.items.push(yxcPlainClamp(raw, 80));
            } else {
              lifted.push(
                yxcCleanMomentsCard({
                  tpl: "checklist",
                  kicker: "核心亮点速览",
                  title: parsed.tag || "课堂特色与陪伴细节",
                  badge: "体系化教学",
                  items: [yxcPlainClamp(parsed.body || raw, 80)],
                }),
              );
            }
          }
        }
      }
    }
  }

  if (!lifted.length) {
    for (const tpl of YXC_MOMENTS_SUITES[0].slots) {
      lifted.push(yxcMomentsDefaultCard(tpl, doc, AV));
    }
  }
  if (AV.footer.qr !== false && !lifted.some((c) => c.tpl === "qr_end") && lifted.length < 9) {
    lifted.push(yxcMomentsDefaultCard("qr_end", doc, AV));
  }

  art.moments_cards = lifted.slice(0, 9);
  st.mCardIdx = Math.max(0, Math.min(art.moments_cards.length - 1, st.mCardIdx || 0));
  yxcMomentsSync(st);
  return art.moments_cards;
}

function yxcMomentsSwitchCardTpl(st, idx, nextTpl) {
  const cards = yxcMomentsEnsureCards(st);
  const cur = cards[idx];
  if (!cur || !YXC_MOMENTS_TPL_IDS.has(nextTpl) || cur.tpl === nextTpl) return;
  const isCardBlank = !cur.kicker && !cur.title && !cur.body && !cur.badge && (!cur.items || !cur.items.length);
  if (isCardBlank) {
    cur.tpl = nextTpl;
    cur.items = [];
    cur.body = "";
    yxcMomentsSync(st);
    return;
  }
  const AV = yxcArticleView(st);
  const def = yxcMomentsDefaultCard(nextTpl, st.doc, AV);
  if (nextTpl === "checklist" && (!cur.items || !cur.items.length)) {
    const splitBody = String(cur.body || "")
      .split(/[\n；;。！？!?]+/)
      .map((s) => yxcPlainClamp(s.trim(), 80))
      .filter((s) => s.length >= 2)
      .slice(0, 4);
    cur.items = splitBody.length >= 2 ? splitBody : [];
    cur.body = "";
  } else if (cur.tpl === "checklist" && nextTpl !== "checklist" && !String(cur.body || "").trim() && cur.items?.length) {
    cur.body = yxcPlainClamp(cur.items.join("；"), 300);
    cur.items = [];
  }
  cur.tpl = nextTpl;
  if (!String(cur.kicker || "").trim() && !isCardBlank) cur.kicker = def.kicker;
  if (!String(cur.title || "").trim() && !isCardBlank) cur.title = def.title;
  yxcMomentsSync(st);
}

function yxcMomentsApplySuite(st, suite, blankSkeleton = false) {
  st.isBlank = false;
  const curCards = yxcMomentsEnsureCards(st);
  const AV = yxcArticleView(st);
  const photos = curCards.filter((c) => c.image_id).map((c) => ({ image_id: c.image_id, pan_y: c.pan_y, fit: c.fit, title: c.title, body: c.body }));
  const usedByTpl = new Map();
  let photoCursor = 0;
  const nextCards = suite.slots.slice(0, 9).map((tpl) => {
    const prevPool = curCards.filter((c) => c.tpl === tpl);
    const usedCnt = usedByTpl.get(tpl) || 0;
    usedByTpl.set(tpl, usedCnt + 1);
    const matched = prevPool[usedCnt];
    const baseCard = matched ? yxClone(matched) : blankSkeleton ? yxcMomentsEmptyCard(tpl) : yxcMomentsDefaultCard(tpl, st.doc, AV);
    if (tpl === "photo_caption" && !baseCard.image_id && photoCursor < photos.length) {
      const ph = photos[photoCursor++];
      baseCard.image_id = ph.image_id;
      baseCard.pan_y = ph.pan_y;
      baseCard.fit = ph.fit;
    } else if (tpl === "photo_caption" && baseCard.image_id) {
      const pIdx = photos.findIndex((p) => p.image_id === baseCard.image_id);
      if (pIdx >= photoCursor) photoCursor = pIdx + 1;
    }
    return yxcCleanMomentsCard(baseCard, tpl);
  });
  if (photoCursor < photos.length) {
    const coverSlot = nextCards.find((c) => c.tpl === "cover" && !c.image_id);
    if (coverSlot) {
      coverSlot.image_id = photos[photoCursor].image_id;
      coverSlot.pan_y = photos[photoCursor].pan_y;
      coverSlot.fit = photos[photoCursor].fit;
    }
  }
  yxcArt(st).moments_cards = nextCards;
  st.mCardIdx = 0;
  yxcMomentsSync(st);
}

function yxcSyncMomentsLeftInputs(card) {
  const root = shellRef().querySelector(".yxc-mleft-inspector");
  if (!root || !card) return;
  for (const field of ["kicker", "title", "body", "badge"]) {
    const inp = root.querySelector('[data-mfield="' + field + '"]');
    if (inp && document.activeElement !== inp) inp.value = card[field] || "";
  }
  const itemsInp = root.querySelector('[data-mfield="items"]');
  if (itemsInp && document.activeElement !== itemsInp) {
    itemsInp.value = (card.items || []).join("\n");
  }
}

// 朋友圈宫格填词统一汇入右侧第 ③ 步“就绪预览 → 显式覆盖”，绝不静默改写画布
async function yxcMomentsAiFill(st, opts = {}) {
  st.aiCollapsed = false;
  st.aiTab = "draft";
  yxcEnsureSlotOutline(st, true);
  st.aiStep = 3;
  st.aiScrollTopZero = true;
  await yxcAiGenerateAllSlots(st, {
    fresh: opts.fresh !== false,
    extraInstruction: opts.instruction || "",
    mark: opts.mark,
    rerender: opts.rerender,
  });
}

function yxcXhsParse(doc) {
  const blocks = doc?.blocks || [];
  if (!blocks.length) {
    return { isCanonical: true, isBlank: true, coverHook: "", slides: [], caption: "" };
  }
  const capIdx = blocks.findIndex((b) => b.type === "heading" && b.level === 3 && yxInlinePlain(b.text).trim() === "小红书配文");
  if (capIdx >= 0) {
    const capBlocks = blocks.slice(capIdx + 1);
    const caption = capBlocks
      .filter((b) => b.type === "paragraph" || b.type === "quote")
      .map((b) => String(b.text ?? ""))
      .join("\n\n");
    let headEnd = capIdx;
    if (headEnd > 0 && blocks[headEnd - 1]?.type === "divider") headEnd--;
    const before = blocks.slice(0, headEnd);
    const segs = [[]];
    for (const b of before) {
      if (b.type === "divider") segs.push([]);
      else segs[segs.length - 1].push(b);
    }
    const coverSeg = segs[0] || [];
    const coverQuote = coverSeg.find((b) => b.type === "quote" || b.type === "paragraph");
    const coverHook = coverQuote ? yxInlinePlain(coverQuote.text || "") : "";
    const slides = segs.slice(1, 9).map((seg) => {
      const h = seg.find((b) => b.type === "heading");
      const im = seg.find((b) => b.type === "image" && b.image_id);
      const lst = seg.find((b) => b.type === "list");
      const para = seg.find((b) => b.type === "paragraph");
      const items = lst ? (lst.items || []).map((x) => String(x ?? "")) : para ? [String(para.text ?? "")] : [];
      return {
        title: h ? yxInlinePlain(h.text || "") : "",
        imageId: im ? im.image_id : null,
        items,
        text: "",
      };
    });
    return { isCanonical: true, coverHook, slides, caption };
  }

  // 兼容旧版 / 跨渠道已有正文文档：自动拆分为不拥挤的多张 3:4 内页卡 + 独立种草配文
  let coverHook = "";
  const rawPoints = [];
  const paraLines = [];
  const tagTokens = [];
  const inlineImages = [];

  for (const b of blocks) {
    if (!b) continue;
    if (b.type === "image" && b.image_id) {
      inlineImages.push(b.image_id);
    } else if (b.type === "quote") {
      const qt = yxInlinePlain(b.text || "").trim();
      if (!coverHook && qt.length <= 64) coverHook = qt;
      else if (qt) paraLines.push(qt);
    } else if (b.type === "list") {
      for (const it of b.items || []) {
        const clean = yxInlinePlain(it).trim();
        if (clean) rawPoints.push(clean);
      }
    } else if (b.type === "table") {
      for (const r of (b.rows || []).slice(1)) {
        const clean = r.map((c) => yxInlinePlain(c).trim()).filter(Boolean).join(" · ");
        if (clean) rawPoints.push(clean);
      }
    } else if (b.type === "heading") {
      const clean = yxInlinePlain(b.text || "").trim();
      if (clean) rawPoints.push(clean);
    } else if (b.type === "paragraph") {
      const txt = yxInlinePlain(b.text || "").trim();
      if (!txt) continue;
      const tags = txt.match(/#[^\s#]{1,24}/g) || [];
      for (const tg of tags) if (!tagTokens.includes(tg)) tagTokens.push(tg);
      const stripped = txt.replace(/#[^\s#]{1,24}/g, "").trim();
      if (stripped) paraLines.push(stripped);
    }
  }

  if (!rawPoints.length && paraLines.length) {
    for (const ln of paraLines.join("\n").split(/\n+/)) {
      const clean = ln.trim();
      if (clean) rawPoints.push(clean);
    }
  }

  const slides = [];
  const perSlide = rawPoints.length === 4 ? 2 : 3;
  for (let i = 0; i < rawPoints.length && slides.length < 8; i += perSlide) {
    const chunk = rawPoints.slice(i, i + perSlide);
    const sIdx = slides.length + 1;
    slides.push({
      title: rawPoints.length > perSlide ? "0" + sIdx + " 核心干货拆解" : "核心亮点速览",
      imageId: inlineImages[slides.length] || null,
      items: chunk,
      text: "",
    });
  }
  while (inlineImages.length > slides.length && slides.length < 8) {
    const imgId = inlineImages[slides.length];
    slides.push({
      title: "课堂实景高光",
      imageId: imgId,
      items: [""],
      text: "",
    });
  }

  const tagStr = tagTokens.join(" ");
  const bodyCaption = paraLines.join("\n\n");
  const caption = [bodyCaption, tagStr].filter(Boolean).join("\n\n").trim();

  return { isCanonical: false, coverHook, slides, caption };
}

function yxcXhsSync(doc, model) {
  const hook = String(model.coverHook ?? "").replace(/[<>]/g, "").trim();
  const slides = (model.slides || []).slice(0, 8);
  const cap = yxcSliceCp(String(model.caption ?? "").replace(/[<>]/g, ""), 2000);
  if (!hook && !slides.length && !cap.trim()) {
    doc.blocks = [];
    return;
  }
  const out = [];
  if (hook) out.push({ type: "quote", text: yxcSliceCp(hook, 120) });
  for (const s of slides) {
    out.push({ type: "divider" });
    const title = String(s.title ?? "").replace(/[<>]/g, "");
    out.push({ type: "heading", level: 2, text: yxcSliceCp(title, 80) });
    if (s.imageId) out.push({ type: "image", image_id: s.imageId, caption: "" });
    const items = Array.isArray(s.items)
      ? s.items.map((x) => yxcSliceCp(String(x ?? "").replace(/[<>]/g, ""), 3000))
      : s.text
        ? [yxcSliceCp(String(s.text).replace(/[<>]/g, ""), 3000)]
        : [];
    out.push({ type: "list", ordered: true, items });
  }
  out.push({ type: "divider" });
  out.push({ type: "heading", level: 3, text: "小红书配文" });
  out.push({ type: "paragraph", text: cap });
  doc.blocks = out;
}

function yxcXhsSlidesFromCaption(caption) {
  const raw = String(caption || "")
    .replace(/#[^\s#]{1,24}/g, "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);
  if (!raw.length) return null;
  const points = [];
  for (const ln of raw) {
    if (ln.length <= 54) points.push(ln);
    else {
      for (const seg of ln.split(/[。！？!?；;]+/)) {
        const clean = seg.trim();
        if (clean.length >= 4) points.push(clean);
      }
    }
  }
  if (!points.length) return null;
  const slides = [];
  const step = points.length === 4 ? 2 : 3;
  for (let i = 0; i < points.length && slides.length < 8; i += step) {
    slides.push({
      title: "0" + (slides.length + 1) + " 重点拆解",
      imageId: null,
      items: points.slice(i, i + step),
      text: "",
    });
  }
  return slides;
}

function yxcRenderMomentsStudio(art, st, AV, ro, mark, rerender) {
  const doc = st.doc;
  const cards = yxcMomentsEnsureCards(st);
  const idx = cards.length ? Math.max(0, Math.min(cards.length - 1, st.mCardIdx || 0)) : 0;
  st.mCardIdx = idx;
  const card = cards[idx] || null;
  const curSuiteSig = cards.map((c) => c.tpl).join(",");

  const insertMomentsCard = (tpl, imgId = null) => {
    if (cards.length >= 9) return;
    yxcHistCommit(st);
    const wasBlank = Boolean(st.isBlank) || yxcIsMomentsAllCardsEmpty(cards);
    st.isBlank = false;
    const nc = wasBlank ? yxcMomentsEmptyCard(tpl) : yxcMomentsDefaultCard(tpl, doc, AV);
    if (imgId) nc.image_id = imgId;
    const curArr = yxcArt(st).moments_cards || (yxcArt(st).moments_cards = []);
    const qrAt = tpl !== "qr_end" ? curArr.findIndex((c) => c.tpl === "qr_end") : -1;
    const at = qrAt >= 0 ? qrAt : curArr.length;
    curArr.splice(at, 0, nc);
    st.mCardIdx = at;
    st.rewriteMomentsTarget = "card";
    yxcMomentsSync(st);
    mark();
    yxcHistCommit(st);
    rerender();
  };

  const pickQrForMoments = () => {
    if (ro) return;
    yxcPickImage(st, (imgId) => {
      yxcHistCommit(st);
      yxcArt(st).qr_image_id = imgId;
      mark();
      yxcHistCommit(st);
      rerender();
    });
  };

  const shellEl = el("div", null, { class: "yxc-moments-shell yxc-mstudio" });

  // 1. Top Bar 1 — 套系预设 & AI 按当前宫格模板填词
  const suitesBar = el("div", null, { class: "yxc-mstudio-suites" });
  const suitePills = el("div", null, { class: "yxc-mstudio-suite-pills", role: "group", "aria-label": "九宫格套系预设" });
  suitePills.append(el("span", "套系预设", { class: "yxc-mstudio-label" }));
  for (const su of YXC_MOMENTS_SUITES) {
    const isOn = cards.length > 0 && curSuiteSig === su.slots.join(",");
    const sb = el("button", su.label, {
      type: "button",
      class: "yxc-msuite-btn" + (isOn ? " is-on" : ""),
      "aria-pressed": String(isOn),
      title: su.fullLabel,
    });
    sb.disabled = ro;
    sb.addEventListener("click", () => {
      yxcHistCommit(st);
      yxcMomentsApplySuite(st, su, !!st.isBlank && !cards.length);
      mark();
      yxcHistCommit(st);
      rerender();
      notice("已套用「" + su.fullLabel + "」版式", "success");
    });
    suitePills.append(sb);
  }
  const suiteActs = el("div", null, { class: "yxc-mstudio-suite-acts" });
  if (!ro && enabled("ai", "use")) {
    const aiFillBtn = yxcAiBtn(st, "AI 按宫格槽位起草", () => yxcMomentsAiFill(st, { mark, rerender, fresh: true }), "primary");
    aiFillBtn.classList.add("yxc-mstudio-ai-btn");
    suiteActs.append(aiFillBtn);
  }
  const expAllBtn = button("下载整套九宫格 (" + cards.length + "张)", () => yxcExportMomentsGrid(st).catch((e) => notice(e.message || "配图导出失败")));
  expAllBtn.classList.add("yxc-mstudio-dlall");
  expAllBtn.disabled = cards.length === 0;
  suiteActs.append(expAllBtn);
  suitesBar.append(suitePills, suiteActs);
  shellEl.append(suitesBar);

  // 2. Top Bar 2 — 朋友圈不折叠短配文卡
  const curCap = yxcMomentsGetCaption(doc);
  const copyCard = el("div", null, { class: "yxc-moments-copycard yxc-moments-copybox" });
  const copyHead = el("div", null, { class: "yxc-moments-copyhead yxc-moments-head" });
  const initStat = yxcMomentsFoldStat(curCap);
  const statEl = el("span", initStat.text, { class: initStat.cls });
  const copyQuickBtn = button("复制配文", () => yxcCopy(st, rerender));
  copyQuickBtn.classList.add("yxc-moments-copybtn");
  copyHead.append(el("strong", "朋友圈发圈短配文", { class: "yxc-moments-name" }), statEl, el("span", null, { class: "v-spacer" }), copyQuickBtn);
  const copyTa = yxcArea(
    curCap,
    "朋友圈发圈短配文",
    (v) => {
      const clean = yxcPlainClamp(v, 20000);
      if (clean.trim()) st.isBlank = false;
      yxcMomentsSync(st, clean);
      const nextSt = yxcMomentsFoldStat(clean);
      statEl.className = nextSt.cls;
      statEl.textContent = nextSt.text;
      mark();
    },
    ro,
    3,
    { maxLen: 20000, stripAngles: true },
  );
  copyTa.placeholder = "在此编写朋友圈发圈短配文（建议控制在 6 行、110 字以内，微信时间流完整展开不折叠）…";
  copyTa.addEventListener("focus", () => {
    st.sel = 0;
    st.rewriteMomentsTarget = "caption";
  });
  copyCard.append(copyHead, copyTa);
  shellEl.append(copyCard);

  const appendStripHeader = () => {
    const stripWrap = el("div", null, { class: "yxc-mstudio-strip-wrap" });
    const stripHead = el("div", null, { class: "yxc-mstudio-strip-head yxc-moments-tools" });
    stripHead.append(el("strong", "九宫格总览（点选缩略图切入上方主编辑器，可拖拽调序）", { class: "yxc-mstudio-strip-title" }));
    if (!ro) {
      const addBtns = el("div", null, { class: "yxv-btnrow" });
      const bAddPic = button("＋ 加实拍图", () =>
        yxcPickImage(st, (imgId) => {
          insertMomentsCard("photo_caption", imgId);
        }),
      );
      bAddPic.disabled = cards.length >= 9;
      const bAddCard = button("＋ 加亮点字卡", () => {
        const rot = ["checklist", "quote", "metric", "cover"];
        const nextTpl = rot[cards.length % rot.length];
        insertMomentsCard(nextTpl);
      });
      bAddCard.disabled = cards.length >= 9;
      const bAddAny = button(
        "＋ 新增单图 (" + cards.length + "/9)",
        () => {
          const nextTpl = !cards.length ? "cover" : !cards.some((c) => c.tpl === "checklist") ? "checklist" : !cards.some((c) => c.tpl === "metric") ? "metric" : "quote";
          insertMomentsCard(nextTpl);
        },
        "primary",
      );
      bAddAny.disabled = cards.length >= 9;
      addBtns.append(bAddPic, bAddCard, bAddAny);
      stripHead.append(addBtns);
    }
    stripWrap.append(stripHead);
    return stripWrap;
  };

  // 空画布（0 张方图）：零虚假样稿，清晰引导空白建卡、套用空版式或右侧 AI 生成
  if (!cards.length) {
    const emptyStage = el("div", null, { class: "yxc-moments-empty" });
    emptyStage.append(
      el("strong", "当前是全新空白九宫格画布", { class: "yxc-moments-empty-title" }),
      el("p", "0 张方图 · 未预填任何示范营销文案。可自由新建首张空白方图、套用 6 宫格空版式骨架，或由右侧 AI 按槽位起草。", { class: "v-muted yxc-moments-empty-desc" }),
    );
    if (!ro) {
      const emptyActs = el("div", null, { class: "yxv-btnrow yxc-moments-empty-acts" });
      emptyActs.append(
        button(
          "＋ 新增首张方图卡",
          () => {
            yxcHistCommit(st);
            st.isBlank = false;
            yxcArt(st).moments_cards = [yxcMomentsEmptyCard("cover")];
            st.mCardIdx = 0;
            yxcMomentsSync(st);
            mark();
            yxcHistCommit(st);
            rerender();
          },
          "primary",
        ),
        button("套用 6 宫格空版式骨架", () => {
          yxcHistCommit(st);
          st.isBlank = false;
          yxcArt(st).moments_cards = YXC_MOMENTS_SUITES[0].slots.map((tpl) => yxcMomentsEmptyCard(tpl));
          st.mCardIdx = 0;
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      if (enabled("ai", "use")) {
        emptyActs.append(
          button("去右侧 AI 生成九宫格 ›", () => {
            st.aiCollapsed = false;
            st.aiTab = "draft";
            rerender();
            setTimeout(() => shellRef().querySelector(".yxc-ai-brief-input")?.focus(), 20);
          }),
        );
      }
      emptyStage.append(emptyActs);
    }
    shellEl.append(emptyStage, appendStripHeader());
    const mFootEmpty = el("div", null, { class: "yxc-moments-foot" });
    mFootEmpty.append(
      el("span", [AV.orgName, AV.address, AV.eventTime || "刚刚"].filter(Boolean).join(" · "), { class: "v-muted" }),
      el("span", "♡ 赞 · 评论", { class: "v-muted" }),
    );
    shellEl.append(mFootEmpty);
    art.append(shellEl);
    return;
  }

  // 缩略图实时摘要刷新钩子（主舞台打字时无抖动同步当前激活缩略图与左栏表单）
  let activeThumbUpdater = null;
  const onFieldChanged = () => {
    st.isBlank = false;
    yxcMomentsSync(st);
    yxcSyncMomentsLeftInputs(card);
    activeThumbUpdater?.();
    mark();
  };

  // 3. Center Hero — 1:1 大尺寸单图精修主画布
  const stageWrap = el("div", null, { class: "yxc-mstudio-stage-wrap" });
  const stageHead = el("div", null, { class: "yxc-mstudio-stage-head" });
  stageHead.append(el("strong", "当前精修：第 " + (idx + 1) + " / " + cards.length + " 张", { class: "yxc-mstudio-stage-title" }));
  const tplPills = el("div", null, { class: "yxc-mtpl-pills", role: "tablist", "aria-label": "单图版式模板切换" });
  for (const tp of YXC_MOMENTS_TPLS) {
    const on = card.tpl === tp.id;
    const pb = el("button", tp.label, {
      type: "button",
      role: "tab",
      class: "yxc-mtpl-pill" + (on ? " is-on" : ""),
      "aria-selected": String(on),
      "aria-pressed": String(on),
      title: tp.desc,
    });
    pb.disabled = ro;
    pb.addEventListener("click", () => {
      if (on) return;
      yxcHistCommit(st);
      yxcMomentsSwitchCardTpl(st, idx, tp.id);
      mark();
      yxcHistCommit(st);
      rerender();
    });
    tplPills.append(pb);
  }
  stageHead.append(tplPills);
  stageWrap.append(stageHead);

  const viewport = el("div", null, { class: "yxc-mstudio-viewport" });
  const master = el("div", null, { class: "yxc-mcard-stage is-tpl-" + card.tpl + (card.image_id ? " has-photo" : "") });
  master.style.setProperty("--yxc-pan-y", card.pan_y + "%");

  let panSliderRef = null;
  let panValRef = null;
  let masterPhotoRef = null;
  let thumbPhotoRef = null;

  const applyPanLive = (nextPan) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextPan)));
    card.pan_y = clamped;
    master.style.setProperty("--yxc-pan-y", clamped + "%");
    if (masterPhotoRef) masterPhotoRef.style.setProperty("object-position", "50% " + clamped + "%");
    if (thumbPhotoRef) thumbPhotoRef.style.setProperty("object-position", "50% " + clamped + "%");
    if (panSliderRef && Number(panSliderRef.value) !== clamped) panSliderRef.value = String(clamped);
    if (panValRef) panValRef.textContent = clamped + "%";
  };

  const bindPhotoDragPan = (surfaceEl) => {
    if (ro || card.fit === "contain") return;
    let dragging = false;
    let startY = 0;
    let startPan = card.pan_y;
    let moved = false;
    surfaceEl.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      if (e.target.closest?.("[contenteditable], button, input")) return;
      dragging = true;
      moved = false;
      startY = e.clientY;
      startPan = card.pan_y;
      yxcHistCommit(st);
      surfaceEl.setPointerCapture?.(e.pointerId);
    });
    surfaceEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 3) moved = true;
      const rectH = Math.max(120, surfaceEl.getBoundingClientRect().height);
      applyPanLive(startPan - (dy / rectH) * 100);
    });
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
      }
    };
    surfaceEl.addEventListener("pointerup", finish);
    surfaceEl.addEventListener("pointercancel", finish);
  };

  const pickCardPhoto = () => {
    if (ro) return;
    yxcPickImage(st, (imgId) => {
      yxcHistCommit(st);
      st.isBlank = false;
      card.image_id = imgId;
      yxcMomentsSync(st);
      mark();
      yxcHistCommit(st);
      rerender();
    });
  };

  const idxBadgeText = String(idx + 1).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");

  // 渲染 6 套 1:1 单图版式模板
  if (card.tpl === "cover") {
    if (card.image_id) {
      const bgWrap = el("div", null, { class: "yxc-mcard-bgphoto is-fit-" + card.fit });
      const bgIm = el("img", null, { src: yxcMedia(card.image_id), alt: card.title || "主视觉底图" });
      bgIm.style.setProperty("width", "100%");
      bgIm.style.setProperty("height", "100%");
      bgIm.style.setProperty("object-fit", card.fit === "contain" ? "contain" : "cover");
      bgIm.style.setProperty("object-position", "50% " + card.pan_y + "%");
      masterPhotoRef = bgIm;
      bgWrap.append(bgIm, el("span", null, { class: "yxc-mcard-scrim" }));
      bindPhotoDragPan(bgWrap);
      master.append(bgWrap);
    }
    const top = el("div", null, { class: "yxc-mcard-top" });
    const lockup = yxcBrandLockupDom(AV, { variant: "card", inverse: true });
    if (lockup) top.append(lockup);
    top.append(el("span", idxBadgeText, { class: "yxc-mcard-seq yx-num" }));
    const body = el("div", null, { class: "yxc-mcard-body" });
    body.append(
      yxcPlainEditable("span", card.kicker, "输入栏目眉题", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker", 30),
      yxcPlainEditable("h2", card.title, "点击输入吸睛大字主标题", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-title", 80, true),
      el("i", null, { class: "yxc-mcard-rule" }),
      yxcPlainEditable("p", card.body, "点击补充一句副标题导语", (v) => ((card.body = v), onFieldChanged()), ro, "yxc-mcard-desc", 300, true),
    );
    const foot = el("div", null, { class: "yxc-mcard-foot" });
    foot.append(
      yxcPlainEditable("span", card.badge, "角标说明", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-badge", 30),
      el("span", AV.date, { class: "yxc-mcard-date yx-num" }),
    );
    master.append(top, body, foot);
  } else if (card.tpl === "photo_caption") {
    const pFrame = el("div", null, { class: "yxc-mcard-photoframe is-fit-" + card.fit + (card.image_id ? "" : " is-empty") });
    const floatTop = el("div", null, { class: "yxc-mcard-photo-top" });
    const lockup = yxcBrandLockupDom(AV, { variant: "pill", inverse: true });
    if (lockup) floatTop.append(lockup);
    floatTop.append(yxcPlainEditable("span", card.badge, "实拍记录", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-photobadge", 30));
    pFrame.append(floatTop);
    if (card.image_id) {
      const pIm = el("img", null, { src: yxcMedia(card.image_id), alt: card.title || "课堂实拍", class: "yxc-mcard-photo" });
      pIm.style.setProperty("width", "100%");
      pIm.style.setProperty("height", "100%");
      pIm.style.setProperty("object-fit", card.fit === "contain" ? "contain" : "cover");
      pIm.style.setProperty("object-position", "50% " + card.pan_y + "%");
      masterPhotoRef = pIm;
      pFrame.append(pIm);
      if (!ro && card.fit !== "contain") {
        pFrame.append(el("span", "↕ 上下拖拽调整人物焦点", { class: "yxc-mcard-panhint" }));
        bindPhotoDragPan(pFrame);
      }
    } else {
      const emptyBtn = el("button", null, { type: "button", class: "yxc-mcard-photo-empty" });
      emptyBtn.disabled = ro;
      emptyBtn.append(el("strong", ro ? "暂未上传实拍照片" : "＋ 点击上传课堂实拍 / 作品照片"), el("small", "支持上下拖拽人物焦点 · 铺满与完整全图一键切换"));
      emptyBtn.addEventListener("click", pickCardPhoto);
      pFrame.append(emptyBtn);
    }
    const capBox = el("div", null, { class: "yxc-mcard-captionbox" });
    const capMeta = el("div", null, { class: "yxc-mcard-cap-meta" });
    capMeta.append(
      yxcPlainEditable("span", card.kicker, "课堂实景纪实", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker is-soft", 30),
      el("span", idxBadgeText, { class: "yxc-mcard-seq yx-num" }),
    );
    capBox.append(
      capMeta,
      yxcPlainEditable("h3", card.title, "点击输入照片标题", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-cap-title", 80),
      yxcPlainEditable("p", card.body, "点击输入温情课堂图注说明", (v) => ((card.body = v), onFieldChanged()), ro, "yxc-mcard-cap-body", 300, true),
    );
    master.append(pFrame, capBox);
  } else if (card.tpl === "checklist") {
    if (!Array.isArray(card.items)) card.items = [];
    const top = el("div", null, { class: "yxc-mcard-top" });
    const lockup = yxcBrandLockupDom(AV, "card");
    if (lockup) top.append(lockup);
    top.append(yxcPlainEditable("span", card.kicker, "核心亮点速览", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker is-soft", 30));
    const headTitle = yxcPlainEditable("h2", card.title, "点击输入清单标题", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-title", 80);
    const listEl = el("div", null, { class: "yxc-mcard-list" });
    if (!card.items.length) {
      listEl.append(el("p", "暂无清单要点，可点下方「＋ 要点」添加或由右侧 AI 填入", { class: "v-muted yxc-mcard-empty-hint" }));
    }
    card.items.slice(0, 4).forEach((it, ik) => {
      const rowEl = el("div", null, { class: "yxc-mcard-item" });
      rowEl.append(el("b", String(ik + 1).padStart(2, "0"), { class: "yxc-mcard-item-num yx-num" }));
      const txtEl = yxcPlainEditable(
        "span",
        it,
        "点击输入要点内容",
        (v) => {
          card.items[ik] = v;
          onFieldChanged();
        },
        ro,
        "yxc-mcard-item-text",
        80,
        true,
      );
      rowEl.append(txtEl);
      if (!ro) {
        const delIt = el("button", "×", { type: "button", class: "yxc-mcard-item-del", title: "删除此条要点", "aria-label": "删除此条要点" });
        delIt.addEventListener("click", (e) => {
          e.stopPropagation();
          yxcHistCommit(st);
          card.items.splice(ik, 1);
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        });
        rowEl.append(delIt);
      }
      listEl.append(rowEl);
    });
    if (!ro && card.items.length < 4) {
      const addIt = el("button", "＋ 要点", { type: "button", class: "yxc-mcard-additem" });
      addIt.addEventListener("click", () => {
        yxcHistCommit(st);
        st.isBlank = false;
        card.items.push("");
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      listEl.append(addIt);
    }
    const foot = el("div", null, { class: "yxc-mcard-foot" });
    foot.append(
      yxcPlainEditable("span", card.badge, "体系化美育", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-badge is-soft", 30),
      el("span", idxBadgeText, { class: "yxc-mcard-seq yx-num" }),
    );
    master.append(top, headTitle, listEl, foot);
  } else if (card.tpl === "quote") {
    const top = el("div", null, { class: "yxc-mcard-top" });
    const lockup = yxcBrandLockupDom(AV, "card");
    if (lockup) top.append(lockup);
    top.append(yxcPlainEditable("span", card.kicker, "家长口碑与初心", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker is-soft", 30));
    const body = el("div", null, { class: "yxc-mcard-body is-quote" });
    body.append(
      el("span", "“", { class: "yxc-mcard-quotemark", "aria-hidden": "true" }),
      yxcPlainEditable("h2", card.title, "点击输入家长评价或教学金句", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-quote-title", 80, true),
      yxcPlainEditable("p", card.body, "点击输入补充感悟说明", (v) => ((card.body = v), onFieldChanged()), ro, "yxc-mcard-desc", 300, true),
    );
    const foot = el("div", null, { class: "yxc-mcard-foot" });
    foot.append(
      el("span", idxBadgeText, { class: "yxc-mcard-seq yx-num" }),
      yxcPlainEditable("span", card.badge, "—— 学员家长真实反馈", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-quote-by", 30),
    );
    master.append(top, body, foot);
  } else if (card.tpl === "metric") {
    const top = el("div", null, { class: "yxc-mcard-top" });
    const lockup = yxcBrandLockupDom(AV, { variant: "card", inverse: true });
    if (lockup) top.append(lockup);
    top.append(yxcPlainEditable("span", card.kicker, "阶段成果与席位", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker", 30));
    const body = el("div", null, { class: "yxc-mcard-body is-metric" });
    body.append(
      yxcPlainEditable("div", card.badge, "输入核心数字（如 98%）", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-metric-big yx-num", 30),
      yxcPlainEditable("h2", card.title, "点击输入喜报或核心标题", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-title", 80, true),
      yxcPlainEditable("p", card.body, "点击补充具体成绩或席位说明", (v) => ((card.body = v), onFieldChanged()), ro, "yxc-mcard-desc", 300, true),
    );
    const foot = el("div", null, { class: "yxc-mcard-foot" });
    foot.append(el("span", AV.orgName, { class: "yxc-mcard-date" }), el("span", idxBadgeText, { class: "yxc-mcard-seq yx-num" }));
    master.append(top, body, foot);
  } else {
    // qr_end：扫码预约尾卡
    const top = el("div", null, { class: "yxc-mcard-qr-head" });
    const lockup = yxcBrandLockupDom(AV, { variant: "emblem" });
    if (lockup) top.append(lockup);
    top.append(yxcPlainEditable("span", card.kicker, "课程咨询与体验预约", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker is-soft", 30));

    const qrBox = el("div", null, { class: "yxc-mcard-qrbox" + (ro ? "" : " is-clickable") + (AV.hasQr ? "" : " is-empty") });
    if (AV.hasQr) {
      const qIm = el("img", null, { src: AV.qrSrc, alt: "机构咨询二维码" });
      qIm.style.setProperty("width", "100%");
      qIm.style.setProperty("height", "100%");
      qIm.style.setProperty("object-fit", "contain");
      qrBox.append(qIm);
    } else {
      qrBox.append(el("strong", ro ? "私信或电话预约" : "＋ 点击上传二维码"));
    }
    if (!ro) qrBox.addEventListener("click", pickQrForMoments);

    const fallbackContact = [AV.contactPhone ? "电话/微信：" + AV.contactPhone : "", AV.address ? "校区：" + AV.address : ""].filter(Boolean).join(" · ");
    const qrInfo = el("div", null, { class: "yxc-mcard-qr-info" });
    qrInfo.append(
      yxcPlainEditable("h3", card.title, "扫码添加顾问 · 预留体验名额", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-qr-title", 80),
      yxcPlainEditable("p", card.body || fallbackContact, "点击填写电话、微信号或校区地址", (v) => ((card.body = v), onFieldChanged()), ro, "yxc-mcard-qr-body", 300, true),
      yxcPlainEditable("span", card.badge, "长按识别二维码预约", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-qr-pill", 30),
    );
    master.append(top, qrBox, qrInfo);
  }

  viewport.append(master);
  stageWrap.append(viewport);

  // 当前单图精细操作栏（配图上传 / 焦点上下滑杆 / 铺满或完整全图 / 换码 / 调序 / 单图下载）
  const cardOps = el("div", null, { class: "yxc-mstudio-cardops" });
  if (!ro && (card.tpl === "photo_caption" || card.tpl === "cover")) {
    const mediaRow = el("div", null, { class: "yxc-mstudio-mediaops" });
    mediaRow.append(button(card.image_id ? "更换配图" : "上传配图", pickCardPhoto));
    if (card.image_id) {
      const panWrap = el("label", null, { class: "yxc-mstudio-pan" });
      panWrap.append(el("small", "焦点上下"));
      const slider = el("input", null, { type: "range", min: "0", max: "100", value: String(card.pan_y), "aria-label": "照片上下焦点" });
      const panVal = el("small", card.pan_y + "%", { class: "yx-num" });
      slider.disabled = card.fit === "contain";
      panSliderRef = slider;
      panValRef = panVal;
      slider.addEventListener("input", () => {
        applyPanLive(Number(slider.value));
        yxcMomentsSync(st);
        mark();
      });
      slider.addEventListener("change", () => yxcHistCommit(st));
      panWrap.append(slider, panVal);

      const fitSeg = el("div", null, { class: "yxv-seg yxc-mstudio-fit", role: "group", "aria-label": "照片裁剪模式" });
      for (const [fk, fl] of [
        ["cover", "智能铺满"],
        ["contain", "完整全图"],
      ]) {
        const fb = el("button", fl, { type: "button", "aria-pressed": String(card.fit === fk) });
        fb.addEventListener("click", () => {
          if (card.fit === fk) return;
          yxcHistCommit(st);
          card.fit = fk;
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        });
        fitSeg.append(fb);
      }

      const rmPic = button("移除配图", () => {
        yxcHistCommit(st);
        card.image_id = null;
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      mediaRow.append(panWrap, fitSeg, rmPic);
    }
    cardOps.append(mediaRow);
  } else if (!ro && card.tpl === "qr_end") {
    const qrOpsRow = el("div", null, { class: "yxc-mstudio-mediaops" });
    const qrTone = AV.isCustomQr ? "is-custom" : AV.hasQr ? "is-auto" : "is-missing";
    qrOpsRow.append(
      el("span", AV.isCustomQr ? "当前：本单专属码" : AV.hasQr ? "当前：机构默认码" : "尚未上传二维码", { class: "yxc-qr-status-badge " + qrTone }),
      button("更换二维码", pickQrForMoments),
    );
    if (AV.isCustomQr) {
      qrOpsRow.append(
        button("恢复机构默认码", () => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = null;
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
    }
    cardOps.append(qrOpsRow);
  }

  const actRow = el("div", null, { class: "yxc-mstudio-actops" });
  if (!ro) {
    const moveBtn = (label, delta, disabled) => {
      const b = button(label, () => {
        const to = idx + delta;
        if (to < 0 || to >= cards.length) return;
        yxcHistCommit(st);
        [cards[idx], cards[to]] = [cards[to], cards[idx]];
        st.mCardIdx = to;
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      b.disabled = disabled;
      return b;
    };
    const dupBtn = button("复制此张", () => {
      if (cards.length >= 9) return;
      yxcHistCommit(st);
      cards.splice(idx + 1, 0, yxClone(card));
      st.mCardIdx = idx + 1;
      yxcMomentsSync(st);
      mark();
      yxcHistCommit(st);
      rerender();
    });
    dupBtn.disabled = cards.length >= 9;

    const delBtn = button("删除此张", () => {
      if (!cards.length) return;
      yxcHistCommit(st);
      cards.splice(idx, 1);
      st.mCardIdx = Math.max(0, Math.min(cards.length - 1, idx));
      if (!cards.length && !yxcMomentsGetCaption(doc).trim() && !String(doc.title || "").trim()) {
        st.isBlank = true;
      }
      yxcMomentsSync(st);
      mark();
      yxcHistCommit(st);
      rerender();
    });
    delBtn.disabled = !cards.length;
    delBtn.classList.add("yxv-danger");

    actRow.append(moveBtn("← 前移", -1, idx === 0), moveBtn("后移 →", 1, idx >= cards.length - 1), dupBtn, delBtn);
  }
  actRow.append(el("span", null, { class: "v-spacer" }));
  actRow.append(button("下载此张单图 (1080×1080)", () => yxcExportMomentsSingle(st, idx).catch((e) => notice(e.message || "导出失败"))));
  cardOps.append(actRow);
  stageWrap.append(cardOps);
  shellEl.append(stageWrap);

  // 4. Bottom — 九宫格总览缩略图导航条（点选切入主编辑器 + HTML5 拖拽调序）
  const stripWrap = appendStripHeader();
  const stripGrid = el("div", null, { class: "yxc-mstudio-strip yxc-moments-grid" });
  let dragFrom = -1;

  cards.forEach((c, ci) => {
    const isAct = ci === idx;
    const tplMeta = YXC_MOMENTS_TPLS.find((t) => t.id === c.tpl) || YXC_MOMENTS_TPLS[0];
    const thumb = el("div", null, {
      class: "yxc-mthumb yxc-moments-cell is-tpl-" + c.tpl + (isAct ? " is-active" : ""),
      role: "button",
      tabindex: "0",
      draggable: ro ? "false" : "true",
      "aria-current": String(isAct),
      "aria-label": "第 " + (ci + 1) + " 张 · " + tplMeta.label,
    });

    const tTop = el("div", null, { class: "yxc-mthumb-top" });
    tTop.append(el("span", String(ci + 1), { class: "yxc-mthumb-idx yx-num" }), el("span", tplMeta.short, { class: "yxc-mthumb-tpl" }));
    if (!ro) tTop.append(el("span", "⠿", { class: "yxc-mthumb-grip", "aria-hidden": "true" }));

    const tBody = el("div", null, { class: "yxc-mthumb-body" });
    const renderThumbBody = () => {
      tBody.replaceChildren();
      if (c.image_id && (c.tpl === "photo_caption" || c.tpl === "cover")) {
        const tIm = el("img", null, { src: yxcMedia(c.image_id), alt: c.title || "缩略图", loading: "lazy", class: "yxc-mthumb-img" });
        tIm.style.setProperty("width", "100%");
        tIm.style.setProperty("height", "100%");
        tIm.style.setProperty("object-fit", c.fit === "contain" ? "contain" : "cover");
        tIm.style.setProperty("object-position", "50% " + c.pan_y + "%");
        if (isAct) thumbPhotoRef = tIm;
        tBody.append(tIm);
        if (c.title) tBody.append(el("small", yxcSliceCp(c.title, 14), { class: "yxc-mthumb-cap" }));
      } else if (c.tpl === "qr_end") {
        if (AV.hasQr) {
          const qIm = el("img", null, { src: AV.qrSrc, alt: "二维码", class: "yxc-mthumb-qr" });
          qIm.style.setProperty("width", "48%");
          qIm.style.setProperty("height", "48%");
          qIm.style.setProperty("object-fit", "contain");
          tBody.append(qIm);
        }
        tBody.append(el("strong", yxcSliceCp(c.title || "扫码预约", 14), { class: "yxc-mthumb-title" }));
      } else if (c.tpl === "metric") {
        tBody.append(el("strong", yxcSliceCp(c.badge || "待填数字", 10), { class: "yxc-mthumb-metric yx-num" }), el("small", yxcSliceCp(c.title || "喜报数据", 16), { class: "yxc-mthumb-sub" }));
      } else if (c.tpl === "checklist") {
        tBody.append(
          el("strong", yxcSliceCp(c.title || "要点清单", 14), { class: "yxc-mthumb-title" }),
          el("small", yxcSliceCp((c.items || [])[0] || "待补充要点", 18), { class: "yxc-mthumb-sub" }),
        );
      } else {
        tBody.append(
          el("small", yxcSliceCp(c.kicker || AV.orgName, 12), { class: "yxc-mthumb-kicker" }),
          el("strong", yxcSliceCp(c.title || doc.title || "点击编辑标题", 18), { class: "yxc-mthumb-title" }),
        );
      }
    };
    renderThumbBody();
    if (isAct) activeThumbUpdater = renderThumbBody;

    thumb.append(tTop, tBody);
    thumb.addEventListener("click", () => {
      if (st.mCardIdx === ci) return;
      st.mCardIdx = ci;
      rerender();
    });
    thumb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (st.mCardIdx !== ci) {
          st.mCardIdx = ci;
          rerender();
        }
      }
    });
    if (!ro) {
      thumb.addEventListener("dragstart", (e) => {
        dragFrom = ci;
        thumb.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          try {
            e.dataTransfer.setData("text/plain", String(ci));
          } catch {}
        }
      });
      thumb.addEventListener("dragover", (e) => {
        if (dragFrom < 0 || dragFrom === ci) return;
        e.preventDefault();
        thumb.classList.add("is-drop-over");
      });
      thumb.addEventListener("dragleave", () => thumb.classList.remove("is-drop-over"));
      thumb.addEventListener("drop", (e) => {
        e.preventDefault();
        thumb.classList.remove("is-drop-over");
        if (dragFrom < 0 || dragFrom === ci || dragFrom >= cards.length) return;
        yxcHistCommit(st);
        const [movedCard] = cards.splice(dragFrom, 1);
        cards.splice(ci, 0, movedCard);
        st.mCardIdx = ci;
        dragFrom = -1;
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      thumb.addEventListener("dragend", () => {
        dragFrom = -1;
        thumb.classList.remove("is-dragging");
        for (const n of stripGrid.querySelectorAll(".is-drop-over")) n.classList.remove("is-drop-over");
      });
    }
    stripGrid.append(thumb);
  });

  stripWrap.append(stripGrid);
  shellEl.append(stripWrap);

  const mFoot = el("div", null, { class: "yxc-moments-foot" });
  mFoot.append(
    el("span", [AV.orgName, AV.address, AV.eventTime || "刚刚"].filter(Boolean).join(" · "), { class: "v-muted" }),
    el("span", "♡ 赞 · 评论", { class: "v-muted" }),
  );
  shellEl.append(mFoot);
  art.append(shellEl);
}

// ---------- 中间：四大场景真实视觉画布（公众号 / 朋友圈九宫格 / 小红书多页图卡 / 海报与邀请函） ----------
function yxcCanvas(mid, st, ro, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const head = normType === "article" ? AV.legacyHead : null;

  // 顶部工具条：按渠道展示契合当前场景的快捷工具 + 撤销重做 + 收起展开 AI 助手
  const tb = el("div", null, { class: "yxv-insert yxv-toolbar", role: "toolbar", "aria-label": "编辑工具" });
  if (!ro) {
    const grp = (name) => {
      const g = el("div", null, { class: "yxv-tgrp" });
      g.append(el("span", name, { class: "yxv-tlabel" }));
      tb.append(g);
      return g;
    };
    if (normType === "article" || normType === "poster") {
      const ins = grp("插入");
      for (const [k, t] of YXC_BLOCKS) {
        const b = el("button", t, { type: "button" });
        b.addEventListener("click", () => {
          const add = (blk) => {
            yxcHistCommit(st);
            const at = st.sel == null ? doc.blocks.length : st.sel + 1;
            doc.blocks.splice(at, 0, blk);
            st.sel = at;
            mark();
            yxcHistCommit(st);
            rerender();
          };
          if (k === "image") return yxcPickImage(st, (imgId) => add({ type: "image", image_id: imgId, caption: "" }));
          add(
            k === "heading"
              ? { type: k, text: "章节小标题", level: 2 }
              : k === "list"
                ? { type: k, items: ["要点一", "要点二"], ordered: false }
                : k === "table"
                  ? { type: k, rows: [["时段 / 项目", "安排说明"], ["", ""]] }
                  : k === "divider"
                    ? { type: k }
                    : { type: k, text: "" },
          );
        });
        ins.append(b);
      }
    } else if (normType === "moments") {
      const quick = grp("九宫格");
      const mCards = yxcMomentsEnsureCards(st);
      const bPic = el("button", "＋ 实拍图", { type: "button" });
      bPic.disabled = mCards.length >= 9 && !mCards.some((c) => c.tpl === "photo_caption" && !c.image_id);
      bPic.addEventListener("click", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          const wasBlankOrEmpty = Boolean(st.isBlank) || yxcIsMomentsAllCardsEmpty(yxcArt(st).moments_cards);
          st.isBlank = false;
          const curCards = Array.isArray(yxcArt(st).moments_cards) ? yxcArt(st).moments_cards : yxcMomentsEnsureCards(st);
          yxcArt(st).moments_cards = curCards;
          const emptyIdx = curCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
          if (emptyIdx >= 0 && curCards.length >= 9) {
            curCards[emptyIdx].image_id = imgId;
            st.mCardIdx = emptyIdx;
          } else if (curCards.length < 9) {
            const nc = wasBlankOrEmpty ? yxcMomentsEmptyCard("photo_caption") : yxcMomentsDefaultCard("photo_caption", doc, AV);
            nc.image_id = imgId;
            const qrAt = curCards.findIndex((c) => c.tpl === "qr_end");
            const at = qrAt >= 0 ? qrAt : curCards.length;
            curCards.splice(at, 0, nc);
            st.mCardIdx = at;
          }
          st.rewriteMomentsTarget = "card";
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      const bCard = el("button", "＋ 亮点字卡", { type: "button" });
      bCard.disabled = mCards.length >= 9;
      bCard.addEventListener("click", () => {
        const wasBlankOrEmpty = Boolean(st.isBlank) || yxcIsMomentsAllCardsEmpty(yxcArt(st).moments_cards);
        const curCards = Array.isArray(yxcArt(st).moments_cards) ? yxcArt(st).moments_cards : yxcMomentsEnsureCards(st);
        if (curCards.length >= 9) return;
        yxcHistCommit(st);
        st.isBlank = false;
        yxcArt(st).moments_cards = curCards;
        const rot = ["checklist", "quote", "metric", "cover"];
        const nextTpl = rot[curCards.length % rot.length];
        const nc = wasBlankOrEmpty ? yxcMomentsEmptyCard(nextTpl) : yxcMomentsDefaultCard(nextTpl, doc, AV);
        const qrAt = curCards.findIndex((c) => c.tpl === "qr_end");
        const at = qrAt >= 0 ? qrAt : curCards.length;
        curCards.splice(at, 0, nc);
        st.mCardIdx = at;
        st.rewriteMomentsTarget = "card";
        yxcMomentsSync(st);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      quick.append(bPic, bCard);
    } else if (normType === "xhs") {
      const quick = grp("图卡");
      const xm = yxcXhsParse(doc);
      const bSlide = el("button", "＋ 干货页", { type: "button" });
      bSlide.disabled = 1 + xm.slides.length >= 9;
      bSlide.addEventListener("click", () => {
        yxcHistCommit(st);
        const fromBlank = Boolean(st.isBlank) && !xm.slides.length && !String(xm.caption || "").trim();
        st.isBlank = false;
        xm.slides.push({
          title: fromBlank ? "" : "0" + (xm.slides.length + 1) + " 核心要点拆解",
          imageId: null,
          items: fromBlank ? ["", ""] : ["点击输入第一条干货细节", "点击输入第二条干货细节"],
          text: "",
        });
        st.xhsSlideIdx = xm.slides.length - 1;
        yxcXhsSync(doc, xm);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      const bPicSlide = el("button", "＋ 实景图页", { type: "button" });
      bPicSlide.disabled = 1 + xm.slides.length >= 9;
      bPicSlide.addEventListener("click", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          const fromBlank = Boolean(st.isBlank) && !xm.slides.length && !String(xm.caption || "").trim();
          st.isBlank = false;
          xm.slides.push({
            title: fromBlank ? "" : "课堂实景与作品瞬间",
            imageId: imgId,
            items: fromBlank ? [""] : ["真实课堂记录：保护每一次专注表达"],
            text: "",
          });
          st.xhsSlideIdx = xm.slides.length - 1;
          yxcXhsSync(doc, xm);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      quick.append(bSlide, bPicSlide);
    }

    const edit = grp("修改");
    const un = el("button", "↶ 撤销", { type: "button", class: "yxv-hist", "data-h": "undo", title: "撤销（⌘/Ctrl+Z）" }),
      re = el("button", "↷ 重做", { type: "button", class: "yxv-hist", "data-h": "redo", title: "重做（⌘/Ctrl+Shift+Z）" });
    un.addEventListener("click", () => yxcHistGo(st, true, mark, rerender));
    re.addEventListener("click", () => yxcHistGo(st, false, mark, rerender));
    edit.append(un, re);

    if (normType === "article" || normType === "poster") {
      const fmt = grp("文字");
      for (const [k, t, cls] of [
        ["b", "B", "is-b"],
        ["i", "斜体", "is-i"],
        ["hl", "高亮", "is-hl"],
        ["em", "强调色", "is-em"],
        ["clear", "清除", ""],
      ]) {
        const b = el("button", t, { type: "button", class: "yxv-fmt " + cls, title: { b: "加粗", i: "斜体", hl: "荧光笔高亮", em: "品牌色强调", clear: "清除选中文字的格式" }[k] });
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", () => (yxcHistCommit(st), yxInlineApply(k), yxcHistCommit(st), yxcHistButtons(st)));
        fmt.append(b);
      }
    }
  }
  const aiToggle = button(st.aiCollapsed ? "展开 AI 助手" : "收起 AI 助手", () => {
    st.aiCollapsed = !st.aiCollapsed;
    rerender();
  });
  aiToggle.classList.add("yxc-ai-toggle");
  aiToggle.setAttribute("aria-expanded", String(!st.aiCollapsed));
  tb.append(el("span", null, { class: "v-spacer" }), aiToggle);
  mid.append(tb);
  if (!ro) setTimeout(() => yxcHistButtons(st), 0);

  const stage = el("div", null, { class: "yxv-stage" });
  const guideMap = {
    article: "公众号用法：支持章节编号、配图与行内高亮排版 → 点右上角「复制到公众号」直接粘贴进微信公众号后台（或「导出专栏长图」发群）",
    moments: "朋友圈精修用法：① 选套系或点选下方缩略图切入主画布精修（可一键换版式或点 AI 按模板填词）→ ② 复制短配文 + 下载 1080×1080 标准方图发圈",
    xhs: "小红书用法：① 在上方自由增删 P1–P9 图卡并直接在卡面改字/换图 → 点「导出全部图卡」保存 3:4 高清图 → ② 点「复制种草配文」粘贴正文与话题",
    poster: "海报用法：一键切换「主视觉海报（招生/喜报）」与「礼仪邀请函（演出/开放日）」，点击画布文字即可直接修改并导出高清竖图",
  };
  stage.append(el("div", guideMap[normType] || guideMap.article, { class: "yxc-scenario-guide" }));
  if (normType === "poster") {
    stage.append(yxcMakePosterModeBar(st, ro, mark, rerender));
  }

  const canvasType = doc.type === "event_invite" ? "event_invite" : normType;
  const art = el("article", null, { class: "yxv-art is-" + canvasType, "data-pack": pack.id });
  for (const [prop, val] of [
    ["--yxc-primary", pack.primary],
    ["--yxc-ink", pack.ink],
    ["--yxc-paper", pack.paper],
    ["--yxc-surface", pack.surface],
    ["--yxc-accent", pack.accent],
    ["--yxc-muted", pack.muted],
    ["--yxc-border", pack.border],
    ["--yxc-hero-bg", pack.heroBg],
    ["--yxc-hero-ink", pack.heroInk],
    ["--yxv-primary", pack.primary],
  ]) {
    if (val) art.style.setProperty(prop, val);
  }

  const pickHeader = () => {
    if (ro) return;
    yxcPickImage(st, (imgId) => {
      yxcHistCommit(st);
      yxcArt(st).header_image_id = imgId;
      mark();
      yxcHistCommit(st);
      rerender();
    });
  };

  const makeHeroImg = (maxH = "260px", photoScope = null) => {
    if (!AV.headerId) return null;
    const cfg = photoScope ? yxcGetPhotoLayout(st, photoScope) : null;
    const domH = cfg ? Math.round(cfg.height * yxcPhotoDomScale(photoScope)) + "px" : maxH;
    const isContain = cfg?.fit === "contain";
    const f = el("figure", null, {
      class: "yxc-hero-img" + (ro ? "" : " is-clickable") + (isContain ? " is-contain" : ""),
      ...(photoScope ? { "data-photo-key": photoScope } : {}),
    });
    f.style.setProperty("position", "relative");
    f.style.setProperty("overflow", "hidden");
    f.style.setProperty("max-width", "100%");
    if (cfg) {
      f.style.setProperty("--yxc-photo-h", domH);
      f.style.setProperty("--yxc-pan-x", cfg.panX + "%");
      f.style.setProperty("--yxc-pan-y", cfg.panY + "%");
      f.style.setProperty("height", "var(--yxc-photo-h)");
      f.style.setProperty("max-height", "var(--yxc-photo-h)");
    } else {
      f.style.setProperty("max-height", maxH);
    }
    if (isContain) {
      f.style.setProperty("background", "rgba(20, 16, 30, 0.16)");
      const bgIm = el("img", null, { src: yxcMedia(AV.headerId), alt: "", "aria-hidden": "true" });
      bgIm.style.setProperty("position", "absolute");
      bgIm.style.setProperty("inset", "0");
      bgIm.style.setProperty("width", "100%");
      bgIm.style.setProperty("height", "100%");
      bgIm.style.setProperty("object-fit", "cover");
      bgIm.style.setProperty("filter", "blur(14px)");
      bgIm.style.setProperty("transform", "scale(1.12)");
      bgIm.style.setProperty("opacity", "0.28");
      bgIm.style.setProperty("pointer-events", "none");
      f.append(bgIm);
    }
    const im = el("img", null, { src: yxcMedia(AV.headerId), alt: "封面主视觉图" });
    im.style.setProperty("position", "relative");
    im.style.setProperty("width", "100%");
    im.style.setProperty("height", "100%");
    im.style.setProperty("max-height", cfg ? "var(--yxc-photo-h)" : maxH);
    im.style.setProperty("object-fit", isContain ? "contain" : "cover");
    if (cfg && !isContain) im.style.setProperty("object-position", "var(--yxc-pan-x) var(--yxc-pan-y)");
    im.style.setProperty("display", "block");
    f.append(im);
    if (!ro) {
      f.append(el("figcaption", "点击更换主视觉图"));
      f.addEventListener("click", pickHeader);
    }
    return f;
  };

  const makeCtaCard = (variant) => {
    const ft = AV.footer;
    if (ft.address === false && ft.qr === false && ft.logo === false) return null;
    const card = el("div", null, { class: "yxc-cta-card" + (variant ? " is-" + variant : "") });
    const info = el("div", null, { class: "yxc-cta-info" });
    info.append(el("span", variant === "invite" ? "席位预留与观演咨询" : "课程预约与校区咨询", { class: "yxc-cta-eyebrow" }));
    const lockup = yxcBrandLockupDom(AV, "cta");
    if (lockup) info.append(lockup);
    else info.append(el("strong", AV.author, { class: "yxc-cta-brand" }));
    if (ft.address !== false) {
      const contactStr = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
      if (contactStr) info.append(el("p", contactStr, { class: "yxc-cta-line" }));
      else if (!ro) info.append(el("p", "可在左侧填写本单顾问称呼与联系电话", { class: "yxc-cta-line is-placeholder" }));
      if (AV.eventTime && variant !== "invite") info.append(el("p", "活动时段：" + AV.eventTime, { class: "yxc-cta-line" }));
      if (AV.address) info.append(el("p", "校区地址：" + AV.address, { class: "yxc-cta-line" }));
      else if (!ro) info.append(el("p", "可在左侧填写本单校区或场馆地址", { class: "yxc-cta-line is-placeholder" }));
      if (AV.classHours && variant === "article") info.append(el("p", "开放时间：" + AV.classHours, { class: "yxc-cta-line" }));
    }
    card.append(info);

    if (ft.qr !== false) {
      const pickQr = () => {
        if (ro) return;
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = imgId;
          mark();
          yxcHistCommit(st);
          rerender();
        });
      };
      if (AV.hasQr) {
        const q = el("figure", null, { class: "yxc-cta-qr" + (ro ? "" : " is-clickable") });
        const qIm = el("img", null, { src: AV.qrSrc, alt: "咨询二维码" });
        qIm.style.setProperty("width", "100%");
        qIm.style.setProperty("height", "100%");
        qIm.style.setProperty("object-fit", "contain");
        q.append(qIm, el("figcaption", variant === "invite" ? "扫码预留席位" : "扫码咨询预约"));
        if (!ro) q.addEventListener("click", pickQr);
        card.append(q);
      } else if (!ro) {
        const qBtn = el("button", "＋ 上传二维码", { type: "button", class: "yxc-cta-qr is-empty" });
        qBtn.addEventListener("click", pickQr);
        card.append(qBtn);
      }
    }
    return card;
  };

  const makeBody = () => {
    const bodyHost = el("div", null, { class: "yxc-body" });
    if (!doc.blocks.length || (doc.blocks.length === 1 && head)) {
      bodyHost.append(el("p", "使用上方“插入”工具直接编写段落、列表或流程表；也可展开右侧 AI 助手一键起草。", { class: "v-muted yxv-empty" }));
    }
    let n = 0;
    doc.blocks.forEach((b, i) => {
      if (i === 0 && head) return;
      const wrap = el("div", null, { class: "yxv-blk is-" + b.type + (st.sel === i ? " is-sel" : ""), "data-index": String(i) });
      wrap.addEventListener("click", (e) => {
        if (e.target.closest?.(".yxv-blkbar, .yxv-table-editor, .yxv-inline-edit, button, input, textarea")) return;
        if (st.sel === i) return;
        st.sel = i;
        rerender();
        setTimeout(() => {
          const blk = shellRef().querySelector('.yxv-blk[data-index="' + i + '"]');
          blk?.querySelector("[contenteditable], .yxv-inline-edit, .yxv-table-editor input")?.focus({ preventScroll: true });
        }, 0);
      });

      const editable = (tag, text, on, cls, single, plain) => {
        const x = plain ? el(tag, text, { class: cls || "" }) : yxInlineFill(el(tag, null, { class: cls || "" }), text);
        if (!ro && st.sel === i) {
          x.setAttribute("contenteditable", "true");
          x.setAttribute("spellcheck", "false");
          x.addEventListener("drop", (e) => e.preventDefault());
          x.addEventListener("input", () => {
            const rawVal = plain ? x.textContent.replace(/\n/g, " ") : single ? yxInlineSerialize(x).replace(/\n/g, " ") : yxInlineSerialize(x);
            on(rawVal.replace(/[<>]/g, ""));
            mark();
          });
          x.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" || e.isComposing) return;
            e.preventDefault();
            if (!single) document.execCommand("insertLineBreak");
          });
          x.addEventListener("paste", (e) => {
            e.preventDefault();
            const t = (e.clipboardData?.getData("text/plain") || "").replace(/[<>]/g, "");
            document.execCommand("insertText", false, single ? t.replace(/\s*\n\s*/g, " ") : t);
          });
        }
        return x;
      };

      if (b.type === "heading") {
        if (b.level !== 3) n++;
        const h = el("div", null, { class: "yxv-h" + (b.level === 3 ? " is-h3" : "") });
        if (b.level !== 3) h.append(el("span", String(n).padStart(2, "0"), { class: "yx-num" }));
        h.append(editable(b.level === 3 ? "h3" : "h2", b.text, (v) => (b.text = v), "", true, true), el("i"));
        wrap.append(h);
      } else if (b.type === "paragraph") {
        wrap.append(editable("p", b.text, (v) => (b.text = v)));
      } else if (b.type === "quote") {
        wrap.append(editable("blockquote", b.text, (v) => (b.text = v)));
      } else if (b.type === "list") {
        const ul = el(b.ordered ? "ol" : "ul");
        for (const it of b.items) ul.append(yxInlineFill(el("li"), it));
        wrap.append(ul);
        if (st.sel === i && !ro) {
          const t = yxcArea(
            b.items.join("\n"),
            "分条列表，每行一条",
            (v) => {
              b.items = v.split("\n").map((item) => yxcSafeInline(item, 3000));
              ul.replaceChildren();
              for (const item of b.items) ul.append(yxInlineFill(el("li"), item));
              mark();
            },
            false,
            3,
          );
          t.classList.add("yxv-inline-edit");
          t.addEventListener("click", (e) => e.stopPropagation());
          wrap.append(t);
        }
      } else if (b.type === "table") {
        if (!Array.isArray(b.rows) || !b.rows.length) b.rows = [["项目", "说明"], ["", ""]];
        const cols = Math.max(1, ...b.rows.map((r) => r.length));
        b.rows = b.rows.map((r) => [...r, ...Array(cols - r.length).fill("")]);
        const t = el("table");
        const fillTable = () => {
          t.replaceChildren();
          b.rows.forEach((r, k) => {
            const tr = el("tr");
            for (const cell of r) tr.append(yxInlineFill(el(k ? "td" : "th"), cell));
            t.append(tr);
          });
        };
        fillTable();
        wrap.append(t);
        if (st.sel === i && !ro) {
          const editor = el("div", null, { class: "yxv-table-editor" });
          editor.addEventListener("click", (e) => e.stopPropagation());
          const gridEl = el("div", null, { class: "yxv-table-grid" });
          gridEl.style.setProperty("grid-template-columns", "repeat(" + cols + ", minmax(0, 1fr))");
          b.rows.forEach((r, ri) => {
            r.forEach((cell, ci) => {
              const inp = el("input", null, {
                type: "text",
                class: "yxv-table-cell" + (ri === 0 ? " is-head" : ""),
                value: cell || "",
                placeholder: ri === 0 ? "表头 " + (ci + 1) : "内容",
                "aria-label": (ri === 0 ? "表头" : "第" + ri + "行") + "第" + (ci + 1) + "列",
              });
              inp.addEventListener("input", () => {
                b.rows[ri][ci] = yxcSafeInline(inp.value, 3000);
                fillTable();
                mark();
              });
              gridEl.append(inp);
            });
          });
          const ops = el("div", null, { class: "yxv-btnrow yxv-table-ops" });
          ops.append(
            button("＋ 加一行", () => {
              yxcHistCommit(st);
              b.rows.push(Array(cols).fill(""));
              mark();
              yxcHistCommit(st);
              rerender();
            }),
            button("＋ 加一列", () => {
              yxcHistCommit(st);
              b.rows = b.rows.map((r, ri) => [...r, ri === 0 ? "新列" : ""]);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          );
          if (b.rows.length > 1) {
            ops.append(
              button("删末行", () => {
                yxcHistCommit(st);
                b.rows.pop();
                mark();
                yxcHistCommit(st);
                rerender();
              }),
            );
          }
          if (cols > 1) {
            ops.append(
              button("删末列", () => {
                yxcHistCommit(st);
                b.rows = b.rows.map((r) => r.slice(0, -1));
                mark();
                yxcHistCommit(st);
                rerender();
              }),
            );
          }
          editor.append(gridEl, ops);
          wrap.append(editor);
        }
      } else if (b.type === "image") {
        const f = el("figure");
        f.style.setProperty("max-width", "100%");
        f.style.setProperty("overflow", "hidden");
        f.style.setProperty("border-radius", "10px");
        const im = el("img", null, { src: yxcMedia(b.image_id), alt: b.caption || "配图", loading: "lazy" });
        const inlineMaxH = normType === "article" ? "380px" : "240px";
        im.style.setProperty("width", "100%");
        im.style.setProperty("max-width", "100%");
        im.style.setProperty("max-height", inlineMaxH);
        im.style.setProperty("object-fit", "cover");
        im.style.setProperty("display", "block");
        f.append(im);
        f.append(editable("figcaption", b.caption || "", (v) => (b.caption = v), "", true));
        wrap.append(f);
      } else if (b.type === "divider") {
        wrap.append(el("hr"));
      }

      if (st.sel === i && !ro) {
        const bar = el("div", null, { class: "yxv-blkbar", role: "group", "aria-label": "这一块" });
        const act = (t, label, fn, cls) => {
          const x = el("button", t, { type: "button", title: label, "aria-label": label, class: cls || "" });
          x.addEventListener("click", (e) => {
            e.stopPropagation();
            yxcHistCommit(st);
            fn();
            mark();
            yxcHistCommit(st);
            rerender();
          });
          bar.append(x);
        };
        const mv = (d) => {
          const j = i + d;
          if (j < 0 || j >= doc.blocks.length || (j === 0 && head)) return;
          [doc.blocks[i], doc.blocks[j]] = [doc.blocks[j], doc.blocks[i]];
          st.sel = j;
        };
        if (b.type === "image") {
          const rep = el("button", "换图", { type: "button", title: "更换图片", "aria-label": "更换图片" });
          rep.addEventListener("click", (e) => {
            e.stopPropagation();
            yxcPickImage(st, (imgId) => {
              yxcHistCommit(st);
              b.image_id = imgId;
              mark();
              yxcHistCommit(st);
              rerender();
            });
          });
          bar.append(rep);
        }
        act("↑", "上移", () => mv(-1));
        act("↓", "下移", () => mv(1));
        act("⧉", "复制一份", () => (doc.blocks.splice(i + 1, 0, yxClone(b)), (st.sel = i + 1)));
        act(
          "✕",
          "删除",
          () => {
            doc.blocks.splice(i, 1);
            st.sel = null;
            notice("已删除，可以按“撤销”恢复");
          },
          "is-del",
        );
        wrap.append(bar);
      }
      bodyHost.append(wrap);

      const txt = yxcText([b]);
      const holes = txt.match(/【待填(?:[：:][^】\n]{0,200})?】/gu) || [];
      const fl = st.flags.filter((f) => f.quote && txt.includes(f.quote));
      if (holes.length || fl.length) {
        const w = el("div", null, { class: "yxv-flagnote" });
        for (const h of holes) w.append(el("span", h.replace(/^【待填[：:]?|】$/g, "") || "待补充具体信息", { class: "yxv-flag is-warn", title: "待填写" }));
        for (const f of fl) {
          const [t, tone] = YXC_FLAG[f.kind] || [f.kind, "is-warn"];
          const chip = el("span", t + "：" + f.quote.slice(0, 30), { class: "yxv-flag " + tone, title: f.text });
          w.append(chip);
        }
        if (fl.length) {
          const x = el("button", "知道了", { type: "button" });
          x.addEventListener("click", (e) => {
            e.stopPropagation();
            st.flags = st.flags.filter((f) => !fl.includes(f));
            rerender();
          });
          w.append(x);
        }
        bodyHost.append(w);
      }
      const miss = st.unsupported.filter((q) => q && txt.includes(q));
      if (miss.length) {
        const w = el("div", null, { class: "yxv-miss" });
        const t = el("div");
        t.append(el("strong", miss.length + " 处在资料里找不到依据"), el("span", "：" + miss.map((q) => "“" + q + "”").join("、") + "。请补进机构档案，或改掉这几句。"));
        const x = el("button", "知道了", { type: "button" });
        x.addEventListener("click", (e) => {
          e.stopPropagation();
          st.unsupported = st.unsupported.filter((y) => !miss.includes(y));
          rerender();
        });
        w.append(t, x);
        bodyHost.append(w);
      }
    });
    return bodyHost;
  };

  // 按四大场景渲染专属视觉画布
  if (normType === "article") {
    // 场景 1：公众号富文本长图文专栏
    const mast = el("div", null, { class: "yxc-masthead" });
    const mastBar = el("div", null, { class: "yxc-mast-bar" });
    const mastLeft = el("div", null, { class: "yxc-mast-left" });
    const mastLockup = yxcBrandLockupDom(AV, { variant: "bar", inverse: true });
    if (mastLockup) mastLeft.append(mastLockup, el("span", "·", { class: "yxc-mast-sep", "aria-hidden": "true" }));
    const colNode = yxcPlainEditable("span", AV.column, AV.columnDefault, (v) => ((yxcArt(st).column = yxcSliceCp(v, 20)), mark()), ro, "yxc-mast-col yx-eyebrow", 20);
    mastLeft.append(colNode);
    mastBar.append(mastLeft, el("span", String(AV.date).slice(0, 4) + " · 专刊", { class: "yxc-mast-year yx-num" }));
    mast.append(mastBar);
    const hero = makeHeroImg("260px");
    if (hero) mast.append(hero);
    mast.append(
      yxcEditableTitle(st, ro, mark, "未命名公众号标题"),
      el("p", AV.author + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : ""), { class: "yxv-art-meta" }),
    );
    art.append(mast, makeBody());
    const cta = makeCtaCard("article");
    if (cta) art.append(cta);
  } else if (normType === "moments") {
    // 场景 2：朋友圈单图精修主画布 + 底部九宫格导航 + 6 套版式模板
    yxcRenderMomentsStudio(art, st, AV, ro, mark, rerender);
  } else if (normType === "xhs") {
    // 场景 3：小红书 1–9 页 3:4 多图卡自由编排（零重叠）+ 独立种草配文与话题
    const model = yxcXhsParse(doc);
    const totalCards = 1 + model.slides.length;
    if (st.xhsSlideIdx >= model.slides.length) st.xhsSlideIdx = Math.max(-1, model.slides.length - 1);
    const deckWrap = el("div", null, { class: "yxc-xhs-deck-wrap" });

    const deckBar = el("div", null, { class: "yxc-xhs-toolbar" });
    deckBar.append(el("span", "共 " + totalCards + " / 9 张 3:4 图卡", { class: "yx-badge is-rose yx-num" }));
    const pushBlankOrDrySlide = () => {
      yxcHistCommit(st);
      const fromBlank = !!st.isBlank && !model.slides.length && !String(model.caption || "").trim();
      st.isBlank = false;
      model.slides.push({
        title: fromBlank ? "" : "0" + (model.slides.length + 1) + " 核心要点拆解",
        imageId: null,
        items: fromBlank ? ["", ""] : ["", ""],
        text: "",
      });
      st.xhsSlideIdx = model.slides.length - 1;
      yxcXhsSync(doc, model);
      mark();
      yxcHistCommit(st);
      rerender();
    };
    if (!ro) {
      const addDryBtn = button("＋ 新增干货页", pushBlankOrDrySlide);
      addDryBtn.disabled = totalCards >= 9;

      const addPhotoBtn = button("＋ 新增实景图文页", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          st.isBlank = false;
          model.slides.push({
            title: "",
            imageId: imgId,
            items: [""],
            text: "",
          });
          st.xhsSlideIdx = model.slides.length - 1;
          yxcXhsSync(doc, model);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      addPhotoBtn.disabled = totalCards >= 9;

      const addCtaBtn = button("＋ 新增预约尾页", () => {
        yxcHistCommit(st);
        st.isBlank = false;
        model.slides.push({
          title: "体验预约与校区指南",
          imageId: null,
          items: [
            AV.eventTime ? "开放时段：" + AV.eventTime : "",
            AV.address ? "校区地址：" + AV.address : "",
          ].filter(Boolean),
          text: "",
        });
        if (!model.slides[model.slides.length - 1].items.length) model.slides[model.slides.length - 1].items = [""];
        st.xhsSlideIdx = model.slides.length - 1;
        yxcXhsSync(doc, model);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      addCtaBtn.disabled = totalCards >= 9;

      const smartBtn = button("从配文智能拆页", () => {
        const nextSlides = yxcXhsSlidesFromCaption(model.caption);
        if (!nextSlides?.length) return notice("请先在下方配文区输入几行正文内容，再点智能拆页");
        yxcHistCommit(st);
        st.isBlank = false;
        const prevImgs = model.slides.map((s) => s.imageId).filter(Boolean);
        nextSlides.forEach((s, idx) => {
          if (prevImgs[idx]) s.imageId = prevImgs[idx];
        });
        model.slides = nextSlides;
        st.xhsSlideIdx = 0;
        yxcXhsSync(doc, model);
        mark();
        yxcHistCommit(st);
        rerender();
        notice("已按配文拆分为 " + (1 + nextSlides.length) + " 张不重叠的 3:4 图卡", "success");
      });

      deckBar.append(addDryBtn, addPhotoBtn, addCtaBtn, smartBtn);
    }
    deckWrap.append(deckBar);

    const deck = el("div", null, { class: "yxc-xhs-deck" });
    const xhsCardNodes = [];
    const setActiveXhsCard = (nextSi, rwTarget) => {
      st.xhsSlideIdx = nextSi;
      st.xhsRewriteTarget = rwTarget;
      for (const [nodeSi, node] of xhsCardNodes) {
        node.classList.toggle("is-active-card", nodeSi === nextSi);
      }
      if (st.aiTab === "rewrite" && !st.aiCollapsed) rerender();
    };
    const mkCardOp = (txt, title, fn, disabled, cls) => {
      const b = el("button", txt, { type: "button", title, "aria-label": title, class: cls || "" });
      b.disabled = !!disabled;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fn();
      });
      return b;
    };

    const isXhsCoverOverflow = () => {
      const tLen = [...yxInlinePlain(doc.title || "")].length;
      const hLen = [...String(model.coverHook || "").trim()].length;
      return AV.headerId ? tLen > 52 || hLen > 48 || tLen + hLen > 88 : tLen > 74 || hLen > 72;
    };
    const isXhsSlideOverflow = (sl, idx) => {
      if (!sl) return false;
      const isLast = idx === model.slides.length - 1;
      const hasBottomCta = isLast && (AV.hasQr || (AV.footer.address !== false && (AV.contactName || AV.contactPhone || AV.address || AV.eventTime)));
      const rawItems = (sl.items || []).map((s) => yxInlinePlain(s || "").trim()).filter(Boolean);
      if (!rawItems.length) return [...String(sl.title || "")].length > 38;
      if (rawItems.length > 5) return true;
      const titleLines = Math.max(1, Math.ceil([...String(sl.title || "")].length / 19));
      let curY = 178 + Math.min(2, titleLines) * 60 + 44;
      if (sl.imageId) {
        const slCfg = yxcGetPhotoLayout(st, "xhs_slide", idx, sl.imageId);
        const compact = rawItems.length >= 4 || (hasBottomCta && rawItems.length >= 3);
        const imgH = slCfg.customH ? Math.round(slCfg.height * 0.74) : compact ? 200 : 310;
        curY += imgH + (compact ? 24 : 30);
      }
      const bottomLimit = hasBottomCta ? 1098 : 1264;
      const availH = Math.max(180, bottomLimit - curY);
      let needH = 0;
      for (const it of rawItems) {
        const estLines = Math.max(1, Math.ceil([...it].length / 26));
        needH += Math.max(58, estLines * 37 + 22);
      }
      needH += (rawItems.length - 1) * 10;
      return needH > availH || titleLines > 2;
    };

    // P1：3:4 封面卡（零冗余要点堆叠，严格限高防大图碰撞）
    const cover = el("div", null, { class: "yxc-xhs-card is-cover" + (st.xhsSlideIdx === -1 ? " is-active-card" : "") });
    xhsCardNodes.push([-1, cover]);
    cover.addEventListener("click", () => setActiveXhsCard(-1, "cover"));
    const coverOps = el("div", null, { class: "yxc-xhs-card-ops yxc-xhs-cover-top" });
    coverOps.append(el("span", "P1 封面", { class: "yxc-xhs-badge" }));
    const coverOpBtns = el("div", null, { class: "yxv-btnrow" });
    if (!ro) {
      coverOpBtns.append(mkCardOp(AV.headerId ? "换封面图" : "＋ 封面图", "选择或更换封面图", pickHeader, false, "yxc-xhs-picbtn"));
      if (AV.headerId) {
        coverOpBtns.append(
          mkCardOp(
            "移除图",
            "移除封面配图",
            () => {
              yxcHistCommit(st);
              yxcArt(st).header_image_id = null;
              mark();
              yxcHistCommit(st);
              rerender();
            },
            false,
            "yxc-xhs-picbtn",
          ),
        );
      }
    }
    coverOpBtns.append(mkCardOp("⬇ 单张", "单独下载 P1 封面图卡", () => yxcExportXhsSlide(st, 0).catch((e) => notice(e.message || "导出失败")), false, "yxc-xhs-picbtn"));
    coverOps.append(coverOpBtns);
    cover.append(coverOps);

    const coverMain = el("div", null, { class: "yxc-xhs-cover-main" });
    coverMain.style.setProperty("flex", "1 1 auto");
    coverMain.style.setProperty("min-height", "0");
    coverMain.style.setProperty("display", "flex");
    coverMain.style.setProperty("flex-direction", "column");
    coverMain.style.setProperty("justify-content", "center");
    coverMain.style.setProperty("gap", "8px");
    coverMain.style.setProperty("overflow-y", "auto");

    const eyebrowRow = el("div", null, { class: "yxc-xhs-eyebrow-row" });
    const xhsCoverLockup = yxcBrandLockupDom(AV, { variant: "xhs-cover", inverse: true });
    if (xhsCoverLockup) eyebrowRow.append(xhsCoverLockup);
    const sticker = yxcPlainEditable("span", AV.column, "选班避坑指南", (v) => ((yxcArt(st).column = yxcSliceCp(v, 20)), mark()), ro, "yxc-xhs-sticker", 20);
    eyebrowRow.append(sticker);
    coverMain.append(eyebrowRow);

    if (AV.headerId) {
      const covCfg = yxcGetPhotoLayout(st, "xhs_cover");
      const covDomH = Math.round(covCfg.height * yxcPhotoDomScale("xhs_cover")) + "px";
      const covContain = covCfg.fit === "contain";
      const cMedia = el("div", null, {
        class: "yxc-xhs-cover-media" + (ro ? "" : " is-clickable") + (covContain ? " is-contain" : ""),
        "data-photo-key": "xhs_cover",
      });
      cMedia.style.setProperty("position", "relative");
      cMedia.style.setProperty("width", "100%");
      cMedia.style.setProperty("--yxc-photo-h", covDomH);
      cMedia.style.setProperty("--yxc-pan-x", covCfg.panX + "%");
      cMedia.style.setProperty("--yxc-pan-y", covCfg.panY + "%");
      cMedia.style.setProperty("height", "var(--yxc-photo-h)");
      cMedia.style.setProperty("max-height", "44%");
      cMedia.style.setProperty("overflow", "hidden");
      cMedia.style.setProperty("border-radius", "10px");
      cMedia.style.setProperty("flex-shrink", "0");
      if (covContain) {
        cMedia.style.setProperty("background", "rgba(20, 16, 30, 0.18)");
        const bgIm = el("img", null, { src: yxcMedia(AV.headerId), alt: "", "aria-hidden": "true" });
        bgIm.style.setProperty("position", "absolute");
        bgIm.style.setProperty("inset", "0");
        bgIm.style.setProperty("width", "100%");
        bgIm.style.setProperty("height", "100%");
        bgIm.style.setProperty("object-fit", "cover");
        bgIm.style.setProperty("filter", "blur(12px)");
        bgIm.style.setProperty("transform", "scale(1.12)");
        bgIm.style.setProperty("opacity", "0.28");
        bgIm.style.setProperty("pointer-events", "none");
        cMedia.append(bgIm);
      }
      const cIm = el("img", null, { src: yxcMedia(AV.headerId), alt: "小红书封面主图" });
      cIm.style.setProperty("position", "relative");
      cIm.style.setProperty("width", "100%");
      cIm.style.setProperty("height", "100%");
      cIm.style.setProperty("object-fit", covContain ? "contain" : "cover");
      if (!covContain) cIm.style.setProperty("object-position", "var(--yxc-pan-x) var(--yxc-pan-y)");
      cIm.style.setProperty("display", "block");
      cMedia.append(cIm);
      if (!ro) cMedia.addEventListener("click", pickHeader);
      coverMain.append(cMedia);
    }

    const covWarnPill = el("div", "字数偏多，导出图卡可能截断，建议精简或拆到下一页", {
      class: "yxv-flag is-warn yxc-xhs-overflow-pill",
      role: "status",
    });
    covWarnPill.hidden = !isXhsCoverOverflow();
    coverMain.append(yxcEditableTitle(st, ro, mark, "输入小红书 3:4 封面大标题", "yxc-xhs-title"));
    const hookEl = yxcPlainEditable(
      "p",
      model.coverHook,
      ro ? "" : "＋ 点击补充一句封面副标题钩子（可选）",
      (v) => {
        if (v.trim()) st.isBlank = false;
        model.coverHook = v;
        yxcXhsSync(doc, model);
        covWarnPill.hidden = !isXhsCoverOverflow();
        mark();
      },
      ro,
      "yxc-xhs-hook",
      60,
      true,
    );
    if (!ro || model.coverHook) coverMain.append(hookEl);
    coverMain.append(covWarnPill);
    cover.append(coverMain);

    const brandBar = el("div", null, { class: "yxc-xhs-brandbar" });
    brandBar.append(el("span", AV.author), el("span", AV.eventTime || AV.date, { class: "yx-num" }));
    cover.append(brandBar);
    deck.append(cover);

    if (!model.slides.length && !ro) {
      const emptySlide = el("div", null, { class: "yxc-xhs-empty-slide" });
      emptySlide.append(
        el("strong", "当前仅 P1 空白封面卡"),
        el("p", "未预填任何示范干货或标签。可手动新增内页，或去右侧 AI 按槽位起草 P2/P3 与配文。", { class: "v-muted" }),
      );
      const esActs = el("div", null, { class: "yxv-btnrow" });
      esActs.append(button("＋ 新增干货页", pushBlankOrDrySlide, "primary"));
      if (enabled("ai", "use")) {
        esActs.append(
          button("去右侧 AI 按槽位起草 ›", () => {
            st.aiCollapsed = false;
            st.aiTab = "draft";
            rerender();
            setTimeout(() => shellRef().querySelector(".yxc-ai-brief-input")?.focus(), 20);
          }),
        );
      }
      emptySlide.append(esActs);
      deck.append(emptySlide);
    }

    // P2 .. PN：3:4 干货与实景内页卡
    model.slides.forEach((slide, si) => {
      const pageNum = si + 2;
      const isLastSlide = si === model.slides.length - 1;
      const card = el("div", null, { class: "yxc-xhs-card is-slide" + (st.xhsSlideIdx === si ? " is-active-card" : "") });
      xhsCardNodes.push([si, card]);
      card.addEventListener("click", () => setActiveXhsCard(si, "slide"));

      const ops = el("div", null, { class: "yxc-xhs-card-ops yxc-xhs-slide-head" });
      ops.append(el("span", "P" + pageNum + " / " + totalCards, { class: "yxc-xhs-badge yxc-xhs-sticker is-soft yx-num" }));
      const opRow = el("div", null, { class: "yxv-btnrow" });
      if (!ro) {
        opRow.append(
          mkCardOp(
            "←",
            "前移一页",
            () => {
              if (si === 0) return;
              yxcHistCommit(st);
              [model.slides[si - 1], model.slides[si]] = [model.slides[si], model.slides[si - 1]];
              st.xhsSlideIdx = si - 1;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            },
            si === 0,
          ),
          mkCardOp(
            "→",
            "后移一页",
            () => {
              if (si >= model.slides.length - 1) return;
              yxcHistCommit(st);
              [model.slides[si + 1], model.slides[si]] = [model.slides[si], model.slides[si + 1]];
              st.xhsSlideIdx = si + 1;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            },
            si >= model.slides.length - 1,
          ),
          mkCardOp("配图", slide.imageId ? "更换本页配图" : "给本页添加配图", () =>
            yxcPickImage(st, (imgId) => {
              yxcHistCommit(st);
              slide.imageId = imgId;
              st.xhsSlideIdx = si;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          ),
          ...(slide.imageId
            ? [
                mkCardOp("去图", "移除本页配图", () => {
                  yxcHistCommit(st);
                  slide.imageId = null;
                  yxcXhsSync(doc, model);
                  mark();
                  yxcHistCommit(st);
                  rerender();
                }),
              ]
            : []),
          mkCardOp(
            "复制",
            "复制这一页",
            () => {
              if (totalCards >= 9) return;
              yxcHistCommit(st);
              model.slides.splice(si + 1, 0, yxClone(slide));
              st.xhsSlideIdx = si + 1;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            },
            totalCards >= 9,
          ),
        );
      }
      opRow.append(mkCardOp("⬇", "单独下载 P" + pageNum + " 图卡", () => yxcExportXhsSlide(st, si + 1).catch((e) => notice(e.message || "导出失败"))));
      if (!ro) {
        opRow.append(
          mkCardOp(
            "✕",
            "删除这一页",
            () => {
              yxcHistCommit(st);
              model.slides.splice(si, 1);
              st.xhsSlideIdx = Math.max(-1, Math.min(model.slides.length - 1, si));
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            },
            false,
            "is-del",
          ),
        );
      }
      ops.append(opRow);
      card.append(ops);

      const innerMain = el("div", null, { class: "yxc-xhs-slide-main" });
      innerMain.style.setProperty("flex", "1 1 auto");
      innerMain.style.setProperty("min-height", "0");
      innerMain.style.setProperty("display", "flex");
      innerMain.style.setProperty("flex-direction", "column");
      innerMain.style.setProperty("gap", "8px");
      innerMain.style.setProperty("overflow-y", "auto");

      const overflowPill = el("div", "字数偏多，导出图卡可能截断，建议精简或拆到下一页", {
        class: "yxv-flag is-warn yxc-xhs-overflow-pill",
        role: "status",
      });
      overflowPill.hidden = !isXhsSlideOverflow(slide, si);

      const sTitle = yxcPlainEditable(
        "h2",
        slide.title,
        "输入本页小标题",
        (v) => {
          slide.title = v;
          yxcXhsSync(doc, model);
          overflowPill.hidden = !isXhsSlideOverflow(slide, si);
          mark();
        },
        ro,
        "yxc-xhs-slide-title",
        36,
      );
      innerMain.append(sTitle);

      if (slide.imageId) {
        const slCfg = yxcGetPhotoLayout(st, "xhs_slide", si, slide.imageId);
        const slDomH = Math.round(slCfg.height * yxcPhotoDomScale("xhs_slide")) + "px";
        const slContain = slCfg.fit === "contain";
        const sMedia = el("figure", null, {
          class: "yxc-xhs-slide-media" + (ro ? "" : " is-clickable") + (slContain ? " is-contain" : ""),
          "data-photo-key": "xhs_slide_" + si,
        });
        sMedia.style.setProperty("position", "relative");
        sMedia.style.setProperty("width", "100%");
        sMedia.style.setProperty("--yxc-photo-h", slDomH);
        sMedia.style.setProperty("--yxc-pan-x", slCfg.panX + "%");
        sMedia.style.setProperty("--yxc-pan-y", slCfg.panY + "%");
        sMedia.style.setProperty("height", "var(--yxc-photo-h)");
        sMedia.style.setProperty("max-height", "var(--yxc-photo-h)");
        sMedia.style.setProperty("overflow", "hidden");
        sMedia.style.setProperty("border-radius", "10px");
        sMedia.style.setProperty("flex-shrink", "0");
        if (slContain) {
          sMedia.style.setProperty("background", "rgba(20, 16, 30, 0.14)");
          const bgIm = el("img", null, { src: yxcMedia(slide.imageId), alt: "", "aria-hidden": "true" });
          bgIm.style.setProperty("position", "absolute");
          bgIm.style.setProperty("inset", "0");
          bgIm.style.setProperty("width", "100%");
          bgIm.style.setProperty("height", "100%");
          bgIm.style.setProperty("object-fit", "cover");
          bgIm.style.setProperty("filter", "blur(12px)");
          bgIm.style.setProperty("transform", "scale(1.12)");
          bgIm.style.setProperty("opacity", "0.26");
          bgIm.style.setProperty("pointer-events", "none");
          sMedia.append(bgIm);
        }
        const sIm = el("img", null, { src: yxcMedia(slide.imageId), alt: slide.title || "内页配图", loading: "lazy" });
        sIm.style.setProperty("position", "relative");
        sIm.style.setProperty("width", "100%");
        sIm.style.setProperty("height", "100%");
        sIm.style.setProperty("object-fit", slContain ? "contain" : "cover");
        if (!slContain) sIm.style.setProperty("object-position", "var(--yxc-pan-x) var(--yxc-pan-y)");
        sIm.style.setProperty("display", "block");
        sMedia.append(sIm);
        if (!ro) {
          sMedia.append(el("figcaption", "点击换图"));
          sMedia.addEventListener("click", (e) => {
            e.stopPropagation();
            st.xhsSlideIdx = si;
            yxcPickImage(st, (imgId) => {
              yxcHistCommit(st);
              slide.imageId = imgId;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            });
          });
        }
        innerMain.append(sMedia);
      }

      const slideBody = el("div", null, { class: "yxc-xhs-slide-body" });
      slide.items = Array.isArray(slide.items) && slide.items.length ? slide.items : [""];
      slide.items.forEach((pt, pi) => {
        const itemRow = el("div", null, { class: "yxc-xhs-point-row" });
        itemRow.append(el("b", String(pi + 1).padStart(2, "0"), { class: "yx-num" }));
        const ptSpan = yxcPlainEditable(
          "span",
          yxInlinePlain(pt),
          "点击输入要点内容",
          (v) => {
            if (v.trim()) st.isBlank = false;
            slide.items[pi] = v;
            yxcXhsSync(doc, model);
            overflowPill.hidden = !isXhsSlideOverflow(slide, si);
            mark();
          },
          ro,
          "yxc-xhs-point-text",
          100,
          true,
        );
        ptSpan.style.setProperty("flex", "1");
        ptSpan.style.setProperty("min-width", "0");
        itemRow.append(ptSpan);
        if (!ro && slide.items.length > 1) {
          itemRow.append(
            mkCardOp(
              "✕",
              "删除这条要点",
              () => {
                yxcHistCommit(st);
                slide.items.splice(pi, 1);
                yxcXhsSync(doc, model);
                mark();
                yxcHistCommit(st);
                rerender();
              },
              false,
              "yxc-xhs-pt-del",
            ),
          );
        }
        slideBody.append(itemRow);
      });

      slideBody.append(overflowPill);

      if (!ro) {
        const ptActions = el("div", null, { class: "yxv-btnrow yxc-xhs-pt-actions" });
        if (slide.items.length < 5) {
          ptActions.append(
            mkCardOp("＋ 加一条要点", "在本页增加一条要点", () => {
              yxcHistCommit(st);
              st.isBlank = false;
              slide.items.push("");
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          );
        }
        const dense = slide.items.length >= 4 || slide.items.join("").length > 130 || isXhsSlideOverflow(slide, si);
        if (dense && totalCards < 9 && slide.items.length >= 2) {
          ptActions.append(
            mkCardOp("拆到下一页 ›", "将后半部分要点自动拆到新的一页图卡，避免版面拥挤", () => {
              yxcHistCommit(st);
              const splitAt = Math.ceil(slide.items.length / 2);
              const overflowItems = slide.items.splice(splitAt);
              model.slides.splice(si + 1, 0, {
                title: (slide.title || "核心要点") + "（续）",
                imageId: null,
                items: overflowItems,
                text: "",
              });
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          );
        }
        slideBody.append(ptActions);
      }

      innerMain.append(slideBody);
      card.append(innerMain);

      const slideFoot = el("div", null, { class: "yxc-xhs-slide-foot" + (isLastSlide ? " is-cta" : "") });
      const footLockup = yxcBrandLockupDom(AV, "xhs-foot");
      if (isLastSlide) {
        const ctaLeft = el("div", null, { class: "yxc-xhs-cta-left" });
        if (footLockup) ctaLeft.append(footLockup);
        const contactTxt = [AV.contactName, AV.contactPhone, AV.address].filter(Boolean).join(" · ") || AV.author + " · 评论或私信预约体验课";
        ctaLeft.append(el("small", contactTxt));
        slideFoot.append(ctaLeft);
        if (AV.footer.qr !== false && AV.hasQr) {
          const miniQr = el("img", null, { src: AV.qrSrc, alt: "二维码", class: "yxc-xhs-miniqr" });
          miniQr.style.setProperty("width", "46px");
          miniQr.style.setProperty("height", "46px");
          miniQr.style.setProperty("object-fit", "contain");
          miniQr.style.setProperty("flex-shrink", "0");
          if (!ro) {
            miniQr.style.setProperty("cursor", "pointer");
            miniQr.addEventListener("click", () =>
              yxcPickImage(st, (imgId) => {
                yxcHistCommit(st);
                yxcArt(st).qr_image_id = imgId;
                mark();
                yxcHistCommit(st);
                rerender();
              }),
            );
          }
          slideFoot.append(miniQr);
        }
      } else {
        if (footLockup) slideFoot.append(footLockup);
        else slideFoot.append(el("small", AV.author));
        slideFoot.append(el("small", String(pageNum).padStart(2, "0") + " / " + String(totalCards).padStart(2, "0") + " · 左滑 ›", { class: "yx-num" }));
      }
      card.append(slideFoot);
      deck.append(card);
    });

    deckWrap.append(deck);

    // 独立小红书配文与话题编辑区
    const copyBox = el("div", null, { class: "yxc-xhs-copy" });
    const copyHead = el("div", null, { class: "yxc-xhs-copy-head" });
    const calcCapLen = (s) => String(s || "").replace(/\s/g, "").length;
    const capCount = el("small", calcCapLen(model.caption) + " / 1000 字", { class: "v-muted yx-num" });
    copyHead.append(el("span", "小红书笔记配文与话题（独立编辑，不挤占上方图卡空间）", { class: "yx-eyebrow" }), capCount);
    const capTa = yxcArea(
      model.caption || "",
      "小红书笔记配文与话题",
      (v) => {
        if (v.trim()) st.isBlank = false;
        model.caption = yxcSliceCp(v, 1000);
        yxcXhsSync(doc, model);
        capCount.textContent = calcCapLen(model.caption) + " / 1000 字";
        mark();
      },
      ro,
      5,
      { maxLen: 1000, stripAngles: true },
    );
    capTa.placeholder = "在此编写小红书笔记正文、互动引导与 #话题标签（复制种草配文时将复制此处内容）…";
    capTa.addEventListener("focus", () => {
      st.xhsRewriteTarget = "caption";
      if (doc.blocks.length) st.sel = doc.blocks.length - 1;
    });
    copyBox.append(copyHead, capTa);

    if (!ro) {
      const tagBar = el("div", null, { class: "yxc-xhs-tags" });
      tagBar.append(el("small", "快捷加话题：", { class: "v-muted" }));
      for (const tg of ["#艺术启蒙", "#少儿美育", "#琴童日常", "#选班不踩坑", "#体验课预约", "#周末去哪儿"]) {
        const chip = el("button", tg, { type: "button", class: "yxv-scene-chip" });
        chip.addEventListener("click", () => {
          if (String(model.caption || "").includes(tg)) return notice("配文中已包含 " + tg);
          yxcHistCommit(st);
          const cur = String(model.caption || "").trimEnd();
          const sep = !cur ? "" : /#[^\s#]+$/.test(cur) ? " " : "\n\n";
          model.caption = yxcSliceCp(cur + sep + tg, 1000);
          capTa.value = model.caption;
          capTa.dispatchEvent(new Event("input"));
          yxcHistCommit(st);
        });
        tagBar.append(chip);
      }
      copyBox.append(tagBar);
    }

    art.append(deckWrap, copyBox);
  } else if (yxcPosterLayout(doc) !== "invite") {
    // 场景 4A：海报渠道 · 9:16 主视觉海报（招生 / 喜报）
    const frame = el("div", null, { class: "yxc-poster-frame" });
    const inner = el("div", null, { class: "yxc-poster-inner" });
    const topRow = el("div", null, { class: "yxc-poster-top" });
    const posterLockup = yxcBrandLockupDom(AV, { variant: "poster", inverse: true, editableAuthor: { st, ro, mark } });
    const brandNode = posterLockup || yxcPlainEditable("span", AV.author, "机构名称", (v) => ((yxcArt(st).author = yxcSliceCp(v, 20)), mark()), ro, "yxc-poster-brand", 20);
    const pillNode = yxcPlainEditable("span", AV.column, AV.columnDefault, (v) => ((yxcArt(st).column = yxcSliceCp(v, 20)), mark()), ro, "yxc-poster-pill", 20);
    topRow.append(brandNode, pillNode);
    inner.append(topRow);
    const hero = makeHeroImg("220px", "poster");
    if (hero) inner.append(hero);
    const heroText = el("div", null, { class: "yxc-poster-hero" });
    heroText.append(yxcEditableTitle(st, ro, mark, "春季艺术潜能测评周"));
    if (!ro || AV.eventTime) {
      heroText.append(
        yxcPlainEditable(
          "p",
          AV.eventTime ? "✦ " + AV.eventTime + " ✦" : "",
          "＋ 点击补充活动时段（如：周六至周日 · 限额预约）",
          (v) => {
            yxcArt(st).event_time = yxcSliceCp(v.replace(/^[✦\s]+|[✦\s]+$/g, ""), 100);
            mark();
          },
          ro,
          "yxc-poster-time yxv-art-meta",
          100,
        ),
      );
    }
    inner.append(heroText, makeBody());
    const cta = makeCtaCard("poster");
    if (cta) inner.append(cta);
    frame.append(inner);
    art.append(frame);
  } else {
    // 场景 4B：海报渠道 · 礼仪邀请函（演出 / 音乐会 / 开放日）
    const frame = el("div", null, { class: "yxc-invite-frame" });
    const inner = el("div", null, { class: "yxc-invite-inner" });
    const headBox = el("div", null, { class: "yxc-invite-head" });
    const inviteEmblem = yxcBrandLockupDom(AV, { variant: "emblem", subText: "诚挚邀约 · INVITATION" });
    if (inviteEmblem) headBox.append(inviteEmblem);
    else headBox.append(el("p", "✦ 诚挚邀约 · INVITATION ✦", { class: "yxc-invite-kicker" }));
    const hero = makeHeroImg("220px", "event_invite");
    if (hero) headBox.append(hero);
    headBox.append(
      yxcEditableTitle(st, ro, mark, "春季师生音乐沙龙诚挚邀约"),
      el("p", AV.author + (AV.column && AV.column !== "诚挚邀约" ? " · " + AV.column : ""), { class: "yxv-art-meta yxc-invite-host" }),
    );
    const metaCard = el("div", null, { class: "yxc-invite-meta-card" });
    const curContact = [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ");
    for (const [k, node] of [
      [
        "活动时间",
        yxcPlainEditable("strong", AV.eventTime, AV.date + "（点击填写具体活动时段）", (v) => ((yxcArt(st).event_time = yxcSliceCp(v, 100)), mark()), ro, "yxc-invite-meta-v", 100),
      ],
      [
        "举办场馆",
        yxcPlainEditable("strong", AV.address, "点击直接填写举办场馆地址", (v) => ((yxcArt(st).address = yxcSliceCp(v, 200)), mark()), ro, "yxc-invite-meta-v", 200),
      ],
      [
        "席位咨询",
        yxcPlainEditable(
          "strong",
          curContact,
          "点击直接填写顾问称呼与电话",
          (v) => {
            const parts = v
              .split(/[·｜|]/)
              .map((s) => s.trim())
              .filter(Boolean);
            if (parts.length >= 2) {
              yxcArt(st).contact_name = yxcSliceCp(parts[0], 60);
              yxcArt(st).contact_phone = yxcSliceCp(parts.slice(1).join(" "), 60);
            } else {
              const m = v.match(/^([^\d+]{1,20}?)\s+([+\d][\d\s-]{4,})$/);
              if (m) {
                yxcArt(st).contact_name = yxcSliceCp(m[1].trim(), 60);
                yxcArt(st).contact_phone = yxcSliceCp(m[2].trim(), 60);
              } else if (/^\+?\d[\d\s-]{5,}$/.test(v.trim())) {
                yxcArt(st).contact_phone = yxcSliceCp(v.trim(), 60);
              } else {
                yxcArt(st).contact_name = yxcSliceCp(v.trim(), 60);
              }
            }
            mark();
          },
          ro,
          "yxc-invite-meta-v",
          100,
        ),
      ],
    ]) {
      const r = el("div", null, { class: "yxc-invite-meta-row" });
      r.append(el("span", k, { class: "yxc-invite-meta-k" }), node);
      metaCard.append(r);
    }
    inner.append(headBox, metaCard, makeBody());
    const cta = makeCtaCard("invite");
    if (cta) inner.append(cta);
    frame.append(inner);
    art.append(frame);
  }

  stage.append(art);
  mid.append(stage);
}

// ---------- 右侧：三步线性可控槽位 AI 助手与防打架落笔引擎 ----------
function yxcMakeOutlineRow(raw, idx, ch) {
  const slot = raw?.slot || "body:" + (idx + 1);
  const tpl = ch === "moments" && slot.startsWith("card:") ? yxcInferMomentsTpl(raw, parseInt(slot.split(":")[1], 10) || 0) : undefined;
  const pts = Array.isArray(raw?.points)
    ? raw.points.map((x) => yxcPlainClamp(String(x ?? "").trim(), 120)).filter(Boolean)
    : typeof raw?.points === "string"
      ? raw.points
          .split(/[\n；;，,]+/)
          .map((x) => yxcPlainClamp(x.trim(), 120))
          .filter(Boolean)
      : [];
  const defTitle =
    raw?.title ||
    raw?.label ||
    (ch === "moments" && slot.startsWith("card:")
      ? "第 " + ((parseInt(slot.split(":")[1], 10) || 0) + 1) + " 格 · " + (YXC_MOMENTS_TPLS.find((t) => t.id === tpl)?.label || "方图")
      : "第 " + (idx + 1) + " 节");
  return {
    key: String(raw?.key || "slot_" + slot.replace(/[^a-z0-9_]/gi, "_") + "_" + idx),
    slot,
    ...(tpl ? { tpl } : {}),
    title: yxcPlainClamp(defTitle, 80),
    required: raw?.required !== undefined ? Boolean(raw.required) : idx < 2,
    points: pts,
    status: raw?.status || "idle",
    draftBlocks: Array.isArray(raw?.draftBlocks) ? raw.draftBlocks : null,
    draftCard: raw?.draftCard || null,
    suggestionId: raw?.suggestionId || null,
    basis: Array.isArray(raw?.basis) ? raw.basis : [],
    flags: Array.isArray(raw?.flags) ? raw.flags : [],
    warnings: Array.isArray(raw?.warnings) ? raw.warnings : [],
    errorMsg: raw?.errorMsg || "",
  };
}

function yxcEnsureSlotOutline(st, forceSyncCards = false) {
  const doc = st.doc;
  const ch = yxcSlotChannel(doc?.type);
  if (Array.isArray(st.outline) && st.outline.length && st.outlineChannel === ch && !forceSyncCards) {
    return st.outline;
  }
  const prevBySlot = new Map((st.outlineChannel === ch ? st.outline || [] : []).map((r) => [r.slot, r]));
  let specs = [];
  if (ch === "moments") {
    const curCards = Array.isArray(doc?.article?.moments_cards) && doc.article.moments_cards.length ? doc.article.moments_cards : null;
    if (curCards) {
      specs = [
        { slot: "caption", label: "朋友圈短配文", required: true },
        ...curCards.map((c, i) => {
          const tplLabel = YXC_MOMENTS_TPLS.find((t) => t.id === c.tpl)?.label || c.tpl;
          return {
            slot: "card:" + i,
            tpl: c.tpl,
            label: c.title ? yxcSliceCp(c.title, 26) : "第 " + (i + 1) + " 格 · " + tplLabel,
            required: i < 2,
          };
        }),
      ];
    } else {
      specs = YXC_CHANNEL_SLOTS.moments;
    }
  } else if (ch === "xhs") {
    const xm = !st.isBlank && doc?.blocks?.length ? yxcXhsParse(doc) : { slides: [] };
    if (xm.slides.length) {
      specs = [
        { slot: "cover", label: "3:4 封面钩子", required: true },
        ...xm.slides.map((s, i) => ({
          slot: "slide:" + i,
          label: s.title ? yxcSliceCp(s.title, 26) : "P" + (i + 2) + " 核心干货页",
          required: i === 0,
        })),
        { slot: "caption", label: "笔记配文与话题", required: true },
      ];
    } else {
      specs = YXC_CHANNEL_SLOTS.xhs;
    }
  } else {
    specs = YXC_CHANNEL_SLOTS[ch] || YXC_CHANNEL_SLOTS.article;
  }
  st.outline = specs.map((sp, idx) => {
    const old = prevBySlot.get(sp.slot);
    const merged = old ? { ...old, tpl: sp.tpl || old.tpl, title: old.title || sp.label } : sp;
    return yxcMakeOutlineRow(merged, idx, ch);
  });
  st.outlineChannel = ch;
  return st.outline;
}

function yxcHydrateOutlineFromSections(st, rawSections, sg) {
  const doc = st.doc;
  const ch = yxcSlotChannel(doc?.type);
  const sugTitle = sg?.payload?.title_suggestion ?? sg?.payload?.title;
  if (typeof sugTitle === "string" && sugTitle.trim()) {
    st.titleSuggestion = yxcPlainClamp(sugTitle.trim(), 80);
  }
  const list = Array.isArray(rawSections) ? rawSections : [];
  if (!list.length) return yxcEnsureSlotOutline(st, true);

  if (ch === "moments") {
    const hasExplicitCardSlot = list.some((s) => /^card:\d+$/.test(String(s?.slot || "")));
    if (!hasExplicitCardSlot) {
      const base = yxcEnsureSlotOutline(st, true);
      const flatPts = list.flatMap((s) => (Array.isArray(s?.points) ? s.points : s?.title ? [s.title] : [])).filter(Boolean);
      if (base[0] && list[0]) {
        base[0].points = Array.isArray(list[0].points) && list[0].points.length ? list[0].points.slice(0, 3) : [list[0].title].filter(Boolean);
      }
      base.slice(1).forEach((cardRow, idx) => {
        const pt = flatPts[idx + 1] || flatPts[idx % Math.max(1, flatPts.length)];
        if (pt) cardRow.points = [yxcPlainClamp(String(pt), 120)];
      });
      st.outlineChannel = ch;
      st.outlineNotice = "";
      return base;
    }
  }

  const used = new Set();
  const out = [];
  list.forEach((sec, idx) => {
    const slot = yxcInferSlot(doc?.type, sec, idx, list.length, used);
    if (slot === "title" && Array.isArray(sec?.points) && sec.points[0]) {
      st.titleSuggestion = yxcPlainClamp(String(sec.points[0]).trim(), 80);
      if (list.length >= 4) return;
    }
    const cardMatch = ch === "moments" ? /^card:(\d+)$/.exec(slot) : null;
    const existTpl = cardMatch ? doc?.article?.moments_cards?.[Number(cardMatch[1])]?.tpl : undefined;
    out.push(
      yxcMakeOutlineRow(
        {
          key: sec?.key || "slot_" + slot.replace(/[^a-z0-9_]/gi, "_") + "_" + idx,
          slot,
          tpl: sec?.tpl || existTpl,
          title: sec?.title || sec?.label,
          required: sec?.required,
          points: sec?.points,
          suggestionId: sg?.id || null,
        },
        out.length,
        ch,
      ),
    );
  });

  if (!out.length) return yxcEnsureSlotOutline(st, true);
  st.outline = out;
  st.outlineChannel = ch;
  st.outlineNotice = "";
  return out;
}

function yxcSlotBadgeLabel(type, row) {
  const ch = yxcSlotChannel(type);
  const s = row?.slot || "";
  if (s === "title") return "主标题";
  if (ch === "article") {
    if (s === "lead") return "导语槽";
    if (s === "cta") return "文末引导";
    const m = /^body:(\d+)$/.exec(s);
    return m ? "章节 " + m[1] : "正文槽";
  }
  if (ch === "moments") {
    if (s === "caption") return "发圈配文";
    const m = /^card:(\d+)$/.exec(s);
    const tplName = YXC_MOMENTS_TPLS.find((t) => t.id === row?.tpl)?.short || "方图";
    return m ? "第 " + (Number(m[1]) + 1) + " 格 · " + tplName : "九宫格";
  }
  if (ch === "xhs") {
    if (s === "cover") return "P1 封面钩子";
    if (s === "caption") return "笔记配文";
    const m = /^slide:(\d+)$/.exec(s);
    return m ? "P" + (Number(m[1]) + 2) + " 图卡" : "3:4 图卡";
  }
  if (ch === "poster") {
    return { kicker: "导语副标", points: "核心卖点", cta: "行动号召" }[s] || "海报槽";
  }
  return { invite: "邀约导语", when_where: "时间场馆", agenda: "流程表格", rsvp: "席位预约" }[s] || "邀请函槽";
}

function yxcSlotTargetShort(type, row) {
  const ch = yxcSlotChannel(type);
  const s = row?.slot || "";
  if (s === "title") return "文档标题";
  if (ch === "moments") {
    if (s === "caption") return "短配文";
    const m = /^card:(\d+)$/.exec(s);
    return m ? "第 " + (Number(m[1]) + 1) + " 格" : "此格";
  }
  if (ch === "xhs") {
    if (s === "cover") return "P1 封面钩子";
    if (s === "caption") return "笔记配文";
    const m = /^slide:(\d+)$/.exec(s);
    return m ? "P" + (Number(m[1]) + 2) + " 图卡" : "此页";
  }
  return yxcSliceCp(row?.title || yxcSlotBadgeLabel(type, row), 10);
}

function yxcNormHeadingKey(s) {
  return String(s || "")
    .replace(/^\s*(?:0?[1-9]|[1-9][0-9]|[一二三四五六七八九十]+)\s*[.、:：·\-—)]\s*/u, "")
    .replace(/[\s\p{P}\p{S}]/gu, "")
    .toLowerCase();
}

function yxcStripDupHeading(blocks, title) {
  const out = yxClone(blocks || []);
  const tk = yxcNormHeadingKey(title);
  while (out[0]?.type === "heading") {
    const hk = yxcNormHeadingKey(out[0].text);
    if (!hk || (tk && (hk === tk || hk.includes(tk) || tk.includes(hk)))) {
      out.shift();
    } else break;
  }
  return out;
}

function yxcDetectUntaggedArticleCtaIdx(doc) {
  const blocks = doc?.blocks || [];
  if (blocks.length < 2) return -1;
  const lastIdx = blocks.length - 1;
  const last = blocks[lastIdx];
  if (!last || yxcBlockSlotMap.get(last) != null) return -1;
  if (last.type === "paragraph" && /【.*预约|扫码联系|预约体验|试听体验|报名咨询|预留时段|联系顾问/.test(last.text || "")) {
    return lastIdx;
  }
  return -1;
}

function yxcFindArticleSlotRange(st, row) {
  const doc = st.doc;
  const blocks = doc?.blocks || [];
  if (!blocks.length || !row) return null;
  const slot = row.slot;

  // 1. 优先命中内存 WeakMap 槽位锚点（重命名标题后再次覆盖仍 100% 精准命中）
  let firstTag = -1;
  let lastTag = -1;
  for (let i = 0; i < blocks.length; i++) {
    if (yxcBlockSlotMap.get(blocks[i]) === slot) {
      if (firstTag < 0) firstTag = i;
      lastTag = i;
    }
  }
  if (firstTag >= 0) return [firstTag, lastTag + 1];

  const firstH2 = blocks.findIndex((b) => b.type === "heading" && b.level !== 3);
  const untaggedCtaIdx = yxcDetectUntaggedArticleCtaIdx(doc);

  // 2. 按槽位已记录标题或当前大纲标题匹配未绑定给其他槽位的 H2 章节范围
  const targetTitle = String(st.slotTitles?.[slot] || row.title || "").trim();
  const targetNorm = yxcNormHeadingKey(targetTitle);
  if (targetTitle) {
    const hIdx = blocks.findIndex((b) => {
      if (b.type !== "heading" || b.level === 3) return false;
      const tagged = yxcBlockSlotMap.get(b);
      if (tagged && tagged !== slot) return false;
      const bt = String(b.text || "").trim();
      if (bt === targetTitle) return true;
      const bn = yxcNormHeadingKey(bt);
      return Boolean(targetNorm && bn && bn === targetNorm);
    });
    if (hIdx >= 0) {
      let end = hIdx + 1;
      while (end < blocks.length && !(blocks[end].type === "heading" && blocks[end].level !== 3)) {
        if (slot !== "cta" && (yxcBlockSlotMap.get(blocks[end]) === "cta" || end === untaggedCtaIdx)) break;
        end++;
      }
      return [hIdx, end];
    }
  }

  // 3. 结构化兜底：导语槽匹配首个 H2 之前的引言块；行动引导槽匹配文末预约段；body:k 按稳定章节序号匹配第 k 个未绑定模板章节
  if (slot === "lead") {
    if (firstH2 > 0 && yxcBlockSlotMap.get(blocks[0]) == null) return [0, firstH2];
    if (firstH2 < 0 && blocks.length === 1 && blocks[0]?.type === "quote" && yxcBlockSlotMap.get(blocks[0]) == null) return [0, 1];
    return null;
  }
  if (slot === "cta") {
    if (untaggedCtaIdx >= 0) return [untaggedCtaIdx, untaggedCtaIdx + 1];
    return null;
  }
  const mBody = /^body:(\d+)$/.exec(slot);
  if (mBody) {
    const ord = parseInt(mBody[1], 10) || 1;
    const otherTitles = new Set(
      (st.outline || [])
        .filter((r) => r.slot !== slot)
        .flatMap((r) => [String(r.title || "").trim(), String(st.slotTitles?.[r.slot] || "").trim()])
        .filter(Boolean),
    );
    const bodyH2s = [];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.type === "heading" && b.level !== 3) {
        const taggedSlot = yxcBlockSlotMap.get(b);
        if (taggedSlot === "lead" || taggedSlot === "cta") continue;
        let end = i + 1;
        while (end < blocks.length && !(blocks[end].type === "heading" && blocks[end].level !== 3)) {
          if (yxcBlockSlotMap.get(blocks[end]) === "cta" || end === untaggedCtaIdx) break;
          end++;
        }
        bodyH2s.push({ range: [i, end], taggedSlot, hTxt: String(b.text || "").trim() });
      }
    }
    const cand = bodyH2s[ord - 1];
    if (cand && !cand.taggedSlot && !otherTitles.has(cand.hTxt)) return cand.range;
  }
  return null;
}

function yxcFindPosterSlotRange(st, row) {
  const doc = st.doc;
  const blocks = doc?.blocks || [];
  if (!blocks.length || !row) return null;
  const ch = yxcSlotChannel(doc.type);
  const slot = row.slot;

  let firstTag = -1;
  let lastTag = -1;
  for (let i = 0; i < blocks.length; i++) {
    if (yxcBlockSlotMap.get(blocks[i]) === slot) {
      if (firstTag < 0) firstTag = i;
      lastTag = i;
    }
  }
  if (firstTag >= 0) return [firstTag, lastTag + 1];

  const isFree = (i) => yxcBlockSlotMap.get(blocks[i]) == null;
  if (ch === "poster") {
    if (slot === "kicker") {
      const qi = blocks.findIndex((b, i) => isFree(i) && b.type === "quote");
      return qi >= 0 ? [qi, qi + 1] : null;
    }
    if (slot === "points") {
      const li = blocks.findIndex((b, i) => isFree(i) && b.type === "list");
      return li >= 0 ? [li, li + 1] : null;
    }
    if (slot === "cta") {
      for (let i = blocks.length - 1; i >= 0; i--) {
        if (isFree(i) && blocks[i].type === "paragraph") return [i, i + 1];
      }
    }
    return null;
  }

  // event_invite
  const tblIdx = blocks.findIndex((b) => b.type === "table");
  if (slot === "invite") {
    const qi = blocks.findIndex((b, i) => isFree(i) && b.type === "quote");
    return qi >= 0 ? [qi, qi + 1] : null;
  }
  if (slot === "agenda") {
    return tblIdx >= 0 && isFree(tblIdx) ? [tblIdx, tblIdx + 1] : null;
  }
  if (slot === "when_where") {
    const bound = tblIdx >= 0 ? tblIdx : blocks.length;
    const pi = blocks.findIndex((b, i) => i < bound && isFree(i) && b.type === "paragraph");
    return pi >= 0 ? [pi, pi + 1] : null;
  }
  if (slot === "rsvp") {
    const minIdx = tblIdx >= 0 ? tblIdx + 1 : 0;
    for (let i = blocks.length - 1; i >= minIdx; i--) {
      if (isFree(i) && blocks[i].type === "paragraph") return [i, i + 1];
    }
  }
  return null;
}

function yxcCanonicalInsertIdx(st, row, findRangeFn) {
  const outline = Array.isArray(st.outline) && st.outline.length ? st.outline : yxcEnsureSlotOutline(st);
  const myIdx = outline.findIndex((r) => r.slot === row.slot || r.key === row.key);
  if (myIdx > 0) {
    for (let i = myIdx - 1; i >= 0; i--) {
      const prevRange = findRangeFn(st, outline[i]);
      if (prevRange) return prevRange[1];
    }
  }
  if (myIdx >= 0) {
    for (let i = myIdx + 1; i < outline.length; i++) {
      const nextRange = findRangeFn(st, outline[i]);
      if (nextRange) return nextRange[0];
    }
  }
  return st.doc?.blocks?.length || 0;
}

function yxcHasSlotOnCanvas(st, row) {
  const doc = st.doc;
  if (!doc || !row) return false;
  if (row.slot === "title") return Boolean(String(doc.title || "").trim());
  const ch = yxcSlotChannel(doc.type);
  if (ch === "moments") {
    if (row.slot === "caption") return Boolean(yxcMomentsGetCaption(doc).trim());
    const m = /^card:(\d+)$/.exec(row.slot);
    if (!m) return false;
    const c = doc.article?.moments_cards?.[Number(m[1])];
    return Boolean(c && (c.title || c.body || c.kicker || (c.items && c.items.some(Boolean))));
  }
  if (ch === "xhs") {
    if (!doc.blocks?.length) return false;
    const xm = yxcXhsParse(doc);
    if (row.slot === "cover") return Boolean(xm.coverHook?.trim());
    if (row.slot === "caption") return Boolean(xm.caption?.trim());
    const m = /^slide:(\d+)$/.exec(row.slot);
    const s = m ? xm.slides[Number(m[1])] : null;
    return Boolean(s && (s.title?.trim() || (s.items && s.items.some((x) => String(x || "").trim()))));
  }
  if (ch === "article") return Boolean(yxcFindArticleSlotRange(st, row));
  return Boolean(yxcFindPosterSlotRange(st, row));
}

function yxcBlocksToMomentsCard(blocks, tpl = "cover", fallbackTitle = "") {
  const lines = [];
  const listItems = [];
  for (const b of blocks || []) {
    if (!b) continue;
    if (b.type === "list") {
      for (const it of b.items || []) {
        const c = yxInlinePlain(it).trim();
        if (c) listItems.push(yxcPlainClamp(c, 80));
      }
    } else if (b.type === "table") {
      for (const r of (b.rows || []).slice(1)) {
        const c = r.map((x) => yxInlinePlain(x).trim()).filter(Boolean).join(" · ");
        if (c) listItems.push(yxcPlainClamp(c, 80));
      }
    } else if (b.text) {
      for (const ln of yxInlinePlain(b.text).split(/\n+/)) {
        const c = ln.trim();
        if (c) lines.push(c);
      }
    }
  }
  if (tpl === "checklist") {
    const items = listItems.length ? listItems.slice(0, 4) : lines.slice(1, 5).map((x) => yxcPlainClamp(x, 80));
    return yxcCleanMomentsCard(
      {
        tpl: "checklist",
        kicker: "",
        title: yxcPlainClamp(lines[0] || fallbackTitle || "核心亮点", 80),
        body: "",
        badge: "",
        items: items.length ? items : lines[0] ? [yxcPlainClamp(lines[0], 80)] : [],
      },
      "checklist",
    );
  }
  const joinedSegs = lines.length === 1 && /[｜|]/.test(lines[0]) ? lines[0].split(/[｜|]/).map((s) => s.trim()).filter(Boolean) : lines;
  return yxcCleanMomentsCard(
    {
      tpl,
      kicker: joinedSegs.length >= 3 ? yxcPlainClamp(joinedSegs[0], 30) : "",
      title: yxcPlainClamp(joinedSegs.length >= 3 ? joinedSegs[1] : joinedSegs[0] || fallbackTitle || "", 80),
      body: yxcPlainClamp((joinedSegs.length >= 3 ? joinedSegs.slice(2) : joinedSegs.slice(1)).concat(listItems).join("\n"), 300),
      badge: tpl === "metric" ? yxcPlainClamp((joinedSegs.join(" ").match(/\d+\s*[%％席名岁天期]|一等奖|金奖|满分/) || [""])[0], 30) : "",
      items: [],
    },
    tpl,
  );
}

function yxcBuildPosterSlotBlocks(ch, row, rawDraft) {
  const slot = row.slot;
  const cleaned = yxcClean(yxcStripDupHeading(rawDraft, row.title));
  if (slot === "agenda") {
    const existingTbl = cleaned.find((b) => b.type === "table" && Array.isArray(b.rows) && b.rows.length);
    if (existingTbl) {
      const cols = Math.max(2, ...existingTbl.rows.map((r) => r.length));
      const normRows = existingTbl.rows.map((r) => {
        const padded = [...r, ...Array(Math.max(0, cols - r.length)).fill("")].slice(0, cols);
        return padded.map((c) => yxcSafeInline(c, 3000));
      });
      if (normRows.length === 1) normRows.unshift(["时段", "环节安排"]);
      return [{ type: "table", rows: normRows }];
    }
    const rawLines = [];
    for (const b of cleaned) {
      if (b.type === "list") {
        for (const it of b.items || []) if (yxInlinePlain(it).trim()) rawLines.push(yxInlinePlain(it).trim());
      } else if (b.text) {
        for (const ln of yxInlinePlain(b.text).split(/\n+/)) if (ln.trim()) rawLines.push(ln.trim());
      }
    }
    const rows = [["时段", "环节安排"]];
    for (const ln of rawLines.slice(0, 8)) {
      const m =
        ln.match(/^([^｜|]{1,24}?)\s*[｜|]\s*(.+)$/) ||
        ln.match(/^(\d{1,2}:\d{2}(?:\s*[-–~—]\s*\d{1,2}:\d{2})?)\s*(?:[｜|：:—\-]\s*|\s+)(.+)$/) ||
        ln.match(/^([^｜|：:\s]{1,18})\s*[：—]\s*(.+)$/);
      if (m) rows.push([yxcSafeInline(m[1].trim(), 3000), yxcSafeInline(m[2].trim(), 3000)]);
      else rows.push(["流程", yxcSafeInline(ln, 3000)]);
    }
    if (rows.length === 1) rows.push(["待定", "环节安排"]);
    return [{ type: "table", rows }];
  }

  if (slot === "points") {
    const existList = cleaned.find((b) => b.type === "list" && b.items?.length);
    if (existList) {
      return [{ type: "list", ordered: false, items: existList.items.slice(0, 6).map((x) => yxcSafeInline(x, 3000)) }];
    }
    const items = [];
    for (const b of cleaned) {
      if (b.type === "table") {
        for (const r of (b.rows || []).slice(1)) {
          const ln = r.map((x) => yxInlinePlain(x).trim()).filter(Boolean).join(" · ");
          if (ln) items.push(yxcSafeInline(ln, 3000));
        }
      } else if (b.text) {
        for (const ln of yxInlinePlain(b.text).split(/\n+/)) {
          const s = ln.replace(/^[•·\-*\d.、\s]+/, "").trim();
          if (s) items.push(yxcSafeInline(s, 3000));
        }
      }
    }
    return [{ type: "list", ordered: false, items: items.length ? items.slice(0, 6) : [yxcSafeInline(row.title || "", 3000)] }];
  }

  const textJoined = cleaned
    .map((b) => {
      if (b.type === "list") return (b.items || []).map((x) => yxInlinePlain(x).trim()).filter(Boolean).join("；");
      if (b.type === "table") return (b.rows || []).slice(1).map((r) => r.join(" · ")).join("；");
      return String(b.text || "").trim();
    })
    .filter(Boolean)
    .join("\n");

  if (slot === "kicker" || slot === "invite") {
    return [{ type: "quote", text: yxcSafeInline(textJoined, 20000) }];
  }
  return [{ type: "paragraph", text: yxcSafeInline(textJoined, 20000) }];
}

function yxcPlainFromBlocks(blocks) {
  return (blocks || [])
    .map((b) => {
      if (!b) return "";
      if (b.type === "list") return (b.items || []).map((x, i) => (b.ordered ? i + 1 + ". " : "• ") + yxInlinePlain(x)).join("\n");
      if (b.type === "table") return (b.rows || []).map((r) => r.map(yxInlinePlain).join(" | ")).join("\n");
      if (b.type === "divider" || b.type === "image") return "";
      return yxInlinePlain(b.text || "");
    })
    .filter(Boolean)
    .join("\n\n");
}

function yxcPlaceSlot(st, row, mode = "replace") {
  if (!st?.doc || !row) return null;
  const doc = st.doc;
  const ch = yxcSlotChannel(doc.type);
  const rawDraft = Array.isArray(row.draftBlocks) ? row.draftBlocks : Array.isArray(row.blocks) ? row.blocks : [];

  st.isBlank = false;
  st.slotTitles ||= {};
  yxcRecordSuggestionMeta(st, { id: row.suggestionId, basis: row.basis, flags: row.flags });

  if (row.slot === "title") {
    const firstLine = yxcPlainFromBlocks(rawDraft).split(/\n+/)[0] || row.title || "";
    doc.title = yxcPlainClamp(firstLine.trim(), 80);
    row.status = "placed";
    return { slot: "title" };
  }

  if (ch === "moments") {
    if (row.slot === "caption") {
      const capTxt = yxcPlainClamp(yxcPlainFromBlocks(rawDraft).trim(), 20000);
      const prevCap = yxcMomentsGetCaption(doc);
      const nextCap = mode === "append" && prevCap ? yxcPlainClamp(prevCap + "\n" + capTxt, 20000) : capTxt;
      yxcMomentsSync(st, nextCap);
      st.sel = 0;
      st.canvasFocusSel = "caption";
      row.status = "placed";
      return { slot: "caption", startIdx: 0, count: 1 };
    }
    const mCard = /^card:(\d+)$/.exec(row.slot);
    const cIdx = mCard ? Math.max(0, Math.min(8, Number(mCard[1]))) : 0;
    const art = yxcArt(st);
    if (!Array.isArray(art.moments_cards)) art.moments_cards = [];
    while (art.moments_cards.length <= cIdx) {
      const spec = (st.outline || []).find((r) => r.slot === "card:" + art.moments_cards.length);
      art.moments_cards.push(yxcMomentsEmptyCard(spec?.tpl || "cover"));
    }
    const prev = art.moments_cards[cIdx];
    const tpl = row.draftCard?.tpl || row.tpl || prev?.tpl || "cover";
    const draft = row.draftCard ? yxClone(row.draftCard) : yxcBlocksToMomentsCard(rawDraft, tpl, row.title);
    const items =
      tpl === "checklist"
        ? (mode === "append" ? [...(prev?.items || []), ...(draft.items || [])] : draft.items || []).map((x) => yxcPlainClamp(x, 80)).filter(Boolean).slice(0, 4)
        : [];
    const body =
      tpl === "checklist"
        ? ""
        : mode === "append" && prev?.body
          ? yxcPlainClamp(prev.body + "\n" + (draft.body || ""), 300)
          : yxcPlainClamp(draft.body || "", 300);
    art.moments_cards[cIdx] = yxcCleanMomentsCard(
      {
        tpl,
        kicker: draft.kicker ?? "",
        title: draft.title ?? "",
        body,
        badge: draft.badge ?? "",
        items,
        image_id: prev?.image_id || null,
        pan_y: prev?.pan_y ?? 50,
        fit: prev?.fit || "cover",
      },
      tpl,
    );
    st.mCardIdx = cIdx;
    st.canvasFocusSel = row.slot;
    yxcMomentsSync(st);
    row.status = "placed";
    return { slot: row.slot, mCardIdx: cIdx };
  }

  if (ch === "xhs") {
    const model = yxcXhsParse(doc);
    if (row.slot === "cover") {
      const stripped = yxcStripDupHeading(rawDraft, "3:4封面钩子");
      const lines = yxcPlainFromBlocks(stripped.length ? stripped : rawDraft)
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      let hookTxt = lines.join(" ");
      if (!String(doc.title || "").trim() && lines.length >= 2 && lines[0].length <= 32) {
        doc.title = yxcPlainClamp(lines[0], 80);
        hookTxt = lines.slice(1).join(" ");
      }
      model.coverHook = mode === "append" && model.coverHook ? yxcPlainClamp(model.coverHook + " " + hookTxt, 60) : yxcPlainClamp(hookTxt, 60);
      st.canvasFocusSel = "cover";
    } else if (row.slot.startsWith("slide:")) {
      const sIdx = Math.max(0, Math.min(7, parseInt(row.slot.split(":")[1], 10) || 0));
      while (model.slides.length <= sIdx) {
        model.slides.push({ title: "", imageId: null, items: [], text: "" });
      }
      const prevSlide = model.slides[sIdx];
      let sTitle = row.title || "";
      const copyDraft = yxClone(rawDraft);
      if (copyDraft[0]?.type === "heading" && yxInlinePlain(copyDraft[0].text).trim()) {
        sTitle = yxInlinePlain(copyDraft.shift().text).trim();
      }
      sTitle = sTitle.replace(/^P\d+\s*[·:：]?\s*/i, "").trim();
      const sItems = [];
      for (const b of copyDraft) {
        if (b.type === "list") {
          for (const it of b.items || []) {
            const c = yxInlinePlain(it).trim();
            if (c) sItems.push(yxcPlainClamp(c, 100));
          }
        } else if (b.type === "table") {
          for (const r of (b.rows || []).slice(1)) {
            const c = r.map((x) => yxInlinePlain(x).trim()).filter(Boolean).join(" · ");
            if (c) sItems.push(yxcPlainClamp(c, 100));
          }
        } else if (b.text) {
          for (const ln of yxInlinePlain(b.text).split(/\n+/)) {
            const c = ln.replace(/^[•·\-*\d.、\s]+/, "").trim();
            if (c) sItems.push(yxcPlainClamp(c, 100));
          }
        }
      }
      const prevKeep = (prevSlide.items || []).filter((x) => String(x || "").trim());
      model.slides[sIdx] = {
        title: mode === "append" && prevSlide.title ? prevSlide.title : yxcPlainClamp(sTitle || prevSlide.title || "核心干货", 36),
        imageId: prevSlide.imageId || null,
        items: mode === "append" ? [...prevKeep, ...sItems].slice(0, 5) : sItems.length ? sItems.slice(0, 5) : [""],
        text: "",
      };
      st.canvasFocusSel = row.slot;
    } else {
      const capTxt = yxcPlainClamp(yxcPlainFromBlocks(rawDraft).trim(), 1000);
      model.caption = mode === "append" && model.caption ? yxcSliceCp(model.caption.trimEnd() + "\n\n" + capTxt, 1000) : capTxt;
      st.canvasFocusSel = "caption";
    }
    yxcXhsSync(doc, model);
    row.status = "placed";
    return { slot: row.slot };
  }

  if (ch === "poster" || ch === "event_invite") {
    doc.blocks ||= [];
    const built = yxcBuildPosterSlotBlocks(ch, row, rawDraft);
    const tagAll = (arr) => {
      for (const b of arr) yxcBlockSlotMap.set(b, row.slot);
      return arr;
    };
    if (mode === "after_sel") {
      const at = st.sel != null && st.sel >= 0 && st.sel < doc.blocks.length ? st.sel + 1 : doc.blocks.length;
      const tagged = tagAll(built);
      doc.blocks.splice(at, 0, ...tagged);
      st.sel = at;
      st.canvasFocusSel = true;
      row.status = "placed";
      return { slot: row.slot, startIdx: at, count: tagged.length };
    }
    const range = yxcFindPosterSlotRange(st, row);
    if (mode === "append" && range) {
      const curBlk = doc.blocks[range[0]];
      if (row.slot === "points" && curBlk?.type === "list" && built[0]?.type === "list") {
        curBlk.items = [...(curBlk.items || []), ...built[0].items].slice(0, 10);
        yxcBlockSlotMap.set(curBlk, row.slot);
        st.sel = range[0];
      } else if (row.slot === "agenda" && curBlk?.type === "table" && built[0]?.type === "table") {
        curBlk.rows = [...(curBlk.rows || []), ...built[0].rows.slice(1)].slice(0, 20);
        yxcBlockSlotMap.set(curBlk, row.slot);
        st.sel = range[0];
      } else {
        const tagged = tagAll(built);
        doc.blocks.splice(range[1], 0, ...tagged);
        st.sel = range[1];
      }
      st.canvasFocusSel = true;
      row.status = "placed";
      return { slot: row.slot, startIdx: st.sel, count: 1 };
    }
    const tagged = tagAll(built);
    if (range) {
      doc.blocks.splice(range[0], range[1] - range[0], ...tagged);
      st.sel = range[0];
    } else {
      const insAt = yxcCanonicalInsertIdx(st, row, yxcFindPosterSlotRange);
      doc.blocks.splice(insAt, 0, ...tagged);
      st.sel = insAt;
    }
    st.canvasFocusSel = true;
    row.status = "placed";
    return { slot: row.slot, startIdx: st.sel, count: tagged.length };
  }

  // article 渠道：按槽位精准覆盖或追加，绝不堆叠旧段落或盲推文末
  doc.blocks ||= [];
  const bodyOnly = yxcClean(yxcStripDupHeading(rawDraft, row.title));
  const safeBody = bodyOnly.length ? bodyOnly : [{ type: row.slot === "lead" ? "quote" : "paragraph", text: "" }];
  const needHeading =
    row.slot === "lead"
      ? Boolean(row.title && !/^(导语|引言|开篇|前言)$/.test(row.title.trim()))
      : row.slot === "cta"
        ? Boolean(row.title && !/^(行动引导|行动号召|文末引导|结尾引导)$/.test(row.title.trim()))
        : true;

  const tagAll = (arr) => {
    for (const b of arr) yxcBlockSlotMap.set(b, row.slot);
    return arr;
  };

  if (mode === "after_sel") {
    const at = st.sel != null && st.sel >= 0 && st.sel < doc.blocks.length ? st.sel + 1 : doc.blocks.length;
    const full = tagAll(needHeading ? [{ type: "heading", level: 2, text: yxcSafeInline(row.title || "核心章节", 20000) }, ...safeBody] : safeBody);
    doc.blocks.splice(at, 0, ...full);
    st.sel = at;
    st.canvasFocusSel = true;
    row.status = "placed";
    return { slot: row.slot, startIdx: at, count: full.length };
  }

  const range = yxcFindArticleSlotRange(st, row);
  if (mode === "append" && range) {
    const appBlocks = tagAll(safeBody);
    doc.blocks.splice(range[1], 0, ...appBlocks);
    st.sel = range[1];
    st.canvasFocusSel = true;
    row.status = "placed";
    return { slot: row.slot, startIdx: range[1], count: appBlocks.length };
  }

  const fullBlocks = tagAll(needHeading ? [{ type: "heading", level: 2, text: yxcSafeInline(row.title || "核心章节", 20000) }, ...safeBody] : safeBody);
  st.slotTitles[row.slot] = row.title || "";
  if (range) {
    doc.blocks.splice(range[0], range[1] - range[0], ...fullBlocks);
    st.sel = range[0];
  } else {
    const insAt = yxcCanonicalInsertIdx(st, row, yxcFindArticleSlotRange);
    doc.blocks.splice(insAt, 0, ...fullBlocks);
    st.sel = insAt;
  }
  st.canvasFocusSel = true;
  row.status = "placed";
  return { slot: row.slot, startIdx: st.sel, count: fullBlocks.length };
}

function yxcApplySlotPlacement(st, row, mode, mark, rerender) {
  yxcHistCommit(st);
  yxcPlaceSlot(st, row, mode);
  mark();
  yxcHistCommit(st);
  rerender();
}

function yxcPlaceAllReadySlots(st, syncTitle = false) {
  const allRows = st.outline || [];
  const ready = allRows.filter((r) => r.status === "ready" && (r.draftBlocks?.length || r.draftCard));
  if (!ready.length) return 0;
  const doc = st.doc;
  const ch = yxcSlotChannel(doc?.type);
  if (syncTitle && st.titleSuggestion) {
    doc.title = yxcPlainClamp(st.titleSuggestion, 80);
  }
  const nonTitleRows = allRows.filter((r) => r.slot !== "title");
  const allContentReady = nonTitleRows.length > 0 && nonTitleRows.every((r) => (r.status === "ready" || r.status === "placed") && (r.draftBlocks?.length || r.draftCard || r.status === "placed"));

  // 当全篇大纲槽位整体覆盖时，清理超出新大纲槽位数的旧模板残余块/宫格/内页卡，同时保留已上传图片
  if (allContentReady && nonTitleRows.every((r) => r.status === "ready")) {
    if (ch === "article" || ch === "poster" || ch === "event_invite") {
      doc.blocks = [];
      st.slotTitles = {};
    } else if (ch === "moments") {
      const cardRows = nonTitleRows.filter((r) => r.slot.startsWith("card:"));
      if (cardRows.length && Array.isArray(doc.article?.moments_cards) && doc.article.moments_cards.length > cardRows.length) {
        const maxIdx = Math.max(...cardRows.map((r) => parseInt(r.slot.split(":")[1], 10) || 0));
        doc.article.moments_cards = doc.article.moments_cards.slice(0, maxIdx + 1);
      }
    } else if (ch === "xhs") {
      const slideRows = nonTitleRows.filter((r) => r.slot.startsWith("slide:"));
      if (slideRows.length && doc.blocks?.length) {
        const model = yxcXhsParse(doc);
        const maxSlideIdx = Math.max(...slideRows.map((r) => parseInt(r.slot.split(":")[1], 10) || 0));
        if (model.slides.length > maxSlideIdx + 1) {
          model.slides = model.slides.slice(0, maxSlideIdx + 1);
          yxcXhsSync(doc, model);
        }
      }
    }
  }

  for (const r of ready) {
    yxcPlaceSlot(st, r, "replace");
  }
  return ready.length;
}

function yxcApplyOutlineScaffold(st) {
  const doc = st.doc;
  const ch = yxcSlotChannel(doc.type);
  const rows = yxcEnsureSlotOutline(st);
  st.isBlank = false;
  st.slotTitles ||= {};

  if (ch === "moments") {
    const cardRows = rows.filter((r) => r.slot.startsWith("card:"));
    yxcArt(st).moments_cards = cardRows.slice(0, 9).map((r) => {
      const tpl = r.tpl || "cover";
      const empty = yxcMomentsEmptyCard(tpl);
      if (r.title && !/^第\s*\d+\s*格/.test(r.title)) empty.title = yxcPlainClamp(r.title, 80);
      return empty;
    });
    st.mCardIdx = 0;
    yxcMomentsSync(st, "");
    return;
  }

  if (ch === "xhs") {
    const slideRows = rows.filter((r) => r.slot.startsWith("slide:"));
    const prevSlides = doc.blocks?.length ? yxcXhsParse(doc).slides : [];
    const slides = slideRows.slice(0, 8).map((r, i) => ({
      title: yxcPlainClamp(String(r.title || "").replace(/^P\d+\s*[·:：]?\s*/i, ""), 36),
      imageId: prevSlides[i]?.imageId || null,
      items: r.points?.length ? r.points.slice(0, 4).map((p) => yxcPlainClamp(p, 100)) : [""],
      text: "",
    }));
    yxcXhsSync(doc, { coverHook: "", slides, caption: "" });
    return;
  }

  if (ch === "poster" || ch === "event_invite") {
    const out = [];
    for (const r of rows) {
      if (r.slot === "title") continue;
      let blk;
      if (r.slot === "kicker" || r.slot === "invite") blk = { type: "quote", text: "" };
      else if (r.slot === "points") blk = { type: "list", ordered: false, items: r.points?.length ? r.points.slice(0, 4).map((p) => yxcSafeInline(p, 3000)) : [""] };
      else if (r.slot === "agenda") blk = { type: "table", rows: [["时段", "环节安排"], ["", ""]] };
      else blk = { type: "paragraph", text: "" };
      yxcBlockSlotMap.set(blk, r.slot);
      out.push(blk);
    }
    doc.blocks = out;
    st.sel = out.length ? 0 : null;
    return;
  }

  // article
  const out = [];
  for (const r of rows) {
    if (r.slot === "lead") {
      const q = { type: "quote", text: "" };
      yxcBlockSlotMap.set(q, "lead");
      out.push(q);
    } else if (r.slot === "cta") {
      const p = { type: "paragraph", text: "" };
      yxcBlockSlotMap.set(p, "cta");
      out.push(p);
    } else {
      const h = { type: "heading", level: 2, text: yxcSafeInline(r.title || "核心章节", 20000) };
      const p = { type: "paragraph", text: "" };
      yxcBlockSlotMap.set(h, r.slot);
      yxcBlockSlotMap.set(p, r.slot);
      st.slotTitles[r.slot] = r.title || "";
      out.push(h, p);
    }
  }
  doc.blocks = out;
  st.sel = out.length ? 0 : null;
}

function yxcBuildSlotInstruction(st, row, extraInstr = "") {
  const ch = yxcSlotChannel(st.doc?.type);
  const parts = [];
  if (st.doc?.brief?.trim()) parts.push("主题重点：" + st.doc.brief.trim());
  const targetLen = yxcGetLen(st);
  if (targetLen) parts.push("全篇目标总字数约 " + targetLen + " 字");
  if (row) {
    parts.push("当前仅撰写槽位【" + (row.title || row.slot) + "】（slot=" + row.slot + "）");
    if (row.points?.length) parts.push("本槽位要点：" + row.points.join("；"));
    if (ch === "event_invite" && row.slot === "agenda") {
      parts.push("请直接返回一个 2 列表格块（type=table，表头为“时段”与“环节安排”）");
    } else if ((ch === "poster" && row.slot === "points") || (ch === "xhs" && row.slot.startsWith("slide:"))) {
      parts.push("请返回精炼分条列表块（type=list，3 至 4 条要点，不重复标题）");
    } else if (row.slot === "kicker" || row.slot === "invite" || row.slot === "cover" || row.slot === "lead") {
      parts.push("请返回 1 段精炼吸睛的导语钩子，不要带二级小标题");
    } else if (ch === "xhs" && row.slot === "caption") {
      parts.push("请返回小红书种草正文及末尾 3 至 5 个 #话题标签");
    } else if (ch === "moments" && row.slot === "caption") {
      parts.push("请返回不超过 5 行、100 字以内的朋友圈不折叠短配文");
    }
  }
  if (extraInstr?.trim()) parts.push(extraInstr.trim());
  return yxcSliceCp(parts.join("；").replace(/[<>]/g, ""), 9000);
}

async function yxcAiGenerateOutline(st, opts = {}) {
  const rerender = opts.rerender;
  const job = yxcStartAiJob(st, "生成渠道槽位大纲", null, rerender);
  if (!job) return;
  try {
    if (!st.doc.id || st.dirty) await yxcSave(st, { silent: true });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    const ch = yxcSlotChannel(st.doc.type);
    const slotGuide = (YXC_CHANNEL_SLOTS[ch] || YXC_CHANNEL_SLOTS.article).map((s) => s.slot + "(" + s.label + ")").join("、");
    const instr = yxcSliceCp(
      [
        st.doc.brief?.trim() ? "核心重点：" + st.doc.brief.trim() : "",
        "全文约 " + yxcGetLen(st) + " 字",
        "请按当前渠道槽位规划大纲：" + slotGuide,
        opts.extraInstruction || "",
      ]
        .filter(Boolean)
        .join("；")
        .replace(/[<>]/g, ""),
      9000,
    );
    const body = {
      content_id: st.doc.id,
      instruction: instr,
      tone: st.tone || "balanced",
      ...(st.refs.trim() ? { references: yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000) } : {}),
      ...(st.aiDeep ? { tier: "deep" } : {}),
    };
    const res = await yxAi("content/outline", body, Boolean(opts.fresh), { signal: job.controller.signal });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    yxcDismissErrorToasts();
    const sg = res?.suggestions?.[0];
    if (sg?.payload?.sections?.length) {
      yxcHydrateOutlineFromSections(st, sg.payload.sections, sg);
    } else {
      yxcEnsureSlotOutline(st, true);
    }
    st.aiStep = 2;
    st.aiScrollTopZero = true;
  } finally {
    yxcFinishAiJob(st, job.token, rerender);
  }
}

async function yxcFetchSingleSlotIntoRow(st, row, job, fresh, extraInstruction = "") {
  const doc = st.doc;
  const ch = yxcSlotChannel(doc.type);
  const refs = st.refs.trim() ? yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000) : "";
  const isMomentsCard = ch === "moments" && row.slot.startsWith("card:");
  const tpl = isMomentsCard
    ? YXC_MOMENTS_TPL_IDS.has(row.tpl)
      ? row.tpl
      : "cover"
    : row.tpl && YXC_MOMENTS_TPL_IDS.has(row.tpl)
      ? row.tpl
      : undefined;

  const dedupOutline = (st.outline || [])
    .slice(0, 30)
    .filter((s, idx, arr) => s?.key && arr.findIndex((x) => x?.key === s.key) === idx)
    .map((s) => ({
      key: s.key,
      slot: s.slot,
      title: yxcPlainClamp(s.title || yxcSlotBadgeLabel(doc.type, s), 200),
      points: (s.points || []).slice(0, 20).map((p) => yxcPlainClamp(p, 500)).filter(Boolean),
    }));

  const reqBody = {
    content_id: doc.id,
    section_key: row.key,
    slot: row.slot,
    ...(tpl ? { tpl } : {}),
    section_title: yxcPlainClamp(row.title || yxcSlotBadgeLabel(doc.type, row), 200),
    section_points: (row.points || []).slice(0, 20).map((p) => yxcPlainClamp(p, 500)).filter(Boolean),
    outline: dedupOutline,
    instruction: yxcBuildSlotInstruction(st, row, extraInstruction),
    tone: st.tone || "balanced",
    ...(refs ? { references: refs } : {}),
    ...(doc.sources ? { sources: doc.sources } : {}),
    ...(st.aiDeep ? { tier: "deep" } : {}),
  };

  let sectionErr = null;
  try {
    const res = await yxAi("content/section", reqBody, fresh, { signal: job.controller.signal });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return false;
    const sg = res?.suggestions?.[0];
    const blks = sg?.payload?.blocks;
    const rawCard = sg?.payload?.card;
    if (sg && (Array.isArray(blks) || rawCard)) {
      if (isMomentsCard) {
        const cardHasText =
          rawCard &&
          (rawCard.kicker || rawCard.title || rawCard.body || rawCard.badge || (Array.isArray(rawCard.items) && rawCard.items.some(Boolean)));
        row.draftCard = cardHasText ? yxcCleanMomentsCard({ ...rawCard, tpl }, tpl) : yxcBlocksToMomentsCard(blks || [], tpl, row.title);
        row.draftBlocks = null;
      } else {
        row.draftBlocks = yxcClean(blks || []);
        row.draftCard = null;
      }
      if (row.draftBlocks?.length || row.draftCard) {
        row.suggestionId = sg.id || null;
        row.basis = sg.basis || [];
        row.flags = sg.flags || [];
        row.warnings = res.warnings || sg.warnings || [];
        row.status = "ready";
        row.errorMsg = "";
        row.errorCode = "";
        yxcDismissErrorToasts();
        return true;
      }
    }
    const emptyErr = Error("本次未返回有效草稿，请换个重点描述重试");
    emptyErr.code = "empty_suggestion";
    sectionErr = emptyErr;
  } catch (err) {
    if (
      !isMomentsCard ||
      err?.name === "AbortError" ||
      err?.code === "aborted" ||
      err?.status === 401 ||
      err?.status === 403 ||
      err?.status === 429 ||
      err?.code === "configuration_missing" ||
      err?.code === "ai_quota_exceeded" ||
      err?.code === "tenant_expired" ||
      err?.code === "rate_limited"
    ) {
      throw err;
    }
    sectionErr = err;
  }

  // 朋友圈宫格卡后备通道：当 content/section 未能产出有效卡片时，回退至 moments-cards
  if (isMomentsCard) {
    const mRes = await yxAi(
      "content/moments-cards",
      {
        content_id: doc.id,
        tier: st.aiDeep ? "deep" : "fast",
        tone: st.tone || "balanced",
        instruction: yxcBuildSlotInstruction(st, row, extraInstruction),
        ...(refs ? { references: refs } : {}),
        sources: doc.sources,
        slots: [{ tpl }],
      },
      fresh,
      { signal: job.controller.signal },
    );
    if (!yxcIsJobValid(st, job.token, job.reqType)) return false;
    const sg = mRes?.suggestions?.[0];
    const ac = sg?.payload?.cards?.[0];
    if (ac) {
      row.draftCard = yxcCleanMomentsCard({ ...ac, tpl }, tpl);
      row.draftBlocks = null;
      row.suggestionId = sg.id || null;
      row.basis = sg.basis || [];
      row.flags = sg.flags || [];
      row.warnings = mRes.warnings || sg.warnings || [];
      row.status = "ready";
      row.errorMsg = "";
      row.errorCode = "";
      yxcDismissErrorToasts();
      return true;
    }
  }

  throw sectionErr || Error("本次未返回有效草稿，请换个重点描述重试");
}

async function yxcAiGenerateSlot(st, row, opts = {}) {
  const rerender = opts.rerender;
  yxcEnsureSlotOutline(st);
  const prevStatus = row.status;
  row.status = "running";
  row.errorMsg = "";
  row.errorCode = "";
  st.aiFocusKey = row.key;
  const job = yxcStartAiJob(st, "撰写「" + (row.title || row.slot) + "」", row.key, rerender);
  if (!job) {
    row.status = prevStatus;
    return;
  }
  try {
    if (!st.doc.id || st.dirty) await yxcSave(st, { silent: true });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;
    await yxcFetchSingleSlotIntoRow(st, row, job, Boolean(opts.fresh), opts.extraInstruction || "");
    if (yxcIsJobValid(st, job.token, job.reqType)) {
      st.aiFocusKey = row.key;
    }
  } catch (err) {
    if (err?.name === "AbortError" || err?.code === "aborted" || !yxcIsJobValid(st, job.token, job.reqType)) {
      row.status = row.draftBlocks?.length || row.draftCard ? "ready" : "idle";
      row.errorMsg = "";
      row.errorCode = "";
      return;
    }
    row.status = "failed";
    row.errorCode = err?.code || "";
    row.errorMsg = err?.message || "这一节未能完成生成，本次不计次数。请点右侧重试。";
    st.aiFocusKey = row.key;
    err.handledInline = true;
    throw err;
  } finally {
    yxcFinishAiJob(st, job.token, rerender);
  }
}

async function yxcAiGenerateAllSlots(st, opts = {}) {
  const rerender = opts.rerender;
  const rows = yxcEnsureSlotOutline(st);
  const targets = opts.onlyPending ? rows.filter((r) => r.status !== "ready" && r.status !== "placed") : rows;
  if (!targets.length) return;

  const job = yxcStartAiJob(st, "批量生成全篇槽位草稿", null, rerender);
  if (!job) return;

  try {
    if (!st.doc.id || st.dirty) await yxcSave(st, { silent: true });
    if (!yxcIsJobValid(st, job.token, job.reqType)) return;

    const doc = st.doc;
    const ch = yxcSlotChannel(doc.type);
    const refs = st.refs.trim() ? yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000) : "";
    const extraInstr = opts.extraInstruction || "";

    // 1. 优先调用原子全篇槽位接口 content/draft（全渠道规范 { slot, key, title, tpl } 契约，避免无 slot 触发 422）
    let handledByAtomic = false;
    try {
      for (const r of targets) {
        r.status = "running";
        r.errorMsg = "";
        r.errorCode = "";
      }
      rerender?.();

      const seenSlots = new Set();
      const seenKeys = new Set();
      const draftSlots = [];
      for (const r of targets.slice(0, 30)) {
        if (!r?.slot || !r?.key || seenSlots.has(r.slot) || seenKeys.has(r.key)) continue;
        seenSlots.add(r.slot);
        seenKeys.add(r.key);
        const tpl =
          ch === "moments" && r.slot.startsWith("card:")
            ? YXC_MOMENTS_TPL_IDS.has(r.tpl)
              ? r.tpl
              : "cover"
            : r.tpl && YXC_MOMENTS_TPL_IDS.has(r.tpl)
              ? r.tpl
              : undefined;
        draftSlots.push({
          slot: r.slot,
          key: r.key,
          title: yxcPlainClamp(r.title || yxcSlotBadgeLabel(doc.type, r), 200),
          ...(tpl ? { tpl } : {}),
        });
      }
      const draftOutline = (st.outline || rows)
        .slice(0, 30)
        .filter((r, idx, arr) => r?.key && arr.findIndex((x) => x?.key === r.key) === idx)
        .map((r) => ({
          key: r.key,
          slot: r.slot,
          title: yxcPlainClamp(r.title || yxcSlotBadgeLabel(doc.type, r), 200),
          points: (r.points || []).slice(0, 20).map((p) => yxcPlainClamp(p, 500)).filter(Boolean),
        }));

      const draftRes = await yxAi(
        "content/draft",
        {
          content_id: doc.id,
          tier: st.aiDeep ? "deep" : "fast",
          tone: st.tone || "balanced",
          instruction: yxcBuildSlotInstruction(st, null, extraInstr),
          ...(refs ? { references: refs } : {}),
          sources: doc.sources,
          outline: draftOutline,
          ...(draftSlots.length ? { slots: draftSlots } : {}),
        },
        opts.fresh !== false,
        { signal: job.controller.signal },
      );
      if (!yxcIsJobValid(st, job.token, job.reqType)) return;
      const sg0 = draftRes?.suggestions?.[0];
      if (sg0?.payload) {
        const p = sg0.payload;
        const sugTitle = p.title_suggestion ?? p.title;
        if (typeof sugTitle === "string" && sugTitle.trim()) st.titleSuggestion = yxcPlainClamp(sugTitle.trim(), 80);
        const rawItems = Array.isArray(p.sections) ? p.sections : Array.isArray(p.slots) ? p.slots : [];
        const usedInfer = new Set();
        const slotItems = rawItems.map((it, idx) => ({
          ...it,
          normSlot: it?.slot ? (it.slot === "body" ? "body:1" : it.slot) : yxcInferSlot(doc.type, it, idx, rawItems.length, usedInfer),
        }));
        const outCards = Array.isArray(p.cards) ? p.cards : [];
        const hasCaptionTop = typeof p.caption === "string" && p.caption.trim();
        if (slotItems.length || outCards.length || hasCaptionTop) {
          let anyFilled = false;
          for (const tRow of targets) {
            const matched = slotItems.find(
              (x) =>
                x.normSlot === tRow.slot ||
                x.slot === tRow.slot ||
                (tRow.slot === "body:1" && x.slot === "body") ||
                x.key === tRow.key ||
                x.section_key === tRow.key,
            );
            const mCardIdx = ch === "moments" && tRow.slot.startsWith("card:") ? parseInt(tRow.slot.split(":")[1], 10) : -1;
            const fallbackCard = mCardIdx >= 0 ? outCards[mCardIdx] : null;
            if (matched || fallbackCard || (tRow.slot === "caption" && hasCaptionTop)) {
              if (ch === "moments" && tRow.slot.startsWith("card:")) {
                const tpl = YXC_MOMENTS_TPL_IDS.has(tRow.tpl) ? tRow.tpl : "cover";
                const srcCard = matched?.card || fallbackCard;
                const cardHasText =
                  srcCard &&
                  (srcCard.kicker || srcCard.title || srcCard.body || srcCard.badge || (Array.isArray(srcCard.items) && srcCard.items.some(Boolean)));
                tRow.draftCard = cardHasText
                  ? yxcCleanMomentsCard({ ...srcCard, tpl }, tpl)
                  : yxcBlocksToMomentsCard(matched?.blocks || [], tpl, tRow.title);
                tRow.draftBlocks = null;
              } else if (tRow.slot === "caption") {
                const cleanedBlocks = yxcClean(matched?.blocks || []);
                if (cleanedBlocks.length) {
                  tRow.draftBlocks = cleanedBlocks;
                } else if (hasCaptionTop) {
                  tRow.draftBlocks = [{ type: "paragraph", text: yxcSafeInline(p.caption.trim(), 20000) }];
                } else {
                  tRow.draftBlocks = [];
                }
                tRow.draftCard = null;
              } else {
                tRow.draftBlocks = yxcClean(matched?.blocks || []);
                tRow.draftCard = null;
              }
              if (tRow.draftBlocks?.length || tRow.draftCard) {
                tRow.suggestionId = sg0.id || null;
                tRow.basis = sg0.basis || [];
                tRow.flags = sg0.flags || [];
                tRow.warnings = draftRes.warnings || sg0.warnings || [];
                tRow.status = "ready";
                tRow.errorMsg = "";
                tRow.errorCode = "";
                anyFilled = true;
              } else {
                tRow.status = "idle";
              }
            } else {
              tRow.status = tRow.draftBlocks?.length || tRow.draftCard ? "ready" : "idle";
            }
          }
          if (anyFilled) {
            handledByAtomic = true;
            yxcDismissErrorToasts();
            st.aiFocusKey = targets[0]?.key || null;
            return;
          }
        }
      }
    } catch (err) {
      if (err?.name === "AbortError" || err?.code === "aborted") {
        for (const r of targets) r.status = r.draftBlocks?.length || r.draftCard ? "ready" : "idle";
        return;
      }
      const hardStop =
        err?.status === 401 ||
        err?.status === 403 ||
        err?.status === 429 ||
        err?.code === "configuration_missing" ||
        err?.code === "ai_quota_exceeded" ||
        err?.code === "tenant_expired" ||
        err?.code === "rate_limited";
      if (hardStop) {
        for (const r of targets) {
          r.status = "failed";
          r.errorCode = err?.code || "";
          r.errorMsg = err?.message || "批量生成未完成，本次不计次数";
        }
        return;
      }
      for (const r of targets) r.status = r.draftBlocks?.length || r.draftCard ? "ready" : "idle";
    }

    if (handledByAtomic) return;

    // 2. 朋友圈专属批量回退接口 content/moments-cards（仅在 content/draft 失败时启用）
    if (ch === "moments") {
      const cardRows = rows.filter((r) => r.slot.startsWith("card:"));
      const capRow = rows.find((r) => r.slot === "caption");
      for (const r of targets) {
        r.status = "running";
        r.errorMsg = "";
        r.errorCode = "";
      }
      rerender?.();
      try {
        const mRes = await yxAi(
          "content/moments-cards",
          {
            content_id: doc.id,
            tier: st.aiDeep ? "deep" : "fast",
            tone: st.tone || "balanced",
            instruction: yxcBuildSlotInstruction(st, null, extraInstr),
            ...(refs ? { references: refs } : {}),
            sources: doc.sources,
            slots: (cardRows.length ? cardRows : YXC_CHANNEL_SLOTS.moments.slice(1)).slice(0, 9).map((c) => ({ tpl: c.tpl || "cover" })),
          },
          opts.fresh !== false,
          { signal: job.controller.signal },
        );
        if (!yxcIsJobValid(st, job.token, job.reqType)) return;
        const sg = mRes?.suggestions?.[0];
        if (!sg?.payload) throw Error("本次未生成可用的九宫格草稿，请补充重点后再试");
        const p = sg.payload;
        if (capRow && targets.includes(capRow) && typeof p.caption === "string" && p.caption.trim()) {
          capRow.draftBlocks = [{ type: "paragraph", text: yxcSafeInline(p.caption.trim(), 20000) }];
          capRow.suggestionId = sg.id || null;
          capRow.basis = sg.basis || [];
          capRow.flags = sg.flags || [];
          capRow.warnings = mRes.warnings || sg.warnings || [];
          capRow.status = "ready";
          capRow.errorMsg = "";
          capRow.errorCode = "";
        }
        const outCards = Array.isArray(p.cards) ? p.cards : [];
        cardRows.forEach((cRow, idx) => {
          if (!targets.includes(cRow)) return;
          const ac = outCards[idx];
          if (!ac) {
            cRow.status = "idle";
            return;
          }
          const tpl = cRow.tpl || ac.tpl || "cover";
          cRow.draftCard = yxcCleanMomentsCard({ ...ac, tpl }, tpl);
          cRow.draftBlocks = null;
          cRow.suggestionId = sg.id || null;
          cRow.basis = sg.basis || [];
          cRow.flags = sg.flags || [];
          cRow.warnings = mRes.warnings || sg.warnings || [];
          cRow.status = "ready";
          cRow.errorMsg = "";
          cRow.errorCode = "";
        });
        yxcDismissErrorToasts();
        st.aiFocusKey = targets[0]?.key || null;
        return;
      } catch (err) {
        if (err?.name === "AbortError" || err?.code === "aborted") {
          for (const r of targets) r.status = r.draftBlocks?.length || r.draftCard ? "ready" : "idle";
          return;
        }
        if (err?.status !== 404) {
          for (const r of targets) {
            r.status = "failed";
            r.errorCode = err?.code || "";
            r.errorMsg = err?.message || "九宫格草稿未能完成生成，本次不计次数";
          }
          return;
        }
      }
    }

    // 3. 逐槽串行独立容错回退：每槽独立 try/catch，前序成功槽保持 ready，绝不弹全局“不计次数”遮盖成功结果
    for (const r of targets) {
      if (!yxcIsJobValid(st, job.token, job.reqType)) break;
      r.status = "running";
      r.errorMsg = "";
      r.errorCode = "";
      job.slotKey = r.key;
      job.label = "正在撰写「" + (r.title || r.slot) + "」";
      st.aiFocusKey = r.key;
      rerender?.();
      try {
        await yxcFetchSingleSlotIntoRow(st, r, job, Boolean(opts.fresh), extraInstr);
      } catch (err) {
        if (err?.name === "AbortError" || err?.code === "aborted" || !yxcIsJobValid(st, job.token, job.reqType)) {
          r.status = r.draftBlocks?.length || r.draftCard ? "ready" : "idle";
          r.errorMsg = "";
          r.errorCode = "";
          break;
        }
        r.status = "failed";
        r.errorCode = err?.code || "";
        r.errorMsg = err?.message || "本槽位未完成生成，本次不计次数";
        if (
          err?.code === "configuration_missing" ||
          err?.code === "ai_quota_exceeded" ||
          err?.code === "rate_limited" ||
          err?.code === "tenant_expired" ||
          err?.status === 401 ||
          err?.status === 403 ||
          err?.status === 429
        ) {
          break;
        }
      }
      rerender?.();
    }
    const firstReady = rows.find((r) => r.status === "ready");
    if (firstReady) st.aiFocusKey = firstReady.key;
  } finally {
    yxcFinishAiJob(st, job.token, rerender);
  }
}

function yxcResolveRewriteContext(st) {
  const doc = st?.doc;
  if (!doc) return null;
  const normType = yxcNormType(doc.type);
  if (normType === "moments") {
    const cards = yxcMomentsEnsureCards(st);
    const capTxt = yxcMomentsGetCaption(doc);
    let kind = st.rewriteMomentsTarget === "caption" ? "caption" : "card";
    if (kind === "card" && !cards.length && capTxt) kind = "caption";
    if (kind === "caption" && !capTxt && cards.length) kind = "card";
    if (kind === "card" && cards.length) {
      const mIdx = Math.max(0, Math.min(cards.length - 1, st.mCardIdx || 0));
      const card = cards[mIdx];
      yxcMomentsSync(st);
      const rawTxt =
        card.tpl === "checklist"
          ? (card.items || []).filter(Boolean).join("\n") || card.title || ""
          : String(card.body || "").trim() || String(card.title || "").trim() || "";
      const bIdx = Math.max(0, Math.min((doc.blocks?.length || 1) - 1, mIdx + 1));
      return {
        ready: Boolean(rawTxt.trim() && doc.blocks?.length),
        blockIndex: bIdx,
        text: rawTxt,
        preview: rawTxt.slice(0, 120),
        labelShort: "第 " + (mIdx + 1) + " 张方图",
        hideModes: new Set(["list", "table"]),
        targetMeta: { kind: "moments_card", cardIdx: mIdx, tpl: card.tpl },
        keyTag: "mcard:" + mIdx,
      };
    }
    if (capTxt) {
      yxcMomentsSync(st);
      return {
        ready: Boolean(doc.blocks?.length),
        blockIndex: 0,
        text: capTxt,
        preview: capTxt.slice(0, 120),
        labelShort: "发圈短配文",
        hideModes: new Set(["list", "table"]),
        targetMeta: { kind: "moments_caption" },
        keyTag: "mcap",
      };
    }
    return { ready: false, emptyHint: "请先在中间九宫格单图或短配文区输入几句文字，再选改写方式。" };
  }

  if (normType === "xhs") {
    const xm = yxcXhsParse(doc);
    let kind = st.xhsRewriteTarget || (st.xhsSlideIdx === -1 ? "cover" : "slide");
    if (kind === "slide" && (!xm.slides.length || st.xhsSlideIdx < 0)) {
      kind = String(xm.caption || "").trim() ? "caption" : "cover";
    }
    if (kind === "caption" && !String(xm.caption || "").trim() && xm.slides.length) {
      kind = "slide";
    }
    if (xm.coverHook || xm.slides.length || String(xm.caption || "").trim()) yxcXhsSync(doc, xm);
    const maxBlk = Math.max(0, (doc.blocks?.length || 1) - 1);
    if (kind === "caption") {
      const cap = String(xm.caption || "").trim();
      return {
        ready: Boolean(cap && doc.blocks?.length),
        blockIndex: maxBlk,
        text: cap,
        preview: cap.slice(0, 120),
        labelShort: "小红书笔记配文",
        hideModes: new Set(["list", "table"]),
        targetMeta: { kind: "xhs_caption" },
        keyTag: "xhscap",
      };
    }
    if (kind === "cover") {
      const covTxt = [doc.title, xm.coverHook].map((s) => String(s || "").trim()).filter(Boolean).join("\n");
      if (!doc.blocks?.length && covTxt) yxcXhsSync(doc, { ...xm, coverHook: xm.coverHook || doc.title });
      return {
        ready: Boolean(covTxt && doc.blocks?.length),
        blockIndex: 0,
        text: covTxt,
        preview: covTxt.slice(0, 120),
        labelShort: "小红书 P1 封面",
        hideModes: new Set(["list", "table"]),
        targetMeta: { kind: "xhs_cover" },
        keyTag: "xhscover",
      };
    }
    const si = Math.max(0, Math.min(xm.slides.length - 1, st.xhsSlideIdx >= 0 ? st.xhsSlideIdx : 0));
    const slide = xm.slides[si];
    const slTxt = slide ? [slide.title, ...(slide.items || []).map((x) => yxInlinePlain(x).trim()).filter(Boolean)].filter(Boolean).join("\n") : "";
    let slideBlkIdx = 0;
    let seenLists = -1;
    (doc.blocks || []).forEach((b, bi) => {
      if (b.type === "list") {
        seenLists++;
        if (seenLists === si) slideBlkIdx = bi;
      }
    });
    return {
      ready: Boolean(slTxt && doc.blocks?.length),
      blockIndex: Math.min(maxBlk, slideBlkIdx),
      text: slTxt,
      preview: slTxt.slice(0, 120),
      labelShort: "小红书 P" + (si + 2) + " 图卡",
      hideModes: new Set(["table"]),
      targetMeta: { kind: "xhs_slide", slideIdx: si },
      keyTag: "xhsslide:" + si,
    };
  }

  const i = st.sel;
  const b = i != null ? doc.blocks?.[i] : null;
  if (!b || !["paragraph", "heading", "quote", "list", "table"].includes(b.type)) {
    return { ready: false, emptyHint: "先在中间画布点选一段文字，再选改写方式。" };
  }
  const raw = yxcText([b], true);
  return {
    ready: Boolean(raw.trim()),
    blockIndex: i,
    text: raw,
    preview: yxcText([b]).slice(0, 120),
    labelShort: "第 " + (i + 1) + " 段",
    hideModes: new Set(),
    targetMeta: { kind: "block", blockIndex: i },
    keyTag: "blk:" + i,
  };
}

function yxcPanel(right, st, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  const head = el("div", null, { class: "yxv-ai-head" });
  const logo = el("span", "AI", { class: "yxv-ai-logo", "aria-hidden": "true" });
  const t = el("div");
  t.append(el("strong", "内容助手"), el("small", "艺界星途 AI", { class: "v-muted" }));
  const tier = el("div", null, { class: "yxv-tier", role: "group", "aria-label": "AI 模式" });
  for (const [k, n] of [
    [false, "快速"],
    [true, "深度"],
  ]) {
    const b = el("button", n, { type: "button", "aria-pressed": String(!!st.aiDeep === k) });
    b.disabled = Boolean(st.ai?.job);
    b.addEventListener("click", () => ((st.aiDeep = k), rerender()));
    tier.append(b);
  }
  head.append(logo, t, el("span", null, { class: "v-spacer" }), tier);
  right.append(head);

  const tabs = el("div", null, { class: "yxv-seg yxv-seg-full yxv-ai-tabs", role: "tablist" });
  for (const [k, n] of [
    ["draft", "起草"],
    ["rewrite", "改写"],
    ["check", "资料核对"],
    ["images", "配图"],
  ]) {
    const b = el("button", n, { type: "button", role: "tab", "aria-selected": String(st.aiTab === k), "aria-pressed": String(st.aiTab === k) });
    b.addEventListener("click", () => ((st.aiTab = k), rerender()));
    tabs.append(b);
  }
  right.append(tabs);

  const body = el("div", null, { class: "yxv-ai-body" });
  if (st.ai?.job) {
    const flightBar = el("div", null, { class: "yxc-ai-flight-bar", role: "status" });
    flightBar.append(
      el("span", "", { class: "yxc-ai-flight-dot", "aria-hidden": "true" }),
      el("span", st.ai.job.label || "AI 正在生成…", { class: "yxc-ai-flight-text" }),
      button("取消", () => {
        st.ai.job?.controller?.abort();
        if (Array.isArray(st.outline)) {
          for (const r of st.outline) {
            if (r.status === "running") r.status = r.draftBlocks?.length || r.draftCard ? "ready" : "idle";
          }
        }
        st.ai.job = null;
        rerender();
      }),
    );
    body.append(flightBar);
  }
  right.append(body);

  if (st.aiTab === "draft") yxcDraftTab(body, st, mark, rerender);
  else if (st.aiTab === "rewrite") yxcRewriteTab(body, st, mark, rerender);
  else if (st.aiTab === "check") yxcCheckTab(body, st, mark, rerender);
  else yxcImageTab(body, st, mark, rerender);

  const foot = el("div", null, { class: "yxv-ai-foot" });
  const rwCtx = yxcResolveRewriteContext(st);
  const canRewriteNow = Boolean(rwCtx?.ready && (st.aiTab === "rewrite" || (normType !== "moments" && normType !== "xhs" && st.sel != null)));
  const ask = el("input", null, {
    type: "text",
    placeholder: canRewriteNow ? "针对当前「" + rwCtx.labelShort + "」输入修改要求，回车微调" : "补充调整要求（如：语气更温暖、突出试听预约）",
    "aria-label": "按要求微调",
    maxlength: "300",
  });
  const sendBtn = yxcAiBtn(st, "按要求微调", async () => {
    const v = ask.value.trim();
    if (!v) return;
    try {
      const liveRw = yxcResolveRewriteContext(st);
      if (liveRw?.ready && (st.aiTab === "rewrite" || (normType !== "moments" && normType !== "xhs" && st.sel != null))) {
        st.aiTab = "rewrite";
        await yxcRun(
          st,
          "rewrite",
          {
            block_index: liveRw.blockIndex,
            mode: "custom",
            text: liveRw.text,
            instruction: v,
            _rewriteTarget: liveRw.targetMeta,
            _rewriteKey: liveRw.keyTag,
          },
          "按要求改 · " + liveRw.labelShort,
          rerender,
          true,
        );
        ask.value = "";
        return;
      }
      st.aiTab = "draft";
      yxcEnsureSlotOutline(st);
      st.aiStep = 3;
      const targetRow = (st.outline || []).find((r) => r.status === "ready") || st.outline?.[0];
      if (targetRow && normType !== "moments") {
        await yxcAiGenerateSlot(st, targetRow, { fresh: true, extraInstruction: v, mark, rerender });
      } else {
        await yxcAiGenerateAllSlots(st, { fresh: true, extraInstruction: v, mark, rerender });
      }
      ask.value = "";
    } finally {
      setTimeout(() => {
        if (sendBtn.isConnected) sendBtn.disabled = !ask.value.trim() || Boolean(st.ai?.job);
      }, 0);
    }
  });
  sendBtn.classList.add("yxc-ai-tweak-btn");
  sendBtn.disabled = !ask.value.trim();
  if (st.ai?.job) sendBtn.disabled = true;
  ask.addEventListener("input", () => {
    sendBtn.disabled = !ask.value.trim();
    if (st.ai?.job) sendBtn.disabled = true;
  });
  ask.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (ask.value.trim() && !sendBtn.disabled) sendBtn.click();
    }
  });
  const adj = el("div", null, { class: "yxv-row yxc-ai-tweak-row" });
  adj.append(ask, sendBtn);
  foot.append(adj);
  right.append(foot);
}

function yxcToneBox(body, st, rerender) {
  body.append(el("small", "语气风格", { class: "yxv-label" }));
  const g = el("div", null, { class: "yxv-chips", role: "radiogroup", "aria-label": "语气" });
  for (const [k, t] of YXC_TONES) {
    const b = el("button", t, { type: "button", role: "radio", "aria-checked": String(st.tone === k), "aria-pressed": String(st.tone === k) });
    b.addEventListener("click", () => ((st.tone = k), rerender()));
    g.append(b);
  }
  body.append(g);
}

function yxcHoles(doc) {
  return [...new Set(((doc?.title || "") + "\n" + yxcText(doc?.blocks) + "\n" + yxcMomentsCardsText(doc)).match(/【待填(?:[：:][^】\n]{0,200})?】/gu) || [])];
}

function yxcLiveFlags(st) {
  const doc = st?.doc || {};
  const text = (doc.title || "") + "\n" + yxcText(doc.blocks) + "\n" + yxcMomentsCardsText(doc);
  const out = (st?.flags || []).filter((f) => f?.quote && text.includes(f.quote));
  const seen = new Set(out.map((f) => f.quote));
  for (const term of YXC_BANNED) {
    if (term && text.includes(term) && !seen.has(term)) {
      seen.add(term);
      out.push({ kind: "ad_law", quote: term, text: "广告法常见风险用语，发布前请核查" });
    }
  }
  return out;
}

function yxcIsProfileEmpty(st) {
  const p = st?.profile;
  return !String(p?.introduction || "").trim() && !(Array.isArray(p?.highlights) && p.highlights.some((h) => String(h || "").trim()));
}

function yxcRenderEmptyProfileWarn(st) {
  const warn = el("div", null, { class: "yxc-profile-empty-warn", role: "status" });
  warn.append(el("span", "本机构尚未填写机构档案，AI 将用【待填】占位"));
  const goBtn = el("button", "去完善档案 ›", { type: "button", class: "yxc-profile-go-btn" });
  goBtn.addEventListener("click", async () => {
    if (st.dirty) {
      await yxcSave(st, { silent: true }).catch(() => {});
    }
    if (typeof yxGoSettings === "function") yxGoSettings("yx_profile");
    else if (globalThis.location) location.hash = "inst-profile";
  });
  warn.append(goBtn);
  return warn;
}

function yxcSourceBox(body, st, mark, rerender) {
  const doc = st.doc,
    src = doc.sources;
  const subSel = yxcBuildSubjectSelect(st, false, mark, rerender || (() => {}), "所属学科");
  if (subSel) {
    const subRow = el("label", null, { class: "yxv-field yxc-src-subject" });
    subRow.append(el("small", "所属学科（切换后自动载入对应报价课程与日历场景）", { class: "yxv-label" }), subSel);
    body.append(subRow);
  }
  body.append(el("small", "勾选事实来源 · 价格、日期、师资只从已勾选资料中读取", { class: "yxv-label" }));
  const grid = el("div", null, { class: "yxv-sources" });
  const add = (label, on, set, onAfterChange) => {
    const l = el("label", null, { class: "yxv-src" });
    const c = el("input", null, { type: "checkbox" });
    c.checked = on;
    c.addEventListener("change", () => {
      set(c.checked);
      mark();
      onAfterChange?.(c.checked);
    });
    l.append(c, el("span", label));
    grid.append(l);
  };
  add(
    "机构档案",
    src.profile,
    (v) => (src.profile = v),
    () => rerender?.(),
  );
  const scene = st.scenes.find((x) => x.id === doc.scene);
  const suggest = new Set(scene?.course_ids || []);
  const sortedCourses = [...(st.courses || [])].sort(
    (a, b) => src.course_ids.includes(b.id) - src.course_ids.includes(a.id) || suggest.has(b.id) - suggest.has(a.id),
  );
  const visCourses = st.showAllCourses ? sortedCourses : sortedCourses.slice(0, 8);
  for (const x of visCourses) {
    add("报价课程 · " + x.name, src.course_ids.includes(x.id), (v) => (src.course_ids = v ? [...src.course_ids, x.id] : src.course_ids.filter((y) => y !== x.id)));
  }
  if (sortedCourses.length > 8) {
    const moreCourseBtn = el("button", st.showAllCourses ? "收起课程列表 ▴" : "展开全部 (" + sortedCourses.length + ")", {
      type: "button",
      class: "yxc-src-more-btn",
    });
    moreCourseBtn.addEventListener("click", () => {
      st.showAllCourses = !st.showAllCourses;
      if (rerender) rerender();
      else {
        body.replaceChildren();
        yxcSourceBox(body, st, mark, rerender);
      }
    });
    grid.append(moreCourseBtn);
  }

  const sortedTags = [...(st.tags || [])].sort((a, b) => src.gallery_tags.includes(b) - src.gallery_tags.includes(a));
  const visTags = st.showAllTags ? sortedTags : sortedTags.slice(0, 8);
  for (const tg of visTags) {
    add("图库 · " + tg, src.gallery_tags.includes(tg), (v) => (src.gallery_tags = v ? [...src.gallery_tags, tg] : src.gallery_tags.filter((y) => y !== tg)));
  }
  if (sortedTags.length > 8) {
    const moreTagBtn = el("button", st.showAllTags ? "收起图库标签 ▴" : "展开全部 (" + sortedTags.length + ")", {
      type: "button",
      class: "yxc-src-more-btn",
    });
    moreTagBtn.addEventListener("click", () => {
      st.showAllTags = !st.showAllTags;
      if (rerender) rerender();
      else {
        body.replaceChildren();
        yxcSourceBox(body, st, mark, rerender);
      }
    });
    grid.append(moreTagBtn);
  }

  add("价目表（默认不写）", src.prices, (v) => (src.prices = v));
  body.append(grid);

  const l = el("label", null, { class: "yxv-refs" });
  const ta = el("textarea", null, { rows: "2", maxlength: "8000", placeholder: "可选：粘贴活动通知、往期文案或参考要点（AI 仅参考事实与写法）" });
  ta.value = st.refs;
  const n = el("small", st.refs.length ? st.refs.length + " / 8000" : "", { class: "v-muted" });
  ta.addEventListener("input", () => ((st.refs = ta.value), (n.textContent = ta.value.length ? ta.value.length + " / 8000" : "")));
  l.append(el("small", "粘贴参考素材（可选）", { class: "yxv-label" }), ta, n);
  body.append(l);
}

function yxcRenderSlotDraftPreview(ch, row) {
  const wrap = el("div", null, { class: "yxc-slot-preview-content" });
  if (ch === "moments" && row.slot.startsWith("card:") && row.draftCard) {
    const c = row.draftCard;
    if (c.kicker) wrap.append(el("small", "眉题：" + c.kicker, { class: "yxc-slot-pv-kicker" }));
    if (c.title) wrap.append(el("strong", c.title, { class: "yxc-slot-pv-title" }));
    if (c.tpl === "checklist" && c.items?.length) {
      const ul = el("ul", null, { class: "yxc-slot-pv-list" });
      for (const it of c.items) ul.append(el("li", it));
      wrap.append(ul);
    } else if (c.body) {
      wrap.append(el("p", c.body, { class: "yxc-pre yxc-slot-pv-p" }));
    }
    if (c.badge) wrap.append(el("small", "角标：" + c.badge, { class: "v-muted" }));
    return wrap;
  }
  for (const bl of row.draftBlocks || []) {
    if (bl.type === "list") {
      const ul = el("ul", null, { class: "yxc-slot-pv-list" });
      for (const it of bl.items || []) ul.append(el("li", yxInlinePlain(it)));
      wrap.append(ul);
    } else if (bl.type === "table") {
      const tbl = el("div", null, { class: "yxc-slot-pv-table" });
      for (const r of bl.rows || []) tbl.append(el("div", r.map((x) => yxInlinePlain(x)).join(" ｜ "), { class: "yxc-slot-pv-trow" }));
      wrap.append(tbl);
    } else {
      const txt = yxcText([bl]);
      if (txt) wrap.append(el("p", txt, { class: "yxc-pre yxc-slot-pv-p" }));
    }
  }
  return wrap;
}

function yxcDraftTab(body, st, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  const ch = yxcSlotChannel(doc.type);
  const step = st.aiStep || 1;

  // 顶部三步线性步进条
  const stepper = el("div", null, { class: "yxc-ai-stepper", role: "navigation", "aria-label": "AI 起草步骤" });
  for (const [num, label] of [
    [1, "01 创作设定"],
    [2, "02 确认大纲"],
    [3, "03 生成与落笔"],
  ]) {
    const isAct = step === num;
    const isDone = step > num || (num >= 2 && Array.isArray(st.outline) && st.outline.length > 0 && st.outlineChannel === ch);
    const pill = el("button", label, {
      type: "button",
      class: "yxc-ai-step-pill" + (isAct ? " is-active" : "") + (!isAct && isDone ? " is-done" : ""),
      ...(isAct ? { "aria-current": "step" } : {}),
    });
    pill.disabled = Boolean(st.ai?.job);
    pill.addEventListener("click", () => {
      if (num >= 2) yxcEnsureSlotOutline(st);
      st.aiStep = num;
      st.aiScrollTopZero = true;
      rerender();
    });
    stepper.append(pill);
  }
  body.append(stepper);

  if (st.outlineNotice) {
    const noteBar = el("div", null, { class: "yxc-ai-ch-notice", role: "status" });
    noteBar.append(
      el("span", st.outlineNotice),
      el(
        "button",
        "×",
        {
          type: "button",
          class: "yxc-ai-notice-close",
          "aria-label": "关闭提示",
        },
      ),
    );
    noteBar.lastChild.addEventListener("click", () => {
      st.outlineNotice = "";
      rerender();
    });
    body.append(noteBar);
  }

  // 当处于第 ② / ③ 步时，第 ① 步自动收起为单行摘要栏，让大纲与槽位草稿直接置顶展示
  if (step > 1) {
    const toneName = (YXC_TONES.find((x) => x[0] === st.tone) || ["balanced", "平衡"])[1];
    const briefShort = doc.brief?.trim() ? yxcSliceCp(doc.brief.trim(), 16) : "未填重点";
    const summaryBar = el("div", null, { class: "yxc-ai-step1-summary" });
    summaryBar.append(
      el("span", YXC_EN[doc.type] || yxcTypeName(doc.type), { class: "yxv-tag" }),
      el("span", briefShort + " · " + toneName + " · 约" + yxcGetLen(st) + "字", { class: "yxc-ai-summary-text" }),
      el("span", null, { class: "v-spacer" }),
    );
    const editSetupBtn = el("button", "修改设定", { type: "button", class: "yxc-ai-edit-setup" });
    editSetupBtn.disabled = Boolean(st.ai?.job);
    editSetupBtn.addEventListener("click", () => {
      st.aiStep = 1;
      st.aiScrollTopZero = true;
      rerender();
    });
    summaryBar.append(editSetupBtn);
    body.append(summaryBar);
  }

  // ================= Step ①：创作设定 =================
  if (step === 1) {
    const chTopRow = el("div", null, { class: "yxv-row yxc-step1-chhead" });
    chTopRow.append(el("small", "目标渠道", { class: "yxv-label" }), el("span", null, { class: "v-spacer" }));
    const step1SubSel = yxcBuildSubjectSelect(st, false, mark, rerender, "所属学科");
    if (step1SubSel) {
      const subWrap = el("label", null, { class: "yxc-step1-subject" });
      subWrap.append(el("small", "学科：", { class: "v-muted" }), step1SubSel);
      chTopRow.append(subWrap);
    }
    body.append(chTopRow);

    const types = el("div", null, { class: "yxv-chips" });
    for (const [k, t] of YXC_TYPES) {
      const b = el("button", t, { type: "button", "aria-pressed": String(normType === k) });
      b.disabled = Boolean(st.ai?.job);
      b.addEventListener("click", () => {
        if (normType === k) return;
        yxcHistCommit(st);
        yxcSyncChannelSwitch(st, k);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      types.append(b);
    }
    body.append(types);

    const scenes = yxcDenoiseScenes(
      st.scenes.filter((x) => !x.subject || x.subject === doc.subject),
      doc.scene,
    );
    if (scenes.length) {
      const scHead = el("div", null, { class: "yxv-row yxc-scene-label-row" });
      scHead.append(el("small", "场景背景（点击仅提供 AI 语境，不改画布）", { class: "yxv-label" }), el("span", null, { class: "v-spacer" }));
      const activeSceneObj = scenes.find((x) => x.id === doc.scene);
      if (activeSceneObj) {
        const impBtn = globalThis.ChannelV2.link("带入场景示例框架", () => {
          yxcHistCommit(st);
          st.isBlank = false;
          const starter = yxcSceneStarter(activeSceneObj, doc.type);
          doc.blocks = starter.blocks;
          if (starter.article?.moments_cards) yxcArt(st).moments_cards = starter.article.moments_cards;
          if (!doc.title.trim()) doc.title = starter.title;
          mark();
          yxcHistCommit(st);
          rerender();
          notice("已带入「" + activeSceneObj.name + "」场景示例框架", "success");
        });
        impBtn.classList.add("yxc-scene-import-link");
        scHead.append(impBtn);
      }
      body.append(scHead);

      const sc = el("div", null, { class: "yxv-chips" });
      for (const x of scenes) {
        const b = el("button", x.name, { type: "button", "aria-pressed": String(doc.scene === x.id) });
        b.addEventListener("click", () => {
          doc.scene = doc.scene === x.id ? null : x.id;
          mark();
          rerender();
        });
        sc.append(b);
      }
      body.append(sc);
    }

    const briefHead = el("div", null, { class: "yxv-row yxc-brief-head" });
    briefHead.append(el("small", "这篇想讲的重点（一句话）", { class: "yxv-label" }), el("span", null, { class: "v-spacer" }));
    const verQuickBtn = yxcAiBtn(st, "备选标题", () => yxcFetchTitleVersions(st, mark, rerender), "", { slotKey: "versions" });
    verQuickBtn.classList.add("yxc-step1-ver-btn");
    briefHead.append(verQuickBtn);
    body.append(briefHead);

    const row = el("div", null, { class: "yxv-brief" });
    const l1 = el("label");
    const brief = el("input", null, {
      type: "text",
      class: "yxc-ai-brief-input",
      value: doc.brief || "",
      maxlength: "500",
      placeholder: "如：春季测评周开放预约，6 人精品小班，附师生展演",
    });
    brief.addEventListener("input", () => ((doc.brief = brief.value), mark()));
    l1.append(brief);
    const l2 = el("label");
    const curLen = yxcGetLen(st);
    const len = el("input", null, { type: "number", min: "40", step: "40", value: String(curLen), "aria-label": "目标字数" });
    len.addEventListener("input", () => yxcSetLen(st, len.value));
    l2.append(el("small", "目标字数", { class: "yxv-label" }), len);
    row.append(l1, l2);
    body.append(row);

    if (st.titleVersions?.items?.length) {
      const verBox = el("div", null, { class: "yxc-title-versions-box" });
      const verHead = el("div", null, { class: "yxv-row yxc-title-versions-head" });
      verHead.append(
        el("small", "备选标题与钩子（点击即填入标题）", { class: "yxv-label" }),
        el("span", null, { class: "v-spacer" }),
      );
      const closeVer = el("button", "收起", { type: "button", class: "yxc-ai-edit-setup" });
      closeVer.addEventListener("click", () => {
        st.titleVersions = null;
        rerender();
      });
      verHead.append(closeVer);
      verBox.append(verHead);

      const chipList = el("div", null, { class: "yxc-title-version-chips" });
      for (const it of st.titleVersions.items) {
        const chip = el("button", null, { type: "button", class: "yxc-title-version-chip" });
        chip.append(
          el("span", it.tag, { class: "yxv-tag is-ai" }),
          el("strong", it.title, { class: "yxc-title-version-main" }),
        );
        if (it.hook) chip.append(el("small", it.hook, { class: "v-muted yxc-title-version-hook" }));
        chip.addEventListener("click", () => {
          yxcHistCommit(st);
          st.isBlank = false;
          doc.title = it.title;
          if (normType === "xhs" && it.hook) {
            const xm = yxcXhsParse(doc);
            if (!String(xm.coverHook || "").trim()) {
              xm.coverHook = yxcPlainClamp(it.hook, 60);
              yxcXhsSync(doc, xm);
            }
          }
          yxcRecordSuggestionMeta(st, st.titleVersions?.sg);
          mark();
          yxcHistCommit(st);
          rerender();
          notice("已采用标题：「" + yxcSliceCp(it.title, 20) + "」", "success");
        });
        chipList.append(chip);
      }
      verBox.append(chipList);
      body.append(verBox);
    }

    yxcToneBox(body, st, rerender);

    if (doc.sources?.profile && yxcIsProfileEmpty(st)) {
      body.append(yxcRenderEmptyProfileWarn(st));
    }

    // 折叠式参考资料与素材抽屉，确保第 ① 步一屏清爽呈现
    const srcDrawer = el("div", null, { class: "yxc-ai-src-drawer" + (st.srcExpanded ? " is-open" : "") });
    const srcBar = el("div", null, { class: "yxc-ai-src-bar" });
    const pickedNames = [];
    if (doc.sources?.profile) pickedNames.push("机构档案");
    if (doc.sources?.course_ids?.length) pickedNames.push("课程×" + doc.sources.course_ids.length);
    if (doc.sources?.gallery_tags?.length) pickedNames.push("图库×" + doc.sources.gallery_tags.length);
    if (doc.sources?.prices) pickedNames.push("价目表");
    if (st.refs?.trim()) pickedNames.push("粘贴素材");
    srcBar.append(
      el("small", "参考资料：" + (pickedNames.length ? pickedNames.join(" · ") : "未勾选（仅按主题重点发挥）"), { class: "yxc-ai-src-sum" }),
      el("span", null, { class: "v-spacer" }),
    );
    const srcTog = el("button", st.srcExpanded ? "收起资料 ▴" : "展开调整 ▾", {
      type: "button",
      class: "yxc-ai-src-toggle",
      "aria-expanded": String(!!st.srcExpanded),
    });
    srcTog.addEventListener("click", () => {
      st.srcExpanded = !st.srcExpanded;
      rerender();
    });
    srcBar.append(srcTog);
    srcDrawer.append(srcBar);
    if (st.srcExpanded) {
      const srcBody = el("div", null, { class: "yxc-ai-src-body" });
      yxcSourceBox(srcBody, st, mark, rerender);
      srcDrawer.append(srcBody);
    }
    body.append(srcDrawer);

    const ctaBox = el("div", null, { class: "yxc-ai-cta-box" });
    const outlineBtn = yxcAiBtn(
      st,
      "01 · 生成渠道大纲（先定结构） ›",
      () => yxcAiGenerateOutline(st, { fresh: Boolean(st.outline), mark, rerender }),
      "primary",
    );
    outlineBtn.classList.add("yxc-ai-primary-cta");

    const fastDraftBtn = yxcAiBtn(st, "跳过大纲 · 一键生成全篇预览", async () => {
      yxcEnsureSlotOutline(st, ch === "moments");
      st.aiStep = 3;
      st.aiScrollTopZero = true;
      await yxcAiGenerateAllSlots(st, { fresh: true, mark, rerender });
    });
    fastDraftBtn.classList.add("yxc-ai-secondary-cta");

    ctaBox.append(outlineBtn, fastDraftBtn);
    if (Array.isArray(st.outline) && st.outline.length && st.outlineChannel === ch) {
      const resumeBtn = el("button", "已有 " + st.outline.length + " 个槽位大纲，继续确认/落笔 ›", { type: "button", class: "yxc-ai-resume-link" });
      resumeBtn.addEventListener("click", () => {
        st.aiStep = st.outline.some((r) => r.status === "ready" || r.status === "placed") ? 3 : 2;
        st.aiScrollTopZero = true;
        rerender();
      });
      ctaBox.append(resumeBtn);
    }
    body.append(ctaBox);
    return;
  }

  const rows = yxcEnsureSlotOutline(st);

  // ================= Step ②：确认与编辑槽位大纲 =================
  if (step === 2) {
    const headRow = el("div", null, { class: "yxv-sec-h yxc-step2-head" });
    headRow.append(
      el("strong", "渠道槽位结构 · 共 " + rows.length + " 槽"),
      el("span", null, { class: "v-spacer" }),
      yxcAiBtn(st, "↻ 重新生成大纲", () => yxcAiGenerateOutline(st, { fresh: true, mark, rerender })),
    );
    body.append(headRow);
    body.append(el("p", "确认各槽位标题与要点（此步不改动左侧画布）。确认无误后进入下一步逐槽或整篇生成。", { class: "v-muted yxc-step-hint" }));

    const editList = el("div", null, { class: "yxc-slot-edit-list" });
    rows.forEach((r, idx) => {
      const item = el("div", null, { class: "yxc-slot-edit-card", "data-outline-key": r.key, "data-slot": r.slot });
      const top = el("div", null, { class: "yxc-slot-edit-top" });
      top.append(el("span", yxcSlotBadgeLabel(doc.type, r), { class: "yxv-tag is-ai yxc-slot-badge" }));

      if (ch === "moments" && r.slot.startsWith("card:")) {
        const tplSel = el("select", null, { class: "yxc-slot-tpl-sel", "aria-label": "宫格模板" });
        for (const tp of YXC_MOMENTS_TPLS) tplSel.append(el("option", tp.short, { value: tp.id }));
        tplSel.value = r.tpl || "cover";
        tplSel.addEventListener("change", () => {
          r.tpl = tplSel.value;
          rerender();
        });
        top.append(tplSel);
      }

      top.append(el("span", null, { class: "v-spacer" }));
      const moveRow = (delta) => {
        const to = idx + delta;
        if (to < 0 || to >= rows.length) return;
        [rows[idx], rows[to]] = [rows[to], rows[idx]];
        rerender();
      };
      const upBtn = el("button", "↑", { type: "button", class: "yxc-slot-miniop", title: "上移", "aria-label": "上移槽位" });
      upBtn.disabled = idx === 0;
      upBtn.addEventListener("click", () => moveRow(-1));
      const dnBtn = el("button", "↓", { type: "button", class: "yxc-slot-miniop", title: "下移", "aria-label": "下移槽位" });
      dnBtn.disabled = idx >= rows.length - 1;
      dnBtn.addEventListener("click", () => moveRow(1));
      const rmBtn = el("button", "✕", { type: "button", class: "yxc-slot-miniop is-del", title: "移除此槽", "aria-label": "移除此槽" });
      rmBtn.disabled = rows.length <= 1;
      rmBtn.addEventListener("click", () => {
        if (rows.length <= 1) return;
        rows.splice(idx, 1);
        rerender();
      });
      top.append(upBtn, dnBtn, rmBtn);

      const titleInp = el("input", null, {
        type: "text",
        class: "yxc-slot-title-inp",
        value: r.title || "",
        maxlength: "80",
        placeholder: "输入本槽位标题",
        "aria-label": "槽位标题",
      });
      titleInp.addEventListener("input", () => {
        r.title = yxcPlainClamp(titleInp.value, 80);
      });

      const ptsInp = el("input", null, {
        type: "text",
        class: "yxc-slot-pts-inp",
        value: (r.points || []).join("；"),
        maxlength: "240",
        placeholder: "本槽写作要点（可选，用分号分隔）",
        "aria-label": "槽位写作要点",
      });
      ptsInp.addEventListener("input", () => {
        r.points = ptsInp.value
          .split(/[\n；;]+/)
          .map((x) => yxcPlainClamp(x.trim(), 120))
          .filter(Boolean);
      });

      item.append(top, titleInp, ptsInp);
      editList.append(item);
    });
    body.append(editList);

    if (ch === "article" || ch === "xhs" || ch === "moments") {
      const addSlotRow = el("div", null, { class: "yxv-row yxc-slot-addbar" });
      if (ch === "article" && rows.filter((r) => r.slot.startsWith("body:")).length < 10) {
        addSlotRow.append(
          button("＋ 新增正文章节", () => {
            const used = new Set(rows.map((r) => r.slot));
            const nextSlot = yxcInferSlot("article", { slot: "body" }, rows.length, rows.length + 1, used);
            const ctaAt = rows.findIndex((r) => r.slot === "cta");
            const insAt = ctaAt >= 0 ? ctaAt : rows.length;
            rows.splice(insAt, 0, yxcMakeOutlineRow({ slot: nextSlot, title: "扩展章节", required: false }, insAt, ch));
            rerender();
          }),
        );
      } else if (ch === "xhs" && rows.filter((r) => r.slot.startsWith("slide:")).length < 8) {
        addSlotRow.append(
          button("＋ 新增 3:4 干货页槽位", () => {
            const used = new Set(rows.map((r) => r.slot));
            const nextSlot = yxcInferSlot("xhs", { title: "干货页" }, rows.length, rows.length + 1, used);
            const capAt = rows.findIndex((r) => r.slot === "caption");
            const insAt = capAt >= 0 ? capAt : rows.length;
            const sNum = (parseInt(nextSlot.split(":")[1], 10) || 0) + 2;
            rows.splice(insAt, 0, yxcMakeOutlineRow({ slot: nextSlot, title: "P" + sNum + " 进阶要点页", required: false }, insAt, ch));
            rerender();
          }),
        );
      } else if (ch === "moments" && rows.filter((r) => r.slot.startsWith("card:")).length < 9) {
        addSlotRow.append(
          button("＋ 新增九宫格槽位", () => {
            const used = new Set(rows.map((r) => r.slot));
            let n = 0;
            while (used.has("card:" + n) && n < 8) n++;
            const nextSlot = "card:" + n;
            rows.push(yxcMakeOutlineRow({ slot: nextSlot, tpl: "checklist", title: "第 " + (n + 1) + " 格 · 要点清单", required: false }, rows.length, ch));
            rerender();
          }),
        );
      }
      if (addSlotRow.childElementCount) body.append(addSlotRow);
    }

    const step2Acts = el("div", null, { class: "yxc-ai-cta-box yxc-step2-acts" });
    const goStep3Btn = button(
      "下一步：按槽位生成内容 ›",
      () => {
        st.aiStep = 3;
        st.aiScrollTopZero = true;
        rerender();
      },
      "primary",
    );
    goStep3Btn.classList.add("yxc-step2-next");

    const scaffoldBtn = button("用此大纲清空并覆盖画布骨架 ›", () => {
      yxcHistCommit(st);
      yxcApplyOutlineScaffold(st);
      mark();
      yxcHistCommit(st);
      st.aiStep = 3;
      st.aiScrollTopZero = true;
      rerender();
      notice("已按大纲覆盖画布空骨架", "success", {
        duration: 5000,
        action: { label: "↶ 撤销", onSelect: () => yxcHistGo(st, true, mark, rerender) },
      });
    });
    scaffoldBtn.classList.add("yxc-step2-scaffold");

    step2Acts.append(goStep3Btn, scaffoldBtn);
    body.append(step2Acts);
    return;
  }

  // ================= Step ③：原位生成与可控防打架落笔 =================
  const readyRows = rows.filter((r) => r.status === "ready" && (r.draftBlocks?.length || r.draftCard));
  const placedRows = rows.filter((r) => r.status === "placed");
  const pendingRows = rows.filter((r) => r.status !== "ready" && r.status !== "placed");

  const topBar = el("div", null, { class: "yxc-step3-topbar" });
  topBar.append(
    el("small", "共 " + rows.length + " 槽 · 就绪 " + readyRows.length + " · 已落笔 " + placedRows.length, { class: "v-muted yx-num" }),
    el("span", null, { class: "v-spacer" }),
  );
  const backStep2 = el("button", "‹ 调整大纲", { type: "button", class: "yxc-step3-back" });
  backStep2.disabled = Boolean(st.ai?.job);
  backStep2.addEventListener("click", () => {
    st.aiStep = 2;
    st.aiScrollTopZero = true;
    rerender();
  });
  const batchGenBtn = yxcAiBtn(
    st,
    pendingRows.length ? "一键生成全部未写槽位 (" + pendingRows.length + ")" : "↻ 重新生成全部槽位",
    () => yxcAiGenerateAllSlots(st, { onlyPending: pendingRows.length > 0, fresh: pendingRows.length === 0, mark, rerender }),
    readyRows.length ? "" : "primary",
  );
  batchGenBtn.classList.add("yxc-step3-genall");
  topBar.append(backStep2, batchGenBtn);
  body.append(topBar);

  // 就绪槽位 >= 1 时，置顶醒目展示一键覆盖整篇画布横幅（单步撤销闭环）
  if (readyRows.length > 0) {
    const placeBanner = el("div", null, { class: "yxc-step3-placeall" });
    const pbTop = el("div", null, { class: "yxc-step3-placeall-info" });
    pbTop.append(el("strong", "已有 " + readyRows.length + " 个槽位草稿就绪"), el("small", "核对下方预览后可一键覆盖整篇，支持单步撤销", { class: "v-muted" }));
    placeBanner.append(pbTop);

    let titleSyncBox = null;
    if (st.titleSuggestion && st.titleSuggestion !== doc.title) {
      const tl = el("label", null, { class: "yxs-check yxc-title-sync-check" });
      titleSyncBox = el("input", null, { type: "checkbox" });
      titleSyncBox.checked = !String(doc.title || "").trim();
      tl.append(titleSyncBox, el("span", "同步更新标题：「" + yxcSliceCp(st.titleSuggestion, 24) + "」"));
      placeBanner.append(tl);
    }

    const placeAllBtn = button(
      "一键覆盖整篇画布（共 " + readyRows.length + " 节就绪）",
      () => {
        yxcHistCommit(st);
        const cnt = yxcPlaceAllReadySlots(st, Boolean(titleSyncBox?.checked));
        mark();
        yxcHistCommit(st);
        rerender();
        notice("已将 " + cnt + " 个槽位覆盖写入画布", "success", {
          duration: 5000,
          action: { label: "↶ 撤销本次覆盖", onSelect: () => yxcHistGo(st, true, mark, rerender) },
        });
      },
      "primary",
    );
    placeAllBtn.disabled = Boolean(st.ai?.job);
    placeAllBtn.classList.add("yxc-place-all-btn");
    placeBanner.append(placeAllBtn);
    body.append(placeBanner);
  }

  const slotList = el("div", null, { class: "yxc-slot-list" });
  rows.forEach((r, idx) => {
    const status = r.status || "idle";
    const onCanvas = yxcHasSlotOnCanvas(st, r);
    const retryFresh = !["network", "rate_limited", "ai_delivered"].includes(r.errorCode);
    const rowEl = el("div", null, {
      class: "yxc-slot-row is-" + status,
      "data-outline-key": r.key,
      "data-slot": r.slot,
      "data-status": status,
    });

    const rHead = el("div", null, { class: "yxc-slot-head" });
    const titleWrap = el("div", null, { class: "yxc-slot-title-wrap" });
    titleWrap.append(
      el("span", String(idx + 1).padStart(2, "0"), { class: "yxc-slot-seq yx-num" }),
      el("span", yxcSlotBadgeLabel(doc.type, r), { class: "yxv-tag yxc-slot-badge" }),
      el("strong", r.title || yxcSlotBadgeLabel(doc.type, r), { class: "yxc-slot-name" }),
    );

    const statusMeta =
      status === "running"
        ? ["生成中…", "is-warn"]
        : status === "ready"
          ? ["草稿就绪", "is-info"]
          : status === "placed"
            ? ["✓ 已落笔", "is-ok"]
            : status === "failed"
              ? ["未完成", "is-bad"]
              : [onCanvas ? "画布已有" : "待生成", "is-muted"];
    titleWrap.append(el("span", statusMeta[0], { class: "yx-dot yxc-slot-state " + statusMeta[1] }));

    const headActWrap = el("div", null, { class: "yxc-slot-head-act" });
    if (status === "running") {
      const busyBtn = button("生成中…", () => {});
      busyBtn.disabled = true;
      busyBtn.classList.add("is-running");
      headActWrap.append(busyBtn);
    } else if (status === "failed") {
      headActWrap.append(yxcAiBtn(st, "重试本节", () => yxcAiGenerateSlot(st, r, { fresh: retryFresh, mark, rerender }), "primary", { slotKey: r.key }));
    } else if (status === "ready" || status === "placed") {
      headActWrap.append(yxcAiBtn(st, "重写", () => yxcAiGenerateSlot(st, r, { fresh: true, mark, rerender }), "", { slotKey: r.key }));
    } else {
      headActWrap.append(yxcAiBtn(st, "生成本节", () => yxcAiGenerateSlot(st, r, { fresh: false, mark, rerender }), "primary", { slotKey: r.key }));
    }
    rHead.append(titleWrap, headActWrap);
    rowEl.append(rHead);

    if (r.points?.length && status === "idle") {
      rowEl.append(el("small", "要点：" + r.points.join("；"), { class: "v-muted yxc-slot-pts-hint" }));
    }
    if (/优惠|价格|费用/.test(r.title || "") && !doc.sources?.prices && status === "idle") {
      rowEl.append(el("small", "未勾选价目表，本槽不会输出具体金额", { class: "yxv-note-warn" }));
    }

    if (status === "running") {
      rowEl.append(el("div", "正在撰写本槽位草稿，生成后将在此处原位展开…", { class: "yxc-slot-loading" }));
    } else if (status === "failed") {
      const errBox = el("div", null, { class: "yxc-slot-error", role: "alert" });
      errBox.append(
        el("span", r.errorMsg || "本槽位生成未完成，本次不计次数。"),
        yxcAiBtn(st, "重试本节", () => yxcAiGenerateSlot(st, r, { fresh: retryFresh, mark, rerender }), "", { slotKey: r.key }),
      );
      rowEl.append(errBox);
    } else if (status === "ready" && (r.draftBlocks?.length || r.draftCard)) {
      const pvBox = el("div", null, { class: "yxc-slot-preview" });
      pvBox.append(yxcRenderSlotDraftPreview(ch, r));
      if (r.basis?.length) pvBox.append(yxAiBasis(r.basis));
      if (r.flags?.length) pvBox.append(yxcFlagList(r.flags));
      const wNode = yxAiWarnings(r.warnings);
      if (wNode) pvBox.append(wNode);

      const actBar = el("div", null, { class: "yxv-btnrow yxc-slot-actions" });
      const targetName = yxcSlotTargetShort(doc.type, r);
      const repBtn = button(
        "覆盖此槽（" + targetName + "）",
        () => {
          yxcApplySlotPlacement(st, r, "replace", mark, rerender);
        },
        "primary",
      );
      repBtn.classList.add("yxc-slot-replace-btn");
      actBar.append(repBtn);

      const canAppend =
        r.slot !== "title" &&
        (ch === "article" || ch === "poster" || ch === "event_invite" || (ch === "xhs" && (r.slot.startsWith("slide:") || r.slot === "caption")) || (ch === "moments" && r.slot === "caption"));
      if (canAppend) {
        const appBtn = button("追加在此槽后", () => {
          yxcApplySlotPlacement(st, r, "append", mark, rerender);
        });
        appBtn.classList.add("yxc-slot-append-btn");
        actBar.append(appBtn);
      }

      if (st.sel != null && doc.blocks?.[st.sel] && (ch === "article" || ch === "poster" || ch === "event_invite")) {
        const afterSelBtn = button("插入到第 " + (st.sel + 1) + " 块后", () => {
          yxcApplySlotPlacement(st, r, "after_sel", mark, rerender);
        });
        afterSelBtn.classList.add("yxc-slot-aftersel-btn");
        actBar.append(afterSelBtn);
      }

      const dropBtn = button("放弃", () => {
        r.draftBlocks = null;
        r.draftCard = null;
        r.status = "idle";
        r.errorMsg = "";
        rerender();
      });
      dropBtn.classList.add("yxc-slot-discard-btn");
      actBar.append(dropBtn);

      pvBox.append(actBar);
      rowEl.append(pvBox);
    } else if (status === "placed") {
      const placedBar = el("div", null, { class: "yxc-slot-placed-note" });
      placedBar.append(
        el("small", "已写入画布「" + yxcSlotTargetShort(doc.type, r) + "」", { class: "v-muted" }),
        el("span", null, { class: "v-spacer" }),
      );
      const locBtn = globalThis.ChannelV2.link("定位画布", () => {
        if (ch === "moments") {
          const m = /^card:(\d+)$/.exec(r.slot);
          if (m) st.mCardIdx = Number(m[1]);
          st.canvasFocusSel = r.slot;
        } else if (ch === "xhs") {
          st.canvasFocusSel = r.slot;
        } else {
          const rg = ch === "article" ? yxcFindArticleSlotRange(st, r) : yxcFindPosterSlotRange(st, r);
          if (rg) st.sel = rg[0];
          st.canvasFocusSel = true;
        }
        rerender();
      });
      placedBar.append(locBtn);
      rowEl.append(placedBar);
    }

    slotList.append(rowEl);
  });
  body.append(slotList);
}

function yxcRewriteTab(body, st, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  if (normType === "moments") {
    const cards = yxcMomentsEnsureCards(st);
    const mIdx = Math.max(0, Math.min(Math.max(0, cards.length - 1), st.mCardIdx || 0));
    const curM = st.rewriteMomentsTarget === "caption" ? "caption" : "card";
    const seg = el("div", null, { class: "yxv-seg yxv-seg-full", role: "group", "aria-label": "朋友圈改写对象" });
    for (const [k, label] of [
      ["card", cards.length ? "当前第 " + (mIdx + 1) + " 张方图" : "宫格方图"],
      ["caption", "发圈短配文"],
    ]) {
      const btn = el("button", label, { type: "button", "aria-pressed": String(curM === k) });
      btn.addEventListener("click", () => {
        st.rewriteMomentsTarget = k;
        rerender();
      });
      seg.append(btn);
    }
    body.append(seg);
  } else if (normType === "xhs") {
    const xm = yxcXhsParse(doc);
    const curX = st.xhsRewriteTarget || (st.xhsSlideIdx === -1 ? "cover" : "slide");
    const activeSlide = Math.max(0, Math.min(Math.max(0, xm.slides.length - 1), st.xhsSlideIdx >= 0 ? st.xhsSlideIdx : 0));
    const chips = el("div", null, { class: "yxv-chips", role: "group", "aria-label": "小红书改写对象" });
    const mkTargetPill = (label, pressed, onPick) => {
      const btn = el("button", label, { type: "button", class: "yxv-chip", "aria-pressed": String(pressed) });
      if (pressed) btn.classList.add("is-on");
      btn.addEventListener("click", onPick);
      return btn;
    };
    chips.append(
      mkTargetPill("P1 封面", curX === "cover", () => {
        st.xhsSlideIdx = -1;
        st.xhsRewriteTarget = "cover";
        rerender();
      }),
    );
    xm.slides.forEach((_, si) => {
      chips.append(
        mkTargetPill("P" + (si + 2) + " 图卡", curX === "slide" && activeSlide === si, () => {
          st.xhsSlideIdx = si;
          st.xhsRewriteTarget = "slide";
          rerender();
        }),
      );
    });
    chips.append(
      mkTargetPill("笔记配文", curX === "caption", () => {
        st.xhsRewriteTarget = "caption";
        rerender();
      }),
    );
    body.append(chips);
  }

  const rwCtx = yxcResolveRewriteContext(st);
  if (!rwCtx?.ready) {
    body.append(el("p", rwCtx?.emptyHint || "先在中间画布点选一段文字，再选改写方式。", { class: "v-muted" }));
  } else {
    body.append(el("small", "改写对象 · " + rwCtx.labelShort, { class: "yxv-label" }), el("p", rwCtx.preview, { class: "yxv-quote" }));
    const g = el("div", null, { class: "yxv-chips" });
    for (const [m, t] of YXC_REWRITE) {
      if (rwCtx.hideModes?.has(m)) continue;
      g.append(
        yxcAiBtn(st, t, () =>
          yxcRun(
            st,
            "rewrite",
            {
              block_index: rwCtx.blockIndex,
              mode: m,
              text: rwCtx.text,
              _rewriteTarget: rwCtx.targetMeta,
              _rewriteKey: rwCtx.keyTag,
            },
            t + " · " + rwCtx.labelShort,
            rerender,
          ),
        ),
      );
    }
    body.append(g);
  }
  yxcResults(body, st, mark, rerender, ["rewrite"]);
}

function yxcCheckTab(body, st, mark, rerender) {
  body.append(el("p", "对照机构档案、勾选的课程和价目表，标出价格、日期、成绩等需要确认的地方。只是提醒，不影响保存和复制，也不能代替人工审稿。", { class: "v-muted" }));
  body.append(yxcAiBtn(st, "开始核对", () => yxcRun(st, "fact-check", {}, "资料核对", rerender, true), "primary"));
  const banned = yxcBanned(st.doc);
  if (banned.length) body.append(el("p", "广告法用词：" + banned.join("、") + "。请改成具体、可核实的说法。", { class: "yxv-note-warn" }));
  yxcResults(body, st, mark, rerender, ["fact-check"]);
}

function yxcImageTab(body, st, mark, rerender) {
  const doc = st.doc;
  doc.sources ||= { profile: true, course_ids: [], gallery_tags: [], prices: false };
  doc.sources.gallery_tags ||= [];
  const allTags = Array.isArray(st.tags) ? st.tags : [];

  const tagSec = el("div", null, { class: "yxv-sec" });
  tagSec.append(el("small", "勾选允许 AI 挑选的图库分类标签", { class: "yxv-label" }));
  if (allTags.length) {
    const baseSlice = st.showAllTags || allTags.length <= 8 ? allTags : allTags.slice(0, 8);
    const visSet = new Set([...baseSlice, ...doc.sources.gallery_tags.filter((t) => allTags.includes(t))]);
    const listWrap = el("div", null, { class: "yxv-checks" });
    for (const tg of visSet) {
      const lb = el("label", null, { class: "yxs-check" });
      const cb = el("input", null, { type: "checkbox" });
      cb.checked = doc.sources.gallery_tags.includes(tg);
      cb.addEventListener("change", () => {
        const next = new Set(doc.sources.gallery_tags);
        if (cb.checked) next.add(tg);
        else next.delete(tg);
        doc.sources.gallery_tags = [...next];
        mark();
        rerender();
      });
      lb.append(cb, el("span", tg));
      listWrap.append(lb);
    }
    tagSec.append(listWrap);
    if (allTags.length > 8) {
      const moreBtn = button(st.showAllTags ? "收起部分标签" : "展开全部 (" + allTags.length + ")", () => {
        st.showAllTags = !st.showAllTags;
        rerender();
      });
      moreBtn.classList.add("yxc-src-more-btn");
      tagSec.append(moreBtn);
    }
  } else {
    tagSec.append(
      el("p", "当前图库暂无分类标签图片，可立即上传并打上标签：", { class: "v-muted" }),
      button("＋ 上传图片到图库", () =>
        yxcPickImage(st, (uploadedId) => {
          const g = (st.gallery || []).find((x) => x.id === uploadedId);
          for (const tg of g?.tags || []) {
            if (!doc.sources.gallery_tags.includes(tg)) doc.sources.gallery_tags.push(tg);
          }
          mark();
          rerender();
        }),
      ),
    );
  }
  body.append(tagSec);

  if (!doc.sources.gallery_tags.length) {
    body.append(el("p", "勾选上方至少 1 个图库标签后即可推荐配图（AI 只从勾选分类里挑选真实照片）。", { class: "v-muted" }));
  } else {
    body.append(yxcAiBtn(st, "推荐配图", () => yxcRun(st, "images", {}, "配图", rerender, true), "primary"));
  }
  yxcResults(body, st, mark, rerender, ["images"]);
}

function yxcFlagList(flags) {
  const w = el("div", null, { class: "yxv-flagnote", role: "note", "aria-label": "发布前提醒" });
  const seen = new Set();
  for (const f of flags) {
    const [t, tone] = YXC_FLAG[f.kind] || [f.kind, "is-warn"];
    const key = f.kind + f.quote;
    if (seen.has(key)) continue;
    seen.add(key);
    w.append(el("span", t + "：" + String(f.quote).slice(0, 30), { class: "yxv-flag " + tone, title: f.text }));
  }
  return w;
}

function yxcResults(body, st, mark, rerender, actions) {
  const doc = st.doc;
  for (const entry of st.results.filter((r) => actions.includes(r.action))) {
    const { res, action, extra, label } = entry;
    const box = el("div", null, { class: "yxv-result" });
    const h = el("div", null, { class: "yxv-sec-h" });
    h.append(el("strong", label));
    box.append(h);
    const w = yxAiWarnings(res.warnings);
    if (w) box.append(w);
    if (!res.suggestions.length) box.append(el("p", "这次没有可用的建议。换个说法或多勾选一些资料再试。", { class: "v-muted" }));
    const drop = () => ((st.results = st.results.filter((r) => r !== entry)), rerender());
    const again = () => yxcRun(st, action, extra, label, rerender, true).catch((e) => notice(e.message));
    const acts = (fill, fillText = "填入") => {
      const r = el("div", null, { class: "yxv-row" });
      r.append(button(fillText, fill, "primary"), yxcAiBtn(st, "换个说法", again), button("不要", drop));
      r.firstChild.classList.add("yxai-btn");
      return r;
    };
    for (const sg of res.suggestions) {
      const p = sg.payload;
      const card = el("div", null, { class: "yxv-sug" });
      if (sg.kind === "content.versions") {
        for (const [k, t] of [
          ["short", "短"],
          ["medium", "中"],
          ["long", "长"],
        ]) {
          const v = p.versions?.[k];
          if (!v) continue;
          const c = el("div", null, { class: "yxv-ver" });
          c.append(
            el("strong", t + " · " + v.replace(/\s/g, "").length + " 字"),
            el("p", v, { class: "yxc-pre" }),
            acts(
              () =>
                yxcAdopt(
                  st,
                  sg,
                  () => {
                    const ch = yxcSlotChannel(doc.type);
                    if (ch === "moments") {
                      yxcMomentsSync(st, yxcPlainClamp(String(v || "").trim(), 20000));
                    } else if (ch === "xhs") {
                      const prevImgs = yxcXhsParse(doc).slides.map((s) => s.imageId);
                      const nextSlides = yxcXhsSlidesFromCaption(v) || [];
                      nextSlides.forEach((s, idx) => {
                        if (prevImgs[idx]) s.imageId = prevImgs[idx];
                      });
                      yxcXhsSync(doc, { coverHook: "", slides: nextSlides, caption: yxcSliceCp(String(v || "").trim(), 1000) });
                    } else if (ch === "poster" || ch === "event_invite") {
                      const paras = yxcParas(v);
                      doc.blocks = paras.length >= 2 ? [{ type: "quote", text: paras[0].text }, ...paras.slice(1)] : paras;
                    } else {
                      doc.blocks = yxcParas(v);
                    }
                    st.sel = null;
                  },
                  mark,
                  rerender,
                  entry,
                ),
              "覆盖全文",
            ),
          );
          card.append(c);
        }
      } else if (sg.kind === "content.rewrite") {
        for (const bl of p.blocks || []) card.append(el("p", yxcText([bl]), { class: "yxc-pre" }));
        const rwTarget = extra?._rewriteTarget;
        const adoptLabel =
          rwTarget?.kind === "moments_card"
            ? "写入此方图"
            : rwTarget?.kind === "moments_caption" || rwTarget?.kind === "xhs_caption"
              ? "替换配文"
              : rwTarget?.kind === "xhs_slide"
                ? "写入此图卡"
                : rwTarget?.kind === "xhs_cover"
                  ? "写入封面"
                  : "替换此段";
        card.append(
          acts(
            () =>
              yxcAdopt(
                st,
                sg,
                () => {
                  const plainText = yxcPlainFromBlocks(p.blocks || []).trim();
                  const extractLines = (blks) => {
                    const out = [];
                    for (const bl of blks || []) {
                      if (bl.type === "list") {
                        for (const it of bl.items || []) {
                          const c = yxInlinePlain(it).trim();
                          if (c) out.push(c);
                        }
                      } else if (bl.text) {
                        for (const ln of yxInlinePlain(bl.text).split(/\n+/)) {
                          const c = ln.replace(/^[•·\-*\d.、\s]+/, "").trim();
                          if (c) out.push(c);
                        }
                      }
                    }
                    return out;
                  };
                  if (rwTarget?.kind === "moments_card") {
                    const mCards = yxcMomentsEnsureCards(st);
                    const cIdx = Math.max(0, Math.min(Math.max(0, mCards.length - 1), rwTarget.cardIdx ?? st.mCardIdx ?? 0));
                    if (mCards[cIdx]) {
                      const mc = mCards[cIdx];
                      if (mc.tpl === "checklist") {
                        const ls = extractLines(p.blocks).map((x) => yxcPlainClamp(x, 80)).filter(Boolean).slice(0, 4);
                        if (ls.length) mc.items = ls;
                      } else {
                        mc.body = yxcPlainClamp(plainText, 300);
                      }
                      st.mCardIdx = cIdx;
                      st.canvasFocusSel = "card:" + cIdx;
                      yxcMomentsSync(st);
                    }
                  } else if (rwTarget?.kind === "moments_caption") {
                    yxcMomentsSync(st, yxcPlainClamp(plainText, 20000));
                    st.canvasFocusSel = "caption";
                  } else if (rwTarget?.kind === "xhs_caption") {
                    const xm = yxcXhsParse(doc);
                    xm.caption = yxcSliceCp(plainText, 1000);
                    yxcXhsSync(doc, xm);
                    st.canvasFocusSel = "caption";
                  } else if (rwTarget?.kind === "xhs_slide") {
                    const xm = yxcXhsParse(doc);
                    const si = Math.max(0, Math.min(Math.max(0, xm.slides.length - 1), rwTarget.slideIdx ?? (st.xhsSlideIdx >= 0 ? st.xhsSlideIdx : 0)));
                    if (xm.slides[si]) {
                      const prevSl = xm.slides[si];
                      const copyBlks = yxClone(p.blocks || []);
                      let nextTitle = prevSl.title;
                      if (copyBlks[0]?.type === "heading" && yxInlinePlain(copyBlks[0].text).trim()) {
                        nextTitle = yxcPlainClamp(yxInlinePlain(copyBlks.shift().text).replace(/^P\d+\s*[·:：]?\s*/i, "").trim(), 36);
                      }
                      const ls = extractLines(copyBlks).map((x) => yxcPlainClamp(x, 100)).filter(Boolean);
                      const fallbackLs = extractLines(p.blocks).map((x) => yxcPlainClamp(x, 100)).filter(Boolean);
                      xm.slides[si] = {
                        title: nextTitle || prevSl.title || "核心干货",
                        imageId: prevSl.imageId || null,
                        items: (ls.length ? ls : fallbackLs.length ? fallbackLs : prevSl.items || [""]).slice(0, 5),
                        text: "",
                      };
                      st.xhsSlideIdx = si;
                      st.canvasFocusSel = "slide:" + si;
                      yxcXhsSync(doc, xm);
                    }
                  } else if (rwTarget?.kind === "xhs_cover") {
                    const xm = yxcXhsParse(doc);
                    const ls = plainText.split(/\n+/).map((s) => s.trim()).filter(Boolean);
                    if (ls.length >= 2) {
                      doc.title = yxcPlainClamp(ls[0], 80);
                      xm.coverHook = yxcPlainClamp(ls.slice(1).join(" "), 60);
                    } else if (ls.length === 1) {
                      if ([...ls[0]].length <= 28 && !xm.coverHook) doc.title = yxcPlainClamp(ls[0], 80);
                      else xm.coverHook = yxcPlainClamp(ls[0], 60);
                    }
                    st.xhsSlideIdx = -1;
                    st.canvasFocusSel = "cover";
                    yxcXhsSync(doc, xm);
                  } else {
                    const i = Number.isInteger(sg.target?.block_index) ? sg.target.block_index : rwTarget?.blockIndex ?? 0;
                    doc.blocks.splice(Math.max(0, Math.min(doc.blocks.length, i)), 1, ...yxcClean(p.blocks));
                  }
                },
                mark,
                rerender,
                entry,
              ),
            adoptLabel,
          ),
        );
      } else if (sg.kind === "content.fact_check") {
        const ul = el("ul", null, { class: "yxc-facts" });
        for (const it of p.items || []) {
          const [t, tone] = YXC_FACT[it.result] || [it.result, ""];
          const li = el("li");
          li.append(el("span", t, { class: "yx-dot " + tone }), el("span", "“" + it.quote + "”"));
          if (it.expected) li.append(el("small", "资料里是：" + it.expected, { class: "v-muted" }));
          if (Number.isInteger(it.block_index)) li.append(globalThis.ChannelV2.link("定位", () => ((st.sel = it.block_index), (st.canvasFocusSel = true), rerender())));
          ul.append(li);
        }
        if (!p.items?.length) card.append(el("p", "没有发现需要核对的事实。", { class: "v-muted" }));
        card.append(ul);
      } else if (sg.kind === "content.images") {
        for (const it of p.items || []) {
          const sec = (st.outline || []).find((s) => s.key === it.section_key);
          const row = el("div", null, { class: "yxc-imgs" });
          for (const id of it.image_ids) row.append(el("img", null, { src: yxcMedia(id), alt: it.reason || "推荐配图", loading: "lazy" }));
          card.append(el("strong", sec?.title || "配图"), row);
          if (it.reason) card.append(el("small", it.reason, { class: "v-muted" }));
          card.append(
            acts(
              () =>
                yxcAdopt(
                  st,
                  sg,
                  () => {
                    const nType = yxcNormType(doc.type);
                    if (nType === "moments") {
                      const mCards = yxcArt(st).moments_cards || (yxcArt(st).moments_cards = []);
                      for (const id of it.image_ids) {
                        const emptyIdx = mCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
                        if (emptyIdx >= 0) {
                          mCards[emptyIdx].image_id = id;
                          if (it.reason && !mCards[emptyIdx].body) mCards[emptyIdx].body = yxcPlainClamp(it.reason, 300);
                          st.mCardIdx = emptyIdx;
                        } else if (mCards.length < 9) {
                          const nc = yxcMomentsEmptyCard("photo_caption");
                          nc.image_id = id;
                          if (it.reason) nc.body = yxcPlainClamp(it.reason, 300);
                          const qrAt = mCards.findIndex((c) => c.tpl === "qr_end");
                          const at = qrAt >= 0 ? qrAt : mCards.length;
                          mCards.splice(at, 0, nc);
                          st.mCardIdx = at;
                        }
                      }
                      yxcMomentsSync(st);
                    } else if (nType === "xhs") {
                      const xm = yxcXhsParse(doc);
                      const slotMatch = sec?.slot?.startsWith("slide:") ? parseInt(sec.slot.split(":")[1], 10) : -1;
                      for (const id of it.image_ids) {
                        if (sec?.slot === "cover" || (!yxcArt(st).header_image_id && slotMatch < 0 && !(st.xhsSlideIdx >= 0 && xm.slides[st.xhsSlideIdx] && !xm.slides[st.xhsSlideIdx].imageId))) {
                          yxcArt(st).header_image_id = id;
                        } else if (slotMatch >= 0 && xm.slides[slotMatch] && !xm.slides[slotMatch].imageId) {
                          xm.slides[slotMatch].imageId = id;
                          st.xhsSlideIdx = slotMatch;
                        } else if (st.xhsSlideIdx >= 0 && xm.slides[st.xhsSlideIdx] && !xm.slides[st.xhsSlideIdx].imageId) {
                          xm.slides[st.xhsSlideIdx].imageId = id;
                        } else {
                          const emptySl = xm.slides.findIndex((s) => !s.imageId);
                          if (emptySl >= 0) {
                            xm.slides[emptySl].imageId = id;
                            st.xhsSlideIdx = emptySl;
                          } else if (1 + xm.slides.length < 9) {
                            xm.slides.push({
                              title: yxcPlainClamp(sec?.title || "课堂实景高光", 36),
                              imageId: id,
                              items: it.reason ? [yxcPlainClamp(it.reason, 100)] : [""],
                              text: "",
                            });
                            st.xhsSlideIdx = xm.slides.length - 1;
                          }
                        }
                      }
                      yxcXhsSync(doc, xm);
                    } else {
                      const restIds = [...(it.image_ids || [])];
                      if ((nType === "poster" || doc.type === "event_invite") && !yxcArt(st).header_image_id && restIds.length) {
                        yxcArt(st).header_image_id = restIds.shift();
                      }
                      if (restIds.length) {
                        doc.blocks ||= [];
                        const imgs = restIds.map((id) => {
                          const blk = { type: "image", image_id: id, caption: it.reason ? yxcSafeInline(it.reason, 120) : "" };
                          if (sec?.slot) yxcBlockSlotMap.set(blk, sec.slot);
                          return blk;
                        });
                        const ch = yxcSlotChannel(doc.type);
                        const finder = ch === "article" ? yxcFindArticleSlotRange : yxcFindPosterSlotRange;
                        const rg = sec?.slot ? finder(st, sec) : null;
                        let insAt = doc.blocks.length;
                        if (rg) insAt = rg[1];
                        else if (st.sel != null && st.sel >= 0 && st.sel < doc.blocks.length) insAt = st.sel + 1;
                        else if (sec?.slot) insAt = yxcCanonicalInsertIdx(st, sec, finder);
                        doc.blocks.splice(insAt, 0, ...imgs);
                        st.sel = insAt;
                        st.canvasFocusSel = true;
                      }
                    }
                  },
                  mark,
                  rerender,
                  entry,
                ),
              "插入",
            ),
          );
        }
      }
      if (sg.basis?.length) card.append(yxAiBasis(sg.basis));
      if (sg.flags?.length) card.append(yxcFlagList(sg.flags));
      const sw = yxAiWarnings(sg.warnings);
      if (sw) card.append(sw);
      box.append(card);
    }
    body.append(box);
  }
}

// ---------- 通用小工具 ----------
function yxcMedia(id) {
  return base + "api/gallery/" + encodeURIComponent(id) + "/file";
}

function yxcText(blocks, raw) {
  const T = raw ? (x) => String(x ?? "") : yxInlinePlain;
  return (blocks || [])
    .map((b) => {
      if (b.type === "list") return (b.items || []).map((x, i) => (b.ordered ? i + 1 + ". " : "• ") + T(x)).join("\n");
      if (b.type === "table") return (b.rows || []).map((r) => r.map(T).join(" | ")).join("\n");
      if (b.type === "quote") return "「" + T(b.text) + "」";
      if (b.type === "divider") return "———";
      if (b.type === "image") return "";
      return T(b.text || "");
    })
    .filter(Boolean)
    .join("\n\n");
}

function yxcCount(blocks) {
  return yxcText(blocks).replace(/\s/g, "").length;
}

function yxcClean(blocks) {
  return (blocks || [])
    .slice(0, 100)
    .map((b) => {
      if (!b || typeof b !== "object") return null;
      if (b.type === "heading") {
        return { type: "heading", text: yxcSafeInline(b.text ?? "", 20000), level: b.level === 3 ? 3 : 2 };
      }
      if (b.type === "paragraph" || b.type === "quote") {
        return { type: b.type, text: yxcSafeInline(b.text ?? "", 20000) };
      }
      if (b.type === "list") {
        const items = (Array.isArray(b.items) ? b.items : []).slice(0, 100).map((it) => yxcSafeInline(it ?? "", 3000));
        return { type: "list", items, ordered: Boolean(b.ordered) };
      }
      if (b.type === "table") {
        const rows = (Array.isArray(b.rows) ? b.rows : [])
          .slice(0, 100)
          .map((r) => (Array.isArray(r) ? r : []).slice(0, 20).map((c) => yxcSafeInline(c ?? "", 3000)));
        return { type: "table", rows };
      }
      if (b.type === "image") {
        const imgId = yxcSliceCp(String(b.image_id || "").replace(/[<>]/g, "").trim(), 100);
        if (!imgId) return null;
        return {
          type: "image",
          image_id: imgId,
          caption: yxcSafeInline(b.caption ?? "", 1000),
        };
      }
      if (b.type === "divider") return { type: "divider" };
      return null;
    })
    .filter(Boolean);
}

function yxcParas(text) {
  return String(text || "")
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ type: "paragraph", text: yxcSafeInline(t, 20000) }));
}

async function yxcLoadBrandBundle() {
  const canPromo = typeof enabled === "function" && enabled("promo");
  const [profile, brandInfo, promoData] = await Promise.all([
    api("settings/profile").catch(() => null),
    api("settings/brand").catch(() => null),
    canPromo ? api("promo?offset=0").catch(() => null) : Promise.resolve(null),
  ]);
  const promoQrKey = promoData?.assets?.qr_key;
  const promoLogoKey = promoData?.assets?.logo_key;
  const extraBrand = {
    name: promoData?.brand?.display_name || "",
    logoUrl: promoLogoKey ? base + "api/promo/images/" + encodeURIComponent(promoLogoKey) : promoData?.brand?.logo || "",
    qrUrl: promoQrKey ? base + "api/promo/images/" + encodeURIComponent(promoQrKey) : promoData?.brand?.consultant_qr || "",
  };
  return { profile, brandInfo, extraBrand };
}

async function yxcLoadRefs(st) {
  const sub = st.doc.subject;
  const canLeadFollow = typeof enabled === "function" && enabled("leads") && enabled("followup", "create");
  const [scenes, courses, gallery, bundle, leadsRes] = await Promise.all([
    api("content/scenes" + (sub ? "?subject=" + encodeURIComponent(sub) : "")).catch(() => ({ items: [] })),
    api("settings/courses?limit=200" + (sub ? "&subject=" + encodeURIComponent(sub) : "")).catch(() => ({ items: [] })),
    api("gallery?limit=200").catch(() => ({ items: [] })),
    yxcLoadBrandBundle(),
    canLeadFollow ? api("tools/leads?offset=0").catch(() => ({ items: [] })) : Promise.resolve(null),
  ]);
  st.profile = bundle.profile;
  st.brandInfo = bundle.brandInfo;
  st.extraBrand = bundle.extraBrand;
  st.scenes = scenes.items || [];
  st.courses = (courses.items || []).filter((x) => x.active);
  st.gallery = gallery.items || [];
  if (leadsRes) st.leads = leadsRes.items || [];
  if (!st.extraBrand?.qrUrl) {
    const galQr = st.gallery.find((g) => Array.isArray(g.tags) && g.tags.includes("顾问二维码"));
    if (galQr?.id) st.extraBrand = { ...(st.extraBrand || {}), qrUrl: yxcGalleryUrl(galQr.id) };
  }
  st.tags = [...new Set(st.gallery.flatMap((g) => g.tags || []))];
}

function yxcCleanArticleMeta(art) {
  if (art == null) return art;
  const s = (v, max) => yxcSliceCp(String(v ?? "").replace(/[<>]/g, ""), max);
  const idOrNull = (v) => {
    if (v == null) return null;
    const c = yxcSliceCp(String(v).replace(/[<>]/g, "").trim(), 100);
    return c || null;
  };
  const out = {};
  if (art.column !== undefined) out.column = s(art.column, 20);
  if (art.author !== undefined) out.author = s(art.author, 20);
  if (art.header_image_id !== undefined) out.header_image_id = idOrNull(art.header_image_id);
  if (art.qr_image_id !== undefined) out.qr_image_id = idOrNull(art.qr_image_id);
  if (art.publish_date !== undefined) out.publish_date = art.publish_date || null;
  if (art.contact_name !== undefined) out.contact_name = s(art.contact_name, 60);
  if (art.contact_phone !== undefined) out.contact_phone = s(art.contact_phone, 60);
  if (art.address !== undefined) out.address = s(art.address, 200);
  if (art.event_time !== undefined) out.event_time = s(art.event_time, 100);
  if (art.theme !== undefined) out.theme = s(art.theme, 40);
  if (art.footer && typeof art.footer === "object") {
    out.footer = {
      qr: art.footer.qr !== false,
      address: art.footer.address !== false,
      logo: art.footer.logo !== false,
    };
  }
  if (art.moments_cards !== undefined) {
    if (Array.isArray(art.moments_cards)) {
      out.moments_cards = art.moments_cards.slice(0, 9).map((c) => yxcCleanMomentsCard(c, c?.tpl || "cover", true));
    } else {
      out.moments_cards = null;
    }
  }
  return out;
}

async function yxcSave(st, opts = {}) {
  if (st.savingPromise) return st.savingPromise;
  st.savingPromise = (async () => {
    if (st.dirty && st.hist) yxcHistCommit(st);
    const d = st.doc;
    const prevId = d.id;
    const wasBlank = Boolean(st.isBlank) && yxcIsDocEmpty(d);
    const rawTitle = yxcSliceCp(String(d.title || "").replace(/[<>]/g, ""), 200);
    d.title = rawTitle;
    const wireTitle = rawTitle.trim() || "未命名内容";
    const sendType = d.type === "poster_text" ? "poster" : d.type;
    const cleanArt = d.article !== undefined ? yxcCleanArticleMeta(d.article) : undefined;
    const cleanApplied = [...new Set(d.applied_suggestion_ids || [])].slice(-30);
    d.applied_suggestion_ids = cleanApplied;
    const body = {
      text_format: "inline_v1",
      type: sendType,
      subject: d.subject,
      scene: d.scene,
      title: wireTitle,
      brief: yxcSliceCp(String(d.brief || "").replace(/[<>]/g, ""), 10000),
      sources: d.sources,
      blocks: yxcClean(d.blocks),
      applied_suggestion_ids: cleanApplied,
      ...(d.style ? { style: d.style } : {}),
      ...(cleanArt !== undefined ? { article: cleanArt } : {}),
    };
    try {
      const saved = await yxcWriteContent(d.id, body, d.version);
      if (Array.isArray(d.blocks) && Array.isArray(saved.blocks) && d.blocks.length === saved.blocks.length) {
        for (let i = 0; i < d.blocks.length; i++) {
          const sl = yxcBlockSlotMap.get(d.blocks[i]);
          if (sl && saved.blocks[i] && typeof saved.blocks[i] === "object") yxcBlockSlotMap.set(saved.blocks[i], sl);
        }
      }
      if (!rawTitle.trim() && saved.title === "未命名内容") saved.title = "";
      if (wasBlank && (!saved.blocks || !saved.blocks.length) && !(Array.isArray(saved.article?.moments_cards) && saved.article.moments_cards.length)) {
        st.isBlank = true;
        if (yxcNormType(saved.type) === "moments") {
          saved.article ||= {};
          saved.article.moments_cards = [];
        }
      }
      st.doc = saved;
      globalThis.ChannelTrialCoach?.notify?.("content-saved", saved.id);
      if (!prevId && saved.id && st.photoLayout) yxcSavePhotoLayout(st);
      st.savedAt = saved.updated_at || st.savedAt;
      st.dirty = false;
      if (st.hist) st.hist.cur = yxcSnap(st);
      if (!opts?.silent) notice("已保存", "success");
    } catch (e) {
      if (e.code !== "version_conflict") throw e;
      if (await UI.confirm({ title: "内容已被别人修改", consequence: "要载入最新内容吗？你这次的修改会丢失。", danger: true })) {
        st.doc = yxcHydrateDoc(e.details?.latest || (await api("content/" + encodeURIComponent(d.id))));
        st.dirty = false;
      }
      throw Error("没有保存");
    }
  })().finally(() => {
    st.savingPromise = null;
  });
  return st.savingPromise;
}

async function yxcStatus(st, status, rerender) {
  if (st.dirty) await yxcSave(st);
  st.doc = yxcHydrateDoc(await api("content/" + encodeURIComponent(st.doc.id) + "/status", "POST", { version: st.doc.version, status }));
  rerender();
}

async function yxcDelete(st, shell, close) {
  if (!(await UI.confirm({ title: "删除这篇内容？", consequence: "删除后在列表里看不到，修改记录仍保留。", danger: true }))) return;
  await api("content/" + encodeURIComponent(st.doc.id), "DELETE", { version: st.doc.version });
  st.dirty = false;
  await close();
}

function yxcFormatBjTimestamp(ms = Date.now()) {
  const bj = new Date(ms + 8 * 3600 * 1000);
  const pad2 = (n) => String(n).padStart(2, "0");
  return (
    bj.getUTCFullYear() +
    "-" +
    pad2(bj.getUTCMonth() + 1) +
    "-" +
    pad2(bj.getUTCDate()) +
    "T" +
    pad2(bj.getUTCHours()) +
    ":" +
    pad2(bj.getUTCMinutes()) +
    "+08:00"
  );
}

async function yxcLogLeadFollowup(st, actionDesc = "发送营销物料") {
  const leadId = st?.targetLeadId;
  if (!leadId) return;
  try {
    const res = await api("tools/leads/" + encodeURIComponent(leadId));
    const row = res?.record || res;
    if (!row?.id) throw Error("未找到该线索记录");
    const chName = YXC_EXPORT_NAME[st.doc?.type] || "营销物料";
    const titlePart = String(st.doc?.title || "").trim() || "未命名物料";
    const logLine = "【营销物料触达】" + actionDesc + "《" + yxcPlainClamp(titlePart, 60) + "》（" + chName + "）";
    if (row.student_id) {
      await api("tools/followup_notes", "POST", {
        student_id: row.student_id,
        at: yxcFormatBjTimestamp(),
        content: logLine,
      });
    } else {
      const bjDate = yxcFormatBjTimestamp().slice(0, 16).replace("T", " ");
      const prevNote = String(row.note || "").trim();
      const nextNote = yxcSliceCp((prevNote ? prevNote + "\n" : "") + "[" + bjDate + "] " + logLine, 6000);
      const updated = await api("tools/leads/" + encodeURIComponent(row.id), "PATCH", {
        name: row.name,
        grade: row.grade || "",
        direction: row.direction || "",
        source: row.source || "",
        channel_id: row.channel_id ?? null,
        note: nextNote,
        stage: row.stage || "contacted",
        next_followup: row.next_followup || null,
        trial_at: row.trial_at || null,
        version: row.version,
      });
      const savedRow = updated?.record || updated;
      if (savedRow?.id && Array.isArray(st.leads)) {
        const idx = st.leads.findIndex((x) => String(x.id) === String(savedRow.id));
        if (idx >= 0) st.leads[idx] = savedRow;
      }
    }
    notice("已记入「" + (row.name || "该线索") + "」的跟进记录", "success");
  } catch (e) {
    notice(e?.message || "记入线索跟进失败");
  }
}

function yxcNotifyWithLeadAction(st, msg, actionDesc) {
  if (st?.targetLeadId && typeof enabled === "function" && enabled("leads") && enabled("followup", "create")) {
    notice(msg, "success", {
      duration: 6500,
      action: {
        label: "记入线索跟进",
        onSelect: () => {
          yxcLogLeadFollowup(st, actionDesc);
        },
      },
    });
    return;
  }
  notice(msg, "success");
}

async function yxcCopyText(text, html, opts) {
  try {
    if (html && globalThis.ClipboardItem) {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
    } else {
      await navigator.clipboard.writeText(text);
    }
  } catch {
    const t = el("textarea", null, { class: "yxc-offscreen", "aria-hidden": "true" });
    t.value = text;
    document.body.append(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
  if (!opts?.silent) notice("已复制，可直接粘贴使用", "success");
}

function yxcComposeCopyText(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  const AV = yxcArticleView(st);

  if (norm === "moments") {
    const copyParas = (doc.blocks || [])
      .filter((b) => b.type === "paragraph" || b.type === "quote")
      .map((b) => yxInlinePlain(b.text || "").trim())
      .filter(Boolean)
      .join("\n");
    const parts = [];
    if (copyParas) parts.push(copyParas);
    else if (String(doc.title || "").trim()) parts.push(String(doc.title).trim());
    if (AV.footer.address !== false) {
      const oneLine = [AV.eventTime, [AV.contactName, AV.contactPhone].filter(Boolean).join(" "), AV.address].filter(Boolean).join(" ｜ ");
      if (oneLine) parts.push("📍 " + oneLine);
    }
    return parts.join("\n").trim();
  }

  if (norm === "xhs") {
    const xm = yxcXhsParse(doc);
    const parts = [];
    if (String(doc.title || "").trim()) parts.push("【" + String(doc.title).trim() + "】");
    if (String(xm.caption || "").trim()) {
      parts.push(String(xm.caption).trim());
    } else {
      const slideTxt = xm.slides
        .map((s) => "• " + s.title + "\n" + (s.items || []).map((it, idx) => idx + 1 + ". " + it).join("\n"))
        .join("\n\n")
        .trim();
      if (slideTxt) parts.push(slideTxt);
    }
    if (AV.footer.address !== false) {
      const footLines = [];
      if (AV.eventTime) footLines.push("活动时段：" + AV.eventTime);
      const contact = [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ");
      if (contact) footLines.push("咨询预约：" + contact);
      if (AV.address) footLines.push("校区地址：" + AV.address);
      if (footLines.length) parts.push(footLines.join("\n"));
    }
    return parts.join("\n\n").trim();
  }

  const bodyTxt = yxcText(doc.blocks || []).trim();
  const parts = [];
  if (norm === "poster" && String(doc.title || "").trim()) {
    parts.push("【" + String(doc.title).trim() + "】");
  }
  if (bodyTxt) parts.push(bodyTxt);
  else if (!parts.length && String(doc.title || "").trim()) parts.push(String(doc.title).trim());

  if (AV.footer.address !== false) {
    const isInvite = doc.type === "event_invite";
    const footLines = [];
    if (AV.eventTime) footLines.push("活动时段：" + AV.eventTime);
    const contact = [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ");
    if (contact) footLines.push((isInvite ? "席位咨询：" : "咨询预约：") + contact);
    if (AV.address) footLines.push((isInvite ? "举办场馆：" : "校区地址：") + AV.address);
    if (norm === "article" && AV.classHours) footLines.push("上课时间：" + AV.classHours);
    if (footLines.length) parts.push(footLines.join("\n"));
  }
  return parts.join("\n\n").trim();
}

async function yxcCopy(st, rerender) {
  if (!st.doc.blocks.length && !String(st.doc.title || "").trim()) return notice("正文还是空的");
  const norm = yxcNormType(st.doc.type);
  const AV = yxcArticleView(st);
  const text = yxcComposeCopyText(st);
  if (!text) return notice("正文还是空的");
  if (!(await yxcConfirmCleanBeforeOut(st, "复制"))) return;
  await yxcCopyText(text, norm === "article" ? yxcWxHtml(st, AV.footer) : null, { silent: true });
  const copyMsg =
    norm === "article" && AV.footer.qr !== false && AV.hasQr
      ? "已复制富文本排版与联系信息；公众号内二维码可插入图片或使用“导出专栏长图”。"
      : "已复制，可直接粘贴使用";
  yxcNotifyWithLeadAction(st, copyMsg, "复制文案并发出");
  if (st.doc.id && !st.dirty && (st.doc.status === "draft" || st.doc.status === "ready") && enabled("content", "write")) {
    st.doc = yxcHydrateDoc(await api("content/" + encodeURIComponent(st.doc.id) + "/status", "POST", { version: st.doc.version, status: "copied" }).catch(() => st.doc));
    rerender();
  }
}

function yxcArea(value, label, on, ro, rows = 3, opts) {
  const maxLen = opts?.maxLen ? Number(opts.maxLen) : 0;
  const stripAngles = opts?.stripAngles !== false;
  const attrs = { rows: String(rows), "aria-label": label };
  if (maxLen > 0) attrs.maxlength = String(maxLen);
  const t = el("textarea", null, attrs);
  t.value = stripAngles || maxLen ? yxcPlainClamp(value ?? "", maxLen) : String(value ?? "");
  t.disabled = ro;
  const fit = () => {
    t.style.setProperty("height", "auto");
    t.style.setProperty("height", t.scrollHeight + 2 + "px");
  };
  t.addEventListener("input", () => {
    let next = t.value;
    if (stripAngles && /[<>]/.test(next)) next = next.replace(/[<>]/g, "");
    if (maxLen > 0) next = yxcPlainClamp(next, maxLen);
    if (next !== t.value) t.value = next;
    on(next);
    fit();
  });
  requestAnimationFrame(fit);
  return t;
}

function yxcPickImage(st, done) {
  st.gallery ||= [];
  const view = UI.drawer({ title: "选一张图库图片" });
  const uploadBar = el("div", null, { class: "yx-upload-bar" });
  const fileInput = el("input", null, { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: "hidden", "aria-label": "选择本地图片或二维码" });
  const tagSel = el("select", null, { "aria-label": "图片分类标签" });
  for (const [val, label] of [
    ["", "标签：不限"],
    ["封面图", "标签：封面图"],
    ["课堂实景", "标签：课堂实景"],
    ["学员作品", "标签：学员作品"],
    ["顾问二维码", "标签：顾问二维码"],
  ]) {
    tagSel.append(el("option", label, { value: val }));
  }
  const consentWrap = el("label", null, { class: "yxs-check" });
  const consentBox = el("input", null, { type: "checkbox" });
  consentBox.checked = true;
  consentWrap.append(consentBox, el("span", "家长已同意展示（用于学员作品/课堂照）"));
  const upBtn = button("＋ 上传本地图片 / 二维码", () => fileInput.click(), "primary");
  uploadBar.append(upBtn, tagSel, consentWrap, fileInput);

  const gridHost = el("div");
  const drawGrid = () => {
    gridHost.replaceChildren();
    if (!st.gallery.length) {
      gridHost.append(el("p", "图库暂无图片，点击上方“＋ 上传本地图片 / 二维码”即可上传并直接使用（支持 PNG、JPG、WebP，不超过 2MB）。", { class: "v-muted v-pad" }));
      return;
    }
    const grid = el("div", null, { class: "yxs-gallery" });
    for (const g of st.gallery) {
      const b = el("button", null, { type: "button", class: "yxc-pick" });
      const src = g.url || yxcMedia(g.id);
      b.append(el("img", null, { src, alt: (g.tags || []).join("、") || "图库图片", loading: "lazy" }));
      b.addEventListener("click", () => {
        view.close?.();
        done(g.id);
      });
      grid.append(b);
    }
    gridHost.append(grid);
  };

  fileInput.addEventListener("change", async () => {
    const f = fileInput.files?.[0];
    fileInput.value = "";
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return notice("图片不能超过 2MB");
    const tags = [];
    if (tagSel.value) tags.push(tagSel.value);
    if (consentBox.checked) tags.push("家长已同意展示");
    upBtn.disabled = true;
    upBtn.textContent = "上传中…";
    try {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("tags", JSON.stringify(tags));
      const res = await fetch(base + "api/gallery", { method: "POST", body: fd, credentials: "same-origin" });
      const uploaded = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403) {
          notice("素材上传权限正在开通或请由主管上传");
          return;
        }
        throw Error(uploaded.message || uploaded.error || "上传失败");
      }
      apiCache?.clear?.();
      st.gallery.unshift(uploaded);
      if (Array.isArray(st.tags)) {
        for (const tg of uploaded.tags || []) if (!st.tags.includes(tg)) st.tags.push(tg);
      }
      drawGrid();
      notice("图片已上传并选中", "success");
      await view.close?.();
      done(uploaded.id);
    } catch (e) {
      notice(e.message || "上传失败");
    } finally {
      upBtn.disabled = false;
      upBtn.textContent = "＋ 上传本地图片 / 二维码";
    }
  });

  drawGrid();
  view.body.append(uploadBar, gridHost);
}

function yxcInsertSection(doc, title, blocks) {
  const norm = (x) => String(x || "").replace(/[\s\p{P}\p{S}0-9一二三四五六七八九十、]/gu, "");
  const t = norm(title);
  blocks = [...blocks];
  while (blocks[0]?.type === "heading" && t && (norm(blocks[0].text) === t || norm(blocks[0].text).includes(t) || t.includes(norm(blocks[0].text)))) blocks.shift();
  const at = doc.blocks.findIndex((b) => b.type === "heading" && b.text.trim() === String(title).trim());
  if (at < 0) return doc.blocks.push({ type: "heading", text: title, level: 2 }, ...blocks);
  let end = at + 1;
  while (end < doc.blocks.length && doc.blocks[end].type !== "heading") end++;
  doc.blocks.splice(end, 0, ...blocks);
}

// ---------- 按渠道比例高清导出（朋友圈 1:1 方图组 / 小红书 3:4 多图卡组 / 9:16 海报 / 双框礼仪邀请函 / 公众号长图） ----------
const YXC_EXPORT_NAME = {
  article: "公众号专栏",
  moments: "朋友圈配图",
  xhs: "小红书图卡",
  poster: "招生海报",
  poster_text: "招生海报",
  event_invite: "活动邀请函",
  group_notice: "通知长图",
};

const YXC_CANVAS_SANS = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';
const YXC_CANVAS_SERIF = '"Noto Serif SC","Songti SC",serif';

function yxcDrawStrokeBox(ops, x, y, w, h, lw, color) {
  ops.push(
    { k: "r", x, y, w, h: lw, c: color },
    { k: "r", x, y: y + h - lw, w, h: lw, c: color },
    { k: "r", x, y, w: lw, h, c: color },
    { k: "r", x: x + w - lw, y, w: lw, h, c: color },
  );
}

function yxcLoadUrlImg(src) {
  const url = yxcResolveAssetUrl(src);
  if (!url) return Promise.resolve(null);
  return new Promise((ok) => {
    const im = new Image();
    if (/^https?:\/\//i.test(url)) {
      try {
        if (new URL(url, location.href).origin !== location.origin) im.crossOrigin = "anonymous";
      } catch {}
    }
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = url;
  });
}

async function yxcLoadBrandMedia(AV) {
  const [logoImg, qrImg] = await Promise.all([
    AV.footer?.logo !== false && AV.logoSrc ? yxcLoadUrlImg(AV.logoSrc) : Promise.resolve(null),
    AV.footer?.qr !== false && AV.qrSrc ? yxcLoadUrlImg(AV.qrSrc) : Promise.resolve(null),
  ]);
  return { logoImg, qrImg };
}

function yxcLoadImages(ids) {
  const uniq = [...new Set((ids || []).filter(Boolean))];
  const map = {};
  return Promise.all(uniq.map(async (id) => (map[id] = await yxcLoadUrlImg(yxcMedia(id))))).then(() => map);
}

function yxcWrapLines(g, rawText, font, width, maxLines) {
  const clean = yxInlinePlain(rawText || "");
  g.font = font;
  const out = [];
  for (const para of clean.split("\n")) {
    let cur = "";
    for (const ch of para) {
      if (g.measureText(cur + ch).width > width && cur) {
        out.push(cur);
        cur = ch;
      } else cur += ch;
    }
    out.push(cur);
  }
  if (maxLines && out.length > maxLines) {
    const sliced = out.slice(0, maxLines);
    let last = sliced[maxLines - 1] || "";
    while (last.length > 1 && g.measureText(last + "…").width > width) last = last.slice(0, -1);
    sliced[maxLines - 1] = last + "…";
    return sliced;
  }
  return out;
}

function yxcPaintOps(cv, g, W, totalH, bgMode, pack, ops) {
  const scale = totalH > 32000 ? 32000 / totalH : 1;
  cv.width = Math.round(W * scale);
  cv.height = Math.ceil(totalH * scale);
  g.scale(scale, scale);

  if (bgMode.type === "grad" && g.createLinearGradient) {
    const grd = g.createLinearGradient(0, 0, W, totalH);
    grd.addColorStop(0, bgMode.c1);
    grd.addColorStop(1, bgMode.c2);
    g.fillStyle = grd;
  } else {
    g.fillStyle = bgMode.color || bgMode.c1 || pack.paper;
  }
  g.fillRect(0, 0, W, totalH);

  const fillBox = (x, by, w, h, rad) => {
    if (rad && g.beginPath && g.arcTo && g.fill) {
      const r = Math.min(rad, w / 2, h / 2);
      g.beginPath();
      g.moveTo(x + r, by);
      g.arcTo(x + w, by, x + w, by + h, r);
      g.arcTo(x + w, by + h, x, by + h, r);
      g.arcTo(x, by + h, x, by, r);
      g.arcTo(x, by, x + w, by, r);
      g.closePath();
      g.fill();
    } else {
      g.fillRect(x, by, w, h);
    }
  };

  for (const o of ops) {
    if (o.k === "r") {
      g.fillStyle = o.c;
      fillBox(o.x, o.y, o.w, o.h, o.radius);
    } else if (o.k === "grad") {
      if (g.createLinearGradient) {
        const grd = g.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
        grd.addColorStop(0, o.c1);
        grd.addColorStop(1, o.c2);
        g.fillStyle = grd;
      } else {
        g.fillStyle = o.c1;
      }
      fillBox(o.x, o.y, o.w, o.h, o.radius);
    } else if (o.k === "i") {
      try {
        const hasClip = o.radius && g.save && g.beginPath && g.arcTo && g.clip;
        if (hasClip) {
          g.save();
          const r = Math.min(o.radius, o.w / 2, o.h / 2);
          g.beginPath();
          g.moveTo(o.x + r, o.y);
          g.arcTo(o.x + o.w, o.y, o.x + o.w, o.y + o.h, r);
          g.arcTo(o.x + o.w, o.y + o.h, o.x, o.y + o.h, r);
          g.arcTo(o.x, o.y + o.h, o.x, o.y, r);
          g.arcTo(o.x, o.y, o.x + o.w, o.y, r);
          g.closePath();
          g.clip();
        }
        if (o.contain) {
          if (o.frosted) {
            try {
              const rBg = Math.min(o.im.width / Math.max(1, o.w), o.im.height / Math.max(1, o.h));
              const swBg = Math.min(o.im.width, o.w * rBg);
              const shBg = Math.min(o.im.height, o.h * rBg);
              const sxBg = Math.max(0, (o.im.width - swBg) * 0.5);
              const syBg = Math.max(0, (o.im.height - shBg) * 0.5);
              const bCv = typeof document !== "undefined" ? document.createElement("canvas") : null;
              const bCtx = bCv?.getContext?.("2d");
              if (bCv && bCtx && bCtx.drawImage) {
                bCv.width = 42;
                bCv.height = Math.max(24, Math.round((42 * o.h) / Math.max(1, o.w)));
                bCtx.drawImage(o.im, sxBg, syBg, swBg, shBg, 0, 0, bCv.width, bCv.height);
                g.drawImage(bCv, o.x - 8, o.y - 8, o.w + 16, o.h + 16);
              } else {
                g.drawImage(o.im, sxBg, syBg, swBg, shBg, o.x, o.y, o.w, o.h);
              }
              g.fillStyle = o.frostTint || "rgba(22,24,34,.34)";
              g.fillRect(o.x, o.y, o.w, o.h);
            } catch {}
          }
          const pad = o.frosted ? 12 : 0;
          const boxW = Math.max(16, o.w - pad * 2);
          const boxH = Math.max(16, o.h - pad * 2);
          const fitScale = Math.min(boxW / Math.max(1, o.im.width), boxH / Math.max(1, o.im.height));
          const dw = o.im.width * fitScale,
            dh = o.im.height * fitScale,
            dx = o.x + (o.w - dw) / 2,
            dy = o.y + (o.h - dh) / 2;
          if (o.frosted && g.save) {
            g.save();
            g.shadowColor = "rgba(0,0,0,.26)";
            g.shadowBlur = 22;
            g.shadowOffsetY = 6;
            g.drawImage(o.im, dx, dy, dw, dh);
            g.restore();
          } else {
            g.drawImage(o.im, dx, dy, dw, dh);
          }
        } else if (o.cover) {
          const panXRatio = Number.isFinite(o.panX) ? Math.max(0, Math.min(100, o.panX)) / 100 : 0.5;
          const panYRatio = Number.isFinite(o.panY) ? Math.max(0, Math.min(100, o.panY)) / 100 : 0.5;
          const r = Math.min(o.im.width / o.w, o.im.height / o.h),
            sw = Math.min(o.im.width, o.w * r),
            sh = Math.min(o.im.height, o.h * r),
            sx = Math.max(0, (o.im.width - sw) * panXRatio),
            sy = Math.max(0, (o.im.height - sh) * panYRatio);
          g.drawImage(o.im, sx, sy, sw, sh, o.x, o.y, o.w, o.h);
        } else {
          g.drawImage(o.im, o.x, o.y, o.w, o.h);
        }
        if (hasClip) g.restore();
      } catch {}
    } else {
      g.font = o.font;
      g.fillStyle = o.color;
      g.fillText(o.t, o.x, o.y);
    }
  }
}

function yxcDrawBrandLockup(g, ops, pack, logoImg, AV, x, y, opts = {}) {
  if (AV.footer?.logo === false && !opts.force) return { width: 0, height: 0, bottomY: y };
  const inverse = !!opts.inverse;
  const orgName = AV.orgName || AV.author || "艺术教育中心";
  const mark = AV.logoMark || "艺星";
  const boxSize = opts.boxSize || (opts.centered ? 74 : 50);
  const rad = opts.radius || Math.round(boxSize * 0.26);
  const nameSize = opts.nameSize || (opts.centered ? 34 : 26);
  const nameColor = opts.nameColor || (inverse ? pack.heroInk || "#FFFFFF" : pack.ink || "#1E242B");
  const subText = String(opts.subText || "").trim();
  const subSize = opts.subSize || 22;
  const subColor = opts.subColor || (inverse ? "rgba(255,255,255,.78)" : pack.accent || pack.muted);

  const drawBadgeAt = (bx, by) => {
    if (logoImg) {
      ops.push({ k: "r", x: bx, y: by, w: boxSize, h: boxSize, c: "#FFFFFF", radius: rad });
      const pad = Math.max(4, Math.round(boxSize * 0.11));
      ops.push({
        k: "i",
        im: logoImg,
        x: bx + pad,
        y: by + pad,
        w: boxSize - pad * 2,
        h: boxSize - pad * 2,
        contain: true,
        radius: Math.max(4, rad - 3),
      });
    } else {
      const badgeBg = inverse ? pack.accent || "#D9B070" : pack.primary || "#23425E";
      const badgeFg = inverse ? "#1D1B22" : "#FFFFFF";
      ops.push({ k: "r", x: bx, y: by, w: boxSize, h: boxSize, c: badgeBg, radius: rad });
      const mFont = "700 " + Math.round(boxSize * 0.4) + "px " + YXC_CANVAS_SANS;
      g.font = mFont;
      const mw = g.measureText(mark).width;
      ops.push({ k: "t", t: mark, font: mFont, color: badgeFg, x: bx + (boxSize - mw) / 2, y: by + Math.round(boxSize * 0.65) });
    }
  };

  if (opts.centered) {
    const bx = Math.round(x - boxSize / 2);
    ops.push({ k: "r", x: bx - 4, y: y - 4, w: boxSize + 8, h: boxSize + 8, c: pack.accent || "#C9A55C", radius: rad + 4 });
    drawBadgeAt(bx, y);
    let cy = y + boxSize + 18 + nameSize;
    const nFont = "700 " + nameSize + "px " + (opts.serif ? YXC_CANVAS_SERIF : YXC_CANVAS_SANS);
    g.font = nFont;
    const nw = g.measureText(orgName).width;
    ops.push({ k: "t", t: orgName, font: nFont, color: nameColor, x: x - nw / 2, y: cy });
    if (subText) {
      cy += subSize + 14;
      const sFont = "600 " + subSize + "px " + YXC_CANVAS_SANS;
      g.font = sFont;
      const sw = g.measureText(subText).width;
      ops.push({ k: "t", t: subText, font: sFont, color: subColor, x: x - sw / 2, y: cy });
    }
    return { width: Math.max(boxSize, nw), height: cy - y, bottomY: cy };
  }

  const maxNameW = opts.maxNameW || 420;
  const nFont = "700 " + nameSize + "px " + YXC_CANVAS_SANS;
  const nameLine = yxcWrapLines(g, orgName, nFont, maxNameW, 1)[0] || orgName;
  g.font = nFont;
  const nw = g.measureText(nameLine).width;
  let sw = 0;
  let sFont = "";
  if (subText) {
    sFont = "600 " + subSize + "px " + YXC_CANVAS_SANS;
    g.font = sFont;
    sw = g.measureText(subText).width;
  }
  const gap = Math.round(boxSize * 0.28);
  const contentW = boxSize + gap + Math.max(nw, sw);
  const pillPadX = opts.pillBg ? 14 : 0;
  const pillPadY = opts.pillBg ? 8 : 0;
  const totalW = contentW + pillPadX * 2;
  const totalH = boxSize + pillPadY * 2;

  if (opts.pillBg) {
    ops.push({ k: "r", x, y, w: totalW, h: totalH, c: opts.pillBg, radius: Math.round(totalH / 2) });
  }
  const bx = x + pillPadX;
  const by = y + pillPadY;
  drawBadgeAt(bx, by);

  const tx = bx + boxSize + gap;
  if (subText) {
    ops.push({ k: "t", t: nameLine, font: nFont, color: nameColor, x: tx, y: by + Math.round(boxSize * 0.44) + 4 });
    ops.push({ k: "t", t: subText, font: sFont, color: subColor, x: tx, y: by + Math.round(boxSize * 0.86) + 2 });
  } else {
    ops.push({ k: "t", t: nameLine, font: nFont, color: nameColor, x: tx, y: by + Math.round(boxSize * 0.5) + Math.round(nameSize * 0.36) });
  }
  return { width: totalW, height: totalH, bottomY: y + totalH };
}

async function yxcCanvasToBlob(cv) {
  if (typeof cv?.toBlob === "function") {
    const b = await new Promise((ok) => cv.toBlob(ok, "image/png"));
    if (b) return b;
  }
  if (typeof cv?.toDataURL === "function") {
    try {
      const res = await fetch(cv.toDataURL("image/png"));
      return await res.blob();
    } catch {}
  }
  return null;
}

function yxcTriggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = el("a", null, { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

async function yxcDownloadCanvas(cv, filename) {
  const blob = await yxcCanvasToBlob(cv);
  if (!blob) return false;
  yxcTriggerBlobDownload(blob, filename);
  return true;
}

function yxcIsMobileTouch() {
  const ua = globalThis.navigator?.userAgent || "";
  if (/Mobi|Android|iPhone|iPad|MicroMessenger/i.test(ua)) return true;
  return Boolean(globalThis.window?.matchMedia?.("(max-width: 900px)")?.matches);
}

function yxcIsWeChatWebView() {
  return /MicroMessenger/i.test(globalThis.navigator?.userAgent || "");
}

function yxcOpenMobileSaveDrawer(entries, shareTitle, canShareFiles) {
  const view = UI.drawer({ title: "长按保存图片到手机相册" });
  const urls = entries.map((e) => URL.createObjectURL(e.blob));
  const origClose = view.close;
  if (typeof origClose === "function") {
    view.close = async (...args) => {
      try {
        return await origClose(...args);
      } finally {
        setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 2000);
      }
    };
  }
  const wrap = el("div", null, { class: "yxc-mobile-save-wrap" });
  wrap.append(
    el("p", "请长按下方高清图片选择「保存到手机 / 发送给朋友」（共 " + entries.length + " 张）。", {
      class: "v-muted",
    }),
  );
  if (canShareFiles) {
    const shareBtn = button(
      "调用系统分享 / 存入相册",
      () => {
        navigator
          .share({ files: entries.map((e) => e.file).filter(Boolean), title: shareTitle })
          .catch(() => {});
      },
      "primary",
    );
    wrap.append(shareBtn);
  }
  const list = el("div", null, { class: "yxc-mobile-save-list" });
  entries.forEach((item, idx) => {
    const card = el("figure", null, { class: "yxc-mobile-save-item" });
    card.append(
      el("figcaption", (entries.length > 1 ? "第 " + (idx + 1) + " 张 · " : "") + item.filename, { class: "v-muted" }),
      el("img", null, { src: urls[idx], alt: item.filename }),
    );
    list.append(card);
  });
  wrap.append(list);
  view.body.append(wrap);
}

async function yxcDeliverCanvases(st, canvasItems, opts = {}) {
  const entries = [];
  for (const item of canvasItems || []) {
    const blob = await yxcCanvasToBlob(item.cv);
    if (!blob) continue;
    let file = null;
    if (typeof File === "function") {
      try {
        file = new File([blob], item.filename, { type: "image/png" });
      } catch {}
    }
    entries.push({ blob, file, filename: item.filename });
  }
  if (!entries.length) {
    notice(opts.failMsg || "图片导出失败，请稍后再试");
    return 0;
  }

  if (yxcIsMobileTouch()) {
    const isWeChat = yxcIsWeChatWebView();
    const files = entries.map((e) => e.file).filter(Boolean);
    const shareTitle = String(st?.doc?.title || opts.shareTitle || "招生营销物料").trim() || "招生营销物料";
    let canShareFiles = false;
    try {
      canShareFiles = Boolean(
        files.length === entries.length &&
          typeof navigator?.share === "function" &&
          typeof navigator?.canShare === "function" &&
          navigator.canShare({ files }),
      );
    } catch {
      canShareFiles = false;
    }
    if (!isWeChat && canShareFiles) {
      try {
        await navigator.share({ files, title: shareTitle });
        const msg = typeof opts.successMsg === "function" ? opts.successMsg(entries.length) : opts.successMsg || "已调起系统分享与保存";
        yxcNotifyWithLeadAction(st, msg, opts.actionDesc || "导出并分享图片");
        return entries.length;
      } catch {}
    }
    yxcOpenMobileSaveDrawer(entries, shareTitle, !isWeChat && canShareFiles);
    if (st?.targetLeadId) {
      yxcNotifyWithLeadAction(st, "已生成高清成品图，长按即可保存到手机相册", opts.actionDesc || "导出高清图片");
    }
    return entries.length;
  }

  for (let i = 0; i < entries.length; i++) {
    yxcTriggerBlobDownload(entries[i].blob, entries[i].filename);
    if (i + 1 < entries.length) await new Promise((r) => setTimeout(r, 180));
  }
  const msg = typeof opts.successMsg === "function" ? opts.successMsg(entries.length) : opts.successMsg;
  if (msg) yxcNotifyWithLeadAction(st, msg, opts.actionDesc || "导出高清图片");
  else if (st?.targetLeadId) yxcNotifyWithLeadAction(st, "图片已导出", opts.actionDesc || "导出高清图片");
  return entries.length;
}

// 朋友圈 1080×1080 标准 1:1 六套单图模板渲染器（同步主舞台 6 套版式、机构 Logo 徽章、自动二维码与照片焦点）
function yxcRenderMomentsCardPng(st, card, idx, total, imgs, brandMedia) {
  const doc = st.doc;
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const W = 1080,
    H = 1080;
  const cv = document.createElement("canvas"),
    g = cv.getContext("2d");
  const ops = [];
  let bgMode = { type: "solid", color: pack.paper };
  const logoImg = brandMedia?.logoImg || null;
  const qrImg = brandMedia?.qrImg || null;
  const cardImg = card.image_id ? imgs[card.image_id] : null;
  const seqStr = String(idx + 1).padStart(2, "0") + " / " + String(total).padStart(2, "0");
  const tpl = card.tpl || "cover";

  if (tpl === "cover") {
    bgMode = { type: "grad", c1: pack.primary, c2: pack.heroEnd || pack.primary };
    if (cardImg) {
      if (card.fit === "contain") {
        ops.push({ k: "r", x: 0, y: 0, w: W, h: H, c: "#161620" });
        ops.push({ k: "i", im: cardImg, x: 0, y: 0, w: W, h: H, contain: true });
      } else {
        ops.push({ k: "i", im: cardImg, x: 0, y: 0, w: W, h: H, cover: true, panY: card.pan_y });
      }
      ops.push({ k: "r", x: 0, y: 0, w: W, h: H, c: "rgba(16,15,24,.54)" });
    }
    yxcDrawStrokeBox(ops, 34, 34, W - 68, H - 68, 2, pack.accent);
    yxcDrawStrokeBox(ops, 50, 50, W - 100, H - 100, 1, "rgba(255,255,255,.24)");

    const P = 92,
      IW = W - P * 2;
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, P, 88, { inverse: true, boxSize: 52, nameSize: 28, maxNameW: 520 });
    }
    g.font = "700 26px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: seqStr, font: "700 26px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.72)", x: W - P - g.measureText(seqStr).width, y: 124 });

    let curY = 236;
    const kickerTxt = card.kicker || AV.column || "课堂高光瞬间";
    g.font = "700 26px " + YXC_CANVAS_SANS;
    const kw = Math.min(540, g.measureText(kickerTxt).width + 48);
    ops.push({ k: "r", x: P, y: curY, w: kw, h: 50, c: pack.accent, radius: 25 });
    ops.push({ k: "t", t: kickerTxt, font: "700 26px " + YXC_CANVAS_SANS, color: "#1D1B22", x: P + 24, y: curY + 34 });
    curY += 86;

    const titleRaw = card.title || doc.title || "专注少儿与青少年艺术成长";
    const tLen = [...titleRaw].length;
    const tSize = tLen <= 14 ? 72 : tLen <= 28 ? 58 : 48;
    const tLh = Math.round(tSize * 1.35);
    const tLines = yxcWrapLines(g, titleRaw, "700 " + tSize + "px " + YXC_CANVAS_SERIF, IW, 4);
    for (const ln of tLines) {
      ops.push({ k: "t", t: ln, font: "700 " + tSize + "px " + YXC_CANVAS_SERIF, color: "#FFFFFF", x: P, y: curY + tSize });
      curY += tLh;
    }
    curY += 24;
    ops.push({ k: "r", x: P, y: curY, w: 96, h: 7, c: pack.accent, radius: 4 });
    curY += 42;

    if (card.body) {
      const bLines = yxcWrapLines(g, card.body, "500 31px " + YXC_CANVAS_SANS, IW, 4);
      for (const ln of bLines) {
        if (curY + 46 > 880) break;
        ops.push({ k: "t", t: ln, font: "500 31px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.88)", x: P, y: curY + 31 });
        curY += 48;
      }
    }

    ops.push({ k: "r", x: P, y: 904, w: IW, h: 2, c: "rgba(255,255,255,.22)" });
    const badgeFoot = card.badge || AV.eventTime || "体验预约开放中";
    ops.push({ k: "t", t: badgeFoot, font: "600 26px " + YXC_CANVAS_SANS, color: pack.accent, x: P, y: 962 });
    g.font = "600 25px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: AV.date, font: "600 25px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.78)", x: W - P - g.measureText(AV.date).width, y: 962 });
  } else if (tpl === "photo_caption") {
    ops.push({ k: "r", x: 36, y: 36, w: W - 72, h: H - 72, c: pack.surface, radius: 40 });
    const PX = 56,
      PY = 56,
      PW = W - 112,
      PH = 652;
    if (cardImg) {
      ops.push({ k: "r", x: PX, y: PY, w: PW, h: PH, c: "#181922", radius: 28 });
      if (card.fit === "contain") {
        ops.push({ k: "i", im: cardImg, x: PX, y: PY, w: PW, h: PH, contain: true, radius: 28 });
      } else {
        ops.push({ k: "i", im: cardImg, x: PX, y: PY, w: PW, h: PH, cover: true, panY: card.pan_y, radius: 28 });
      }
    } else {
      ops.push({ k: "grad", x: PX, y: PY, w: PW, h: PH, c1: pack.primary, c2: pack.heroEnd || pack.primary, radius: 28 });
      const phTitle = "课堂实景高光纪实";
      g.font = "700 38px " + YXC_CANVAS_SERIF;
      ops.push({ k: "t", t: phTitle, font: "700 38px " + YXC_CANVAS_SERIF, color: "rgba(255,255,255,.88)", x: (W - g.measureText(phTitle).width) / 2, y: PY + PH / 2 + 12 });
    }

    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, PX + 24, PY + 24, {
        inverse: true,
        boxSize: 40,
        nameSize: 22,
        pillBg: "rgba(18,16,26,.58)",
        maxNameW: 360,
      });
    }
    if (card.badge) {
      g.font = "600 22px " + YXC_CANVAS_SANS;
      const bw = Math.min(280, g.measureText(card.badge).width + 36);
      ops.push({ k: "r", x: PX + PW - bw - 24, y: PY + 28, w: bw, h: 46, c: "rgba(18,16,26,.58)", radius: 23 });
      ops.push({ k: "t", t: card.badge, font: "600 22px " + YXC_CANVAS_SANS, color: "#FFFFFF", x: PX + PW - bw - 6, y: PY + 59 });
    }

    const CX = 76,
      CW = W - CX * 2;
    const kick = card.kicker || "课堂实景纪实";
    ops.push({ k: "t", t: kick, font: "700 24px " + YXC_CANVAS_SANS, color: pack.accent, x: CX, y: 764 });
    g.font = "700 24px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: seqStr, font: "700 24px " + YXC_CANVAS_SANS, color: pack.muted, x: W - CX - g.measureText(seqStr).width, y: 764 });

    let ty = 788;
    const capTitleLines = yxcWrapLines(g, card.title || "专注投入的课堂瞬间", "700 42px " + YXC_CANVAS_SERIF, CW, 2);
    for (const ln of capTitleLines) {
      ops.push({ k: "t", t: ln, font: "700 42px " + YXC_CANVAS_SERIF, color: pack.ink, x: CX, y: ty + 42 });
      ty += 56;
    }
    ty += 8;
    if (card.body) {
      const capBodyLines = yxcWrapLines(g, card.body, "28px " + YXC_CANVAS_SANS, CW, capTitleLines.length > 1 ? 2 : 3);
      for (const ln of capBodyLines) {
        if (ty + 36 > 1014) break;
        ops.push({ k: "t", t: ln, font: "28px " + YXC_CANVAS_SANS, color: pack.muted, x: CX, y: ty + 28 });
        ty += 40;
      }
    }
  } else if (tpl === "checklist") {
    ops.push(
      { k: "r", x: 44, y: 44, w: W - 88, h: H - 88, c: pack.surface, radius: 42 },
      { k: "r", x: 44, y: 44, w: W - 88, h: 14, c: pack.primary, radius: 7 },
    );
    const X = 88,
      IW = W - X * 2;
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, X, 88, { boxSize: 48, nameSize: 26, maxNameW: 440 });
    }
    const kick = card.kicker || "核心亮点速览";
    g.font = "700 24px " + YXC_CANVAS_SANS;
    const kw = Math.min(360, g.measureText(kick).width + 40);
    ops.push({ k: "r", x: W - X - kw, y: 90, w: kw, h: 46, c: pack.paper, radius: 23 });
    ops.push({ k: "t", t: kick, font: "700 24px " + YXC_CANVAS_SANS, color: pack.primary, x: W - X - kw + 20, y: 121 });

    let curY = 172;
    const tLines = yxcWrapLines(g, card.title || "为什么家长放心选择我们", "700 44px " + YXC_CANVAS_SERIF, IW, 2);
    for (const ln of tLines) {
      ops.push({ k: "t", t: ln, font: "700 44px " + YXC_CANVAS_SERIF, color: pack.ink, x: X, y: curY + 44 });
      curY += 58;
    }
    curY += 10;
    ops.push({ k: "r", x: X, y: curY, w: 80, h: 6, c: pack.accent, radius: 3 });
    curY += 32;

    const rawItems = (card.items || []).map((s) => String(s || "").trim()).filter(Boolean);
    const items = rawItems.length ? rawItems.slice(0, 4) : ["专业导师团队全程陪伴指导", "阶段成长目标清晰可见"];
    const dense = items.length >= 4;
    const fSize = dense ? 28 : 31;
    const lh = Math.round(fSize * 1.48);
    const gap = dense ? 16 : 22;
    const padY = dense ? 22 : 28;
    const maxLinesPer = dense ? 2 : 3;

    items.forEach((it, ik) => {
      const ls = yxcWrapLines(g, it, "500 " + fSize + "px " + YXC_CANVAS_SANS, IW - 128, maxLinesPer);
      const rowH = Math.max(dense ? 92 : 112, ls.length * lh + padY * 2);
      if (curY + rowH > 904) return;
      ops.push(
        { k: "r", x: X, y: curY, w: IW, h: rowH, c: pack.paper, radius: 22 },
        { k: "r", x: X, y: curY, w: 7, h: rowH, c: pack.accent },
        { k: "r", x: X + 26, y: curY + Math.round((rowH - 44) / 2), w: 58, h: 44, c: pack.primary, radius: 12 },
        { k: "t", t: String(ik + 1).padStart(2, "0"), font: "700 23px " + YXC_CANVAS_SANS, color: "#FFFFFF", x: X + 41, y: curY + Math.round((rowH - 44) / 2) + 30 },
      );
      const textTop = curY + Math.round((rowH - ls.length * lh) / 2);
      ls.forEach((ln, li) => {
        ops.push({ k: "t", t: ln, font: "500 " + fSize + "px " + YXC_CANVAS_SANS, color: pack.ink, x: X + 106, y: textTop + fSize + li * lh - 4 });
      });
      curY += rowH + gap;
    });

    ops.push({ k: "r", x: X, y: 912, w: IW, h: 2, c: pack.border });
    ops.push({ k: "t", t: card.badge || "体系化美育", font: "600 25px " + YXC_CANVAS_SANS, color: pack.primary, x: X, y: 966 });
    g.font = "700 25px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: seqStr, font: "700 25px " + YXC_CANVAS_SANS, color: pack.muted, x: W - X - g.measureText(seqStr).width, y: 966 });
  } else if (tpl === "quote") {
    ops.push({ k: "r", x: 44, y: 44, w: W - 88, h: H - 88, c: pack.surface, radius: 42 });
    yxcDrawStrokeBox(ops, 68, 68, W - 136, H - 136, 2, pack.border);
    const X = 104,
      IW = W - X * 2;
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, X, 102, { boxSize: 48, nameSize: 26, maxNameW: 440 });
    }
    const kick = card.kicker || "家长口碑与初心";
    g.font = "700 25px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: kick, font: "700 25px " + YXC_CANVAS_SANS, color: pack.accent, x: W - X - g.measureText(kick).width, y: 136 });

    ops.push({ k: "t", t: "“", font: "700 144px " + YXC_CANVAS_SERIF, color: pack.accent, x: X - 10, y: 296 });

    let curY = 312;
    const qRaw = card.title || "孩子现在每周主动盼着来上课，登台表现也越来越大方自信！";
    const qSize = [...qRaw].length <= 28 ? 50 : 42;
    const qLh = Math.round(qSize * 1.48);
    const qLines = yxcWrapLines(g, qRaw, "700 " + qSize + "px " + YXC_CANVAS_SERIF, IW, 5);
    for (const ln of qLines) {
      ops.push({ k: "t", t: ln, font: "700 " + qSize + "px " + YXC_CANVAS_SERIF, color: pack.ink, x: X, y: curY + qSize });
      curY += qLh;
    }
    curY += 28;
    ops.push({ k: "r", x: X, y: curY, w: 84, h: 5, c: pack.accent, radius: 3 });
    curY += 36;

    if (card.body) {
      const bLines = yxcWrapLines(g, card.body, "30px " + YXC_CANVAS_SANS, IW, 3);
      for (const ln of bLines) {
        if (curY + 42 > 888) break;
        ops.push({ k: "t", t: ln, font: "30px " + YXC_CANVAS_SANS, color: pack.muted, x: X, y: curY + 30 });
        curY += 44;
      }
    }

    ops.push({ k: "r", x: X, y: 904, w: IW, h: 2, c: pack.border });
    ops.push({ k: "t", t: seqStr, font: "700 25px " + YXC_CANVAS_SANS, color: pack.muted, x: X, y: 960 });
    const byTxt = card.badge || "—— 学员家长真实反馈";
    g.font = "700 27px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: byTxt, font: "700 27px " + YXC_CANVAS_SANS, color: pack.primary, x: W - X - g.measureText(byTxt).width, y: 960 });
  } else if (tpl === "metric") {
    bgMode = { type: "grad", c1: pack.primary, c2: pack.heroEnd || pack.primary };
    yxcDrawStrokeBox(ops, 36, 36, W - 72, H - 72, 2.5, pack.accent);
    yxcDrawStrokeBox(ops, 54, 54, W - 108, H - 108, 1, "rgba(255,255,255,.22)");
    const X = 96,
      IW = W - X * 2;
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, X, 92, { inverse: true, boxSize: 50, nameSize: 27, maxNameW: 440 });
    }
    const kick = card.kicker || "阶段成果与席位";
    g.font = "700 24px " + YXC_CANVAS_SANS;
    const kw = Math.min(380, g.measureText(kick).width + 44);
    ops.push({ k: "r", x: W - X - kw, y: 94, w: kw, h: 48, c: "rgba(255,255,255,.16)", radius: 24 });
    ops.push({ k: "t", t: kick, font: "700 24px " + YXC_CANVAS_SANS, color: pack.accent, x: W - X - kw + 22, y: 126 });

    const bigTxt = card.badge || "98%";
    const bigLen = [...bigTxt].length;
    const bigSize = bigLen <= 5 ? 136 : bigLen <= 9 ? 102 : 74;
    ops.push({ k: "r", x: X, y: 214, w: IW, h: 250, c: "rgba(255,255,255,.10)", radius: 32 });
    const bigFont = "700 " + bigSize + "px " + YXC_CANVAS_SERIF;
    g.font = bigFont;
    const bigLine = yxcWrapLines(g, bigTxt, bigFont, IW - 64, 1)[0] || bigTxt;
    g.font = bigFont;
    const bw = g.measureText(bigLine).width;
    ops.push({ k: "t", t: bigLine, font: bigFont, color: pack.accent, x: (W - bw) / 2, y: 214 + Math.round(125 + bigSize * 0.34) });

    let curY = 524;
    const tLines = yxcWrapLines(g, card.title || "精品小班与一对一体验预约开放", "700 48px " + YXC_CANVAS_SERIF, IW, 3);
    for (const ln of tLines) {
      ops.push({ k: "t", t: ln, font: "700 48px " + YXC_CANVAS_SERIF, color: "#FFFFFF", x: X, y: curY + 48 });
      curY += 66;
    }
    curY += 20;
    if (card.body) {
      const bLines = yxcWrapLines(g, card.body, "30px " + YXC_CANVAS_SANS, IW, 3);
      for (const ln of bLines) {
        if (curY + 42 > 888) break;
        ops.push({ k: "t", t: ln, font: "30px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.85)", x: X, y: curY + 30 });
        curY += 44;
      }
    }

    ops.push({ k: "r", x: X, y: 908, w: IW, h: 2, c: "rgba(255,255,255,.22)" });
    ops.push({ k: "t", t: AV.orgName, font: "600 26px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.86)", x: X, y: 964 });
    g.font = "700 25px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: seqStr, font: "700 25px " + YXC_CANVAS_SANS, color: pack.accent, x: W - X - g.measureText(seqStr).width, y: 964 });
  } else {
    // qr_end：扫码预约尾卡
    ops.push(
      { k: "r", x: 44, y: 44, w: W - 88, h: H - 88, c: pack.surface, radius: 44 },
      { k: "r", x: 44, y: 44, w: W - 88, h: 14, c: pack.primary, radius: 7 },
    );
    yxcDrawStrokeBox(ops, 68, 68, W - 136, H - 136, 2, pack.border);

    let curY = 98;
    const kick = "✦  " + (card.kicker || "课程咨询与体验预约") + "  ✦";
    if (AV.footer.logo !== false) {
      const lockRes = yxcDrawBrandLockup(g, ops, pack, logoImg, AV, W / 2, curY, {
        centered: true,
        serif: true,
        boxSize: 72,
        nameSize: 36,
        subText: kick,
        subSize: 23,
      });
      curY = lockRes.bottomY + 28;
    } else {
      g.font = "700 26px " + YXC_CANVAS_SANS;
      ops.push({ k: "t", t: kick, font: "700 26px " + YXC_CANVAS_SANS, color: pack.accent, x: (W - g.measureText(kick).width) / 2, y: curY + 28 });
      g.font = "700 40px " + YXC_CANVAS_SERIF;
      ops.push({ k: "t", t: AV.orgName, font: "700 40px " + YXC_CANVAS_SERIF, color: pack.ink, x: (W - g.measureText(AV.orgName).width) / 2, y: curY + 86 });
      curY += 116;
    }

    if (qrImg) {
      const boxW = 368;
      const qx = Math.round((W - boxW) / 2);
      ops.push({ k: "r", x: qx, y: curY, w: boxW, h: boxW, c: "#FFFFFF", radius: 28 });
      yxcDrawStrokeBox(ops, qx, curY, boxW, boxW, 2, pack.border);
      ops.push({ k: "i", im: qrImg, x: qx + 24, y: curY + 24, w: boxW - 48, h: boxW - 48, contain: true });
      curY += boxW + 34;
    } else {
      ops.push({ k: "r", x: 140, y: curY + 18, w: W - 280, h: 256, c: pack.paper, radius: 28 });
      const call1 = "私信或致电顾问老师预留体验名额";
      g.font = "600 30px " + YXC_CANVAS_SANS;
      ops.push({ k: "t", t: call1, font: "600 30px " + YXC_CANVAS_SANS, color: pack.muted, x: (W - g.measureText(call1).width) / 2, y: curY + 118 });
      const call2 = AV.contactPhone || AV.contactName || "欢迎直接私信咨询";
      g.font = "700 44px " + YXC_CANVAS_SANS;
      ops.push({ k: "t", t: call2, font: "700 44px " + YXC_CANVAS_SANS, color: pack.primary, x: (W - g.measureText(call2).width) / 2, y: curY + 196 });
      curY += 312;
    }

    const qrTitle = card.title || "扫码联系顾问 · 预留一对一体验名额";
    const qtLine = yxcWrapLines(g, qrTitle, "700 34px " + YXC_CANVAS_SERIF, W - 200, 1)[0] || qrTitle;
    g.font = "700 34px " + YXC_CANVAS_SERIF;
    ops.push({ k: "t", t: qtLine, font: "700 34px " + YXC_CANVAS_SERIF, color: pack.ink, x: (W - g.measureText(qtLine).width) / 2, y: curY + 34 });
    curY += 54;

    const fallbackInfo = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话：" + AV.contactPhone : "", AV.address ? "校区：" + AV.address : ""]
      .filter(Boolean)
      .join("  ·  ");
    const infoTxt = card.body || fallbackInfo;
    if (infoTxt) {
      const infoLines = yxcWrapLines(g, infoTxt, "24px " + YXC_CANVAS_SANS, W - 220, 2);
      for (const ln of infoLines) {
        if (curY + 32 > 914) break;
        g.font = "24px " + YXC_CANVAS_SANS;
        ops.push({ k: "t", t: ln, font: "24px " + YXC_CANVAS_SANS, color: pack.muted, x: (W - g.measureText(ln).width) / 2, y: curY + 24 });
        curY += 34;
      }
    }

    const ctaPill = card.badge || (qrImg ? "长按识别二维码预约" : "欢迎私信预约体验");
    g.font = "700 25px " + YXC_CANVAS_SANS;
    const pw = Math.min(520, g.measureText(ctaPill).width + 56);
    ops.push({ k: "r", x: (W - pw) / 2, y: 928, w: pw, h: 52, c: pack.primary, radius: 26 });
    ops.push({ k: "t", t: ctaPill, font: "700 25px " + YXC_CANVAS_SANS, color: "#FFFFFF", x: (W - pw) / 2 + 28, y: 963 });
  }

  yxcPaintOps(cv, g, W, H, bgMode, pack, ops);
  return cv;
}

async function yxcExportMomentsSingle(st, onlyIdx) {
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const cards = yxcMomentsEnsureCards(st);
  if (!cards.length) return notice("当前暂无宫格方图，请先新增或用右侧 AI 生成");
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const safeIdx = Math.max(0, Math.min(cards.length - 1, onlyIdx || 0));
  const target = cards[safeIdx];
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages([target.image_id]), yxcLoadBrandMedia(AV)]);
  const cv = yxcRenderMomentsCardPng(st, target, safeIdx, cards.length, imgs, brandMedia);
  const baseName = yxExportName("朋友圈配图", doc.title);
  await yxcDeliverCanvases(st, [{ cv, filename: baseName + "-" + String(safeIdx + 1).padStart(2, "0") + ".png" }], {
    failMsg: "方图导出失败，请稍后再试",
    successMsg: "已下载第 " + (safeIdx + 1) + " 张 1080×1080 朋友圈方图",
    actionDesc: "导出朋友圈单张方图",
  });
}

async function yxcExportMomentsGrid(st) {
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const cards = yxcMomentsEnsureCards(st);
  if (!cards.length) return notice("当前暂无宫格方图，请先新增或用右侧 AI 生成");
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const list = cards;
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages(list.map((c) => c.image_id)), yxcLoadBrandMedia(AV)]);
  const baseName = yxExportName("朋友圈配图", doc.title);
  const items = list.map((c, i) => ({
    cv: yxcRenderMomentsCardPng(st, c, i, list.length, imgs, brandMedia),
    filename: baseName + (list.length > 1 ? "-" + String(i + 1).padStart(2, "0") : "") + ".png",
  }));
  await yxcDeliverCanvases(st, items, {
    failMsg: "配图导出失败，请稍后再试",
    successMsg: (count) => "已导出 " + count + " 张 1080×1080 朋友圈标准方图",
    actionDesc: "导出朋友圈宫格组图",
  });
}

// 小红书 1080×1440 标准 3:4 图卡渲染器（自适应字号与动态留白，同步机构品牌 Logo、自动二维码与照片裁切焦点）
function yxcRenderXhsCardPng(st, model, slideIdx, imgs, brandMedia) {
  const doc = st.doc;
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const W = 1080,
    H = 1440;
  const totalCards = 1 + model.slides.length;
  const cv = document.createElement("canvas"),
    g = cv.getContext("2d");
  const ops = [];
  let bgMode = { type: "solid", color: pack.paper };
  const logoImg = brandMedia?.logoImg || null;
  const qrImg = brandMedia?.qrImg || null;

  if (slideIdx === 0) {
    // P1 封面卡
    bgMode = { type: "grad", c1: pack.primary, c2: pack.heroEnd || pack.primary };
    yxcDrawStrokeBox(ops, 34, 34, W - 68, H - 68, 2, "rgba(255,255,255,.24)");
    const P = 80,
      IW = W - P * 2;
    const headImg = AV.headerId ? imgs[AV.headerId] : null;

    const badgeTxt = "1 / " + totalCards;
    g.font = "700 24px " + YXC_CANVAS_SANS;
    const bW = g.measureText(badgeTxt).width + 40;
    const rightBadgeX = W - P - bW;
    ops.push({ k: "r", x: rightBadgeX, y: 80, w: bW, h: 48, c: "rgba(255,255,255,.18)", radius: 24 });
    ops.push({ k: "t", t: badgeTxt, font: "700 24px " + YXC_CANVAS_SANS, color: pack.heroInk, x: rightBadgeX + 20, y: 113 });

    let pillX = P;
    if (AV.footer.logo !== false) {
      const lockRes = yxcDrawBrandLockup(g, ops, pack, logoImg, AV, P, 74, {
        inverse: true,
        boxSize: 44,
        nameSize: 23,
        pillBg: "rgba(255,255,255,.16)",
        maxNameW: 300,
      });
      pillX = P + lockRes.width + 14;
    }
    const maxColPillW = rightBadgeX - pillX - 16;
    if (maxColPillW >= 120) {
      const colLine = yxcWrapLines(g, AV.column, "700 24px " + YXC_CANVAS_SANS, maxColPillW - 44, 1)[0] || AV.column;
      g.font = "700 24px " + YXC_CANVAS_SANS;
      const stW = Math.min(maxColPillW, g.measureText(colLine).width + 44);
      ops.push({ k: "r", x: pillX, y: 80, w: stW, h: 48, c: pack.accent, radius: 24 });
      ops.push({ k: "t", t: colLine, font: "700 24px " + YXC_CANVAS_SANS, color: "#1D1B22", x: pillX + 22, y: 113 });
    }

    let curY = 166;
    if (headImg) {
      const pCfg = yxcGetPhotoLayout(st, "xhs_cover");
      const imgH = pCfg.customH ? pCfg.height : 500;
      ops.push({
        k: "i",
        im: headImg,
        x: P,
        y: curY,
        w: IW,
        h: imgH,
        ...(pCfg.fit === "contain" ? { contain: true, frosted: true } : { cover: true, panX: pCfg.panX, panY: pCfg.panY }),
        radius: 28,
      });
      curY += imgH + 46;
    } else {
      ops.push({ k: "t", t: "✦  XIAOHONGSHU VISUAL NOTE  ✦", font: "600 22px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.58)", x: P, y: 262 });
      curY = 312;
    }

    const titleRaw = doc.title || "选艺术班不踩坑！进门看这 4 点";
    const tLen = yxInlinePlain(titleRaw).length;
    const tSize = headImg ? (tLen <= 14 ? 64 : tLen <= 26 ? 54 : 46) : tLen <= 14 ? 76 : tLen <= 28 ? 62 : 50;
    const tLh = Math.round(tSize * 1.34);
    const maxTitleLines = headImg ? 4 : 5;
    const tLines = yxcWrapLines(g, titleRaw, "700 " + tSize + "px " + YXC_CANVAS_SERIF, IW, maxTitleLines);
    for (const ln of tLines) {
      ops.push({ k: "t", t: ln, font: "700 " + tSize + "px " + YXC_CANVAS_SERIF, color: pack.heroInk, x: P, y: curY + tSize });
      curY += tLh;
    }
    curY += 22;
    ops.push({ k: "r", x: P, y: curY, w: 108, h: 8, c: pack.accent, radius: 4 });
    curY += 44;

    const hookTxt = String(model.coverHook || "").trim();
    if (hookTxt && curY < 1160) {
      const hLines = yxcWrapLines(g, hookTxt, "500 32px " + YXC_CANVAS_SANS, IW - 72, headImg ? 2 : 3);
      const boxH = 44 + hLines.length * 48;
      if (curY + boxH <= 1236) {
        ops.push(
          { k: "r", x: P, y: curY, w: IW, h: boxH, c: "rgba(255,255,255,.14)", radius: 22 },
          { k: "r", x: P, y: curY, w: 8, h: boxH, c: pack.accent },
        );
        hLines.forEach((ln, idx) => {
          ops.push({ k: "t", t: ln, font: "500 32px " + YXC_CANVAS_SANS, color: pack.heroInk, x: P + 36, y: curY + 52 + idx * 48 });
        });
      }
    }

    ops.push({ k: "r", x: P, y: 1268, w: IW, h: 2, c: "rgba(255,255,255,.24)" });
    ops.push({ k: "t", t: AV.orgName, font: "700 28px " + YXC_CANVAS_SANS, color: pack.heroInk, x: P, y: 1324 });
    const rightMeta = (AV.eventTime || AV.date) + (totalCards > 1 ? "  ·  左滑看干货 ›" : "");
    g.font = "600 25px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: rightMeta, font: "600 25px " + YXC_CANVAS_SANS, color: "rgba(255,255,255,.86)", x: W - P - g.measureText(rightMeta).width, y: 1324 });
  } else {
    // P2 .. PN 干货内页卡
    const slide = model.slides[slideIdx - 1] || { title: "核心干货", items: [] };
    const isLast = slideIdx === model.slides.length;
    const slideImg = slide.imageId ? imgs[slide.imageId] : null;

    ops.push(
      { k: "r", x: 48, y: 48, w: W - 96, h: H - 96, c: pack.surface, radius: 36 },
      { k: "r", x: 48, y: 48, w: W - 96, h: 14, c: pack.primary, radius: 7 },
    );

    const X = 96,
      IW = W - X * 2;
    const badgeStr = "P" + (slideIdx + 1) + " / " + totalCards;
    g.font = "700 25px " + YXC_CANVAS_SANS;
    const bw = g.measureText(badgeStr).width + 40;
    ops.push({ k: "r", x: X, y: 100, w: bw, h: 46, c: pack.primary, radius: 23 });
    ops.push({ k: "t", t: badgeStr, font: "700 25px " + YXC_CANVAS_SANS, color: "#FFFFFF", x: X + 20, y: 132 });
    g.font = "600 24px " + YXC_CANVAS_SANS;
    ops.push({ k: "t", t: AV.column, font: "600 24px " + YXC_CANVAS_SANS, color: pack.muted, x: W - X - g.measureText(AV.column).width, y: 132 });

    let curY = 178;
    const sTitleLines = yxcWrapLines(g, slide.title || "核心干货速览", "700 44px " + YXC_CANVAS_SERIF, IW, 2);
    for (const ln of sTitleLines) {
      ops.push({ k: "t", t: ln, font: "700 44px " + YXC_CANVAS_SERIF, color: pack.ink, x: X, y: curY + 44 });
      curY += 60;
    }
    curY += 10;
    ops.push({ k: "r", x: X, y: curY, w: 76, h: 6, c: pack.accent, radius: 3 });
    curY += 34;

    const rawItems = (slide.items || []).map((s) => yxInlinePlain(s || "").trim()).filter(Boolean);
    const items = rawItems.length ? rawItems.slice(0, 5) : ["核心干货要点"];
    const hasBottomCta = isLast && (qrImg || (AV.footer.address !== false && (AV.contactName || AV.contactPhone || AV.address || AV.eventTime)));
    const compactImg = items.length >= 4 || (hasBottomCta && items.length >= 3);

    if (slideImg) {
      const pCfg = yxcGetPhotoLayout(st, "xhs_slide", slideIdx - 1, slide.imageId || "");
      const defSlideH = compactImg ? 200 : 310;
      const imgH = pCfg.customH ? Math.min(hasBottomCta ? 320 : 440, pCfg.height) : defSlideH;
      ops.push({
        k: "i",
        im: slideImg,
        x: X,
        y: curY,
        w: IW,
        h: imgH,
        ...(pCfg.fit === "contain"
          ? { contain: true, frosted: true, frostTint: "rgba(28,32,42,.22)" }
          : { cover: true, panX: pCfg.panX, panY: pCfg.panY }),
        radius: 22,
      });
      curY += imgH + (compactImg ? 24 : 30);
    }

    const bottomLimit = hasBottomCta ? 1098 : 1264;
    const availH = Math.max(220, bottomLimit - curY);
    const denseMode = items.length >= 4 || (!!slideImg && compactImg);

    let chosenSize = 30;
    let chosenDense = denseMode;
    let wrappedItems = [];
    for (const fSize of [30, 27, 24, 21]) {
      chosenSize = fSize;
      chosenDense = denseMode || fSize <= 24;
      const lh = Math.round(fSize * 1.55);
      const cardPad = chosenDense ? 22 : 34;
      const cardMin = chosenDense ? 58 : 78;
      const cardGap = chosenDense ? 10 : 16;
      const slotH = (availH - (items.length - 1) * cardGap) / items.length;
      const fitLines = Math.max(1, Math.floor((slotH - cardPad) / lh));
      const maxPerItem = fSize > 21 ? Math.max(2, fitLines) : fitLines;
      wrappedItems = items.map((it) => yxcWrapLines(g, it, fSize + "px " + YXC_CANVAS_SANS, IW - 126, maxPerItem));
      const totalNeed = wrappedItems.reduce((sum, ls) => sum + Math.max(cardMin, ls.length * lh + cardPad), 0) + (items.length - 1) * cardGap;
      if (totalNeed <= availH) break;
    }

    const lh = Math.round(chosenSize * 1.55);
    const cardPad = chosenDense ? 22 : 34;
    const cardMin = chosenDense ? 58 : 78;
    const cardGap = chosenDense ? 10 : 16;
    wrappedItems.forEach((ls, idx) => {
      const cardH = Math.max(cardMin, ls.length * lh + cardPad);
      if (curY + cardH > bottomLimit + 18) return;
      const padY = Math.max(chosenDense ? 11 : 20, Math.round((cardH - ls.length * lh) / 2));
      const badgeY = curY + (chosenDense ? 12 : 20);
      const badgeH = chosenDense ? 34 : 38;
      ops.push(
        { k: "r", x: X, y: curY, w: IW, h: cardH, c: pack.paper, radius: chosenDense ? 16 : 20 },
        { k: "r", x: X, y: curY, w: 6, h: cardH, c: pack.accent },
        { k: "r", x: X + 26, y: badgeY, w: 54, h: badgeH, c: pack.primary, radius: 10 },
        { k: "t", t: String(idx + 1).padStart(2, "0"), font: "700 " + (chosenDense ? 20 : 22) + "px " + YXC_CANVAS_SANS, color: "#FFFFFF", x: X + 40, y: badgeY + (chosenDense ? 24 : 27) },
      );
      ls.forEach((ln, li) => {
        ops.push({
          k: "t",
          t: ln,
          font: chosenSize + "px " + YXC_CANVAS_SANS,
          color: pack.ink,
          x: X + 98,
          y: curY + padY + chosenSize + li * lh,
        });
      });
      curY += cardH + cardGap;
    });

    if (hasBottomCta) {
      const ctaY = 1114,
        ctaH = 234;
      ops.push(
        { k: "r", x: X, y: ctaY, w: IW, h: ctaH, c: pack.paper, radius: 24 },
        { k: "r", x: X, y: ctaY, w: 8, h: ctaH, c: pack.accent },
      );
      const infoW = qrImg ? IW - 244 : IW - 64;
      if (AV.footer.logo !== false) {
        yxcDrawBrandLockup(g, ops, pack, logoImg, AV, X + 32, ctaY + 24, {
          boxSize: 52,
          nameSize: 28,
          subText: "课程咨询与体验预约",
          subSize: 21,
          maxNameW: Math.max(240, infoW - 76),
        });
      } else {
        ops.push({ k: "t", t: "课程咨询与体验预约", font: "600 22px " + YXC_CANVAS_SANS, color: pack.accent, x: X + 34, y: ctaY + 46 });
        ops.push({ k: "t", t: AV.orgName, font: "700 30px " + YXC_CANVAS_SANS, color: pack.ink, x: X + 34, y: ctaY + 90 });
      }
      const lines = [];
      const cStr = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
      if (cStr) lines.push(...yxcWrapLines(g, cStr, "23px " + YXC_CANVAS_SANS, infoW, 1));
      if (AV.address) lines.push(...yxcWrapLines(g, "校区：" + AV.address, "23px " + YXC_CANVAS_SANS, infoW, 2));
      else if (AV.eventTime) lines.push(...yxcWrapLines(g, "时段：" + AV.eventTime, "23px " + YXC_CANVAS_SANS, infoW, 1));
      if (!lines.length) lines.push("欢迎评论区留言或私信预约体验课");
      lines.slice(0, 3).forEach((ln, li) => {
        ops.push({ k: "t", t: ln, font: "23px " + YXC_CANVAS_SANS, color: pack.muted, x: X + 34, y: ctaY + 124 + li * 32 });
      });
      if (qrImg) {
        ops.push({ k: "r", x: X + IW - 194, y: ctaY + 32, w: 168, h: 168, c: "#FFFFFF", radius: 14 });
        ops.push({ k: "i", im: qrImg, x: X + IW - 184, y: ctaY + 42, w: 148, h: 148, contain: true });
      }
    } else {
      ops.push({ k: "r", x: X, y: 1284, w: IW, h: 2, c: pack.border });
      if (AV.footer.logo !== false) {
        yxcDrawBrandLockup(g, ops, pack, logoImg, AV, X, 1300, {
          boxSize: 38,
          nameSize: 23,
          nameColor: pack.muted,
          maxNameW: 420,
        });
      } else {
        ops.push({ k: "t", t: AV.orgName, font: "600 24px " + YXC_CANVAS_SANS, color: pack.muted, x: X, y: 1334 });
      }
      const nextHint = isLast ? AV.eventTime || AV.date : "继续左滑 · P" + (slideIdx + 2) + " ›";
      g.font = "700 24px " + YXC_CANVAS_SANS;
      ops.push({ k: "t", t: nextHint, font: "700 24px " + YXC_CANVAS_SANS, color: pack.primary, x: W - X - g.measureText(nextHint).width, y: 1330 });
    }
  }

  yxcPaintOps(cv, g, W, H, bgMode, pack, ops);
  return cv;
}

async function yxcExportXhsSlide(st, slideIdx) {
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const model = yxcXhsParse(doc);
  const sImg = slideIdx >= 1 ? model.slides[slideIdx - 1]?.imageId : AV.headerId;
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages([sImg]), yxcLoadBrandMedia(AV)]);
  const cv = yxcRenderXhsCardPng(st, model, slideIdx, imgs, brandMedia);
  const baseName = yxExportName("小红书图卡", doc.title);
  await yxcDeliverCanvases(st, [{ cv, filename: baseName + "-P" + (slideIdx + 1) + ".png" }], {
    failMsg: "图卡导出失败，请稍后再试",
    successMsg: "已下载小红书 P" + (slideIdx + 1) + "（1080×1440）高清图卡",
    actionDesc: "导出小红书单页图卡",
  });
}

async function yxcExportXhsDeck(st) {
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const model = yxcXhsParse(doc);
  const total = 1 + model.slides.length;
  const ids = [AV.headerId, ...model.slides.map((s) => s.imageId)].filter(Boolean);
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages(ids), yxcLoadBrandMedia(AV)]);
  const baseName = yxExportName("小红书图卡", doc.title);
  const items = [];
  for (let i = 0; i < total; i++) {
    items.push({
      cv: yxcRenderXhsCardPng(st, model, i, imgs, brandMedia),
      filename: baseName + "-P" + (i + 1) + ".png",
    });
  }
  await yxcDeliverCanvases(st, items, {
    failMsg: "图卡导出失败，请稍后再试",
    successMsg: (count) => "已导出全部 " + count + " 张 3:4（1080×1440）小红书高清图卡",
    actionDesc: "导出小红书整套图卡",
  });
}

async function yxcRenderVerticalSheetCanvas(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  const isInvite = doc.type === "event_invite";
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const W = 1080;
  const SANS = YXC_CANVAS_SANS,
    SERIF = YXC_CANVAS_SERIF;
  const cv = document.createElement("canvas"),
    g = cv.getContext("2d");

  const wrapPlain = (rawText, font, width) => yxcWrapLines(g, rawText, font, width);

  const want = [];
  if (AV.headerId) want.push(AV.headerId);
  for (const b of doc.blocks) if (b.type === "image" && b.image_id) want.push(b.image_id);
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages(want), yxcLoadBrandMedia(AV)]);
  const headImg = AV.headerId ? imgs[AV.headerId] : null;
  const logoImg = brandMedia.logoImg;
  const qrImg = brandMedia.qrImg;

  const ops = [];
  let y = 0;
  const runFont = (font, m) => (m === "b" || m === "em" ? font.replace(/^(italic )?(\d+ )?/, (_, it) => (it || "") + "700 ") : m === "i" ? "italic " + font.replace(/^italic /, "") : font);
  const drawRich = (t, font, color, emColor, size, lh, x, width) => {
    const toks = yxInlineParse(t);
    let line = [],
      w = 0;
    const out = () => {
      let cx = x;
      for (const r of line) {
        g.font = r.f;
        const rw = g.measureText(r.t).width;
        if (r.m === "hl") ops.push({ k: "r", x: cx, y: y + size * 0.55, w: rw, h: size * 0.5, c: "rgba(240,138,93,.34)" });
        ops.push({ k: "t", t: r.t, font: r.f, color: r.m === "em" ? emColor : color, x: cx, y: y + size });
        cx += rw;
      }
      y += size * lh;
      line = [];
      w = 0;
    };
    for (const tk of toks) {
      if (tk.t === "\n" && !tk.m) {
        out();
        continue;
      }
      const f = runFont(font, tk.m);
      g.font = f;
      for (const ch of tk.t) {
        const cw = g.measureText(ch).width;
        if (w + cw > width && w > 0) out();
        const last = line[line.length - 1];
        if (last && last.f === f && last.m === tk.m) last.t += ch;
        else line.push({ t: ch, f, m: tk.m });
        w += cw;
      }
    }
    out();
  };

  const drawBlocks = (x, width, textColor, subColor, emColor, cardBg, borderCol, darkMode) => {
    const bodyFont = "30px " + SANS;
    let hIdx = 0;
    doc.blocks.forEach((b, i) => {
      if (i === 0 && AV.legacyHead) return;
      if (b.type === "heading") {
        if (b.level !== 3) hIdx++;
        y += 22;
        const top = y;
        const fSize = b.level === 3 ? 32 : 38;
        const prefix = b.level !== 3 ? String(hIdx).padStart(2, "0") + "  " : "";
        drawRich(yxInlineEsc(prefix + (b.text || "")), "700 " + fSize + "px " + SANS, textColor, emColor, fSize, 1.5, x + 22, width - 22);
        ops.push({ k: "r", x, y: top + 6, w: 8, h: Math.max(28, y - top - 14), c: pack.accent });
        y += 14;
      } else if (b.type === "paragraph") {
        drawRich(b.text, bodyFont, textColor, emColor, 30, 1.8, x, width);
        y += 24;
      } else if (b.type === "quote") {
        const top = y;
        y += 26;
        const at = ops.length;
        drawRich(b.text, "30px " + SERIF, textColor, emColor, 30, 1.8, x + 36, width - 64);
        y += 20;
        ops.splice(
          at,
          0,
          { k: "r", x, y: top, w: width, h: y - top, c: cardBg, radius: 16 },
          { k: "r", x, y: top, w: 8, h: y - top, c: pack.accent },
        );
        y += 28;
      } else if (b.type === "list") {
        (b.items || []).forEach((it, n) => {
          const itemTop = y;
          const at = ops.length;
          if (darkMode) y += 18;
          const bulletX = darkMode ? x + 26 : x + 4;
          const txtX = darkMode ? x + 74 : x + 48;
          const txtW = darkMode ? width - 98 : width - 48;
          ops.push({ k: "t", t: b.ordered ? String(n + 1).padStart(2, "0") : "✦", font: "700 28px " + SANS, color: pack.accent, x: bulletX, y: y + 30 });
          drawRich(it, bodyFont, textColor, emColor, 30, 1.75, txtX, txtW);
          if (darkMode) {
            y += 14;
            ops.splice(at, 0, { k: "r", x, y: itemTop, w: width, h: y - itemTop, c: cardBg, radius: 14 });
            y += 16;
          } else {
            y += 10;
          }
        });
        y += 18;
      } else if (b.type === "table") {
        const rows = b.rows || [],
          cols = Math.max(1, ...rows.map((r) => r.length)),
          cw = width / cols;
        rows.forEach((r, ri) => {
          const font = (ri === 0 ? "700 " : "") + "26px " + SANS;
          const cells = Array.from({ length: cols }, (_, ci) => wrapPlain(r[ci] || "", font, cw - 32));
          const h = Math.max(...cells.map((ls) => ls.length)) * 42 + 28;
          const rowBg = ri === 0 ? (darkMode ? "rgba(255,255,255,.16)" : pack.border) : cardBg;
          ops.push({ k: "r", x, y, w: width, h, c: rowBg }, { k: "r", x, y: y + h - 2, w: width, h: 2, c: borderCol });
          cells.forEach((ls, ci) =>
            ls.forEach((ln, li) =>
              ops.push({
                k: "t",
                t: ln,
                font,
                color: textColor,
                x: x + ci * cw + 16,
                y: y + 16 + 26 + li * 42,
              }),
            ),
          );
          y += h;
        });
        y += 30;
      } else if (b.type === "image") {
        const im = imgs[b.image_id];
        if (im) {
          const h = Math.min(760, Math.round((width * im.height) / Math.max(1, im.width)));
          ops.push({ k: "i", im, x, y, w: width, h, cover: true, radius: 14 });
          y += h + 14;
        }
        if (b.caption) drawRich(b.caption, "24px " + SANS, subColor, emColor, 24, 1.6, x, width);
        y += 24;
      } else if (b.type === "divider") {
        y += 14;
        ops.push({ k: "r", x: x + width / 2 - 70, y, w: 140, h: 3, c: pack.accent });
        y += 36;
      }
    });
  };

  // 动态预测量底部转化名片卡真实所需高度（根据长地址/联系信息折行数动态扩高，彻底避免刺穿海报底部双框）
  const measureBottomCtaCard = (width) => {
    const hasAddr = AV.footer.address !== false && Boolean(AV.contactName || AV.contactPhone || AV.address || AV.eventTime || AV.classHours);
    const hasQr = AV.footer.qr !== false && Boolean(qrImg);
    if (!hasAddr && !hasQr) return { cardH: 0, hasAddr, hasQr, wrapped: [], textW: 0 };
    const infoLines = [];
    if (hasAddr) {
      const contactStr = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
      if (contactStr) infoLines.push(contactStr);
      if (AV.eventTime && !isInvite) infoLines.push("活动时段：" + AV.eventTime);
      if (AV.address) infoLines.push((isInvite ? "举办场馆：" : "校区地址：") + AV.address);
      else if (norm === "article" && AV.classHours) infoLines.push("上课时间：" + AV.classHours);
    }
    const textW = hasQr ? width - 294 : width - 80;
    const wrapped = [];
    for (const ln of infoLines) wrapped.push(...wrapPlain(ln, "25px " + SANS, textW));
    const cardH = Math.max(hasQr ? 276 : 188, 134 + wrapped.length * 38 + 16);
    return { cardH, hasAddr, hasQr, wrapped, textW };
  };

  const drawBottomCtaCard = (x, cardY, width, measured) => {
    const m = measured || measureBottomCtaCard(width);
    if (!m.cardH) return 0;
    const { cardH, hasQr, wrapped, textW } = m;
    ops.push(
      { k: "r", x, y: cardY, w: width, h: cardH, c: pack.surface, radius: 22 },
      { k: "r", x, y: cardY, w: 10, h: cardH, c: pack.accent },
    );
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, x + 38, cardY + 28, {
        boxSize: 56,
        nameSize: 30,
        subText: isInvite ? "席位预留与观演咨询" : "课程预约与校区咨询",
        subSize: 21,
        maxNameW: Math.max(260, textW - 84),
      });
    } else {
      ops.push({ k: "t", t: isInvite ? "席位预留与观演咨询" : "课程预约与校区咨询", font: "600 22px " + SANS, color: pack.accent, x: x + 42, y: cardY + 48 });
      ops.push({ k: "t", t: AV.orgName, font: "700 32px " + SANS, color: pack.ink, x: x + 42, y: cardY + 94 });
    }
    wrapped.forEach((ln, idx) => {
      ops.push({ k: "t", t: ln, font: "25px " + SANS, color: pack.muted, x: x + 42, y: cardY + 138 + idx * 38 });
    });
    if (hasQr) {
      const qx = x + width - 230,
        qy = cardY + Math.round((cardH - 222) / 2);
      ops.push({ k: "r", x: qx, y: qy, w: 190, h: 190, c: "#FFFFFF", radius: 16 });
      ops.push({ k: "i", im: qrImg, x: qx + 11, y: qy + 11, w: 168, h: 168, contain: true });
      ops.push({ k: "t", t: isInvite ? "扫码预留席位" : "扫码预约咨询", font: "600 22px " + SANS, color: pack.muted, x: qx + 28, y: qy + 216 });
    }
    return cardH;
  };

  let bgMode = { type: "solid", color: pack.paper };
  let totalH = 1440;

  if (isInvite) {
    // 典雅双框礼仪活动邀请函（须在 norm === "poster" 之前判断！）
    const P = 88,
      IW = W - P * 2;
    y = 92;
    if (AV.footer.logo !== false) {
      const emb = yxcDrawBrandLockup(g, ops, pack, logoImg, AV, W / 2, y, {
        centered: true,
        serif: true,
        boxSize: 80,
        nameSize: 34,
        subText: "✦   诚 挚 邀 约 · INVITATION   ✦",
        subSize: 23,
      });
      y = emb.bottomY + 36;
    } else {
      ops.push({ k: "t", t: "✦   诚 挚 邀 约 · INVITATION   ✦", font: "600 26px " + SANS, color: pack.accent, x: W / 2 - 210, y: y + 26 });
      y += 62;
    }
    if (headImg) {
      const pCfg = yxcGetPhotoLayout(st, "event_invite");
      const hImg = pCfg.height || 360;
      ops.push({
        k: "i",
        im: headImg,
        x: P,
        y,
        w: IW,
        h: hImg,
        ...(pCfg.fit === "contain"
          ? { contain: true, frosted: true, frostTint: "rgba(30,32,40,.22)" }
          : { cover: true, panX: pCfg.panX, panY: pCfg.panY }),
        radius: 16,
      });
      y += hImg + 36;
    }
    drawRich(yxInlineEsc(doc.title || "艺术沙龙诚挚邀约"), "700 54px " + SERIF, pack.ink, pack.primary, 54, 1.38, P, IW);
    y += 10;
    drawRich(yxInlineEsc(AV.orgName + (AV.column && AV.column !== "诚挚邀约" ? " · " + AV.column : "")), "26px " + SANS, pack.muted, pack.primary, 26, 1.6, P, IW);
    y += 28;

    const metaRows = [
      ["活动时间", AV.eventTime || AV.date],
      ["举办场馆", AV.address || "详见校区通知"],
      ["席位咨询", [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ") || AV.orgName],
    ];
    const metaTop = y;
    const metaH = 36 + metaRows.length * 56;
    ops.push(
      { k: "r", x: P, y: metaTop, w: IW, h: metaH, c: pack.surface, radius: 18 },
      { k: "r", x: P, y: metaTop, w: 8, h: metaH, c: pack.accent },
    );
    metaRows.forEach(([mk, mv], idx) => {
      const ry = metaTop + 52 + idx * 56;
      ops.push({ k: "t", t: mk, font: "600 25px " + SANS, color: pack.muted, x: P + 34, y: ry });
      const vLine = wrapPlain(mv, "700 26px " + SANS, IW - 210)[0] || "";
      ops.push({ k: "t", t: vLine, font: "700 26px " + SANS, color: pack.ink, x: P + 184, y: ry });
    });
    y = metaTop + metaH + 40;

    drawBlocks(P, IW, pack.ink, pack.muted, pack.primary, pack.surface, pack.border, false);
    y += 20;
    const ctaLayout = measureBottomCtaCard(IW);
    const ctaH = drawBottomCtaCard(P, y, IW, ctaLayout);
    totalH = Math.max(1520, y + ctaH + 92);
    yxcDrawStrokeBox(ops, 32, 32, W - 64, totalH - 64, 3, pack.primary);
    yxcDrawStrokeBox(ops, 48, 48, W - 96, totalH - 96, 1.5, pack.accent);
  } else if (norm === "poster") {
    // 9:16 视觉招生海报（1080×1920 最小高度，深色渐变全出血 + 双框 + 顶栏机构铭牌 + 底栏白色动态高度转化卡）
    bgMode = { type: "grad", c1: pack.primary, c2: pack.heroEnd || pack.primary };
    const P = 84,
      IW = W - P * 2;
    y = 84;
    if (AV.footer.logo !== false) {
      yxcDrawBrandLockup(g, ops, pack, logoImg, AV, P, y, {
        inverse: true,
        boxSize: 52,
        nameSize: 27,
        maxNameW: 480,
      });
    } else {
      ops.push({ k: "t", t: AV.orgName, font: "600 26px " + SANS, color: pack.heroInk, x: P, y: y + 34 });
    }
    g.font = "600 24px " + SANS;
    const colW = Math.min(360, g.measureText(AV.column).width + 44);
    ops.push({ k: "r", x: W - P - colW, y: y + 3, w: colW, h: 46, c: pack.accent, radius: 23 });
    ops.push({ k: "t", t: AV.column, font: "600 24px " + SANS, color: "#1D1B22", x: W - P - colW + 22, y: y + 35 });
    y += 84;

    if (headImg) {
      const pCfg = yxcGetPhotoLayout(st, "poster");
      const hImg = pCfg.height || 420;
      ops.push({
        k: "i",
        im: headImg,
        x: P,
        y,
        w: IW,
        h: hImg,
        ...(pCfg.fit === "contain" ? { contain: true, frosted: true } : { cover: true, panX: pCfg.panX, panY: pCfg.panY }),
        radius: 20,
      });
      y += hImg + 36;
    } else {
      y += 20;
    }

    drawRich(yxInlineEsc(doc.title || "春季艺术招生海报"), "700 64px " + SERIF, pack.heroInk, pack.accent, 64, 1.35, P, IW);
    y += 14;
    ops.push({ k: "r", x: P, y, w: 96, h: 6, c: pack.accent });
    y += 30;
    if (AV.eventTime) {
      drawRich(yxInlineEsc("✦ " + AV.eventTime + " ✦"), "600 28px " + SANS, pack.accent, pack.accent, 28, 1.5, P, IW);
      y += 24;
    } else {
      y += 16;
    }

    drawBlocks(P, IW, pack.heroInk, "rgba(255,255,255,.78)", pack.accent, "rgba(255,255,255,.10)", "rgba(255,255,255,.22)", true);

    const ctaLayout = measureBottomCtaCard(IW);
    const actualCtaH = ctaLayout.cardH;
    totalH = Math.max(1920, y + (actualCtaH ? actualCtaH + 116 : 84));
    if (actualCtaH) drawBottomCtaCard(P, totalH - actualCtaH - 72, IW, ctaLayout);
    yxcDrawStrokeBox(ops, 28, 28, W - 56, totalH - 56, 2, "rgba(201,165,92,.55)");
    yxcDrawStrokeBox(ops, 42, 42, W - 84, totalH - 84, 1, "rgba(255,255,255,.22)");
  } else {
    // 公众号专栏长图
    const P = 80,
      IW = W - P * 2;
    if (headImg) {
      const hh = Math.min(640, Math.round((W * headImg.height) / Math.max(1, headImg.width)));
      ops.push({ k: "i", im: headImg, x: 0, y: 0, w: W, h: hh, cover: true });
      y = hh + 52;
    } else {
      ops.push({ k: "grad", x: 0, y: 0, w: W, h: 18, c1: pack.primary, c2: pack.accent });
      y = 72;
    }
    if (AV.footer.logo !== false) {
      const lockRes = yxcDrawBrandLockup(g, ops, pack, logoImg, AV, P, y, {
        boxSize: 50,
        nameSize: 27,
        subText: AV.column,
        subSize: 22,
        subColor: pack.primary,
        maxNameW: IW - 100,
      });
      y = lockRes.bottomY + 24;
    } else {
      drawRich(yxInlineEsc(AV.column), "italic 26px " + SERIF, pack.primary, pack.primary, 26, 1.6, P, IW);
      y += 8;
    }
    drawRich(yxInlineEsc(doc.title || "未命名标题"), "700 52px " + SERIF, pack.ink, pack.primary, 52, 1.38, P, IW);
    y += 8;
    drawRich(yxInlineEsc(AV.orgName + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : "")), "24px " + SANS, pack.muted, pack.primary, 24, 1.6, P, IW);
    y += 16;
    ops.push({ k: "r", x: P, y, w: 72, h: 6, c: pack.accent });
    y += 46;

    drawBlocks(P, IW, pack.ink, pack.muted, pack.primary, pack.surface, pack.border, false);
    y += 16;
    const ctaLayout = measureBottomCtaCard(IW);
    const ctaH = drawBottomCtaCard(P, y, IW, ctaLayout);
    totalH = y + ctaH + 72;
  }

  yxcPaintOps(cv, g, W, totalH, bgMode, pack, ops);
  return cv;
}

async function yxcExportPosterPng(st) {
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const doc = st.doc;
  const cv = await yxcRenderVerticalSheetCanvas(st);
  const label = YXC_EXPORT_NAME[doc.type] || "招生海报";
  await yxcDeliverCanvases(st, [{ cv, filename: yxExportName(label, doc.title) + ".png" }], {
    failMsg: "海报导出失败，请稍后再试",
    successMsg: "已导出高清" + label,
    actionDesc: "导出" + label + "图片",
  });
}

async function yxcExportLongPng(st) {
  if (!(await yxcConfirmCleanBeforeOut(st, "导出图片"))) return;
  const doc = st.doc;
  const cv = await yxcRenderVerticalSheetCanvas(st);
  const label = YXC_EXPORT_NAME[doc.type] || "公众号专栏";
  await yxcDeliverCanvases(st, [{ cv, filename: yxExportName(label, doc.title) + ".png" }], {
    failMsg: "长图导出失败，请稍后再试",
    successMsg: "已导出高清" + label + "长图",
    actionDesc: "导出" + label + "长图",
  });
}

async function yxcLongImage(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  if (norm === "moments") return yxcExportMomentsGrid(st);
  if (norm === "xhs") return yxcExportXhsDeck(st);
  if (norm === "poster" || doc.type === "event_invite") return yxcExportPosterPng(st);
  return yxcExportLongPng(st);
}

// ---------- 行内格式 inline_v1（v0.5 §10）----------
const YXI_TAG = { b: "b", i: "i", hl: "mark", em: "span" };
function yxInlineParse(s) {
  s = String(s ?? "");
  const out = [];
  const marks = [
    ["**", "**", "b"],
    ["==", "==", "hl"],
    ["[[", "]]", "em"],
    ["*", "*", "i"],
  ];
  for (const line of s.split("\n")) {
    if (out.length) out.push({ t: "\n", m: null });
    let i = 0,
      buf = "",
      ok = true;
    const seg = [];
    const flush = () => buf && (seg.push({ t: buf, m: null }), (buf = ""));
    while (i < line.length) {
      const c = line[i];
      if (c === "\\" && "*=[]\\".includes(line[i + 1] ?? "~")) {
        buf += line[i + 1];
        i += 2;
        continue;
      }
      const mk = marks.find(([o]) => line.startsWith(o, i));
      if (!mk) {
        buf += c;
        i++;
        continue;
      }
      let j = i + mk[0].length,
        inner = "",
        closed = false;
      while (j < line.length) {
        if (line[j] === "\\" && "*=[]\\".includes(line[j + 1] ?? "~")) {
          inner += line[j + 1];
          j += 2;
          continue;
        }
        if (line.startsWith(mk[1], j) && !(mk[2] === "i" && line.startsWith("**", j))) {
          closed = true;
          break;
        }
        if (marks.some(([o]) => line.startsWith(o, j))) break;
        inner += line[j];
        j++;
      }
      if (!closed || !inner.trim()) {
        ok = false;
        break;
      }
      flush();
      seg.push({ t: inner, m: mk[2] });
      i = j + mk[1].length;
    }
    if (!ok) {
      out.push({ t: line.replace(/\\([*=[\]\\])/g, "\u0000$1").replace(/\*\*|\*|==|\[\[|\]\]/g, "").replace(/\u0000/g, ""), m: null });
      continue;
    }
    flush();
    out.push(...seg);
  }
  return out;
}

function yxInlinePlain(s) {
  return yxInlineParse(s)
    .map((x) => x.t)
    .join("");
}

function yxInlineEsc(t) {
  return String(t).replace(/([*=[\]\\])/g, "\\$1");
}

function yxInlineFill(node, s) {
  node.replaceChildren();
  for (const x of yxInlineParse(s)) {
    if (x.t === "\n" && !x.m) node.append(document.createElement("br"));
    else if (!x.m) node.append(x.t);
    else {
      const e = document.createElement(YXI_TAG[x.m]);
      if (x.m === "em") e.className = "yx-em";
      e.textContent = x.t;
      node.append(e);
    }
  }
  return node;
}

function yxInlineSerialize(root) {
  let out = "";
  const kind = (n) => (/^(B|STRONG)$/.test(n.tagName) ? "b" : /^(I|EM)$/.test(n.tagName) ? "i" : n.tagName === "MARK" ? "hl" : n.classList?.contains("yx-em") ? "em" : null);
  const wrap = { b: ["**", "**"], i: ["*", "*"], hl: ["==", "=="], em: ["[[", "]]"] };
  const plain = (n) => (n.nodeType === 3 ? n.data : n.nodeName === "BR" ? "\n" : [...n.childNodes].map(plain).join(""));
  const walk = (n, inMark) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) out += yxInlineEsc(c.data);
      else if (c.nodeName === "BR") out += "\n";
      else if (c.nodeType === 1) {
        const k = inMark ? null : kind(c);
        const block = /^(DIV|P)$/.test(c.nodeName);
        if (block && out && !out.endsWith("\n")) out += "\n";
        if (k) {
          const t = plain(c).replace(/\n/g, "");
          if (t.trim()) out += wrap[k][0] + yxInlineEsc(t) + wrap[k][1];
          else out += yxInlineEsc(t);
        } else walk(c, inMark);
      }
    }
  };
  walk(root, false);
  return out.replace(/\u00a0/g, " ").replace(/\n$/, "");
}

function yxInlineApply(kind) {
  const sel = getSelection();
  if (!sel.rangeCount || sel.isCollapsed) return notice("先选中要设置的文字");
  const r = sel.getRangeAt(0);
  const host = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement)?.closest("[contenteditable]");
  if (!host) return notice("先选中正文里的文字");
  if (/^H[1-6]$/.test(host.tagName)) return notice("小标题不加格式");
  const text = r.toString().replace(/\n/g, "");
  if (!text) return;
  r.deleteContents();
  let node;
  if (kind === "clear") node = document.createTextNode(text);
  else {
    node = document.createElement(YXI_TAG[kind]);
    if (kind === "em") node.className = "yx-em";
    node.textContent = text;
  }
  r.insertNode(node);
  for (const e of host.querySelectorAll("b,strong,i,em,mark,span.yx-em")) {
    if (!e.textContent) e.remove();
    else if (e !== node && e.contains(node)) {
      const frag = document.createDocumentFragment();
      const before = document.createRange();
      before.setStartBefore(e.firstChild);
      before.setEndBefore(node);
      const after = document.createRange();
      after.setStartAfter(node);
      after.setEndAfter(e.lastChild);
      const mk = (rg) => {
        const t = rg.toString();
        if (!t) return null;
        const x = e.cloneNode(false);
        x.textContent = t;
        return x;
      };
      const a = mk(before),
        z = mk(after);
      if (a) frag.append(a);
      frag.append(node);
      if (z) frag.append(z);
      e.replaceWith(frag);
    }
  }
  sel.removeAllRanges();
  const nr = document.createRange();
  nr.selectNodeContents(node);
  sel.addRange(nr);
  host.dispatchEvent(new Event("input", { bubbles: true }));
}

// ---------- 撤销 / 重做（整篇快照，最多 50 步） ----------
function yxcSnap(st) {
  const d = st.doc;
  return JSON.stringify({
    type: d.type,
    title: d.title,
    blocks: d.blocks,
    applied: d.applied_suggestion_ids || [],
    article: d.article ?? null,
    style: d.style ?? null,
    isBlank: Boolean(st.isBlank),
    slotTitles: st.slotTitles || {},
    slotAnchors: st.slotAnchors || {},
    outline: Array.isArray(st.outline)
      ? st.outline.map((r) => (r?.status === "running" ? { ...r, status: r.draftBlocks?.length || r.draftCard ? "ready" : "idle" } : r))
      : null,
    outlineChannel: st.outlineChannel ?? null,
    titleSuggestion: st.titleSuggestion || "",
    titleVersions: st.titleVersions ?? null,
    aiStep: st.aiStep || 1,
    results: Array.isArray(st.results) ? st.results : [],
    blockSlots: (d.blocks || []).map((b) => (b && typeof b === "object" ? yxcBlockSlotMap.get(b) || null : null)),
  });
}
function yxcHistInit(st) {
  st.hist = { past: [], future: [], cur: yxcSnap(st), timer: 0 };
}
function yxcHistCommit(st) {
  const h = st.hist;
  if (!h) return;
  clearTimeout(h.timer);
  h.timer = 0;
  const now = yxcSnap(st);
  if (now === h.cur) return;
  h.past.push(h.cur);
  if (h.past.length > 50) h.past.shift();
  h.cur = now;
  h.future = [];
}
function yxcHistSoon(st, onDone) {
  const h = st.hist;
  if (!h) return;
  clearTimeout(h.timer);
  h.timer = setTimeout(() => (yxcHistCommit(st), onDone?.()), 1000);
}
function yxcHistGo(st, back, mark, rerender) {
  if (st.ai?.job) {
    st.ai.job.controller?.abort();
    st.ai.job = null;
  }
  yxcHistCommit(st);
  const h = st.hist;
  const from = back ? h.past : h.future,
    to = back ? h.future : h.past;
  if (!from.length) return notice(back ? "没有可以撤销的修改了" : "没有可以重做的修改了");
  to.push(h.cur);
  h.cur = from.pop();
  const s = JSON.parse(h.cur);
  Object.assign(st.doc, { ...(s.type ? { type: s.type } : {}), title: s.title, blocks: s.blocks, applied_suggestion_ids: s.applied });
  if ("article" in s) st.doc.article = s.article;
  if ("style" in s) st.doc.style = s.style;
  if ("isBlank" in s) st.isBlank = Boolean(s.isBlank);
  st.slotTitles = s.slotTitles || {};
  st.slotAnchors = s.slotAnchors || {};
  if ("outline" in s) st.outline = s.outline;
  if ("outlineChannel" in s) st.outlineChannel = s.outlineChannel;
  if ("titleSuggestion" in s) st.titleSuggestion = s.titleSuggestion || "";
  if ("titleVersions" in s) st.titleVersions = s.titleVersions ?? null;
  if ("aiStep" in s) st.aiStep = s.aiStep || 1;
  if ("results" in s) st.results = Array.isArray(s.results) ? s.results : [];
  if (Array.isArray(s.blockSlots) && Array.isArray(st.doc.blocks)) {
    s.blockSlots.forEach((sl, idx) => {
      if (sl && st.doc.blocks[idx] && typeof st.doc.blocks[idx] === "object") yxcBlockSlotMap.set(st.doc.blocks[idx], sl);
    });
  }
  if (yxcNormType(st.doc.type) === "moments" && !Array.isArray(st.doc.article?.moments_cards) && (st.isBlank || back)) {
    st.doc.article = {
      ...(st.doc.article || {}),
      footer: { qr: true, address: true, logo: true, ...(st.doc.article?.footer || {}) },
      moments_cards: [],
    };
    h.cur = yxcSnap(st);
  }
  if (st.sel != null && st.sel >= st.doc.blocks.length) st.sel = null;
  const mLen = Array.isArray(st.doc.article?.moments_cards) ? st.doc.article.moments_cards.length : 0;
  if (!mLen) st.mCardIdx = 0;
  else if (st.mCardIdx >= mLen) st.mCardIdx = mLen - 1;
  mark(true);
  rerender();
}

function yxcHistButtons(st) {
  const h = st.hist;
  for (const b of document.querySelectorAll(".yxv-editor .yxv-hist")) b.disabled = b.dataset.h === "undo" ? !(h?.past.length || (h && yxcSnap(st) !== h.cur)) : !h?.future.length;
}

// 复制到公众号：按当前选定视觉风格包的色彩与排版生成白名单行内样式 HTML（仅写入剪贴板，不插入页面 DOM）
function yxcWxHtml(st, ft) {
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const P = pack.primary || "#23425E";
  const A = pack.accent || "#B8956A";
  const INK = pack.ink || "#1E242B";
  const PAPER = pack.paper || "#FAF8F5";
  const MUTED = pack.muted || "#68707A";
  const BORDER = pack.border || "#E4DFD7";

  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const tag = (n, css, inner) => "<" + n + (css ? " " + "style" + '="' + css + '"' : "") + ">" + inner + "</" + n + ">";
  const inl = (t) =>
    yxInlineParse(t)
      .map((x) =>
        x.t === "\n" && !x.m
          ? "<br>"
          : x.m === "b"
            ? tag("strong", "color:" + INK, esc(x.t))
            : x.m === "i"
              ? tag("em", "", esc(x.t))
              : x.m === "hl"
                ? tag("span", "background:linear-gradient(transparent 58%,rgba(240,138,93,.36) 0)", esc(x.t))
                : x.m === "em"
                  ? tag("span", "color:" + P + ";font-weight:600", esc(x.t))
                  : esc(x.t),
      )
      .join("");

  const PS = "margin:0 0 1.25em;font-size:16px;line-height:1.9;color:" + INK + ";letter-spacing:.5px";
  const NOTE = "margin:0 0 1.25em;padding:10px 14px;background:" + PAPER + ";border-radius:8px;text-align:center;font-size:13px;color:" + MUTED;
  const parts = [];
  const showLogo = ft?.logo !== false;
  const brandBadgeHtml = showLogo
    ? tag("span", "display:inline-block;margin-right:8px;padding:2px 8px;background:" + P + ";color:#ffffff;font-size:12px;font-weight:700;border-radius:6px;vertical-align:middle", esc(AV.logoMark)) +
      tag("strong", "font-size:13px;color:" + INK + ";vertical-align:middle;margin-right:8px", esc(AV.orgName)) +
      tag("span", "color:" + BORDER + ";margin-right:8px;vertical-align:middle", "｜")
    : "";

  // 刊头眉题横幅
  parts.push(
    tag(
      "div",
      "margin:0 0 1.6em;padding:16px 20px;background:" + PAPER + ";border-top:3px solid " + P + ";border-bottom:1px solid " + BORDER,
      tag("p", "margin:0 0 8px;font-size:12px;letter-spacing:1px;color:" + A + ";font-weight:600", brandBadgeHtml + tag("span", "vertical-align:middle", esc(AV.column))) +
        (st.doc.title ? tag("h1", "margin:0 0 8px;font-size:21px;line-height:1.45;color:" + INK + ";font-weight:700", esc(st.doc.title)) : "") +
        tag("p", "margin:0;font-size:13px;color:" + MUTED, esc(AV.orgName + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : ""))),
    ),
  );

  let secIdx = 0;
  for (const b of st.doc.blocks || []) {
    if (b.type === "heading") {
      if (b.level !== 3) secIdx++;
      const badge = b.level !== 3 ? tag("span", "display:inline-block;margin-right:8px;padding:2px 7px;background:" + P + ";color:#ffffff;font-size:12px;font-weight:700;border-radius:4px;vertical-align:middle", String(secIdx).padStart(2, "0")) : "";
      parts.push(
        tag(
          "h2",
          "margin:1.8em 0 .85em;padding-bottom:6px;border-bottom:1px solid " + BORDER + ";font-size:" + (b.level === 3 ? 17 : 19) + "px;font-weight:700;color:" + INK + ";line-height:1.5",
          badge + tag("span", "vertical-align:middle", inl(b.text)),
        ),
      );
    } else if (b.type === "paragraph") {
      parts.push(tag("p", PS, inl(b.text)));
    } else if (b.type === "quote") {
      parts.push(tag("blockquote", "margin:0 0 1.35em;padding:14px 18px;background:" + PAPER + ";border-left:4px solid " + A + ";border-radius:0 8px 8px 0;font-size:15px;line-height:1.85;color:" + INK, inl(b.text)));
    } else if (b.type === "list") {
      parts.push(
        tag(
          b.ordered ? "ol" : "ul",
          "margin:0 0 1.3em;padding-left:1.4em;font-size:16px;line-height:1.9;color:" + INK,
          (b.items || []).map((x) => tag("li", "margin-bottom:6px", inl(x))).join(""),
        ),
      );
    } else if (b.type === "table") {
      parts.push(
        tag(
          "table",
          "width:100%;border-collapse:collapse;margin:0 0 1.35em;font-size:14px;line-height:1.7",
          (b.rows || [])
            .map((r, k) =>
              tag(
                "tr",
                "",
                r.map((c) => tag(k ? "td" : "th", "border:1px solid " + BORDER + ";padding:8px 10px;text-align:left;vertical-align:top;color:" + INK + (k ? "" : ";background:" + PAPER + ";font-weight:700"), inl(c))).join(""),
              ),
            )
            .join(""),
        ),
      );
    } else if (b.type === "divider") {
      parts.push(tag("p", "text-align:center;margin:1.6em 0;color:" + A + ";letter-spacing:4px", "✦ ✦ ✦"));
    } else if (b.type === "image") {
      parts.push(tag("p", NOTE, "【在此插入配图】" + (b.caption ? " " + inl(b.caption) : "")));
    }
  }

  // 文末顾问与地址名片卡
  const showAddr = ft?.address !== false && (AV.contactName || AV.contactPhone || AV.address || AV.eventTime || AV.classHours);
  const showQr = ft?.qr !== false && AV.hasQr;
  if (showAddr || showQr) {
    const headPrefix = showLogo
      ? tag("span", "display:inline-block;margin-right:8px;padding:2px 7px;background:" + P + ";color:#ffffff;font-size:12px;font-weight:700;border-radius:5px;vertical-align:middle", esc(AV.logoMark))
      : "";
    const lines = [tag("p", "margin:0 0 6px;font-size:15px;font-weight:700;color:" + P, headPrefix + tag("span", "vertical-align:middle", esc(AV.orgName)))];
    const contact = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
    if (showAddr && contact) lines.push(tag("p", "margin:0 0 4px;font-size:14px;color:" + INK, esc(contact)));
    if (showAddr && AV.eventTime) lines.push(tag("p", "margin:0 0 4px;font-size:14px;color:" + MUTED, "活动时段：" + esc(AV.eventTime)));
    if (showAddr && AV.address) lines.push(tag("p", "margin:0 0 4px;font-size:14px;color:" + MUTED, "校区地址：" + esc(AV.address)));
    if (showAddr && AV.classHours) lines.push(tag("p", "margin:0 0 4px;font-size:14px;color:" + MUTED, "上课时间：" + esc(AV.classHours)));
    if (showQr) lines.push(tag("p", "margin:8px 0 0;font-size:13px;color:" + A, "【在此插入咨询二维码图片】"));
    parts.push(tag("div", "margin:1.8em 0 0;padding:16px 20px;background:" + PAPER + ";border:1px solid " + BORDER + ";border-left:4px solid " + A + ";border-radius:8px", lines.join("")));
  }

  return "<section" + " " + "style" + '="padding:4px 2px;font-family:-apple-system,BlinkMacSystemFont,PingFang SC,Microsoft YaHei,sans-serif">' + parts.join("") + "</section>";
}

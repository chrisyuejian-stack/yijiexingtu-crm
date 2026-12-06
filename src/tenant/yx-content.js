// 艺界星途 · 营销物料工坊（五大核心视觉渠道：公众号 / 朋友圈 / 小红书 / 海报 / 活动邀请）
// 列表：五大渠道模板画廊 + 降噪教学日历场景卡 + 物料卡片库。
// 编辑器：左“渠道切换 / 视觉风格 / 封面与本单联系信息”，中“五种真实视觉画布（所见即所得）”，右“可折叠 AI 内容助手”。

const YXC_TYPES = [
  ["article", "公众号"],
  ["moments", "朋友圈"],
  ["xhs", "小红书"],
  ["poster", "海报"],
  ["event_invite", "活动邀请"],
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
const YXC_CREATIVE = ["outline", "section", "versions", "rewrite"];
const YXC_EN = { article: "公众号专栏", moments: "朋友圈动态", xhs: "小红书笔记", poster: "招生海报", poster_text: "招生海报", event_invite: "活动邀请函", group_notice: "历史通知" };
const YXC_ICON = { article: "book", moments: "users", xhs: "edit", poster: "eye", poster_text: "eye", group_notice: "bell", event_invite: "calendar" };
// 广告法常见违禁说法（只做提醒，最终以人工审稿为准）
const YXC_BANNED = ["最好", "最佳", "第一", "顶级", "包过", "保过", "保证", "100%", "百分百", "国家级", "唯一", "首选", "万能", "绝对"];
const yxcListState = { type: "", status: "", author: "", q: "", tplCollapsed: false, sceneCollapsed: false };

const YXC_CH_TONE = { article: "is-purple", xhs: "is-rose", moments: "is-amber", poster: "is-blue", poster_text: "is-blue", event_invite: "is-green", group_notice: "is-slate" };
const YXC_ST_BADGE = { draft: ["草稿", "is-slate"], ready: ["待发布", "is-amber"], copied: ["已复制", "is-blue"], published: ["已发布", "is-green"] };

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
  article: { label: "公众号专栏", ratio: "长图文 · 富文本", hint: "刊头眉题 + 编号章节 + 顾问名片卡，支持一键富文本复制到公众号", packId: "stp_article" },
  moments: { label: "朋友圈动态", ratio: "前3行钩子 + 九宫格", hint: "黄金前 3 行不折叠吸睛文案 + 九宫格视觉配图预览，顾问复制即发", packId: "stp_content_coral" },
  xhs: { label: "小红书笔记", ratio: "3:4 封面卡 + 种草文", hint: "自动生成 3:4 爆款封面卡与干货内页卡，支持高清导出与文案复制", packId: "stp_content_coral" },
  poster: { label: "9:16 招生海报", ratio: "1080×1920 竖版海报", hint: "全画幅主视觉海报构图 + 亮点卡片 + 底部扫码转化栏，直出高清海报", packId: "stp_content_salon" },
  event_invite: { label: "活动邀请函", ratio: "双框礼仪函 + 流程表", hint: "音乐会、画展、开放日专属礼仪邀约卡，含时间场馆与扫码预留席位", packId: "stp_content_sage" },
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
    article: { column: "美育专栏 · 春季特辑", theme: "stp_article", footer: { qr: true, address: true } },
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
    miniLines: ["✦ 黄金前 3 行不折叠开场", "✦ 课堂高光与价值亮点", "✦ 九宫格视觉配图预览"],
    miniFoot: "顾问高频发圈 · 高互动转化",
    title: "朋友圈九宫格高转化快讯",
    desc: "黄金前 3 行不折叠钩子 + 九宫格配图卡片预览，顾问复制即可发圈",
    cta: "生成发圈快讯 ›",
    docTitle: "新学期体验课开放 · 课堂高光瞬间",
    article: { column: "课堂高光瞬间", theme: "stp_content_coral", footer: { qr: true, address: true } },
    blocks: [
      { type: "paragraph", text: "专注的眼神，是课堂上动人的风景 ✨\n很多家长问几岁开始学合适？其实当孩子愿意静下心倾听与表达，就是好的起点。\n本周新开时段仅余少量体验名额，私信留「年龄+方向」即可为您预留一对一测评时段 👇" },
      { type: "list", ordered: false, items: ["一对一潜能测评：结合年龄与性格特点定制启蒙路径", "课后透明反馈：每次课同步练习要点，回家陪练更省心", "舞台自信养成：定期沙龙展演，记录每一次成长蜕变"] },
    ],
  },
  {
    type: "xhs",
    packId: "stp_content_coral",
    styleLabel: "元气珊瑚集",
    thumb: "is-rose",
    tag: "小红书 3:4 图卡",
    miniLines: ["✦ 3:4 封面大字报自动排版", "✦ 4 条选班干货避坑清单", "✦ 互动钩子 + 热门话题标签"],
    miniFoot: "#艺术启蒙 #琴童日常 #美育成长",
    title: "小红书 3:4 爆款种草卡",
    desc: "吸睛 3:4 封面卡 + 4 点选班干货清单 + 话题标签，支持导出高清图卡",
    cta: "生成种草笔记 ›",
    docTitle: "选艺术班不踩坑！进门看这 4 个细节",
    article: { column: "选班避坑指南", theme: "stp_content_coral", footer: { qr: true, address: true } },
    blocks: [
      { type: "quote", text: "陪孩子试听了多家艺术机构才明白：真正值得长期坚持的课堂，进门看这 4 个细节就够了！" },
      { type: "list", ordered: true, items: ["看老师会不会引导：不是生硬纠正动作，而是先保护孩子的表达欲与好奇心", "看课程有没有阶段目标：每学期学什么、达到什么程度，规划清清楚楚", "看课后有没有专业反馈：上完课能收到具体练习要点，家长回家陪练不焦虑", "看展示机会多不多：定期汇报演出与作品展，帮孩子自然建立舞台自信"] },
      { type: "paragraph", text: "如果你也在为孩子挑合适的启蒙或进阶班，欢迎在评论区留言「年龄+意向方向」，或私信预约本周一对一体验课～" },
      { type: "paragraph", text: "#艺术启蒙 #琴童日常 #美育成长 #选班攻略" },
    ],
  },
  {
    type: "poster",
    packId: "stp_content_salon",
    styleLabel: "黑金音乐厅",
    thumb: "is-plum",
    tag: "9:16 视觉海报",
    miniLines: ["✦ 9:16 曜石黑金双框构图", "✦ 三大核心测评亮点卡", "✦ 底部扫码预约与校区地址"],
    miniFoot: "1080×1920 全画幅高清海报",
    title: "9:16 艺术招生视觉海报",
    desc: "9:16 全屏舞台海报构图 + 亮点清单 + 顾问二维码底栏，一键导出高清海报",
    cta: "生成招生海报 ›",
    docTitle: "唤醒舞台自信 · 春季艺术潜能测评周",
    article: { column: "春季招生特辑", event_time: "周六至周日 · 限额预约", theme: "stp_content_salon", footer: { qr: true, address: true } },
    blocks: [
      { type: "quote", text: "在专业陪伴中唤醒热爱，让每一次登台都闪耀从容光芒" },
      { type: "list", ordered: false, items: ["一对一艺术潜能测评与学习规划面谈", "全职导师亲授精品体验课（45 分钟）", "定制个人阶段成长路径与练习指导建议"] },
      { type: "paragraph", text: "面向 4–14 岁少儿及青少年开放，每时段限约 6 组家庭，长按下方二维码联系顾问老师锁定测评席位。" },
    ],
  },
  {
    type: "event_invite",
    packId: "stp_content_sage",
    styleLabel: "森系美育志",
    thumb: "is-sage",
    tag: "活动邀请函",
    miniLines: ["✦ 礼仪级双线典雅邀约卡", "✦ 时间场馆与节目流程单", "✦ 席位预留与扫码签到"],
    miniFoot: "音乐会 · 画展 · 开放日诚挚邀约",
    title: "音乐会/开放日活动邀请函",
    desc: "典雅双框邀请函版式 + 时间场馆信息卡 + 流程表与扫码预约，直出邀请函长图",
    cta: "生成活动邀请函 ›",
    docTitle: "春季师生室内音乐沙龙诚挚邀约",
    article: { column: "诚挚邀约", event_time: "周六 14:30–16:30", theme: "stp_content_sage", footer: { qr: true, address: true } },
    blocks: [
      { type: "quote", text: "春风有信，乐音成诗。诚挚邀请您与家人莅临本季师生室内音乐沙龙，共同见证孩子们的舞台蜕变与美好时光。" },
      {
        type: "table",
        rows: [
          ["时段", "环节安排"],
          ["14:30", "嘉宾签到与纪念留影"],
          ["14:45", "学员独奏与重奏展演"],
          ["16:00", "导师点评与互动交流"],
        ],
      },
      { type: "paragraph", text: "为保障现场观演体验，本场沙龙采取实名席位预留制。烦请扫码联系顾问老师确认出席人数，期待与您温暖相聚。" },
    ],
  },
];

// 会话内缓存扩展字段，确保在旧版后端 422 降级时仍完整保留视觉主题与本单联系信息
const yxcClientMeta = new Map();

function yxcNormType(t) {
  if (t === "poster_text") return "poster";
  return YXC_TYPES.some((x) => x[0] === t) ? t : "article";
}

function yxcTypeName(t) {
  if (t === "poster_text") return "海报";
  if (t === "group_notice") return "家长群通知";
  return (YXC_TYPES.find((x) => x[0] === t) || [t, t])[1];
}

function yxcMergedStyles(apiStyles) {
  const byId = new Map((apiStyles || []).map((s) => [s.id, s]));
  const merged = YXC_STYLE_PRESETS.map((p) => {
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
  return doc?.article?.theme || doc?.style?.pack_id || YXC_DEFAULT_PACK[yxcNormType(doc?.type)] || "stp_article";
}

function yxcActivePack(st) {
  const list = yxcMergedStyles(st?.styles);
  const id = yxcActivePackId(st?.doc);
  return list.find((s) => s.id === id) || list[0];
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

function yxcSceneRecTypes(x) {
  if (Array.isArray(x?.recommended_types) && x.recommended_types.length) {
    const valid = x.recommended_types.map(yxcNormType).filter((t, i, a) => YXC_TYPES.some((k) => k[0] === t) && a.indexOf(t) === i);
    if (valid.length) return valid.slice(0, 2);
  }
  const nm = String(x?.name || "");
  if (/演出|音乐会|汇演|开放日|画展|沙龙|展演|雅集/.test(nm)) return ["event_invite", "poster"];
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
  const type = yxcNormType(chType || yxcSceneRecTypes(x)[0]);
  const packId = YXC_DEFAULT_PACK[type] || "stp_article";
  const pts = yxcScenePoints(x);
  const nm = String(x?.name || "主题活动").trim();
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
      { type: "list", ordered: false, items: pts.map((p) => p + "：点击补充细节亮点") },
    ];
  } else if (type === "xhs") {
    blocks = [
      { type: "quote", text: "整理了一份超实用的「" + nm + "」重点指南，建议家长们先收藏！" },
      { type: "list", ordered: true, items: pts.map((p) => p + "：补充真实课堂细节或家长关心的核心要点") },
      { type: "paragraph", text: "想了解具体时段或预约体验课，欢迎在评论区留言或私信咨询～\n#艺术教育 #美育成长 #校区活动" },
    ];
  } else {
    blocks = [{ type: "quote", text: "围绕「" + nm + "」，为您梳理本期核心亮点、阶段安排与报名方式。" }];
    for (const p of pts) {
      blocks.push({ type: "heading", text: p, level: 2 }, { type: "paragraph", text: "在此补充「" + p + "」的具体安排、师资亮点或课堂细节，也可用右侧 AI 助手一键生成。" });
    }
  }
  return {
    type,
    packId,
    subject: x?.subject,
    scene: x?.id || null,
    title: nm,
    blocks,
    article: {
      column: (type === "event_invite" ? "诚挚邀约 · " : "专题 · ") + nm.slice(0, 14),
      event_time: type === "event_invite" || type === "poster" ? "本周末 · 预约开放中" : "",
      theme: packId,
      footer: { qr: true, address: true },
    },
  };
}

function yxcHydrateDoc(doc) {
  if (!doc) return doc;
  if (doc.type === "poster_text") doc.type = "poster";
  const cached = doc.id ? yxcClientMeta.get(doc.id) : null;
  if (cached) {
    if (cached.style && (!doc.style || doc.style.pack_id === "stp_article")) doc.style = yxClone(cached.style);
    if (cached.article) {
      doc.article = { ...yxClone(cached.article), ...(doc.article || {}) };
      if (cached.article.theme && !doc.article.theme) doc.article.theme = cached.article.theme;
    }
  }
  if (doc.article?.theme && (!doc.style || doc.style.pack_id !== doc.article.theme)) {
    doc.style = { pack_id: doc.article.theme, pack_version: doc.style?.pack_version || "1.0.0" };
  }
  return doc;
}

function yxcLegacyBody(body, apiStyles) {
  const fb = { ...body };
  if (fb.type === "poster") fb.type = "poster_text";
  if (fb.style?.pack_id && fb.style.pack_id !== "stp_article") {
    const known = Array.isArray(apiStyles) && apiStyles.some((s) => s.id === fb.style.pack_id);
    if (!known) fb.style = { pack_id: "stp_article" };
  }
  if (fb.article !== undefined) {
    if (fb.article && typeof fb.article === "object") {
      const a = fb.article;
      fb.article = {
        column: String(a.column || "").slice(0, 20),
        header_image_id: a.header_image_id || null,
        author: String(a.author || "").slice(0, 20),
        publish_date: a.publish_date || null,
        footer: { qr: a.footer?.qr !== false, address: a.footer?.address !== false },
      };
    }
  }
  return fb;
}

async function yxcWriteContent(id, body, version, apiStyles) {
  const call = (b) => (id ? api("content/" + encodeURIComponent(id), "PUT", { ...b, version }) : api("content", "POST", b));
  let saved;
  try {
    saved = await call(body);
  } catch (e) {
    if (e.code === "version_conflict") throw e;
    const msg = String(e.message || "");
    const packMissing = Boolean(body.style?.pack_id && body.style.pack_id !== "stp_article") && (e.status === 404 || e.code === "not_found" || msg.includes("不存在"));
    const isFallbackable = packMissing || e.status === 422 || e.status === 400 || e.code === "validation_failed" || e.code === "validation_error" || e.code === "invalid_input" || e.code === "invalid_style" || /type|style|article|pack|422|不正确|不合法|不支持|invalid/i.test(msg);
    if (!isFallbackable) throw e;
    if (body.style?.pack_id && body.style.pack_id !== "stp_article" && !/type|article/i.test(msg)) {
      try {
        saved = await call({ ...body, style: { pack_id: "stp_article" } });
      } catch {}
    }
    if (!saved) {
      const fb = yxcLegacyBody(body, apiStyles);
      try {
        saved = await call(fb);
      } catch (e2) {
        if (fb.style) {
          const fb2 = { ...fb };
          delete fb2.style;
          saved = await call(fb2);
        } else throw e2;
      }
    }
  }
  if (saved?.id) {
    yxcClientMeta.set(saved.id, {
      type: body.type,
      style: body.style ? yxClone(body.style) : undefined,
      article: body.article ? yxClone(body.article) : undefined,
    });
  }
  return yxcHydrateDoc(saved);
}

function yxcOpenNewPicker(onClose) {
  const view = UI.drawer({ title: "新建营销物料 · 选择渠道与视觉模板" });
  let selType = "article";
  let selPack = YXC_DEFAULT_PACK[selType];
  let manualPack = false;
  let useStarter = false;

  const launch = async (type, packId) => {
    const tpl = useStarter ? YXC_STARTERS.find((x) => x.type === type) : null;
    await view.close?.();
    await yxContentEditor(null, onClose, {
      type,
      packId,
      ...(tpl ? { title: tpl.docTitle, blocks: yxClone(tpl.blocks), article: { ...yxClone(tpl.article), theme: packId } } : { article: { theme: packId, footer: { qr: true, address: true } } }),
    });
  };

  const wrap = el("div", null, { class: "yxc-picker-wrap" });
  const packSec = el("div", null, { class: "yxv-sec" });
  packSec.append(el("small", "1. 选择视觉风格包（进入编辑器后可随时切换）", { class: "yxv-label" }));
  const packBar = el("div", null, { class: "yxv-styles yxc-pack-pills" });
  const packBtns = [];
  const syncPacks = () => {
    for (const [id, btn] of packBtns) {
      const on = id === selPack;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
    }
  };
  for (const p of YXC_STYLE_PRESETS) {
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
  packSec.append(packBar);

  const chSec = el("div", null, { class: "yxv-sec" });
  chSec.append(el("small", "2. 选择目标视觉渠道（点击卡片可直接起草）", { class: "yxv-label" }));
  const grid = el("div", null, { class: "yxc-type-picker" });
  const chCards = [];
  const syncCards = () => {
    for (const [k, card] of chCards) {
      const on = k === selType;
      card.classList.toggle("is-on", on);
      card.setAttribute("aria-pressed", String(on));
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
    const goSpan = el("span", "选择并进入" + shortName + "画布 ›", { class: "yx-tpl-cta" });
    card.append(top, desc, goSpan);
    card.addEventListener("click", () => {
      selType = k;
      if (!manualPack) selPack = meta.packId;
      syncCards();
      syncPacks();
      launch(selType, selPack);
    });
    chCards.push([k, card]);
    grid.append(card);
  }
  chSec.append(grid);

  const foot = el("div", null, { class: "yxv-row yxc-picker-foot" });
  const skelLabel = el("label", null, { class: "yxs-check" });
  const skelBox = el("input", null, { type: "checkbox" });
  skelBox.addEventListener("change", () => (useStarter = skelBox.checked));
  skelLabel.append(skelBox, el("span", "同时带入该渠道示例章节与文案"));
  const enterBtn = button("进入编辑器", () => launch(selType, selPack), "primary");
  foot.append(skelLabel, el("span", null, { class: "v-spacer" }), enterBtn);

  syncPacks();
  wrap.append(packSec, chSec, foot);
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
    intro.append(el("p", "招生内容工坊", { class: "yx-eyebrow" }), el("p", "公众号、朋友圈、小红书、招生海报、活动邀请函。事实只取机构档案和你勾选的资料。", { class: "v-muted" }));
    const right = el("div", null, { class: "yxv-top-right" });
    if (enabled("ai", "use")) right.append(yxvUsageMeter());
    if (enabled("content", "write")) right.append(button("＋ 新建内容", openNew, "primary"));
    top.append(intro, right);
    c.append(top);
  }
  const items = all.items || [];
  // 1. 顶部 KPI 概览条（聚焦五大视觉渠道）
  const kpis = el("div", null, { class: "yx-studio-kpis" });
  const draftCount = items.filter((x) => x.status === "draft").length;
  const doneCount = items.filter((x) => ["ready", "copied", "published"].includes(x.status)).length;
  const pubCount = items.filter((x) => x.status === "published").length;
  const artCount = items.filter((x) => x.type === "article").length;
  const xhsCount = items.filter((x) => x.type === "xhs").length;
  const posterCount = items.filter((x) => x.type === "poster" || x.type === "poster_text").length;
  const inviteCount = items.filter((x) => x.type === "event_invite").length;
  for (const [label, val, sub] of [
    ["全部营销物料", String(items.length), "草稿 " + draftCount + " · 覆盖 5 大视觉渠道"],
    ["已定稿与发布", String(doneCount), "已发布 " + pubCount + " · 待发/已复制 " + (doneCount - pubCount)],
    ["公众号与小红书图文", String(artCount + xhsCount), "公众号 " + artCount + " · 小红书 " + xhsCount],
    ["视觉海报与活动邀请", String(posterCount + inviteCount), "海报 " + posterCount + " · 活动邀请 " + inviteCount],
  ]) {
    const card = el("div", null, { class: "yx-studio-kpi" });
    card.append(el("span", label, { class: "yx-studio-kpi-label" }), el("strong", val, { class: "yx-studio-kpi-val yx-num" }), el("small", sub, { class: "yx-studio-kpi-sub" }));
    kpis.append(card);
  }
  c.append(kpis);

  // 2. 常驻 5 大核心视觉渠道模板画廊（可折叠）
  if (enabled("content", "write")) {
    const tplSec = el("section", null, { class: "yx-tpl-section" + (st.tplCollapsed ? " is-collapsed" : "") });
    const tplHead = el("div", null, { class: "yx-tpl-head" });
    const tplGrid = el("div", null, { class: "yx-tpl-grid is-five" });
    tplGrid.hidden = !!st.tplCollapsed;
    const renderTplHead = () => {
      const toggleBtn = button(st.tplCollapsed ? "展开 5 套模板" : "收起模板", () => {
        st.tplCollapsed = !st.tplCollapsed;
        tplSec.classList.toggle("is-collapsed", st.tplCollapsed);
        tplGrid.hidden = st.tplCollapsed;
        renderTplHead();
      });
      toggleBtn.classList.add("yx-tpl-toggle");
      toggleBtn.setAttribute("aria-expanded", String(!st.tplCollapsed));
      tplHead.replaceChildren(
        el("h2", "从五大核心视觉渠道模板开始"),
        el("span", "无需预先配置学科包，点选卡片即生成带视觉主题的完整初稿并进入画布", { class: "v-muted" }),
        el("span", null, { class: "v-spacer" }),
        toggleBtn,
      );
    };
    renderTplHead();

    let creating = false;
    for (const tpl of YXC_STARTERS) {
      const card = el("button", null, { type: "button", class: "yx-tpl-card" });
      const thumb = el("div", null, { class: "yx-tpl-thumb " + tpl.thumb });
      const miniHead = el("div", null, { class: "yx-tpl-mini-head" });
      miniHead.append(el("span", tpl.tag, { class: "yx-tpl-mini-tag" }), el("span", tpl.styleLabel, { class: "yx-tpl-mini-style" }));
      const lines = el("div", null, { class: "yx-tpl-mini-lines" });
      for (const ln of tpl.miniLines) lines.append(el("span", ln, { class: "yx-tpl-mini-line" }));
      thumb.append(miniHead, lines, el("span", tpl.miniFoot, { class: "yx-tpl-mini-foot" }));
      const meta = el("div", null, { class: "yx-tpl-meta" });
      meta.append(el("strong", tpl.title, { class: "yx-tpl-title" }), el("p", tpl.desc, { class: "yx-tpl-desc" }), el("span", tpl.cta, { class: "yx-tpl-cta" }));
      card.append(thumb, meta);
      card.addEventListener("click", async () => {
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
      });
      tplGrid.append(card);
    }
    tplSec.append(tplHead, tplGrid);
    c.append(tplSec);

    // 3. 降噪去重后的教学日历与场景卡片（过滤家长群，合并重复学科场景，点击自动带入推荐结构）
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
          el("span", "已合并多学科重复场景，点选即带入推荐渠道与章节结构", { class: "v-muted" }),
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
        const act = el("span", "带入结构起草 ›", { class: "yxv-link" });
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
  const matchType = (x, k) => (!k ? true : k === "poster" ? x.type === "poster" || x.type === "poster_text" : x.type === k);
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
    const [profile, brandInfo] = await Promise.all([api("settings/profile").catch(() => null), api("settings/brand").catch(() => null)]);
    cachedMeta = { profile, brandInfo };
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
      listHost.append(el("p", items.length ? "没有符合筛选条件的内容。" : "还没有营销物料。可点选上方五大视觉渠道模板一键生成，或点右上角“＋ 新建内容”。", { class: "v-muted v-pad" }));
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
          const tmpSt = { doc: full, scenes: scenes.items || [], styles: [], profile: info.profile, brandInfo: info.brandInfo };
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
}

// 今日 AI：快速 / 深度两条小进度条
function yxvUsageMeter() {
  const box = el("div", null, { class: "yxv-usage" });
  box.append(el("span", "✦ 今日 AI", { class: "yxv-usage-label" }));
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

// ---------- 编辑器 ----------
async function yxContentEditor(id, onClose, preset) {
  yxDisposeEditors();
  const shell = el("div", null, { class: "yxp-editor yxc-editor yxv-editor ui-root", role: "dialog", "aria-modal": "true", "aria-label": "招生内容" });
  document.body.append(shell);
  shell.append(UI.tableSkeleton());
  const st = {
    doc: null,
    dirty: false,
    scenes: [],
    courses: [],
    tags: [],
    gallery: [],
    styles: [],
    results: [],
    undo: [],
    subjects: [],
    sel: null,
    tab: "article",
    aiTab: "draft",
    aiCollapsed: false,
    unsupported: [],
    flags: [],
    tone: "balanced",
    refs: "",
    len: 1200,
    savedAt: null,
  };
  shell.yxDispose = () => {
    st.closed = true;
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
    } else {
      const initType = yxcNormType(preset?.type || "article");
      const packId = preset?.packId || preset?.article?.theme || YXC_DEFAULT_PACK[initType] || "stp_article";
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
          ...(preset?.article ? yxClone(preset.article) : {}),
          theme: packId,
          footer: { qr: true, address: true, ...(preset?.article?.footer || {}) },
        },
      };
      if (preset?.blocks?.length || preset?.title) st.dirty = true;
    }
    await yxcLoadRefs(st);
    st.styles = await api("styles?doc_type=article")
      .then((r) => r.items || [])
      .catch(() => []);
  } catch (e) {
    shell.replaceChildren(UI.empty({ text: e.message, action: { label: "关闭", onSelect: close } }));
    return;
  }
  const render = () => shell.isConnected && yxcRender(shell, st, close, render);
  render();
}

async function yxcRun(st, action, extra, label, rerender, fresh) {
  if (!st.doc.id || st.dirty) await yxcSave(st);
  const body = { content_id: st.doc.id, ...extra, ...(st.aiDeep ? { tier: "deep" } : {}) };
  if (YXC_CREATIVE.includes(action)) {
    body.tone = st.tone || "balanced";
    if (st.refs.trim()) body.references = st.refs.trim().slice(0, 8000);
  }
  const res = await yxAi("content/" + action, body, fresh);
  const key = action + JSON.stringify(extra.section_key ?? extra.block_index ?? "");
  st.results = [{ key, action, extra, label, res }, ...st.results.filter((r) => r.key !== key)];
  if (action === "outline" && res.suggestions[0]) st.outline = res.suggestions[0].payload.sections;
  rerender();
}

function yxcAdopt(st, sg, apply, mark, rerender, entry) {
  const doc = st.doc;
  yxcHistCommit(st);
  apply();
  if (entry) st.results = st.results.filter((r) => r !== entry);
  for (const b of sg.basis || []) if (b.type === "unsupported" && b.text && !st.unsupported.includes(b.text)) st.unsupported.push(b.text);
  for (const f of sg.flags || []) if (f.kind !== "ad_law" && f.kind !== "placeholder" && !st.flags.some((x) => x.kind === f.kind && x.quote === f.quote)) st.flags.push(f);
  doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sg.id])];
  mark();
  yxcHistCommit(st);
  rerender();
}

function yxcSectionDone(doc, title) {
  const i = doc.blocks.findIndex((b) => b.type === "heading" && b.text.trim() === String(title).trim());
  return i >= 0 && !!doc.blocks[i + 1] && doc.blocks[i + 1].type !== "heading";
}

function yxcBanned(doc) {
  const text = doc.title + "\n" + yxcText(doc.blocks);
  return YXC_BANNED.filter((w) => text.includes(w));
}

function yxcTopActions(st, rerender) {
  const norm = yxcNormType(st.doc.type);
  const onExp = () => yxcLongImage(st).catch((e) => notice(e.message || "图片导出失败"));
  const onCopy = () => yxcCopy(st, rerender);
  if (norm === "poster") return [button("复制海报文案", onCopy), button("导出 9:16 海报", onExp, "primary")];
  if (norm === "event_invite") return [button("复制邀约文案", onCopy), button("导出邀请函", onExp, "primary")];
  if (norm === "xhs") return [button("导出 3:4 图卡", onExp), button("复制种草文案", onCopy, "primary")];
  if (norm === "moments") return [button("导出配图卡", onExp), button("复制发圈文案", onCopy, "primary")];
  return [button("导出专栏长图", onExp), button("复制到公众号", onCopy, "primary")];
}

function yxcRender(shell, st, close, rerender) {
  const V = globalThis.ChannelV2,
    doc = st.doc,
    ro = !enabled("content", "write");
  const prevLeftScroll = shell.querySelector(".yxv-left")?.scrollTop ?? 0;
  const prevMidScroll = shell.querySelector(".yxv-mid")?.scrollTop ?? 0;
  const prevAiScroll = shell.querySelector(".yxv-ai-body")?.scrollTop ?? 0;

  if (!st.hist) yxcHistInit(st);
  shell.classList.toggle("is-ai-collapsed", !!st.aiCollapsed);

  const mark = (fromHist) => {
    st.dirty = true;
    saved.textContent = "有未保存的修改";
    saved.classList.add("is-dirty");
    save.disabled = false;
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
  shell.append(yxvRail(close));
  const main = el("div", null, { class: "yxv-main" });
  shell.append(main);

  // 顶栏：面包屑、类型、保存状态、检查与导出操作
  const bar = el("header", null, { class: "yxp-bar yxv-bar" });
  const crumbs = el("nav", null, { class: "yxv-crumbs", "aria-label": "位置" });
  const back = button("‹ 返回", close);
  back.classList.add("yxv-back");
  crumbs.append(back, V.link("招生", close), el("span", "›", { "aria-hidden": "true" }), V.link("营销物料", close), el("span", "›", { "aria-hidden": "true" }));
  for (const x of [...crumbs.children].slice(1)) x.classList.add("yxv-crumb");
  const title = el("input", null, { type: "text", class: "yxv-title-input", "aria-label": "内容标题", value: doc.title || "", placeholder: "给这份营销物料起个吸睛标题", maxlength: "80" });
  title.disabled = ro;
  title.addEventListener("input", () => {
    doc.title = title.value;
    mark();
    for (const h of shell.querySelectorAll(".yxv-art-title")) h.replaceChildren(title.value || "未命名标题");
  });
  crumbs.append(title);
  const typeTag = el("span", YXC_EN[doc.type] || yxcTypeName(doc.type), { class: "yxv-tag" });
  const saved = el("span", st.dirty ? "有未保存的修改" : st.savedAt ? "已保存 " + String(st.savedAt).slice(11, 16) : "还没保存", { class: "yxv-saved" + (st.dirty ? " is-dirty" : "") });
  const save = button("保存", () =>
    yxcSave(st)
      .then(() => ((st.savedAt = st.doc.updated_at), rerender()))
      .catch((e) => notice(e.message)),
  );
  save.disabled = !st.dirty;
  const banned = yxcBanned(doc);
  const checks = el("span", null, { class: "yxv-checks" });
  if (st.unsupported.length) checks.append(el("span", st.unsupported.length + " 处没有依据", { class: "yx-dot is-warn" }));
  const holes = yxcHoles(doc);
  if (holes.length) checks.append(el("span", "待填 " + holes.length + " 处", { class: "yx-dot is-warn", title: holes.join("、") }));
  const live = yxcLiveFlags(st);
  if (live.length) checks.append(el("span", live.length + " 处提醒", { class: "yx-dot is-warn", title: live.map((f) => f.text + "：" + f.quote).join("\n") }));
  const bn = el("span", "广告法用词 " + banned.length + " 处", { class: "yx-dot " + (banned.length ? "is-bad" : "is-ok") });
  if (banned.length) bn.title = "请改掉：" + banned.join("、");
  checks.append(bn);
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
  bar.append(crumbs, typeTag, saved, el("span", null, { class: "v-spacer" }), checks, ...(ro ? [] : [save]), ...(menu ? [menu] : []), ...yxcTopActions(st, rerender));
  main.append(bar);

  const body = el("div", null, { class: "yxv-body" });
  const left = el("div", null, { class: "yxv-left", role: "region", "aria-label": "物料设置" }),
    mid = el("div", null, { class: "yxv-mid", role: "main", "aria-label": "视觉画布" }),
    right = el("div", null, { class: "yxv-ai", role: "complementary", "aria-label": "内容助手" });
  right.hidden = !!st.aiCollapsed;
  body.append(left, mid, right);
  main.append(body);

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

  left.scrollTop = prevLeftScroll;
  mid.scrollTop = prevMidScroll;
  const aiBody = right.querySelector(".yxv-ai-body");
  if (aiBody) aiBody.scrollTop = prevAiScroll;
  requestAnimationFrame(() => {
    if (left.isConnected) left.scrollTop = prevLeftScroll;
    if (mid.isConnected) mid.scrollTop = prevMidScroll;
    if (aiBody?.isConnected) aiBody.scrollTop = prevAiScroll;
  });
}

// 编辑器左侧窄条：返回各大页面
function yxvRail(close) {
  const rail = el("nav", null, { class: "yxv-rail", "aria-label": "返回" });
  const logo = el("span", (brand?.display_name || "艺").slice(0, 1), { class: "yxv-rail-logo" });
  rail.append(logo);
  for (const [ic, t, hash] of [
    ["home", "今天", "today"],
    ["calendar", "课表", "schedule-week"],
    ["user", "学员", "students"],
    ["link", "招生", "yx-content"],
    ["wallet", "财务", "finance-income"],
  ]) {
    const b = el("button", null, { type: "button", class: "yxv-rail-btn" + (hash === "yx-content" ? " is-on" : ""), title: t, "aria-label": t });
    b.append(UI.icon(ic));
    b.addEventListener("click", async () => {
      await close();
      if (!document.querySelector(".yxp-editor")) location.hash = hash;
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
    const s = yxcSection(left, "机构品牌默认项");
    const row = el("div", null, { class: "yxv-brandrow" });
    const sw = el("span", null, { class: "yxv-swatch" });
    sw.style.setProperty("background", yxcActivePack(st).primary);
    row.append(sw, el("span", (brand?.display_name || "本机构") + " · 当前画布主色"));
    s.append(row, el("p", "机构默认地址、电话和全局二维码可在“机构设置 · 品牌与图库 / 机构档案”维护；单篇物料也可在“物料设置”页签里单独覆盖。", { class: "v-muted" }));
    s.append(globalThis.ChannelV2.link("去品牌与图库", () => (location.hash = "inst-brand")));
    yxcStyles(yxcSection(left, "视觉风格模板", el("small", "4 套主题", { class: "v-muted" })), st, ro, mark, rerender);
    return;
  }

  // 1. 物料类型切换（五大视觉渠道）
  const sCh = yxcSection(left, "物料类型");
  const chSwitch = el("div", null, { class: "yxc-ch-switch", role: "radiogroup", "aria-label": "物料类型" });
  for (const [k, t] of YXC_TYPES) {
    const on = normT === k;
    const b = el("button", t, { type: "button", class: "yxc-ch-btn" + (on ? " is-on" : ""), "aria-pressed": String(on) });
    b.disabled = ro;
    b.addEventListener("click", () => {
      if (on) return;
      yxcHistCommit(st);
      doc.type = k;
      st.results = [];
      mark();
      yxcHistCommit(st);
      rerender();
    });
    chSwitch.append(b);
  }
  sCh.append(chSwitch);

  // 2. 四套视觉风格模板
  yxcStyles(yxcSection(left, "视觉风格模板", el("small", "实时换肤", { class: "v-muted" })), st, ro, mark, rerender);

  // 3. 当前选中内容块控制
  const s1 = el("section", null, { class: "yxv-sec" });
  const h1 = el("div", null, { class: "yxv-sec-h" });
  const b = st.sel != null ? doc.blocks[st.sel] : null;
  h1.append(el("h3", b ? "选中：" + (YXC_BLOCKS.find((x) => x[0] === b.type)?.[1] || "") : "选中：无"));
  s1.append(h1);
  if (b && !ro) {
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
  s1.append(el("p", "点击画布中任意段落、列表或表格即可直接编辑，顶部“插入”会加在选中块下方。", { class: "v-muted" }));
  left.append(s1);

  // 4. 封面主图与本单联系信息（全部 5 大渠道全面开放）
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
      set(i.value);
      mark();
      if (syncCanvasOnly) syncCanvasOnly();
      else yxcRefreshMeta(st);
    });
    return i;
  };

  row("栏目 / 眉题", txt(doc.article?.column, A.columnDefault, (v) => (yxcArt(st).column = v), 20));

  const hr = el("div", null, { class: "yxv-kv" });
  hr.append(el("small", "主视觉图 / 封面图", { class: "v-muted" }));
  const hb = el("div", null, { class: "yxv-btnrow" });
  if (!ro) {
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
  hr.append(hb);
  s2.append(hr);

  row("署名 / 主办方", txt(doc.article?.author, brand?.display_name || "机构名称", (v) => (yxcArt(st).author = v), 20));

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

  const qrRow = el("div", null, { class: "yxv-field" });
  qrRow.append(el("small", "本单专属二维码", { class: "v-muted" }));
  const qrBtns = el("div", null, { class: "yxv-btnrow" });
  if (!ro) {
    qrBtns.append(
      button("上传 / 更换本单二维码", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = imgId;
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      ),
    );
    if (doc.article?.qr_image_id) {
      qrBtns.append(
        button("恢复机构默认二维码", () => {
          yxcHistCommit(st);
          yxcArt(st).qr_image_id = null;
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
    }
  }
  qrRow.append(qrBtns);
  s2.append(qrRow);

  // 5. 底栏附加开关
  const s3 = yxcSection(left, "底栏转化区显示");
  for (const [k, t, src] of [
    ["qr", "显示二维码", doc.article?.qr_image_id ? "本单专属" : "默认品牌二维码"],
    ["address", "显示地址与电话", doc.article?.address || doc.article?.contact_phone ? "本单专属" : "默认机构档案"],
  ]) {
    const r = el("label", null, { class: "yxv-kv yxv-toggle" });
    const c = el("input", null, { type: "checkbox" });
    c.checked = A.footer[k] !== false;
    c.disabled = ro;
    c.addEventListener("change", () => {
      const a = yxcArt(st);
      a.footer = { ...(a.footer || { qr: true, address: true }), [k]: c.checked };
      mark();
      rerender();
    });
    const tx = el("span");
    tx.append(c, " " + t);
    r.append(tx, el("small", src, { class: "v-muted" }));
    s3.append(r);
  }
  const miss = [];
  if (A.footer.qr !== false && !A.qrId) miss.push("尚未配置二维码（可点上方按钮直接上传）");
  if (A.footer.address !== false && !A.address && !A.contactPhone) miss.push("尚未填写本单或机构地址电话");
  s3.append(el("p", miss.length ? miss.join("；") + "。" : "画布与导出高清图均会自动同步以上联系信息与二维码。", { class: miss.length ? "yxv-note-warn" : "v-muted" }));
}

const shellRef = () => document.querySelector(".yxv-editor") || document.body;

function yxcArticleView(st) {
  const doc = st.doc,
    a = doc.article;
  const norm = yxcNormType(doc.type);
  const scene = (st.scenes || []).find((x) => x.id === doc.scene);
  const legacyHead = a == null && doc.type === "article" && doc.blocks[0]?.type === "image" ? doc.blocks[0] : null;
  const sceneLabel = scene ? String(scene.name || "").trim() : yxcTypeName(doc.type);
  const columnDefault = (norm === "event_invite" ? "诚挚邀约 · " : "招生 · ") + sceneLabel.slice(0, 14);
  return {
    legacyHead,
    headerId: a == null ? legacyHead?.image_id || null : a.header_image_id || null,
    columnDefault,
    column: a?.column || columnDefault,
    author: a?.author || brand?.display_name || "艺术教育中心",
    date: String(a?.publish_date || doc.updated_at || new Date().toISOString()).slice(0, 10).replaceAll("-", "."),
    eventTime: String(a?.event_time || "").trim(),
    contactName: String(a?.contact_name || "").trim(),
    contactPhone: String(a?.contact_phone || st.profile?.contact_phone || st.profile?.phone || "").trim(),
    address: String(a?.address || st.profile?.address || "").trim(),
    classHours: String(st.profile?.class_hours || "").trim(),
    qrOverrideId: a?.qr_image_id || null,
    qrId: a?.qr_image_id || st.brandInfo?.qr_image_id || null,
    theme: yxcActivePackId(doc),
    footer: { qr: a?.footer?.qr !== false, address: a?.footer?.address !== false },
  };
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
      footer: { qr: true, address: true },
    };
    if (legacy) {
      doc.blocks.shift();
      if (st.sel != null) st.sel = st.sel > 0 ? st.sel - 1 : null;
    }
  } else {
    doc.article.footer ||= { qr: true, address: true };
  }
  return doc.article;
}

function yxcRefreshMeta(st) {
  const A = yxcArticleView(st);
  const m = shellRef().querySelector(".yxv-art-meta");
  if (m) m.textContent = A.author + " · " + A.date + (A.eventTime ? " · " + A.eventTime : "");
  const e = shellRef().querySelector(".yxc-mast-col, .yxc-poster-pill");
  if (e) e.textContent = A.column;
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
        if (clean && !clean.startsWith("#") && !out.includes(clean)) out.push(clean.slice(0, 38));
        if (out.length >= limit) return out.slice(0, limit);
      }
    }
  }
  return out.length ? out.slice(0, limit) : ["专业导师团队全程陪伴指导", "阶段成长目标清晰可见", "欢迎私信或扫码预约一对一体验"];
}

// ---------- 中间：五大渠道真实视觉画布，点任意段即可改 ----------
function yxcCanvas(mid, st, ro, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const head = normType === "article" ? AV.legacyHead : null;

  // 顶部工具条：插入 / 修改 / 文字格式 / 收起展开 AI 助手
  const tb = el("div", null, { class: "yxv-insert yxv-toolbar", role: "toolbar", "aria-label": "编辑工具" });
  if (!ro) {
    const grp = (name) => {
      const g = el("div", null, { class: "yxv-tgrp" });
      g.append(el("span", name, { class: "yxv-tlabel" }));
      tb.append(g);
      return g;
    };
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
    const edit = grp("修改");
    const un = el("button", "↶ 撤销", { type: "button", class: "yxv-hist", "data-h": "undo", title: "撤销（⌘/Ctrl+Z）" }),
      re = el("button", "↷ 重做", { type: "button", class: "yxv-hist", "data-h": "redo", title: "重做（⌘/Ctrl+Shift+Z）" });
    un.addEventListener("click", () => yxcHistGo(st, true, mark, rerender));
    re.addEventListener("click", () => yxcHistGo(st, false, mark, rerender));
    edit.append(un, re);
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
  const art = el("article", null, { class: "yxv-art is-" + normType, "data-pack": pack.id });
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

  const makeHeroImg = () => {
    if (!AV.headerId) return null;
    const f = el("figure", null, { class: "yxc-hero-img" + (ro ? "" : " is-clickable") });
    f.append(el("img", null, { src: yxcMedia(AV.headerId), alt: "封面主视觉图" }));
    if (!ro) {
      f.append(el("figcaption", "点击更换主视觉图"));
      f.addEventListener("click", pickHeader);
    }
    return f;
  };

  const makeCtaCard = (variant) => {
    const ft = AV.footer;
    if (ft.address === false && ft.qr === false) return null;
    const card = el("div", null, { class: "yxc-cta-card" + (variant ? " is-" + variant : "") });
    const info = el("div", null, { class: "yxc-cta-info" });
    info.append(el("span", variant === "invite" ? "席位预留与观演咨询" : "课程预约与校区咨询", { class: "yxc-cta-eyebrow" }));
    info.append(el("strong", AV.author, { class: "yxc-cta-brand" }));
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
      if (AV.qrId) {
        const q = el("figure", null, { class: "yxc-cta-qr" + (ro ? "" : " is-clickable") });
        q.append(el("img", null, { src: yxcMedia(AV.qrId), alt: "咨询二维码" }), el("figcaption", variant === "invite" ? "扫码预留席位" : "扫码咨询预约"));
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
          x.addEventListener("input", () => (on(plain ? x.textContent.replace(/\n/g, " ") : single ? yxInlineSerialize(x).replace(/\n/g, " ") : yxInlineSerialize(x)), mark()));
          x.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" || e.isComposing) return;
            e.preventDefault();
            if (!single) document.execCommand("insertLineBreak");
          });
          x.addEventListener("paste", (e) => {
            e.preventDefault();
            const t = e.clipboardData?.getData("text/plain") || "";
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
              b.items = v.split("\n");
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
                b.rows[ri][ci] = inp.value;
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
        f.append(el("img", null, { src: yxcMedia(b.image_id), alt: b.caption || "配图", loading: "lazy" }));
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
      const holes = txt.match(/【待填[：:][^】\n]{1,200}】/gu) || [];
      const fl = st.flags.filter((f) => f.quote && txt.includes(f.quote));
      if (holes.length || fl.length) {
        const w = el("div", null, { class: "yxv-flagnote" });
        for (const h of holes) w.append(el("span", h.replace(/^【待填[：:]|】$/g, ""), { class: "yxv-flag is-warn", title: "待填写" }));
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

  // 按五大渠道渲染专属视觉容器
  if (normType === "article") {
    const mast = el("div", null, { class: "yxc-masthead" });
    const mastBar = el("div", null, { class: "yxc-mast-bar" });
    mastBar.append(el("span", AV.column, { class: "yxc-mast-col yx-eyebrow" }), el("span", String(AV.date).slice(0, 4) + " · 专刊", { class: "yxc-mast-year yx-num" }));
    mast.append(mastBar);
    const hero = makeHeroImg();
    if (hero) mast.append(hero);
    mast.append(
      el("h1", doc.title || "未命名公众号标题", { class: "yxv-art-title" }),
      el("p", AV.author + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : ""), { class: "yxv-art-meta" }),
    );
    art.append(mast, makeBody());
    const cta = makeCtaCard("article");
    if (cta) art.append(cta);
  } else if (normType === "moments") {
    const shellEl = el("div", null, { class: "yxc-moments-shell" });
    const headRow = el("div", null, { class: "yxc-moments-head" });
    const whoName = AV.contactName ? (brand?.display_name ? brand.display_name + " · " + AV.contactName : AV.contactName) : AV.author;
    headRow.append(
      el("span", (AV.contactName || AV.author || "艺").slice(0, 1), { class: "yxc-moments-avatar" }),
      el("div", null, { class: "yxc-moments-who" }),
    );
    headRow.lastChild.append(
      el("strong", whoName, { class: "yxc-moments-name" }),
      el("span", "黄金前 3 行不折叠区 · 点击下方文字直接修改", { class: "yxc-moments-hook-tip" }),
    );
    shellEl.append(headRow, makeBody());

    // 九宫格配图与视觉亮点卡预览
    const grid = el("div", null, { class: "yxc-moments-grid" });
    const photoIds = [...(AV.headerId ? [AV.headerId] : []), ...doc.blocks.filter((b) => b.type === "image" && b.image_id).map((b) => b.image_id)];
    const pts = yxcExtractPoints(doc.blocks, 4);
    for (const pid of photoIds.slice(0, 6)) {
      const cell = el("div", null, { class: "yxc-moments-cell is-photo" + (ro ? "" : " is-clickable") });
      cell.append(el("img", null, { src: yxcMedia(pid), alt: "朋友圈配图", loading: "lazy" }));
      if (!ro && pid === AV.headerId) cell.addEventListener("click", pickHeader);
      grid.append(cell);
    }
    if (!photoIds.length) {
      const coverCell = el("div", null, { class: "yxc-moments-cell is-card is-hero" + (ro ? "" : " is-clickable") });
      coverCell.append(el("small", AV.column), el("strong", (doc.title || "课堂高光瞬间").slice(0, 18)));
      if (!ro) coverCell.addEventListener("click", pickHeader);
      grid.append(coverCell);
    }
    for (const pt of pts.slice(0, Math.max(1, 2 - Math.min(2, photoIds.length)))) {
      const cCard = el("div", null, { class: "yxc-moments-cell is-card" });
      cCard.append(el("small", "亮点聚焦"), el("strong", pt.slice(0, 22)));
      grid.append(cCard);
    }
    if (AV.footer.qr !== false) {
      const qrCell = el("div", null, { class: "yxc-moments-cell is-card is-qr" });
      if (AV.qrId) qrCell.append(el("img", null, { src: yxcMedia(AV.qrId), alt: "咨询二维码" }), el("small", "长按扫码预约"));
      else qrCell.append(el("small", "预约体验"), el("strong", AV.contactPhone || "私信顾问预留名额"));
      grid.append(qrCell);
    }
    shellEl.append(grid);

    const mFoot = el("div", null, { class: "yxc-moments-foot" });
    mFoot.append(
      el("span", [AV.address, AV.eventTime || "刚刚"].filter(Boolean).join(" · ") || "刚刚 · 校区实景", { class: "v-muted" }),
      el("span", "♡ 赞 · 评论", { class: "v-muted" }),
    );
    shellEl.append(mFoot);
    art.append(shellEl);
  } else if (normType === "xhs") {
    const deck = el("div", null, { class: "yxc-xhs-deck" });
    const pts = yxcExtractPoints(doc.blocks, 4);

    // P1: 3:4 爆款封面卡
    const cover = el("div", null, { class: "yxc-xhs-card is-cover" });
    const coverTop = el("div", null, { class: "yxc-xhs-cover-top" });
    coverTop.append(el("span", AV.column, { class: "yxc-xhs-sticker" }));
    if (!ro && !AV.headerId) {
      const addCover = el("button", "＋ 封面图", { type: "button", class: "yxc-xhs-picbtn" });
      addCover.addEventListener("click", pickHeader);
      coverTop.append(addCover);
    }
    cover.append(coverTop);
    const hero = makeHeroImg();
    if (hero) cover.append(hero);
    cover.append(el("h1", doc.title || "选艺术班不踩坑！看这 4 点", { class: "yxv-art-title yxc-xhs-title" }));
    const ptList = el("ul", null, { class: "yxc-xhs-points" });
    for (const pt of pts.slice(0, 3)) ptList.append(el("li", "✦ " + pt.slice(0, 26)));
    cover.append(ptList);
    const brandBar = el("div", null, { class: "yxc-xhs-brandbar" });
    brandBar.append(el("span", AV.author), el("span", AV.eventTime || AV.date, { class: "yx-num" }));
    cover.append(brandBar);

    // P2: 3:4 干货内页与转化卡
    const slide = el("div", null, { class: "yxc-xhs-card is-slide" });
    const slideHead = el("div", null, { class: "yxc-xhs-slide-head" });
    slideHead.append(el("span", "核心干货速览 · P2", { class: "yxc-xhs-sticker is-soft" }));
    slide.append(slideHead);
    const slideBody = el("div", null, { class: "yxc-xhs-slide-body" });
    pts.forEach((pt, idx) => {
      const item = el("div", null, { class: "yxc-xhs-point-row" });
      item.append(el("b", "0" + (idx + 1), { class: "yx-num" }), el("span", pt.slice(0, 42)));
      slideBody.append(item);
    });
    slide.append(slideBody);
    const slideFoot = el("div", null, { class: "yxc-xhs-slide-foot" });
    const contactTxt = [AV.contactName, AV.contactPhone, AV.address].filter(Boolean).join(" · ") || "评论区留言或私信预约体验课";
    slideFoot.append(el("small", contactTxt));
    if (AV.footer.qr !== false && AV.qrId) slideFoot.append(el("img", null, { src: yxcMedia(AV.qrId), alt: "二维码", class: "yxc-xhs-miniqr" }));
    slide.append(slideFoot);

    deck.append(cover, slide);
    const copyBox = el("div", null, { class: "yxc-xhs-copy" });
    const copyHead = el("div", null, { class: "yxc-xhs-copy-head" });
    copyHead.append(el("span", "小红书种草正文 · 点击任意段直接改", { class: "yx-eyebrow" }), el("small", yxcCount(doc.blocks) + " 字", { class: "v-muted yx-num" }));
    copyBox.append(copyHead, makeBody());
    art.append(deck, copyBox);
  } else if (normType === "poster") {
    const frame = el("div", null, { class: "yxc-poster-frame" });
    const inner = el("div", null, { class: "yxc-poster-inner" });
    const topRow = el("div", null, { class: "yxc-poster-top" });
    topRow.append(el("span", AV.author, { class: "yxc-poster-brand" }), el("span", AV.column, { class: "yxc-poster-pill" }));
    inner.append(topRow);
    const hero = makeHeroImg();
    if (hero) inner.append(hero);
    const heroText = el("div", null, { class: "yxc-poster-hero" });
    heroText.append(el("h1", doc.title || "春季艺术潜能测评周", { class: "yxv-art-title" }));
    if (AV.eventTime) heroText.append(el("p", "✦ " + AV.eventTime + " ✦", { class: "yxc-poster-time yxv-art-meta" }));
    inner.append(heroText, makeBody());
    const cta = makeCtaCard("poster");
    if (cta) inner.append(cta);
    frame.append(inner);
    art.append(frame);
  } else {
    // event_invite 活动邀请函
    const frame = el("div", null, { class: "yxc-invite-frame" });
    const inner = el("div", null, { class: "yxc-invite-inner" });
    const headBox = el("div", null, { class: "yxc-invite-head" });
    headBox.append(el("p", "✦ 诚挚邀约 · INVITATION ✦", { class: "yxc-invite-kicker" }));
    const hero = makeHeroImg();
    if (hero) headBox.append(hero);
    headBox.append(
      el("h1", doc.title || "春季师生音乐沙龙诚挚邀约", { class: "yxv-art-title" }),
      el("p", AV.author + (AV.column && AV.column !== "诚挚邀约" ? " · " + AV.column : ""), { class: "yxv-art-meta yxc-invite-host" }),
    );
    const metaCard = el("div", null, { class: "yxc-invite-meta-card" });
    for (const [k, v] of [
      ["活动时间", AV.eventTime || AV.date],
      ["举办场馆", AV.address || "点击左侧填写场馆地址"],
      ["席位咨询", [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ") || "点击左侧填写顾问电话"],
    ]) {
      const r = el("div", null, { class: "yxc-invite-meta-row" });
      r.append(el("span", k, { class: "yxc-invite-meta-k" }), el("strong", v, { class: "yxc-invite-meta-v" }));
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

// ---------- 右侧：内容助手 ----------
function yxcPanel(right, st, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  const head = el("div", null, { class: "yxv-ai-head" });
  const logo = el("span", "✦", { class: "yxv-ai-logo", "aria-hidden": "true" });
  const t = el("div");
  t.append(el("strong", "内容助手"), el("small", "艺界星途 AI", { class: "v-muted" }));
  const tier = el("div", null, { class: "yxv-tier", role: "group", "aria-label": "AI 模式" });
  for (const [k, n] of [
    [false, "快速"],
    [true, "深度"],
  ]) {
    const b = el("button", n, { type: "button", "aria-pressed": String(!!st.aiDeep === k) });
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
  right.append(body);
  if (st.aiTab === "draft") yxcDraftTab(body, st, mark, rerender);
  else if (st.aiTab === "rewrite") yxcRewriteTab(body, st, mark, rerender);
  else if (st.aiTab === "check") yxcCheckTab(body, st, mark, rerender);
  else yxcImageTab(body, st, mark, rerender);

  const foot = el("div", null, { class: "yxv-ai-foot" });
  const selB = st.sel != null ? doc.blocks[st.sel] : null,
    selText = selB && ["paragraph", "heading", "quote", "list", "table"].includes(selB.type);
  const ask = el("input", null, {
    type: "text",
    placeholder: selText ? "只改选中的这段，比如：更口语一点，加一句报名方式" : normType === "article" ? "一句话调整，比如：加一节老师介绍" : "一句话调整，比如：语气更有感染力，突出小班体验",
    "aria-label": "一句话调整",
    maxlength: "300",
  });
  const adj = el("div", null, { class: "yxv-row" });
  adj.append(
    ask,
    yxAiButton("发送", async () => {
      const v = ask.value.trim();
      if (!v) return notice("先写一句要怎么调整");
      if (selText) st.aiTab = "rewrite";
      if (selText) return yxcRun(st, "rewrite", { block_index: st.sel, mode: "custom", text: yxcText([selB], true), instruction: v }, "按要求改 · 第 " + (st.sel + 1) + " 段", rerender, true);
      const last = st.results[0] && !["fact-check", "images"].includes(st.results[0].action) ? st.results[0] : { action: normType === "article" ? "outline" : "versions", extra: {}, label: normType === "article" ? "大纲" : "3 个版本" };
      await yxcRun(st, last.action, { ...last.extra, instruction: v }, last.label + " · 按要求调整", rerender, true);
    }),
  );
  foot.append(adj);
  const row = el("div", null, { class: "yxv-row" });
  const rest = normType === "article" ? (st.outline || []).filter((s) => !yxcSectionDone(doc, s.title)) : [];
  if (rest.length) {
    row.append(yxAiButton("生成下一节", () => yxcRun(st, "section", { section_key: rest[0].key }, "「" + rest[0].title + "」", rerender), "primary"));
    if (rest.length > 1) {
      row.append(
        yxAiButton("剩余 " + rest.length + " 节一起生成", async () => {
          for (const s of rest) await yxcRun(st, "section", { section_key: s.key }, "「" + s.title + "」", rerender);
        }),
      );
    }
  }
  foot.append(row);
  right.append(foot);
}

function yxcToneBox(body, st, rerender) {
  body.append(el("small", "语气", { class: "yxv-label" }));
  const g = el("div", null, { class: "yxv-chips", role: "radiogroup", "aria-label": "语气" });
  for (const [k, t] of YXC_TONES) {
    const b = el("button", t, { type: "button", role: "radio", "aria-checked": String(st.tone === k), "aria-pressed": String(st.tone === k) });
    b.addEventListener("click", () => ((st.tone = k), rerender()));
    g.append(b);
  }
  body.append(g);
  const l = el("label", null, { class: "yxv-refs" });
  const ta = el("textarea", null, { rows: "3", maxlength: "8000", placeholder: "可粘贴热点新闻、网页文字、往期爆款文案或链接，AI 会参考它的信息和写法（不会自动打开链接）" });
  ta.value = st.refs;
  const n = el("small", st.refs.length ? st.refs.length + " / 8000" : "", { class: "v-muted" });
  ta.addEventListener("input", () => ((st.refs = ta.value), (n.textContent = ta.value.length ? ta.value.length + " / 8000" : "")));
  l.append(el("small", "参考素材（可选）", { class: "yxv-label" }), ta, n);
  body.append(l);
}

function yxcHoles(doc) {
  return [...new Set((doc.title + "\n" + yxcText(doc.blocks)).match(/【待填[：:][^】\n]{1,200}】/gu) || [])];
}

function yxcLiveFlags(st) {
  const text = st.doc.title + "\n" + yxcText(st.doc.blocks);
  return st.flags.filter((f) => f.quote && text.includes(f.quote));
}

function yxcSourceBox(body, st, mark) {
  const doc = st.doc,
    src = doc.sources;
  body.append(el("small", "参考资料 · 价格、日期、老师等具体事实只从勾选的资料里取", { class: "yxv-label" }));
  const grid = el("div", null, { class: "yxv-sources" });
  const add = (label, on, set) => {
    const l = el("label", null, { class: "yxv-src" });
    const c = el("input", null, { type: "checkbox" });
    c.checked = on;
    c.addEventListener("change", () => (set(c.checked), mark()));
    l.append(c, el("span", label));
    grid.append(l);
  };
  add("机构档案", src.profile, (v) => (src.profile = v));
  const scene = st.scenes.find((x) => x.id === doc.scene);
  const suggest = new Set(scene?.course_ids || []);
  const courses = [...st.courses].sort((a, b) => suggest.has(b.id) - suggest.has(a.id)).slice(0, 4);
  for (const x of courses) add("报价课程 · " + x.name, src.course_ids.includes(x.id), (v) => (src.course_ids = v ? [...src.course_ids, x.id] : src.course_ids.filter((y) => y !== x.id)));
  for (const tg of st.tags.slice(0, 4)) add("图库 · " + tg, src.gallery_tags.includes(tg), (v) => (src.gallery_tags = v ? [...src.gallery_tags, tg] : src.gallery_tags.filter((y) => y !== tg)));
  add("价目表（默认不写）", src.prices, (v) => (src.prices = v));
  body.append(grid);
}

function yxcDraftTab(body, st, mark, rerender) {
  const doc = st.doc;
  const normType = yxcNormType(doc.type);
  body.append(el("small", "渠道类型", { class: "yxv-label" }));
  const types = el("div", null, { class: "yxv-chips" });
  for (const [k, t] of YXC_TYPES) {
    const b = el("button", t, { type: "button", "aria-pressed": String(normType === k) });
    b.addEventListener("click", () => {
      if (normType === k) return;
      yxcHistCommit(st);
      doc.type = k;
      st.results = [];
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
    body.append(el("small", "内容场景 · 自动带入推荐结构", { class: "yxv-label" }));
    const sc = el("div", null, { class: "yxv-chips" });
    for (const x of scenes) {
      const b = el("button", x.name, { type: "button", "aria-pressed": String(doc.scene === x.id) });
      b.addEventListener("click", () => {
        const nextScene = doc.scene === x.id ? null : x.id;
        doc.scene = nextScene;
        if (nextScene && !doc.blocks.length) {
          const starter = yxcSceneStarter(x, normType);
          doc.blocks = starter.blocks;
          if (!doc.title.trim()) doc.title = starter.title;
        }
        mark();
        rerender();
      });
      sc.append(b);
    }
    body.append(sc);
  }

  const row = el("div", null, { class: "yxv-brief" });
  const l1 = el("label");
  const brief = el("input", null, { type: "text", value: doc.brief || "", maxlength: "500", placeholder: "如：春季测评周开放预约，6 人精品小班，附师生展演" });
  brief.addEventListener("input", () => ((doc.brief = brief.value), mark()));
  l1.append(el("small", "这篇想讲的重点（一句话）", { class: "yxv-label" }), brief);
  const l2 = el("label");
  const len = el("input", null, { type: "number", min: "50", step: "50", value: String(st.len) });
  len.addEventListener("input", () => (st.len = Number(len.value) || 0));
  l2.append(el("small", "长度（字）", { class: "yxv-label" }), len);
  row.append(l1, l2);
  body.append(row);
  yxcToneBox(body, st, rerender);
  yxcSourceBox(body, st, mark);
  const lenNote = () => (st.len ? { instruction: "全文约 " + st.len + " 字" } : {});
  if (normType === "article") {
    const card = el("div", null, { class: "yxv-outline" });
    const oh = el("div", null, { class: "yxv-sec-h" });
    const req = (st.outline || []).filter((s) => s.required).length;
    oh.append(
      el("strong", st.outline ? "大纲 · " + st.outline.length + " 节" : "章节大纲"),
      el("small", st.outline ? "核心章节 " + req + " · 扩展章节 " + (st.outline.length - req) : "先生成大纲，再逐节扩写", { class: "v-muted" }),
      el("span", null, { class: "v-spacer" }),
      yxAiButton(st.outline ? "重新生成大纲" : "生成大纲", () => yxcRun(st, "outline", lenNote(), "大纲", rerender, !!st.outline)),
    );
    card.append(oh);
    (st.outline || []).forEach((s, i) => {
      const r = el("div", null, { class: "yxv-out-row" });
      const done = yxcSectionDone(doc, s.title);
      const name = el("span");
      name.append(el("span", String(i + 1), { class: "v-muted" }), " " + s.title + " ", el("span", s.required ? "核心" : "扩展", { class: "yxv-tag " + (s.required ? "is-ai" : "") }));
      r.append(name, done ? el("span", "已写", { class: "yx-dot is-ok" }) : yxAiButton("生成", () => yxcRun(st, "section", { section_key: s.key }, "「" + s.title + "」", rerender)));
      card.append(r);
      if (/优惠|价格|费用/.test(s.title) && !doc.sources.prices) card.append(el("small", "价目表没勾选，这一节不会写金额", { class: "yxv-note-warn" }));
    });
    body.append(card);
  } else {
    body.append(yxAiButton("生成 3 个版本", () => yxcRun(st, "versions", lenNote(), "3 个版本", rerender), "primary"));
  }
  yxcResults(body, st, mark, rerender, ["outline", "section", "versions"]);
}

function yxcRewriteTab(body, st, mark, rerender) {
  const doc = st.doc,
    i = st.sel,
    b = i != null ? doc.blocks[i] : null;
  if (!b || !["paragraph", "heading", "quote", "list", "table"].includes(b.type)) {
    body.append(el("p", "先在中间画布点选一段文字，再选改写方式。", { class: "v-muted" }));
  } else {
    body.append(el("small", "选中的这段", { class: "yxv-label" }), el("p", yxcText([b]).slice(0, 120), { class: "yxv-quote" }));
    const g = el("div", null, { class: "yxv-chips" });
    for (const [m, t] of YXC_REWRITE) g.append(yxAiButton(t, () => yxcRun(st, "rewrite", { block_index: i, mode: m, text: yxcText([b], true) }, t + " · 第 " + (i + 1) + " 段", rerender)));
    body.append(g);
  }
  yxcResults(body, st, mark, rerender, ["rewrite"]);
}

function yxcCheckTab(body, st, mark, rerender) {
  body.append(el("p", "对照机构档案、勾选的课程和价目表，标出价格、日期、成绩等需要确认的地方。只是提醒，不影响保存和复制，也不能代替人工审稿。", { class: "v-muted" }));
  body.append(yxAiButton("开始核对", () => yxcRun(st, "fact-check", {}, "资料核对", rerender, true), "primary"));
  const banned = yxcBanned(st.doc);
  if (banned.length) body.append(el("p", "广告法用词：" + banned.join("、") + "。请改成具体、可核实的说法。", { class: "yxv-note-warn" }));
  yxcResults(body, st, mark, rerender, ["fact-check"]);
}

function yxcImageTab(body, st, mark, rerender) {
  if (!st.doc.sources.gallery_tags.length) body.append(el("p", "先在“起草”里勾选图库标签，AI 只从这些图里选。", { class: "v-muted" }));
  else body.append(yxAiButton("推荐配图", () => yxcRun(st, "images", {}, "配图", rerender, true), "primary"));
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
      r.append(button(fillText, fill, "primary"), yxAiButton("换个说法", again), button("不要", drop));
      r.firstChild.classList.add("yxai-btn");
      return r;
    };
    const basisLine = () => el("span");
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
            acts(() => yxcAdopt(st, sg, () => ((doc.blocks = yxcParas(v)), (st.sel = null)), mark, rerender, entry), "用这个版本"),
          );
          card.append(c);
        }
        card.append(basisLine(sg));
      } else if (sg.kind === "content.outline") {
        const ol = el("ol", null, { class: "yxc-outline" });
        for (const s of p.sections || []) ol.append(el("li", s.title + (s.required ? "（核心）" : "（扩展）")));
        card.append(ol, basisLine(sg));
        card.append(
          acts(
            () =>
              yxcAdopt(
                st,
                sg,
                () => {
                  st.outline = p.sections;
                  for (const s of p.sections || []) if (!doc.blocks.some((b) => b.type === "heading" && b.text === s.title)) doc.blocks.push({ type: "heading", text: s.title, level: 2 });
                },
                mark,
                rerender,
                entry,
              ),
            "插入小标题",
          ),
        );
      } else if (sg.kind === "content.section" || sg.kind === "content.rewrite") {
        for (const bl of p.blocks || []) card.append(el("p", yxcText([bl]), { class: "yxc-pre" }));
        card.append(basisLine(sg));
        if (sg.kind === "content.section") {
          const sec = (st.outline || []).find((s) => s.key === p.section_key);
          card.append(acts(() => yxcAdopt(st, sg, () => yxcInsertSection(doc, sec?.title || p.section_key, p.blocks), mark, rerender, entry)));
        } else {
          const i = sg.target.block_index;
          card.append(acts(() => yxcAdopt(st, sg, () => doc.blocks.splice(i, 1, ...p.blocks), mark, rerender, entry)));
        }
      } else if (sg.kind === "content.fact_check") {
        const ul = el("ul", null, { class: "yxc-facts" });
        for (const it of p.items || []) {
          const [t, tone] = YXC_FACT[it.result] || [it.result, ""];
          const li = el("li");
          li.append(el("span", t, { class: "yx-dot " + tone }), el("span", "“" + it.quote + "”"));
          if (it.expected) li.append(el("small", "资料里是：" + it.expected, { class: "v-muted" }));
          if (Number.isInteger(it.block_index)) li.append(globalThis.ChannelV2.link("定位", () => ((st.sel = it.block_index), rerender())));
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
                    const imgs = it.image_ids.map((id) => ({ type: "image", image_id: id, caption: "" }));
                    if (sec) yxcInsertSection(doc, sec.title, imgs);
                    else doc.blocks.push(...imgs);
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
  const keep = { heading: ["text", "level"], paragraph: ["text"], list: ["items", "ordered"], table: ["rows"], quote: ["text"], image: ["image_id", "caption"], divider: [] };
  return (blocks || []).map((b) => Object.fromEntries([["type", b.type], ...(keep[b.type] || []).map((k) => [k, b[k]])]));
}

function yxcParas(text) {
  return String(text || "")
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ type: "paragraph", text: t }));
}

async function yxcLoadRefs(st) {
  const sub = st.doc.subject;
  const [scenes, courses, gallery] = await Promise.all([
    api("content/scenes" + (sub ? "?subject=" + sub : "")).catch(() => ({ items: [] })),
    api("settings/courses?limit=200" + (sub ? "&subject=" + sub : "")).catch(() => ({ items: [] })),
    api("gallery?limit=200").catch(() => ({ items: [] })),
    api("settings/profile").catch(() => null),
    api("settings/brand").catch(() => null),
  ]).then((r) => ((st.profile = r[3]), (st.brandInfo = r[4]), r));
  st.scenes = scenes.items || [];
  st.courses = (courses.items || []).filter((x) => x.active);
  st.gallery = gallery.items || [];
  st.tags = [...new Set(st.gallery.flatMap((g) => g.tags || []))];
}

async function yxcSave(st) {
  const d = st.doc;
  if (!String(d.title || "").trim()) {
    const sc = st.scenes.find((x) => x.id === d.scene);
    d.title = yxcTypeName(d.type) + (sc ? " · " + sc.name : "") + " · " + new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }).slice(5);
  }
  const sendType = d.type === "poster_text" ? "poster" : d.type;
  const body = {
    text_format: "inline_v1",
    type: sendType,
    subject: d.subject,
    scene: d.scene,
    title: d.title,
    brief: d.brief,
    sources: d.sources,
    blocks: yxcClean(d.blocks),
    applied_suggestion_ids: d.applied_suggestion_ids || [],
    ...(d.style ? { style: d.style } : {}),
    ...(d.article !== undefined ? { article: d.article } : {}),
  };
  try {
    st.doc = await yxcWriteContent(d.id, body, d.version, st.styles);
    st.dirty = false;
    if (st.hist) st.hist.cur = yxcSnap(st);
    notice("已保存", "success");
  } catch (e) {
    if (e.code !== "version_conflict") throw e;
    if (await UI.confirm({ title: "内容已被别人修改", consequence: "要载入最新内容吗？你这次的修改会丢失。", danger: true })) {
      st.doc = yxcHydrateDoc(e.details?.latest || (await api("content/" + encodeURIComponent(d.id))));
      st.dirty = false;
    }
    throw Error("没有保存");
  }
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

async function yxcCopyText(text, html) {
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
  notice("已复制，可直接粘贴使用", "success");
}

function yxcComposeCopyText(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  const AV = yxcArticleView(st);
  const bodyTxt = yxcText(doc.blocks || []).trim();
  const parts = [];
  if ((norm === "poster" || norm === "event_invite" || norm === "xhs") && String(doc.title || "").trim()) {
    parts.push("【" + String(doc.title).trim() + "】");
  }
  if (bodyTxt) parts.push(bodyTxt);
  else if (!parts.length && String(doc.title || "").trim()) parts.push(String(doc.title).trim());

  if (AV.footer.address !== false) {
    const footLines = [];
    if (AV.eventTime) footLines.push("活动时段：" + AV.eventTime);
    const contact = [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ");
    if (contact) footLines.push("咨询预约：" + contact);
    if (AV.address) footLines.push("校区地址：" + AV.address);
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
  await yxcCopyText(text, norm === "article" ? yxcWxHtml(st, AV.footer) : null);
  if (norm === "article" && AV.footer.qr !== false && AV.qrId) {
    notice("已复制富文本排版与联系信息；公众号内二维码可插入图片或使用“导出专栏长图”。", "success");
  }
  if (st.doc.id && !st.dirty && (st.doc.status === "draft" || st.doc.status === "ready") && enabled("content", "write")) {
    st.doc = yxcHydrateDoc(await api("content/" + encodeURIComponent(st.doc.id) + "/status", "POST", { version: st.doc.version, status: "copied" }).catch(() => st.doc));
    rerender();
  }
}

function yxcArea(value, label, on, ro, rows = 3) {
  const t = el("textarea", null, { rows: String(rows), "aria-label": label });
  t.value = value;
  t.disabled = ro;
  const fit = () => {
    t.style.setProperty("height", "auto");
    t.style.setProperty("height", t.scrollHeight + 2 + "px");
  };
  t.addEventListener("input", () => (on(t.value), fit()));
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

// ---------- 按渠道比例高清导出（9:16 海报 / 3:4 小红书图卡 / 双框邀请函 / 配图卡 / 专栏长图） ----------
const YXC_EXPORT_NAME = {
  article: "公众号专栏",
  moments: "朋友圈配图",
  xhs: "小红书图卡",
  poster: "招生海报",
  poster_text: "招生海报",
  event_invite: "活动邀请函",
  group_notice: "通知长图",
};

function yxcDrawStrokeBox(ops, x, y, w, h, lw, color) {
  ops.push(
    { k: "r", x, y, w, h: lw, c: color },
    { k: "r", x, y: y + h - lw, w, h: lw, c: color },
    { k: "r", x, y, w: lw, h, c: color },
    { k: "r", x: x + w - lw, y, w: lw, h, c: color },
  );
}

async function yxcLongImage(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  const pack = yxcActivePack(st);
  const AV = yxcArticleView(st);
  const W = 1080;
  const SANS = '"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif',
    SERIF = '"Noto Serif SC","Songti SC",serif';
  const load = (src) =>
    new Promise((ok) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => ok(null);
      im.src = src;
    });
  const cv = document.createElement("canvas"),
    g = cv.getContext("2d");

  const wrapPlain = (rawText, font, width) => {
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
    return out;
  };

  const imgs = {};
  const want = [];
  if (AV.headerId) want.push(AV.headerId);
  for (const b of doc.blocks) if (b.type === "image" && b.image_id) want.push(b.image_id);
  const qrId = AV.footer.qr !== false ? AV.qrId : null;
  if (qrId) want.push(qrId);
  await Promise.all([...new Set(want)].map(async (id) => (imgs[id] = await load(yxcMedia(id)))));
  const headImg = AV.headerId ? imgs[AV.headerId] : null;
  const qrImg = qrId ? imgs[qrId] : null;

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

  const drawBottomCtaCard = (x, cardY, width) => {
    const hasAddr = AV.footer.address !== false && (AV.contactName || AV.contactPhone || AV.address || AV.eventTime || AV.classHours);
    const hasQr = AV.footer.qr !== false && !!qrImg;
    if (!hasAddr && !hasQr) return 0;
    const infoLines = [];
    const contactStr = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
    if (contactStr) infoLines.push(contactStr);
    if (AV.eventTime && norm !== "event_invite") infoLines.push("活动时段：" + AV.eventTime);
    if (AV.address) infoLines.push("校区地址：" + AV.address);
    else if (norm === "article" && AV.classHours) infoLines.push("上课时间：" + AV.classHours);

    const textW = hasQr ? width - 290 : width - 80;
    const wrapped = [];
    for (const ln of infoLines) wrapped.push(...wrapPlain(ln, "25px " + SANS, textW));
    const cardH = Math.max(hasQr ? 268 : 180, 126 + wrapped.length * 38);
    ops.push(
      { k: "r", x, y: cardY, w: width, h: cardH, c: pack.surface, radius: 22 },
      { k: "r", x, y: cardY, w: 10, h: cardH, c: pack.accent },
    );
    ops.push({ k: "t", t: norm === "event_invite" ? "席位预留与观演咨询" : "课程预约与校区咨询", font: "600 22px " + SANS, color: pack.accent, x: x + 42, y: cardY + 48 });
    ops.push({ k: "t", t: AV.author, font: "700 32px " + SANS, color: pack.ink, x: x + 42, y: cardY + 94 });
    wrapped.forEach((ln, idx) => {
      ops.push({ k: "t", t: ln, font: "25px " + SANS, color: pack.muted, x: x + 42, y: cardY + 140 + idx * 38 });
    });
    if (hasQr) {
      const qx = x + width - 224,
        qy = cardY + Math.round((cardH - 216) / 2);
      ops.push({ k: "i", im: qrImg, x: qx, y: qy, w: 184, h: 184 });
      ops.push({ k: "t", t: norm === "event_invite" ? "扫码预留席位" : "扫码预约咨询", font: "600 22px " + SANS, color: pack.muted, x: qx + 26, y: qy + 212 });
    }
    return cardH;
  };

  let bgMode = { type: "solid", color: pack.paper };
  let totalH = 1440;

  if (norm === "poster") {
    // 9:16 视觉招生海报（1080×1920 最小高度，深色渐变全出血 + 双框 + 底栏白色转化卡）
    bgMode = { type: "grad", c1: pack.primary, c2: pack.heroEnd || pack.primary };
    const P = 84,
      IW = W - P * 2;
    y = 92;
    ops.push({ k: "t", t: AV.author, font: "600 26px " + SANS, color: pack.heroInk, x: P, y: y + 28 });
    g.font = "600 24px " + SANS;
    const colW = Math.min(360, g.measureText(AV.column).width + 44);
    ops.push({ k: "r", x: W - P - colW, y: y - 4, w: colW, h: 46, c: pack.accent, radius: 23 });
    ops.push({ k: "t", t: AV.column, font: "600 24px " + SANS, color: "#1D1B22", x: W - P - colW + 22, y: y + 28 });
    y += 74;

    if (headImg) {
      ops.push({ k: "i", im: headImg, x: P, y, w: IW, h: 440, cover: true, radius: 20 });
      y += 476;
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

    const estCtaH = (AV.footer.qr !== false && qrImg) || AV.footer.address !== false ? 286 : 0;
    totalH = Math.max(1920, y + estCtaH + 110);
    if (estCtaH) drawBottomCtaCard(P, totalH - estCtaH - 72, IW);
    yxcDrawStrokeBox(ops, 28, 28, W - 56, totalH - 56, 2, "rgba(201,165,92,.55)");
    yxcDrawStrokeBox(ops, 42, 42, W - 84, totalH - 84, 1, "rgba(255,255,255,.22)");
  } else if (norm === "xhs") {
    // 3:4 小红书种草图卡（1080×1440 最小高度）
    const P = 64,
      IW = W - P * 2;
    const heroH = headImg ? 520 : 420;
    ops.push({ k: "grad", x: 0, y: 0, w: W, h: heroH, c1: pack.primary, c2: pack.heroEnd || pack.primary });
    if (headImg) {
      ops.push({ k: "i", im: headImg, x: 0, y: 0, w: W, h: heroH, cover: true });
      ops.push({ k: "r", x: 0, y: 0, w: W, h: heroH, c: "rgba(20,18,26,.48)" });
    }
    y = 68;
    g.font = "700 24px " + SANS;
    const stW = Math.min(420, g.measureText(AV.column).width + 44);
    ops.push({ k: "r", x: P, y, w: stW, h: 46, c: pack.accent, radius: 23 });
    ops.push({ k: "t", t: AV.column, font: "700 24px " + SANS, color: "#1D1B22", x: P + 22, y: y + 32 });
    y = heroH - 180;
    drawRich(yxInlineEsc(doc.title || "选艺术班不踩坑指南"), "700 56px " + SANS, "#FFFFFF", pack.accent, 56, 1.32, P, IW);

    y = heroH + 44;
    const cardStart = y;
    const cardAt = ops.length;
    y += 38;
    drawBlocks(P + 36, IW - 72, pack.ink, pack.muted, pack.primary, pack.paper, pack.border, false);
    y += 20;
    ops.splice(cardAt, 0, { k: "r", x: P, y: cardStart, w: IW, h: y - cardStart, c: pack.surface, radius: 24 });

    y += 32;
    const ctaH = drawBottomCtaCard(P, y, IW);
    totalH = Math.max(1440, y + ctaH + 64);
  } else if (norm === "event_invite") {
    // 典雅双框活动邀请函（1080px 礼仪信笺）
    const P = 88,
      IW = W - P * 2;
    y = 96;
    ops.push({ k: "t", t: "✦   诚 挚 邀 约 · INVITATION   ✦", font: "600 26px " + SANS, color: pack.accent, x: W / 2 - 210, y: y + 26 });
    y += 62;
    if (headImg) {
      ops.push({ k: "i", im: headImg, x: P, y, w: IW, h: 380, cover: true, radius: 16 });
      y += 416;
    }
    drawRich(yxInlineEsc(doc.title || "艺术沙龙诚挚邀约"), "700 54px " + SERIF, pack.ink, pack.primary, 54, 1.38, P, IW);
    y += 10;
    drawRich(yxInlineEsc(AV.author + (AV.column && AV.column !== "诚挚邀约" ? " · " + AV.column : "")), "26px " + SANS, pack.muted, pack.primary, 26, 1.6, P, IW);
    y += 28;

    // 三行结构化活动要素卡
    const metaRows = [
      ["活动时间", AV.eventTime || AV.date],
      ["举办场馆", AV.address || "详见校区通知"],
      ["席位咨询", [AV.contactName, AV.contactPhone].filter(Boolean).join(" · ") || AV.author],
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
    const ctaH = drawBottomCtaCard(P, y, IW);
    totalH = Math.max(1520, y + ctaH + 92);
    yxcDrawStrokeBox(ops, 32, 32, W - 64, totalH - 64, 3, pack.primary);
    yxcDrawStrokeBox(ops, 48, 48, W - 96, totalH - 96, 1.5, pack.accent);
  } else {
    // 公众号专栏长图 & 朋友圈视觉配图卡
    const P = 80,
      IW = W - P * 2;
    if (headImg) {
      const hh = Math.min(640, Math.round((W * headImg.height) / Math.max(1, headImg.width)));
      ops.push({ k: "i", im: headImg, x: 0, y: 0, w: W, h: hh, cover: true });
      y = hh + 54;
    } else {
      ops.push({ k: "grad", x: 0, y: 0, w: W, h: 18, c1: pack.primary, c2: pack.accent });
      y = 76;
    }
    drawRich(yxInlineEsc(AV.column), "italic 26px " + SERIF, pack.primary, pack.primary, 26, 1.6, P, IW);
    y += 8;
    drawRich(yxInlineEsc(doc.title || "未命名标题"), "700 52px " + SERIF, pack.ink, pack.primary, 52, 1.38, P, IW);
    y += 8;
    drawRich(yxInlineEsc(AV.author + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : "")), "24px " + SANS, pack.muted, pack.primary, 24, 1.6, P, IW);
    y += 16;
    ops.push({ k: "r", x: P, y, w: 72, h: 6, c: pack.accent });
    y += 46;

    drawBlocks(P, IW, pack.ink, pack.muted, pack.primary, pack.surface, pack.border, false);
    y += 16;
    const ctaH = drawBottomCtaCard(P, y, IW);
    y += ctaH + 72;
    totalH = norm === "moments" ? Math.max(1080, y) : y;
  }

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
        const saved = o.radius && g.save && g.beginPath && g.arcTo && g.clip;
        if (saved) {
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
        if (o.cover) {
          const r = Math.min(o.im.width / o.w, o.im.height / o.h),
            sw = o.w * r,
            sh = o.h * r;
          g.drawImage(o.im, (o.im.width - sw) / 2, (o.im.height - sh) / 2, sw, sh, o.x, o.y, o.w, o.h);
        } else {
          g.drawImage(o.im, o.x, o.y, o.w, o.h);
        }
        if (saved) g.restore();
      } catch {}
    } else {
      g.font = o.font;
      g.fillStyle = o.color;
      g.fillText(o.t, o.x, o.y);
    }
  }

  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) return notice("图片导出失败，请稍后再试");
  const url = URL.createObjectURL(blob);
  const a = el("a", null, { href: url, download: yxExportName(YXC_EXPORT_NAME[doc.type] || "营销物料", doc.title) + ".png" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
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
  return JSON.stringify({ type: d.type, title: d.title, blocks: d.blocks, applied: d.applied_suggestion_ids || [], article: d.article ?? null, style: d.style ?? null });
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
  yxcHistCommit(st);
  const h = st.hist;
  const from = back ? h.past : h.future,
    to = back ? h.future : h.past;
  if (!from.length) return notice(back ? "没有可以撤销的修改了" : "没有可以重做的修改了");
  to.push(h.cur);
  h.cur = from.pop();
  const s = JSON.parse(h.cur);
  Object.assign(st.doc, { ...(s.type ? { type: s.type } : {}), title: s.title, blocks: s.blocks, applied_suggestion_ids: s.applied });
  if (s.article !== null) st.doc.article = s.article;
  if (s.style !== null) st.doc.style = s.style;
  if (st.sel != null && st.sel >= st.doc.blocks.length) st.sel = null;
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

  // 刊头眉题横幅
  parts.push(
    tag(
      "div",
      "margin:0 0 1.6em;padding:16px 20px;background:" + PAPER + ";border-top:3px solid " + P + ";border-bottom:1px solid " + BORDER,
      tag("p", "margin:0 0 6px;font-size:12px;letter-spacing:1.5px;color:" + A + ";font-weight:600", esc(AV.column)) +
        (st.doc.title ? tag("h1", "margin:0 0 8px;font-size:21px;line-height:1.45;color:" + INK + ";font-weight:700", esc(st.doc.title)) : "") +
        tag("p", "margin:0;font-size:13px;color:" + MUTED, esc(AV.author + " · " + AV.date + (AV.eventTime ? " · " + AV.eventTime : ""))),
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
  const showQr = ft?.qr !== false && !!AV.qrId;
  if (showAddr || showQr) {
    const lines = [tag("p", "margin:0 0 6px;font-size:15px;font-weight:700;color:" + P, esc(AV.author))];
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

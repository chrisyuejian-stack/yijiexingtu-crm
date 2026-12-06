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
const YXC_CREATIVE = ["outline", "section", "versions", "rewrite", "moments-cards"];
const YXC_EN = { article: "公众号专栏", moments: "朋友圈动态", xhs: "小红书笔记", poster: "视觉海报", poster_text: "视觉海报", event_invite: "海报 · 邀请函", group_notice: "历史通知" };
const YXC_ICON = { article: "book", moments: "users", xhs: "edit", poster: "eye", poster_text: "eye", group_notice: "bell", event_invite: "calendar" };
// 广告法常见违禁说法（只做提醒，最终以人工审稿为准）
const YXC_BANNED = ["最好", "最佳", "第一", "顶级", "包过", "保过", "保证", "100%", "百分百", "国家级", "唯一", "首选", "万能", "绝对"];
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
    miniLines: ["✦ 1:1 大尺寸单图精修主画布", "✦ 6 套单图版式 + 4 套宫格组合", "✦ AI 按宫格槽位填词 + 逐张导出"],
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
    miniLines: ["✦ P1 封面 + P2/P3 干货分页", "✦ 最多 9 页自由增删不重叠", "✦ 独立种草配文与热门话题"],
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
    miniLines: ["✦ 招生主视觉 / 礼仪邀请函双版式", "✦ 亮点卡片与时间场馆流程单", "✦ 底部专属二维码与地址转化"],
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

function yxcOpenNewPicker(onClose) {
  const view = UI.drawer({ title: "新建营销物料 · 选择四大渠道与视觉模板" });
  let selType = "article";
  let selPack = YXC_DEFAULT_PACK[selType];
  let manualPack = false;
  let useStarter = true;
  let activePacks = YXC_STYLE_PRESETS;

  const launch = async (type, packId) => {
    const tpl = useStarter ? YXC_STARTERS.find((x) => x.type === type) : null;
    await view.close?.();
    await yxContentEditor(null, onClose, {
      type,
      packId,
      ...(tpl ? { title: tpl.docTitle, blocks: yxClone(tpl.blocks), article: { ...yxClone(tpl.article), theme: packId } } : { article: { theme: packId, footer: { qr: true, address: true, logo: true } } }),
    });
  };

  const wrap = el("div", null, { class: "yxc-picker-wrap" });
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
      if (!manualPack) selPack = activePacks.some((p) => p.id === meta.packId) ? meta.packId : activePacks[0].id;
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
  skelBox.checked = useStarter;
  skelBox.addEventListener("change", () => (useStarter = skelBox.checked));
  skelLabel.append(skelBox, el("span", "同时带入该渠道示例章节与文案"));
  const enterBtn = button("进入编辑器", () => launch(selType, selPack), "primary");
  foot.append(skelLabel, el("span", null, { class: "v-spacer" }), enterBtn);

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

  // 2. 常驻 4 大核心视觉渠道模板画廊（可折叠）
  if (enabled("content", "write")) {
    const tplSec = el("section", null, { class: "yx-tpl-section" + (st.tplCollapsed ? " is-collapsed" : "") });
    const tplHead = el("div", null, { class: "yx-tpl-head" });
    const tplGrid = el("div", null, { class: "yx-tpl-grid is-four" });
    tplGrid.hidden = !!st.tplCollapsed;
    const renderTplHead = () => {
      const toggleBtn = button(st.tplCollapsed ? "展开 4 套模板" : "收起模板", () => {
        st.tplCollapsed = !st.tplCollapsed;
        tplSec.classList.toggle("is-collapsed", st.tplCollapsed);
        tplGrid.hidden = st.tplCollapsed;
        renderTplHead();
      });
      toggleBtn.classList.add("yx-tpl-toggle");
      toggleBtn.setAttribute("aria-expanded", String(!st.tplCollapsed));
      tplHead.replaceChildren(
        el("h2", "从四大核心视觉渠道模板开始"),
        el("span", "无需预先配置学科包，点选卡片即生成带视觉主题的完整初稿并进入专属场景画布", { class: "v-muted" }),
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
    mCardIdx: 0,
    tab: "article",
    aiTab: "draft",
    aiCollapsed: false,
    unsupported: [],
    flags: [],
    tone: "balanced",
    refs: "",
    len: 1200,
    savedAt: null,
    extraBrand: null,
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
      const initType = preset?.type === "event_invite" ? "event_invite" : yxcNormType(preset?.type || "article");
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
          footer: { qr: true, address: true, logo: true, ...(preset?.article?.footer || {}) },
        },
      };
      if (preset?.blocks?.length || preset?.title) st.dirty = true;
    }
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

async function yxcRun(st, action, extra, label, rerender, fresh) {
  if (!st.doc.id || st.dirty) await yxcSave(st);
  const body = { content_id: st.doc.id, ...extra, ...(st.aiDeep ? { tier: "deep" } : {}) };
  if (typeof body.instruction === "string") body.instruction = yxcSliceCp(body.instruction.replace(/[<>]/g, ""), 10000);
  if (YXC_CREATIVE.includes(action)) {
    body.tone = st.tone || "balanced";
    if (st.refs.trim()) body.references = yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000);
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

function yxcMomentsCardsText(doc) {
  const cards = doc?.article?.moments_cards;
  if (!Array.isArray(cards) || !cards.length) return "";
  return cards
    .map((c) => [c?.kicker, c?.title, c?.body, c?.badge, ...(Array.isArray(c?.items) ? c.items : [])].filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n");
}

function yxcBanned(doc) {
  const text = doc.title + "\n" + yxcText(doc.blocks) + "\n" + yxcMomentsCardsText(doc);
  return YXC_BANNED.filter((w) => text.includes(w));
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
    const mCells = yxcMomentsEnsureCards(st).length || 1;
    return [
      button("下载宫格配图（" + mCells + "张）", () => yxcExportMomentsGrid(st).catch((e) => notice(e.message || "配图导出失败"))),
      button("复制发圈文案", onCopy, "primary"),
    ];
  }
  return [button("导出专栏长图", onExp), button("复制到公众号", onCopy, "primary")];
}

function yxcNormalizeForChannel(doc, st) {
  if (!doc) return;
  const norm = yxcNormType(doc.type);
  if (norm === "moments") {
    yxcMomentsNormalize(doc);
    if (st) yxcMomentsEnsureCards(st);
  } else if (norm === "xhs") {
    yxcXhsSync(doc, yxcXhsParse(doc));
  }
}

function yxcRender(shell, st, close, rerender) {
  const V = globalThis.ChannelV2,
    doc = st.doc,
    ro = !enabled("content", "write");
  const prevLeftScroll = shell.querySelector(".yxv-left")?.scrollTop ?? 0;
  const prevMidScroll = shell.querySelector(".yxv-mid")?.scrollTop ?? 0;
  const prevAiScroll = shell.querySelector(".yxv-ai-body")?.scrollTop ?? 0;

  const wasCleanHist = st.hist && yxcSnap(st) === st.hist.cur;
  if (!ro) {
    const nType = yxcNormType(doc.type);
    if (nType === "moments") {
      yxcMomentsNormalize(doc);
      yxcMomentsEnsureCards(st);
    } else if (nType === "xhs") {
      const xm = yxcXhsParse(doc);
      if (!xm.isCanonical) yxcXhsSync(doc, xm);
    }
  }
  if (!st.hist) yxcHistInit(st);
  else if (wasCleanHist) st.hist.cur = yxcSnap(st);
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
    for (const h of shell.querySelectorAll(".yxv-art-title")) {
      if (document.activeElement !== h) h.replaceChildren(title.value || "未命名标题");
    }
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
  const logo = el("span", yxcSliceCp(brand?.display_name || "艺", 1), { class: "yxv-rail-logo" });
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

  // 1. 物料类型切换（四大核心视觉渠道 + 海报双版式）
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
      yxcNormalizeForChannel(doc, st);
      st.sel = null;
      st.results = [];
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

  // 2. 四套视觉风格模板
  yxcStyles(yxcSection(left, "视觉风格模板", el("small", "实时换肤", { class: "v-muted" })), st, ro, mark, rerender);

  // 3. 当前选中内容块控制 / 朋友圈单图文案与排版双联表单
  const s1 = el("section", null, { class: "yxv-sec" });
  const h1 = el("div", null, { class: "yxv-sec-h" });
  if (normT === "moments") {
    const mCards = yxcMomentsEnsureCards(st);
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
          const curCards = yxcMomentsEnsureCards(st);
          const curActive = curCards[st.mCardIdx || 0];
          if (curActive && (curActive.tpl === "photo_caption" || curActive.tpl === "cover") && !curActive.image_id) {
            curActive.image_id = imgId;
          } else {
            const emptyIdx = curCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
            if (emptyIdx >= 0) {
              curCards[emptyIdx].image_id = imgId;
              st.mCardIdx = emptyIdx;
            } else if (curCards.length < 9) {
              const nextCard = yxcMomentsDefaultCard("photo_caption", doc, A);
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
  if (nextType === "event_invite" && !doc.blocks.length) {
    doc.blocks = [
      { type: "quote", text: "春风有信，乐音成诗。诚挚邀请您与家人莅临现场，共同见证孩子们的舞台蜕变与美好时光。" },
      {
        type: "table",
        rows: [
          ["时段", "环节安排"],
          ["14:30", "嘉宾签到与纪念留影"],
          ["14:45", "学员展演与主题分享"],
          ["16:00", "导师交流与课程咨询"],
        ],
      },
      { type: "paragraph", text: "烦请长按下方二维码联系顾问老师确认出席人数，以便为您预留专属观演席位。" },
    ];
  } else if (nextType === "poster" && !doc.blocks.length) {
    doc.blocks = [
      { type: "quote", text: "在专业陪伴中唤醒热爱，让每一次登台都闪耀从容光芒" },
      { type: "list", ordered: false, items: ["一对一艺术潜能测评与规划面谈", "全职导师亲授精品体验课", "定制阶段成长路径与练习指导建议"] },
    ];
  }
  yxcNormalizeForChannel(doc, st);
  st.sel = null;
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
      ? "⚠ 超 6 行微信会折叠为“全文”（" + lines + " 行 · " + chars + " 字）"
      : "✓ 展开不折叠（" + lines + " 行 · " + chars + " 字）",
  };
}

function yxcMomentsNormalize(doc) {
  if (!doc || yxcNormType(doc.type) !== "moments") return { copyIdx: 0, gridIdxs: [] };
  doc.blocks ||= [];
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

  yxcMomentsNormalize(doc);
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
  const AV = yxcArticleView(st);
  const def = yxcMomentsDefaultCard(nextTpl, st.doc, AV);
  if (nextTpl === "checklist" && (!cur.items || !cur.items.length)) {
    const splitBody = String(cur.body || "")
      .split(/[\n；;。！？!?]+/)
      .map((s) => yxcPlainClamp(s.trim(), 80))
      .filter((s) => s.length >= 2)
      .slice(0, 4);
    cur.items = splitBody.length >= 2 ? splitBody : def.items;
  } else if (cur.tpl === "checklist" && nextTpl !== "checklist" && !String(cur.body || "").trim() && cur.items?.length) {
    cur.body = yxcPlainClamp(cur.items.join("；"), 300);
  }
  cur.tpl = nextTpl;
  if (!String(cur.kicker || "").trim()) cur.kicker = def.kicker;
  if (!String(cur.title || "").trim()) cur.title = def.title;
  if (nextTpl !== "checklist" && !String(cur.body || "").trim()) cur.body = def.body;
  if (!String(cur.badge || "").trim() || (nextTpl === "metric" && cur.badge.length > 10)) cur.badge = def.badge;
  yxcMomentsSync(st);
}

function yxcMomentsApplySuite(st, suite) {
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
    const baseCard = matched ? yxClone(matched) : yxcMomentsDefaultCard(tpl, st.doc, AV);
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

async function yxcMomentsAiFill(st, opts = {}) {
  const doc = st.doc;
  const cards = yxcMomentsEnsureCards(st);
  if (!doc.id || st.dirty) await yxcSave(st);
  const extraInstr = String(opts.instruction || "").trim();
  const baseBrief = String(doc.brief || "").trim();
  const mergedInstr = [baseBrief, extraInstr].filter(Boolean).join("；").replace(/[<>]/g, "");
  const reqBody = {
    content_id: doc.id,
    tier: st.aiDeep ? "deep" : "fast",
    tone: st.tone || "balanced",
    instruction: yxcSliceCp(mergedInstr, 2000),
    references: st.refs?.trim() ? yxcSliceCp(st.refs.replace(/[<>]/g, "").trim(), 8000) : "",
    sources: doc.sources,
    slots: cards.map((c) => ({ tpl: c.tpl })),
  };

  let res;
  let usedFallback = false;
  try {
    res = await yxAi("content/moments-cards", reqBody, opts.fresh !== false);
  } catch (err) {
    if (err?.status !== 404) throw err;
    usedFallback = true;
    const slotDesc = cards
      .map((c, idx) => "第" + (idx + 1) + "张[" + (YXC_MOMENTS_TPLS.find((t) => t.id === c.tpl)?.label || c.tpl) + "]")
      .join("、");
    const fbInstruction = yxcSliceCp(
      (mergedInstr ? mergedInstr + "。" : "") +
        "请生成第1段不超过100字的朋友圈不折叠短配文，随后依次生成 " +
        cards.length +
        " 个分条块对应九宫格槽位（" +
        slotDesc +
        "），每格格式用“眉题｜主标题｜说明”。",
      1800,
    );
    res = await yxAi(
      "content/rewrite",
      {
        content_id: doc.id,
        block_index: 0,
        mode: "custom",
        text: yxcMomentsGetCaption(doc) || doc.title || "朋友圈招生活动动态",
        instruction: fbInstruction,
        tone: st.tone || "balanced",
        ...(st.aiDeep ? { tier: "deep" } : {}),
        ...(st.refs?.trim() ? { references: yxcSliceCp(st.refs.trim(), 8000) } : {}),
      },
      true,
    );
  }

  const sg = res?.suggestions?.[0];
  if (!sg) {
    notice("这次没有生成可用的宫格文案，请补充一句话重点后再试");
    return;
  }

  yxcHistCommit(st);
  let nextCap = yxcMomentsGetCaption(doc);
  if (!usedFallback && sg.payload) {
    const p = sg.payload;
    if (typeof p.caption === "string" && p.caption.trim()) {
      nextCap = yxcPlainClamp(p.caption.trim(), 20000);
    }
    const outCards = Array.isArray(p.cards) ? p.cards : [];
    cards.forEach((c, idx) => {
      const ac = outCards[idx];
      if (!ac) return;
      if (typeof ac.kicker === "string" && ac.kicker.trim()) c.kicker = yxcPlainClamp(ac.kicker.trim(), 30);
      if (typeof ac.title === "string" && ac.title.trim()) c.title = yxcPlainClamp(ac.title.trim(), 80);
      if (typeof ac.body === "string" && ac.body.trim()) c.body = yxcPlainClamp(ac.body.trim(), 300);
      if (typeof ac.badge === "string" && ac.badge.trim()) c.badge = yxcPlainClamp(ac.badge.trim(), 30);
      if (Array.isArray(ac.items) && ac.items.length) {
        c.items = ac.items
          .slice(0, 4)
          .map((x) => yxcPlainClamp(String(x ?? "").trim(), 80))
          .filter(Boolean);
      }
    });
  } else if (usedFallback && Array.isArray(sg.payload?.blocks)) {
    const blks = sg.payload.blocks;
    const firstPara = blks.find((b) => b.type === "paragraph" || b.type === "quote");
    if (firstPara?.text) nextCap = yxcPlainClamp(yxInlinePlain(firstPara.text).trim(), 20000);
    const restLines = [];
    for (const b of blks) {
      if (b === firstPara) continue;
      if (b.type === "list") {
        for (const it of b.items || []) restLines.push(yxInlinePlain(it).trim());
      } else if (b.text) {
        restLines.push(yxInlinePlain(b.text).trim());
      }
    }
    cards.forEach((c, idx) => {
      const ln = restLines[idx];
      if (!ln) return;
      const segs = ln.split(/[｜|]/).map((s) => s.trim()).filter(Boolean);
      if (c.tpl === "checklist") {
        c.items = segs.length >= 2 ? segs.slice(0, 4).map((x) => yxcPlainClamp(x, 80)) : [yxcPlainClamp(ln, 80)];
      } else if (segs.length >= 3) {
        c.kicker = yxcPlainClamp(segs[0], 30);
        c.title = yxcPlainClamp(segs[1], 80);
        c.body = yxcPlainClamp(segs.slice(2).join(" "), 300);
      } else if (segs.length === 2) {
        c.title = yxcPlainClamp(segs[0], 80);
        c.body = yxcPlainClamp(segs[1], 300);
      } else {
        c.title = yxcPlainClamp(ln, 80);
      }
    });
  }

  for (const b of sg.basis || []) if (b.type === "unsupported" && b.text && !st.unsupported.includes(b.text)) st.unsupported.push(b.text);
  for (const f of sg.flags || []) if (f.kind !== "ad_law" && f.kind !== "placeholder" && !st.flags.some((x) => x.kind === f.kind && x.quote === f.quote)) st.flags.push(f);
  if (sg.id) doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sg.id])];
  st.results = [{ key: "moments-cards", action: "moments-cards", extra: {}, label: "按宫格模板填词", res }, ...st.results.filter((r) => r.key !== "moments-cards")];
  yxcMomentsSync(st, nextCap);
  opts.mark?.();
  yxcHistCommit(st);
  opts.rerender?.();
  notice("已按当前 " + cards.length + " 张九宫格模板生成并填入文案", "success");
}

function yxcXhsParse(doc) {
  const blocks = doc?.blocks || [];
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
    const slides = segs.slice(1, 9).map((seg, idx) => {
      const h = seg.find((b) => b.type === "heading");
      const im = seg.find((b) => b.type === "image" && b.image_id);
      const lst = seg.find((b) => b.type === "list");
      const para = seg.find((b) => b.type === "paragraph");
      const items = lst ? (lst.items || []).map((x) => String(x ?? "")) : para ? [String(para.text ?? "")] : ["点击补充本页要点"];
      return {
        title: h ? yxInlinePlain(h.text || "") : "0" + (idx + 1) + " 核心干货",
        imageId: im ? im.image_id : null,
        items: items.length ? items : ["点击补充本页要点"],
        text: "",
      };
    });
    return { isCanonical: true, coverHook, slides, caption };
  }

  // 兼容旧版 / AI 生成 / 跨渠道切换文档：自动拆分为不拥挤的多张 3:4 内页卡 + 独立种草配文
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
  const pts = rawPoints.length ? rawPoints : ["点击直接修改第一条干货要点", "点击直接修改第二条干货要点"];
  const perSlide = pts.length === 4 ? 2 : 3;
  for (let i = 0; i < pts.length && slides.length < 8; i += perSlide) {
    const chunk = pts.slice(i, i + perSlide);
    const sIdx = slides.length + 1;
    slides.push({
      title: pts.length > perSlide ? "0" + sIdx + " 核心干货拆解" : "核心亮点速览",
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
      items: ["真实课堂记录：每一次专注投入都值得被看见"],
      text: "",
    });
  }

  const defaultTags = tagTokens.length ? tagTokens.join(" ") : "#艺术启蒙 #少儿美育 #体验课预约";
  const bodyCaption = paraLines.length
    ? paraLines.join("\n\n")
    : (coverHook ? coverHook + "\n\n" : "") + "把家长们最关心的重点整理在上方图卡里啦，建议先收藏对照看看 ✨\n想预约本周一对一潜能测评或试听课，欢迎评论区留言或私信咨询～";
  const caption = (bodyCaption + "\n\n" + defaultTags).trim();

  return { isCanonical: false, coverHook, slides, caption };
}

function yxcXhsSync(doc, model) {
  const out = [];
  const hook = String(model.coverHook ?? "").replace(/[<>]/g, "").trim();
  if (hook) out.push({ type: "quote", text: yxcSliceCp(hook, 120) });
  for (const s of (model.slides || []).slice(0, 8)) {
    out.push({ type: "divider" });
    const title = String(s.title ?? "").replace(/[<>]/g, "").trim() || "核心干货";
    out.push({ type: "heading", level: 2, text: yxcSliceCp(title, 80) });
    if (s.imageId) out.push({ type: "image", image_id: s.imageId, caption: "" });
    const items = Array.isArray(s.items) && s.items.length ? s.items.map((x) => yxcSliceCp(String(x ?? "").replace(/[<>]/g, ""), 3000)) : [yxcSliceCp(String(s.text ?? "点击补充本页要点").replace(/[<>]/g, ""), 3000)];
    out.push({ type: "list", ordered: true, items });
  }
  out.push({ type: "divider" });
  out.push({ type: "heading", level: 3, text: "小红书配文" });
  out.push({ type: "paragraph", text: yxcSliceCp(String(model.caption ?? "").replace(/[<>]/g, ""), 2000) });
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
  const idx = Math.max(0, Math.min(cards.length - 1, st.mCardIdx || 0));
  st.mCardIdx = idx;
  const card = cards[idx];
  const curSuiteSig = cards.map((c) => c.tpl).join(",");

  const insertMomentsCard = (tpl, imgId = null) => {
    if (cards.length >= 9) return;
    yxcHistCommit(st);
    const nc = yxcMomentsDefaultCard(tpl, doc, AV);
    if (imgId) nc.image_id = imgId;
    const qrAt = tpl !== "qr_end" ? cards.findIndex((c) => c.tpl === "qr_end") : -1;
    const at = qrAt >= 0 ? qrAt : cards.length;
    cards.splice(at, 0, nc);
    st.mCardIdx = at;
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
    const isOn = curSuiteSig === su.slots.join(",");
    const sb = el("button", su.label, {
      type: "button",
      class: "yxc-msuite-btn" + (isOn ? " is-on" : ""),
      "aria-pressed": String(isOn),
      title: su.fullLabel,
    });
    sb.disabled = ro;
    sb.addEventListener("click", () => {
      yxcHistCommit(st);
      yxcMomentsApplySuite(st, su);
      mark();
      yxcHistCommit(st);
      rerender();
      notice("已套用「" + su.fullLabel + "」，保留已上传配图", "success");
    });
    suitePills.append(sb);
  }
  const suiteActs = el("div", null, { class: "yxc-mstudio-suite-acts" });
  if (!ro && enabled("ai", "use")) {
    const aiFillBtn = yxAiButton("✨ AI 按当前宫格模板填词", () => yxcMomentsAiFill(st, { mark, rerender, fresh: true }), "primary");
    aiFillBtn.classList.add("yxc-mstudio-ai-btn");
    suiteActs.append(aiFillBtn);
  }
  const expAllBtn = button("下载整套九宫格 (" + cards.length + "张)", () => yxcExportMomentsGrid(st).catch((e) => notice(e.message || "配图导出失败")));
  expAllBtn.classList.add("yxc-mstudio-dlall");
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
  });
  copyCard.append(copyHead, copyTa);
  shellEl.append(copyCard);

  // 缩略图实时摘要刷新钩子（主舞台打字时无抖动同步当前激活缩略图与左栏表单）
  let activeThumbUpdater = null;
  const onFieldChanged = () => {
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
    if (!Array.isArray(card.items) || !card.items.length) {
      card.items = ["一对一潜能测评与学情规划", "全职导师小班精细化指导", "阶段沙龙展演见证蜕变"];
    }
    const top = el("div", null, { class: "yxc-mcard-top" });
    const lockup = yxcBrandLockupDom(AV, "card");
    if (lockup) top.append(lockup);
    top.append(yxcPlainEditable("span", card.kicker, "核心亮点速览", (v) => ((card.kicker = v), onFieldChanged()), ro, "yxc-mcard-kicker is-soft", 30));
    const headTitle = yxcPlainEditable("h2", card.title, "点击输入清单标题", (v) => ((card.title = v), onFieldChanged()), ro, "yxc-mcard-title", 80);
    const listEl = el("div", null, { class: "yxc-mcard-list" });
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
      if (!ro && card.items.length > 1) {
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
        card.items.push("新增核心亮点：点击直接修改");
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
      yxcPlainEditable("div", card.badge || "98%", "98%", (v) => ((card.badge = v), onFieldChanged()), ro, "yxc-mcard-metric-big yx-num", 30),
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
      if (cards.length <= 1) return;
      yxcHistCommit(st);
      cards.splice(idx, 1);
      st.mCardIdx = Math.max(0, Math.min(cards.length - 1, idx));
      yxcMomentsSync(st);
      mark();
      yxcHistCommit(st);
      rerender();
    });
    delBtn.disabled = cards.length <= 1;
    delBtn.classList.add("yxv-danger");

    actRow.append(moveBtn("← 前移", -1, idx === 0), moveBtn("后移 →", 1, idx >= cards.length - 1), dupBtn, delBtn);
  }
  actRow.append(el("span", null, { class: "v-spacer" }));
  actRow.append(button("下载此张单图 (1080×1080)", () => yxcExportMomentsSingle(st, idx).catch((e) => notice(e.message || "导出失败"))));
  cardOps.append(actRow);
  stageWrap.append(cardOps);
  shellEl.append(stageWrap);

  // 4. Bottom — 九宫格总览缩略图导航条（点选切入主编辑器 + HTML5 拖拽调序）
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
        const nextTpl = !cards.some((c) => c.tpl === "checklist") ? "checklist" : !cards.some((c) => c.tpl === "metric") ? "metric" : "quote";
        insertMomentsCard(nextTpl);
      },
      "primary",
    );
    bAddAny.disabled = cards.length >= 9;
    addBtns.append(bAddPic, bAddCard, bAddAny);
    stripHead.append(addBtns);
  }
  stripWrap.append(stripHead);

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
        tBody.append(el("strong", yxcSliceCp(c.badge || "98%", 10), { class: "yxc-mthumb-metric yx-num" }), el("small", yxcSliceCp(c.title || "喜报数据", 16), { class: "yxc-mthumb-sub" }));
      } else if (c.tpl === "checklist") {
        tBody.append(
          el("strong", yxcSliceCp(c.title || "要点清单", 14), { class: "yxc-mthumb-title" }),
          el("small", yxcSliceCp((c.items || [])[0] || "01 核心亮点", 18), { class: "yxc-mthumb-sub" }),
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
          const curCards = yxcMomentsEnsureCards(st);
          const emptyIdx = curCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
          if (emptyIdx >= 0 && curCards.length >= 9) {
            curCards[emptyIdx].image_id = imgId;
            st.mCardIdx = emptyIdx;
          } else if (curCards.length < 9) {
            const nc = yxcMomentsDefaultCard("photo_caption", doc, AV);
            nc.image_id = imgId;
            const qrAt = curCards.findIndex((c) => c.tpl === "qr_end");
            const at = qrAt >= 0 ? qrAt : curCards.length;
            curCards.splice(at, 0, nc);
            st.mCardIdx = at;
          }
          yxcMomentsSync(st);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      const bCard = el("button", "＋ 亮点字卡", { type: "button" });
      bCard.disabled = mCards.length >= 9;
      bCard.addEventListener("click", () => {
        const curCards = yxcMomentsEnsureCards(st);
        if (curCards.length >= 9) return;
        yxcHistCommit(st);
        const rot = ["checklist", "quote", "metric", "cover"];
        const nc = yxcMomentsDefaultCard(rot[curCards.length % rot.length], doc, AV);
        const qrAt = curCards.findIndex((c) => c.tpl === "qr_end");
        const at = qrAt >= 0 ? qrAt : curCards.length;
        curCards.splice(at, 0, nc);
        st.mCardIdx = at;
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
        xm.slides.push({ title: "0" + (xm.slides.length + 1) + " 核心要点拆解", imageId: null, items: ["点击输入第一条干货细节", "点击输入第二条干货细节"], text: "" });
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
          xm.slides.push({ title: "课堂实景与作品瞬间", imageId: imgId, items: ["真实课堂记录：保护每一次专注表达"], text: "" });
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

  const makeHeroImg = (maxH = "260px") => {
    if (!AV.headerId) return null;
    const f = el("figure", null, { class: "yxc-hero-img" + (ro ? "" : " is-clickable") });
    f.style.setProperty("position", "relative");
    f.style.setProperty("overflow", "hidden");
    f.style.setProperty("max-width", "100%");
    f.style.setProperty("max-height", maxH);
    const im = el("img", null, { src: yxcMedia(AV.headerId), alt: "封面主视觉图" });
    im.style.setProperty("width", "100%");
    im.style.setProperty("height", "100%");
    im.style.setProperty("max-height", maxH);
    im.style.setProperty("object-fit", "cover");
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
    const deckWrap = el("div", null, { class: "yxc-xhs-deck-wrap" });

    const deckBar = el("div", null, { class: "yxc-xhs-toolbar" });
    deckBar.append(el("span", "共 " + totalCards + " / 9 张 3:4 图卡", { class: "yx-badge is-rose yx-num" }));
    if (!ro) {
      const addDryBtn = button("＋ 新增干货页", () => {
        yxcHistCommit(st);
        model.slides.push({
          title: "0" + (model.slides.length + 1) + " 核心要点拆解",
          imageId: null,
          items: ["点击直接修改第一条干货要点", "点击直接修改第二条干货要点"],
          text: "",
        });
        yxcXhsSync(doc, model);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      addDryBtn.disabled = totalCards >= 9;

      const addPhotoBtn = button("＋ 新增实景图文页", () =>
        yxcPickImage(st, (imgId) => {
          yxcHistCommit(st);
          model.slides.push({
            title: "课堂实景与作品记录",
            imageId: imgId,
            items: ["真实课堂瞬间：在陪伴与鼓励中建立舞台自信"],
            text: "",
          });
          yxcXhsSync(doc, model);
          mark();
          yxcHistCommit(st);
          rerender();
        }),
      );
      addPhotoBtn.disabled = totalCards >= 9;

      const addCtaBtn = button("＋ 新增预约尾页", () => {
        yxcHistCommit(st);
        model.slides.push({
          title: "体验预约与校区指南",
          imageId: null,
          items: [
            AV.eventTime ? "开放时段：" + AV.eventTime : "本周开放一对一艺术潜能测评与试听体验",
            AV.address ? "校区地址：" + AV.address : "评论区留「年龄+意向方向」或私信顾问预留名额",
          ],
          text: "",
        });
        yxcXhsSync(doc, model);
        mark();
        yxcHistCommit(st);
        rerender();
      });
      addCtaBtn.disabled = totalCards >= 9;

      const smartBtn = button("✦ 从配文智能拆页", () => {
        const nextSlides = yxcXhsSlidesFromCaption(model.caption);
        if (!nextSlides?.length) return notice("请先在下方配文区输入几行正文内容，再点智能拆页");
        yxcHistCommit(st);
        model.slides = nextSlides;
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
    const mkCardOp = (txt, title, fn, disabled, cls) => {
      const b = el("button", txt, { type: "button", title, "aria-label": title, class: cls || "" });
      b.disabled = !!disabled;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fn();
      });
      return b;
    };

    // P1：3:4 封面卡（零冗余要点堆叠，严格限高防大图碰撞）
    const cover = el("div", null, { class: "yxc-xhs-card is-cover" });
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
      const cMedia = el("div", null, { class: "yxc-xhs-cover-media" + (ro ? "" : " is-clickable") });
      cMedia.style.setProperty("width", "100%");
      cMedia.style.setProperty("height", "124px");
      cMedia.style.setProperty("max-height", "36%");
      cMedia.style.setProperty("overflow", "hidden");
      cMedia.style.setProperty("border-radius", "10px");
      cMedia.style.setProperty("flex-shrink", "0");
      const cIm = el("img", null, { src: yxcMedia(AV.headerId), alt: "小红书封面主图" });
      cIm.style.setProperty("width", "100%");
      cIm.style.setProperty("height", "100%");
      cIm.style.setProperty("object-fit", "cover");
      cIm.style.setProperty("display", "block");
      cMedia.append(cIm);
      if (!ro) cMedia.addEventListener("click", pickHeader);
      coverMain.append(cMedia);
    }

    coverMain.append(yxcEditableTitle(st, ro, mark, "选艺术班不踩坑！看这 4 点", "yxc-xhs-title"));
    const hookEl = yxcPlainEditable(
      "p",
      model.coverHook,
      ro ? "" : "＋ 点击补充一句封面副标题钩子（可选）",
      (v) => {
        model.coverHook = v;
        yxcXhsSync(doc, model);
        mark();
      },
      ro,
      "yxc-xhs-hook",
      60,
      true,
    );
    if (!ro || model.coverHook) coverMain.append(hookEl);
    cover.append(coverMain);

    const brandBar = el("div", null, { class: "yxc-xhs-brandbar" });
    brandBar.append(el("span", AV.author), el("span", AV.eventTime || AV.date, { class: "yx-num" }));
    cover.append(brandBar);
    deck.append(cover);

    // P2 .. PN：3:4 干货与实景内页卡
    model.slides.forEach((slide, si) => {
      const pageNum = si + 2;
      const isLastSlide = si === model.slides.length - 1;
      const card = el("div", null, { class: "yxc-xhs-card is-slide" });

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

      const sTitle = yxcPlainEditable(
        "h2",
        slide.title,
        "输入本页小标题",
        (v) => {
          slide.title = v;
          yxcXhsSync(doc, model);
          mark();
        },
        ro,
        "yxc-xhs-slide-title",
        36,
      );
      innerMain.append(sTitle);

      if (slide.imageId) {
        const sMedia = el("figure", null, { class: "yxc-xhs-slide-media" + (ro ? "" : " is-clickable") });
        sMedia.style.setProperty("position", "relative");
        sMedia.style.setProperty("width", "100%");
        sMedia.style.setProperty("aspect-ratio", "16 / 10");
        sMedia.style.setProperty("max-height", "112px");
        sMedia.style.setProperty("overflow", "hidden");
        sMedia.style.setProperty("border-radius", "10px");
        sMedia.style.setProperty("flex-shrink", "0");
        const sIm = el("img", null, { src: yxcMedia(slide.imageId), alt: slide.title || "内页配图", loading: "lazy" });
        sIm.style.setProperty("width", "100%");
        sIm.style.setProperty("height", "100%");
        sIm.style.setProperty("object-fit", "cover");
        sIm.style.setProperty("display", "block");
        sMedia.append(sIm);
        if (!ro) {
          sMedia.append(el("figcaption", "点击换图"));
          sMedia.addEventListener("click", () =>
            yxcPickImage(st, (imgId) => {
              yxcHistCommit(st);
              slide.imageId = imgId;
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          );
        }
        innerMain.append(sMedia);
      }

      const slideBody = el("div", null, { class: "yxc-xhs-slide-body" });
      slide.items = Array.isArray(slide.items) && slide.items.length ? slide.items : ["点击补充本页干货要点"];
      slide.items.forEach((pt, pi) => {
        const itemRow = el("div", null, { class: "yxc-xhs-point-row" });
        itemRow.append(el("b", String(pi + 1).padStart(2, "0"), { class: "yx-num" }));
        const ptSpan = yxcPlainEditable(
          "span",
          yxInlinePlain(pt),
          "点击输入要点内容",
          (v) => {
            slide.items[pi] = v;
            yxcXhsSync(doc, model);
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

      if (!ro) {
        const ptActions = el("div", null, { class: "yxv-btnrow yxc-xhs-pt-actions" });
        if (slide.items.length < 5) {
          ptActions.append(
            mkCardOp("＋ 加一条要点", "在本页增加一条要点", () => {
              yxcHistCommit(st);
              slide.items.push("新要点：点击直接修改");
              yxcXhsSync(doc, model);
              mark();
              yxcHistCommit(st);
              rerender();
            }),
          );
        }
        const dense = slide.items.length >= 4 || slide.items.join("").length > 130;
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
    const hero = makeHeroImg("220px");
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
    const hero = makeHeroImg("220px");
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
    selText = selB && normType !== "moments" && ["paragraph", "heading", "quote", "list", "table"].includes(selB.type);
  const ask = el("input", null, {
    type: "text",
    placeholder: "对当前结果不满意？输入修改要求后按回车微调",
    "aria-label": "按要求微调",
    maxlength: "300",
  });
  const sendBtn = yxAiButton("按要求微调", async () => {
    const v = ask.value.trim();
    if (!v) return;
    try {
      if (selText) {
        st.aiTab = "rewrite";
        await yxcRun(st, "rewrite", { block_index: st.sel, mode: "custom", text: yxcText([selB], true), instruction: v }, "按要求改 · 第 " + (st.sel + 1) + " 段", rerender, true);
        return;
      }
      if (normType === "moments" && (!st.results[0] || st.results[0].action === "moments-cards")) {
        await yxcMomentsAiFill(st, { instruction: v, mark, rerender, fresh: true });
        return;
      }
      const last = st.results[0] && !["fact-check", "images"].includes(st.results[0].action) ? st.results[0] : { action: normType === "article" ? "outline" : "versions", extra: {}, label: normType === "article" ? "大纲" : "3 个版本" };
      await yxcRun(st, last.action, { ...last.extra, instruction: v }, last.label + " · 按要求调整", rerender, true);
    } finally {
      setTimeout(() => {
        if (sendBtn.isConnected) sendBtn.disabled = !ask.value.trim();
      }, 0);
    }
  });
  sendBtn.classList.add("yxc-ai-tweak-btn");
  sendBtn.disabled = !ask.value.trim();
  ask.addEventListener("input", () => {
    sendBtn.disabled = !ask.value.trim();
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
  return [...new Set((doc.title + "\n" + yxcText(doc.blocks) + "\n" + yxcMomentsCardsText(doc)).match(/【待填[：:][^】\n]{1,200}】/gu) || [])];
}

function yxcLiveFlags(st) {
  const text = st.doc.title + "\n" + yxcText(st.doc.blocks) + "\n" + yxcMomentsCardsText(st.doc);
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
      yxcNormalizeForChannel(doc, st);
      st.sel = null;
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
          if (starter.article?.moments_cards) yxcArt(st).moments_cards = starter.article.moments_cards;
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
  const ctaBox = el("div", null, { class: "yxc-ai-cta-box" });
  if (normType === "moments") {
    const fillBtn = yxAiButton("✨ AI 按当前九宫格模板填词", () => yxcMomentsAiFill(st, { mark, rerender, fresh: true }), "primary");
    fillBtn.classList.add("yxc-ai-primary-cta");
    const verBtn = yxAiButton("一键起草三版文案", () => yxcRun(st, "versions", lenNote(), "3 个版本", rerender, true));
    verBtn.classList.add("yxc-ai-secondary-cta");
    ctaBox.append(fillBtn, verBtn);
    body.append(ctaBox);
  } else if (normType === "article") {
    const fullBtn = yxAiButton(
      "✨ AI 一键起草全篇",
      async () => {
        await yxcRun(st, "outline", lenNote(), "大纲", rerender, true);
        for (const s of st.outline || []) {
          if (!yxcSectionDone(doc, s.title)) {
            await yxcRun(st, "section", { section_key: s.key }, "「" + s.title + "」", rerender);
          }
        }
      },
      "primary",
    );
    fullBtn.classList.add("yxc-ai-primary-cta");
    ctaBox.append(fullBtn);
    body.append(ctaBox);

    const card = el("div", null, { class: "yxv-outline" });
    const oh = el("div", null, { class: "yxv-sec-h" });
    const req = (st.outline || []).filter((s) => s.required).length;
    oh.append(
      el("strong", st.outline ? "大纲 · " + st.outline.length + " 节" : "章节大纲"),
      el("small", st.outline ? "核心章节 " + req + " · 扩展章节 " + (st.outline.length - req) : "也可先定大纲再逐节扩写", { class: "v-muted" }),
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
    const fullBtn = yxAiButton("✨ AI 一键起草全篇", () => yxcRun(st, "versions", lenNote(), "3 个版本", rerender, true), "primary");
    fullBtn.classList.add("yxc-ai-primary-cta");
    ctaBox.append(fullBtn);
    body.append(ctaBox);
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
            acts(
              () =>
                yxcAdopt(
                  st,
                  sg,
                  () => {
                    const nType = yxcNormType(doc.type);
                    if (nType === "moments") {
                      yxcMomentsEnsureCards(st);
                      yxcMomentsSync(st, yxcPlainClamp(String(v || "").trim(), 20000));
                    } else if (nType === "xhs") {
                      doc.blocks = yxcParas(v);
                      const xm = yxcXhsParse(doc);
                      yxcXhsSync(doc, xm);
                    } else {
                      doc.blocks = yxcParas(v);
                    }
                    st.sel = null;
                  },
                  mark,
                  rerender,
                  entry,
                ),
              "用这个版本",
            ),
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
                    const nType = yxcNormType(doc.type);
                    if (nType === "moments") {
                      const mCards = yxcMomentsEnsureCards(st);
                      const AV0 = yxcArticleView(st);
                      for (const id of it.image_ids) {
                        const emptyIdx = mCards.findIndex((c) => c.tpl === "photo_caption" && !c.image_id);
                        if (emptyIdx >= 0) {
                          mCards[emptyIdx].image_id = id;
                          if (it.reason && !mCards[emptyIdx].body) mCards[emptyIdx].body = yxcPlainClamp(it.reason, 300);
                          st.mCardIdx = emptyIdx;
                        } else if (mCards.length < 9) {
                          const nc = yxcMomentsDefaultCard("photo_caption", doc, AV0);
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
                      for (const id of it.image_ids) {
                        if (!yxcArt(st).header_image_id) yxcArt(st).header_image_id = id;
                        else if (1 + xm.slides.length < 9) xm.slides.push({ title: sec?.title || "课堂实景高光", imageId: id, items: [it.reason || "真实课堂记录"], text: "" });
                      }
                      yxcXhsSync(doc, xm);
                    } else {
                      const imgs = it.image_ids.map((id) => ({ type: "image", image_id: id, caption: "" }));
                      if (sec) yxcInsertSection(doc, sec.title, imgs);
                      else doc.blocks.push(...imgs);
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
  const [scenes, courses, gallery, bundle] = await Promise.all([
    api("content/scenes" + (sub ? "?subject=" + sub : "")).catch(() => ({ items: [] })),
    api("settings/courses?limit=200" + (sub ? "&subject=" + sub : "")).catch(() => ({ items: [] })),
    api("gallery?limit=200").catch(() => ({ items: [] })),
    yxcLoadBrandBundle(),
  ]);
  st.profile = bundle.profile;
  st.brandInfo = bundle.brandInfo;
  st.extraBrand = bundle.extraBrand;
  st.scenes = scenes.items || [];
  st.courses = (courses.items || []).filter((x) => x.active);
  st.gallery = gallery.items || [];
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
    if (Array.isArray(art.moments_cards) && art.moments_cards.length) {
      out.moments_cards = art.moments_cards.slice(0, 9).map((c) => yxcCleanMomentsCard(c, c?.tpl || "cover", true));
    } else {
      out.moments_cards = null;
    }
  }
  return out;
}

async function yxcSave(st) {
  const d = st.doc;
  d.title = yxcSliceCp(String(d.title || "").replace(/[<>]/g, ""), 200);
  if (!d.title.trim()) {
    const sc = st.scenes.find((x) => x.id === d.scene);
    d.title = yxcSliceCp(yxcTypeName(d.type) + (sc ? " · " + sc.name : "") + " · " + new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }).slice(5), 200);
  }
  const sendType = d.type === "poster_text" ? "poster" : d.type;
  const cleanArt = d.article !== undefined ? yxcCleanArticleMeta(d.article) : undefined;
  const body = {
    text_format: "inline_v1",
    type: sendType,
    subject: d.subject,
    scene: d.scene,
    title: d.title,
    brief: yxcSliceCp(String(d.brief || "").replace(/[<>]/g, ""), 10000),
    sources: d.sources,
    blocks: yxcClean(d.blocks),
    applied_suggestion_ids: d.applied_suggestion_ids || [],
    ...(d.style ? { style: d.style } : {}),
    ...(cleanArt !== undefined ? { article: cleanArt } : {}),
  };
  try {
    st.doc = await yxcWriteContent(d.id, body, d.version);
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
  await yxcCopyText(text, norm === "article" ? yxcWxHtml(st, AV.footer) : null);
  if (norm === "article" && AV.footer.qr !== false && AV.hasQr) {
    notice("已复制富文本排版与联系信息；公众号内二维码可插入图片或使用“导出专栏长图”。", "success");
  }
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
          const fitScale = Math.min(o.w / Math.max(1, o.im.width), o.h / Math.max(1, o.im.height));
          const dw = o.im.width * fitScale,
            dh = o.im.height * fitScale;
          g.drawImage(o.im, o.x + (o.w - dw) / 2, o.y + (o.h - dh) / 2, dw, dh);
        } else if (o.cover) {
          const panRatio = Number.isFinite(o.panY) ? Math.max(0, Math.min(100, o.panY)) / 100 : 0.5;
          const r = Math.min(o.im.width / o.w, o.im.height / o.h),
            sw = Math.min(o.im.width, o.w * r),
            sh = Math.min(o.im.height, o.h * r),
            sx = Math.max(0, (o.im.width - sw) / 2),
            sy = Math.max(0, (o.im.height - sh) * panRatio);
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

async function yxcDownloadCanvas(cv, filename) {
  const blob = await new Promise((ok) => cv.toBlob(ok, "image/png"));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = el("a", null, { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
  return true;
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
    const availH = Math.max(240, 892 - curY);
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
  const safeIdx = Math.max(0, Math.min(cards.length - 1, onlyIdx || 0));
  const target = cards[safeIdx] || yxcMomentsDefaultCard("cover", doc, AV);
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages([target.image_id]), yxcLoadBrandMedia(AV)]);
  const cv = yxcRenderMomentsCardPng(st, target, safeIdx, cards.length || 1, imgs, brandMedia);
  const baseName = yxExportName("朋友圈配图", doc.title);
  const ok = await yxcDownloadCanvas(cv, baseName + "-" + String(safeIdx + 1).padStart(2, "0") + ".png");
  if (!ok) return notice("方图导出失败，请稍后再试");
  notice("已下载第 " + (safeIdx + 1) + " 张 1080×1080 朋友圈方图", "success");
}

async function yxcExportMomentsGrid(st) {
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const cards = yxcMomentsEnsureCards(st);
  const list = cards.length ? cards : [yxcMomentsDefaultCard("cover", doc, AV)];
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages(list.map((c) => c.image_id)), yxcLoadBrandMedia(AV)]);
  const baseName = yxExportName("朋友圈配图", doc.title);
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    const cv = yxcRenderMomentsCardPng(st, list[i], i, list.length, imgs, brandMedia);
    const suffix = list.length > 1 ? "-" + String(i + 1).padStart(2, "0") : "";
    if (await yxcDownloadCanvas(cv, baseName + suffix + ".png")) count++;
    if (i + 1 < list.length) await new Promise((r) => setTimeout(r, 180));
  }
  if (!count) return notice("配图导出失败，请稍后再试");
  notice("已导出 " + count + " 张 1080×1080 朋友圈标准方图", "success");
}

// 小红书 1080×1440 标准 3:4 图卡渲染器（自适应字号与动态留白，同步机构品牌 Logo 与自动二维码）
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
      ops.push({ k: "i", im: headImg, x: P, y: curY, w: IW, h: 500, cover: true, radius: 28 });
      curY += 546;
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
      ops.push({ k: "i", im: slideImg, x: X, y: curY, w: IW, h: compactImg ? 200 : 310, cover: true, radius: 22 });
      curY += compactImg ? 224 : 340;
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
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const model = yxcXhsParse(doc);
  const sImg = slideIdx >= 1 ? model.slides[slideIdx - 1]?.imageId : AV.headerId;
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages([sImg]), yxcLoadBrandMedia(AV)]);
  const cv = yxcRenderXhsCardPng(st, model, slideIdx, imgs, brandMedia);
  const baseName = yxExportName("小红书图卡", doc.title);
  const ok = await yxcDownloadCanvas(cv, baseName + "-P" + (slideIdx + 1) + ".png");
  if (!ok) return notice("图卡导出失败，请稍后再试");
  notice("已下载小红书 P" + (slideIdx + 1) + "（1080×1440）高清图卡", "success");
}

async function yxcExportXhsDeck(st) {
  const doc = st.doc;
  const AV = yxcArticleView(st);
  const model = yxcXhsParse(doc);
  const total = 1 + model.slides.length;
  const ids = [AV.headerId, ...model.slides.map((s) => s.imageId)].filter(Boolean);
  const [imgs, brandMedia] = await Promise.all([yxcLoadImages(ids), yxcLoadBrandMedia(AV)]);
  const baseName = yxExportName("小红书图卡", doc.title);
  let count = 0;
  for (let i = 0; i < total; i++) {
    const cv = yxcRenderXhsCardPng(st, model, i, imgs, brandMedia);
    if (await yxcDownloadCanvas(cv, baseName + "-P" + (i + 1) + ".png")) count++;
    if (i + 1 < total) await new Promise((r) => setTimeout(r, 180));
  }
  if (!count) return notice("图卡导出失败，请稍后再试");
  notice("已导出全部 " + count + " 张 3:4（1080×1440）小红书高清图卡", "success");
}

async function yxcLongImage(st) {
  const doc = st.doc;
  const norm = yxcNormType(doc.type);
  if (norm === "moments") return yxcExportMomentsGrid(st);
  if (norm === "xhs") return yxcExportXhsDeck(st);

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

  const drawBottomCtaCard = (x, cardY, width) => {
    const hasAddr = AV.footer.address !== false && (AV.contactName || AV.contactPhone || AV.address || AV.eventTime || AV.classHours);
    const hasQr = AV.footer.qr !== false && !!qrImg;
    if (!hasAddr && !hasQr) return 0;
    const infoLines = [];
    const contactStr = [AV.contactName ? "顾问：" + AV.contactName : "", AV.contactPhone ? "电话/微信：" + AV.contactPhone : ""].filter(Boolean).join(" · ");
    if (contactStr) infoLines.push(contactStr);
    if (AV.eventTime && !isInvite) infoLines.push("活动时段：" + AV.eventTime);
    if (AV.address) infoLines.push((isInvite ? "举办场馆：" : "校区地址：") + AV.address);
    else if (norm === "article" && AV.classHours) infoLines.push("上课时间：" + AV.classHours);

    const textW = hasQr ? width - 294 : width - 80;
    const wrapped = [];
    for (const ln of infoLines) wrapped.push(...wrapPlain(ln, "25px " + SANS, textW));
    const cardH = Math.max(hasQr ? 276 : 188, 134 + wrapped.length * 38);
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
      ops.push({ k: "i", im: headImg, x: P, y, w: IW, h: 380, cover: true, radius: 16 });
      y += 416;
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
    const ctaH = drawBottomCtaCard(P, y, IW);
    totalH = Math.max(1520, y + ctaH + 92);
    yxcDrawStrokeBox(ops, 32, 32, W - 64, totalH - 64, 3, pack.primary);
    yxcDrawStrokeBox(ops, 48, 48, W - 96, totalH - 96, 1.5, pack.accent);
  } else if (norm === "poster") {
    // 9:16 视觉招生海报（1080×1920 最小高度，深色渐变全出血 + 双框 + 顶栏机构铭牌 + 底栏白色转化卡）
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

    const estCtaH = (AV.footer.qr !== false && qrImg) || AV.footer.address !== false ? 292 : 0;
    totalH = Math.max(1920, y + estCtaH + 110);
    if (estCtaH) drawBottomCtaCard(P, totalH - estCtaH - 72, IW);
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
    const ctaH = drawBottomCtaCard(P, y, IW);
    totalH = y + ctaH + 72;
  }

  yxcPaintOps(cv, g, W, totalH, bgMode, pack, ops);
  const ok = await yxcDownloadCanvas(cv, yxExportName(YXC_EXPORT_NAME[doc.type] || "营销物料", doc.title) + ".png");
  if (!ok) return notice("图片导出失败，请稍后再试");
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
  if ("article" in s) st.doc.article = s.article;
  if ("style" in s) st.doc.style = s.style;
  if (st.sel != null && st.sel >= st.doc.blocks.length) st.sel = null;
  const mLen = Array.isArray(st.doc.article?.moments_cards) ? st.doc.article.moments_cards.length : 0;
  if (mLen && st.mCardIdx >= mLen) st.mCardIdx = mLen - 1;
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

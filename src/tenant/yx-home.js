// 艺界星途 · 工作台与导航入口（Claude）
// 左侧“日常”下加一组“招生工具”：工作台、招生内容、课程方案、课后反馈（老师）、成长报告。

// 设计稿 v3：不再单独设“招生工具”分组，入口由 yxNavRework 挂到原有分组里。
function yxNavGroups() {
  return [];
}
// 设计稿 v3 的导航：
// 招生：线索 · 推广中心 · 招生内容 · 课程方案 · 成长报告（老师另有课后反馈）
// 课程与教室：排课课程与教室 · 报价课程与价目表 · 阶段与节点
// 机构设置：机构档案 · 品牌与图库 · 成长报告维度 · AI 用量 · 学科模板 · 修改卡片 · 基本设置
const YX_SETTING_ROUTE = {
  yx_courses: "courses-quote",
  yx_stages: "courses-stages",
  yx_calendar: "courses-stages",
  yx_profile: "inst-profile",
  yx_gallery: "inst-brand",
  yx_reports: "inst-dims",
  yx_subjects: "inst-subjects",
  yx_changes: "inst-changes",
};
function yxNavRework(daily, manage, register) {
  const find = (list, k) => list.find((g) => g && g.key === k);
  const yx = [
    register("yx-content", "营销物料", "content", (c) => yxContentPage(c)),
    register("yx-plans", "课程方案", "plans", (c) => yxPlansPage(c)),
    yxIsTeacher() ? register("yx-feedback", "课后反馈", "schedule", (c) => yxFeedbackPage(c)) : null,
    register("yx-reports", "成长报告", yxIsTeacher() ? "schedule" : "growth_reports", (c) => yxReportsPage(c)),
  ].filter(Boolean);
  register("yx-home", "工作台", "home", (c) => yxWorkbench(c)); // 保留地址，不放导航
  const enrol = find(daily, "enrol");
  if (enrol) {
    const existing = (enrol.tabs || []).filter(Boolean);
    const promo = existing.filter((t) => (t.key || t.id) === "enrol-promo");
    const referrals = existing.filter((t) => (t.key || t.id) === "enrol-referrals");
    const others = existing.filter((t) => {
      const k = t.key || t.id;
      return k !== "enrol-promo" && k !== "enrol-referrals";
    });
    enrol.tabs = [...promo, ...yx, ...others, ...referrals];
  } else if (yx.length) daily.splice(1, 0, { key: "enrol", label: "招生", icon: "link", tabs: yx });
  const courses = find(manage, "courses");
  if (courses) {
    if (courses.tabs[0]) courses.tabs[0].label = "排课课程与教室";
    courses.tabs.push(
      register("courses-quote", "报价课程与价目表", "settings", (c) => yxSettingsPage(c, ["yx_subjects_bar", "yx_courses", "yx_assist", "yx_price_legend"])),
      register("courses-stages", "阶段与节点", "settings", (c) => yxSettingsPage(c, ["yx_stages", "yx_calendar", "yx_assist"])),
    );
  }
  const inst = find(manage, "institution");
  if (inst) {
    const base = inst.tabs[0];
    if (base) base.label = "基本设置";
    inst.tabs.splice(
      0,
      0,
      register("inst-profile", "机构档案", "settings", (c) => yxSettingsPage(c, ["yx_profile"])),
      register("inst-brand", "品牌与图库", "settings", (c) => yxSettingsPage(c, ["yx_gallery"])),
      register("inst-dims", "成长报告维度", "settings", (c) => yxSettingsPage(c, ["yx_reports"])),
      enabled("ai", "use") ? register("inst-ai", "AI 用量", "settings", (c) => yxAiUsagePage(c)) : null,
    );
    // 修改记录不占页签（设计稿 v3 只有 4 个）：从“用一句话改设置”和设置提醒进入。
    register("inst-changes", "修改记录", "settings", (c) => yxSettingsPage(c, ["yx_changes"]));
    // 学科模板不占页签：从“报价课程与价目表”顶部的“添加学科包”进入。
    register("inst-subjects", "学科模板", "settings", (c) => yxSettingsPage(c, ["yx_subjects"]));
  }
}
// 一个导航页里放一个或几个设置区块。
async function yxSettingsPage(c, keys) {
  c.replaceChildren(UI.tableSkeleton());
  const again = () => yxSettingsPage(c, keys);
  const wantAssist = keys.includes("yx_assist") && enabled("ai", "use") && enabled("settings", "propose");
  const wantLegend = keys.includes("yx_price_legend");
  const frag = [];
  let mountedTools = false;
  for (const k of keys) {
    if (k === "yx_assist" || k === "yx_price_legend") continue;
    const box = el("section", null, { class: "yxs-page-sec" });
    if (k === "yx_subjects_bar") {
      await yxsSubjectBar(box, again);
      frag.push(box);
      continue;
    }
    const head = el("div", null, { class: "v-set-head yxs-sec-headbar" });
    const titleBox = el("div", null, { class: "yxs-sec-titlebox" });
    titleBox.append(el("h2", (YXS_SECTIONS.find((x) => x[0] === k) || [, ""])[1]));
    const acts = el("div", null, { class: "yxs-head-acts" });
    if (!mountedTools && (wantLegend || wantAssist)) {
      mountedTools = true;
      if (wantLegend) {
        acts.append(
          button("计价方式说明", () => {
            const { panel } = drawer("五种计价方式");
            panel.append(yxsPriceLegend());
          }),
        );
      }
      if (wantAssist) {
        acts.append(
          button("AI 一句话改设置", () => {
            const { panel, close } = drawer("用一句话改设置");
            panel.append(
              yxsAssist(async () => {
                await close();
                await again();
              }),
            );
          }),
        );
      }
    }
    head.append(titleBox, acts);
    box.append(head);
    frag.push(box);
    await yxSettingsSection(box, head, k, again);
  }
  c.replaceChildren(...frag);
  c.classList.add("yx-page");
}
// AI 用量（机构设置 · 设计稿 v3）
async function yxAiUsagePage(c) {
  const V = globalThis.ChannelV2;
  const st = (c.__yxu ||= { date: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }) });
  const u = await apiRequest("ai/usage?date=" + st.date);
  c.replaceChildren();
  c.classList.add("yx-page");
  const bar = el("div", null, { class: "yxs-bar" });
  const d = el("input", null, { type: "date", value: st.date, "aria-label": "日期" });
  d.addEventListener("change", () => ((st.date = d.value), yxAiUsagePage(c)));
  bar.append(d, el("span", "每天北京时间 0 点重新计数；快速和深度分开计算。", { class: "v-muted" }));
  c.append(bar);
  const meters = el("div", null, { class: "yxu-meters" });
  for (const [k, t] of [["fast", "快速"], ["deep", "深度"]]) {
    const m = el("div", null, { class: "v-panel yxu-meter" });
    m.append(el("small", t, { class: "v-muted" }));
    const n = el("p");
    n.append(el("b", String(u[k].used), { class: "yx-num" }), " / " + u[k].limit);
    const track = el("div", null, { class: "yxh-progress" }),
      fill = el("span");
    fill.style.setProperty("width", Math.min(100, (u[k].used / Math.max(1, u[k].limit)) * 100) + "%");
    track.append(fill);
    m.append(n, track);
    meters.append(m);
  }
  c.append(meters);
  const tools = { plans: "课程方案", content: "招生内容", feedback: "课后反馈", growth_reports: "成长报告", settings: "设置" };
  if (u.by_tool?.length) {
    const p = V.panel("按工具");
    p.append(yxsTable(["工具", "快速", "深度"], u.by_tool.map((x) => [tools[x.tool] || x.tool, String(x.fast), String(x.deep)])));
    c.append(p);
  }
  if (u.by_user?.length) {
    const p = V.panel("按账号");
    p.append(yxsTable(["账号", "快速", "深度"], u.by_user.map((x) => [x.name || x.user_id, String(x.fast), String(x.deep)])));
    c.append(p);
  }
}
function yxGoSettings(section) {
  location.hash = YX_SETTING_ROUTE[section] || "settings-institution";
}

// ---------- 工作台（设计稿 03） ----------
async function yxWorkbench(c) {
  const V = globalThis.ChannelV2;
  c.replaceChildren(UI.tableSkeleton());
  const safe = (p, fb) => p.catch(() => fb);
  const canPlans = enabled("plans"),
    canContent = enabled("content"),
    canGrowth = enabled("growth_reports") || yxIsTeacher(),
    canSet = enabled("settings");
  const month = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }).slice(0, 7);
  const [plans, contents, batches, scenes, subjects, profile, gallery, courses, accounts, names] = await Promise.all([
    canPlans ? safe(api("plans?limit=200"), { items: [] }) : { items: [] },
    canContent ? safe(api("content?limit=50"), { items: [], total: 0 }) : { items: [], total: 0 },
    canGrowth ? safe(api("report-batches?limit=50"), { items: [] }) : { items: [] },
    canContent ? safe(api("content/scenes"), { items: [] }) : { items: [] },
    canSet ? safe(api("settings/subjects"), []) : [],
    canSet ? safe(api("settings/profile"), {}) : {},
    canSet ? safe(api("gallery?limit=1"), { total: 0 }) : { total: 0 },
    canSet ? safe(api("settings/courses?limit=200"), { items: [] }) : { items: [] },
    enabled("accounts") ? safe(api("accounts?limit=200"), { items: [] }) : { items: [] },
    canPlans ? yxrNames() : new Map(),
  ]);
  c.replaceChildren();
  c.classList.add("yxh-page");
  const items = plans.items || [];
  const thisMonth = items.filter((p) => String(p.updated_at).startsWith(month));
  const follow = items.filter((p) => p.status === "sent");
  const reports = (batches.items || []).flatMap((b) => b.reports || []);
  const toWrite = reports.filter((r) => r.progress === "not_started" || r.progress === "draft").length;
  const toPublish = reports.filter((r) => r.progress === "ready").length;
  const ready = (contents.items || []).filter((x) => x.status === "ready").length;
  // 问候 + 今天要做的事
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Shanghai" }));
  const todo = [toWrite && toWrite + " 份成长报告待完成", toPublish && toPublish + " 份报告待发布", ready && ready + " 篇招生内容待发布", follow.length && follow.length + " 份方案待跟进"].filter(Boolean);
  const head = el("div", null, { class: "yxh-head" });
  const hello = el("div", null, { class: "yxh-hello" });
  hello.append(el("h2", (hour < 11 ? "早上好" : hour < 18 ? "下午好" : "晚上好") + "，" + me.user.name), el("p", todo.length ? "今天有 " + todo.join("，") + "。" : "今天想先做什么？", { class: "v-muted" }));
  const chips = el("div", null, { class: "yxh-chips" });
  if (enabled("ai", "use") || yxIsTeacher()) chips.append(yxAiUsageChip());
  head.append(hello, chips);
  c.append(head);
  // 三个工具卡片：整张卡片可点
  const tools = el("div", null, { class: "yxh-tools" });
  const tool = (tone, ic, title, text, extra, go, can) => {
    const card = el(can ? "button" : "div", null, { class: "yxh-tool is-" + tone + (can ? "" : " is-soon"), ...(can ? { type: "button" } : {}) });
    const h = el("div", null, { class: "yxh-tool-head" });
    const i = el("span", null, { class: "yxh-icon" });
    i.append(UI.icon(ic));
    h.append(i, el("strong", title));
    card.append(h, el("p", text, { class: "v-muted" }));
    if (extra) card.append(extra);
    if (!can) card.append(el("span", "没有权限", { class: "yxh-soon" }));
    else card.addEventListener("click", go);
    tools.append(card);
  };
  const sc = el("div", null, { class: "yxh-scenes" });
  for (const x of (scenes.items || []).filter((x) => x.subject && !String(x.name || "").includes("家长群")).slice(0, 3)) sc.append(el("span", x.name, { class: "yxh-scene" }));
  tool("coral", "edit", "招生内容助手", "公众号、朋友圈、小红书、招生海报、活动邀请函", sc.childElementCount ? sc : null, () => (location.hash = "yx-content"), canContent);
  const s1 = el("p", null, { class: "yxh-stat" });
  s1.append("本月已出 ", el("b", String(thisMonth.length)), " 份 · ", el("b", String(follow.length)), " 份待跟进");
  tool("violet", "book", "课程方案与报价", "试听或咨询后，几分钟给家长出一份带阶段、课程和价格的方案", s1, () => (location.hash = "yx-plans"), canPlans);
  const s2 = el("p", null, { class: "yxh-stat" });
  s2.append("阶段报告待写 ", el("b", String(toWrite)), " 份 · 待发布 ", el("b", String(toPublish)), " 份");
  tool("teal", "arrow-up", "学员成长报告", "老师写几句要点，AI 整理成课后反馈和阶段报告发给家长", s2, () => (location.hash = yxIsTeacher() && !enabled("growth_reports") ? "yx-reports" : "yx-reports"), canGrowth);
  c.append(tools);
  const cols = el("div", null, { class: "yxh-cols" });
  // 最近内容：招生内容和方案混排，按更新时间
  if (canPlans || canContent) {
    const box = V.panel("最近内容");
    const rows = [
      ...(contents.items || []).map((x) => ({ kind: "content", at: x.updated_at, title: x.title, meta: yxcTypeName(x.type) + " · " + (YXC_STATUS[x.status] || [x.status])[0], open: () => yxContentEditor(x.id, () => yxWorkbench(c)) })),
      ...items.map((p) => ({ kind: "plan", at: p.updated_at, title: (names.get(p.student_id) ? names.get(p.student_id) + " · " : "") + p.title, meta: (YXP_STATUS[p.status] || [p.status])[0], open: () => yxPlanEditor(p.id, () => yxWorkbench(c)) })),
    ]
      .sort((a, b) => String(b.at).localeCompare(String(a.at)))
      .slice(0, 6);
    if (!rows.length) box.append(el("p", "还没有内容。点上面的工具开始。", { class: "v-muted v-pad" }));
    for (const r of rows) {
      const line = el("button", null, { type: "button", class: "yxh-recent" });
      line.append(el("span", r.kind === "content" ? "招生" : "方案", { class: "yxh-tag is-" + r.kind }), el("span", r.title, { class: "yxh-recent-title" }), el("small", r.meta + " · " + yxhAgo(r.at), { class: "v-muted" }));
      line.addEventListener("click", r.open);
      box.append(line);
    }
    cols.append(box);
  }
  // 开通进度
  if (canSet) {
    const steps = [
      ["选择学科模板", subjects.length > 0, "yx_subjects"],
      ["填写机构档案", !!String(profile.introduction || "").trim(), "yx_profile"],
      ["上传咨询二维码和常用照片", (gallery.total || 0) > 0, "yx_gallery"],
      ["填写课程价目表", (courses.items || []).some((x) => x.pricing), "yx_courses"],
      ["邀请老师和同事", (accounts.items || []).length > 1, null],
    ];
    const done = steps.filter((x) => x[1]).length;
    const box = V.panel("开通进度", [el("span", null, { class: "v-spacer" }), el("span", done + " / " + steps.length, { class: "v-muted" })]);
    const bar = el("div", null, { class: "yxh-progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(steps.length), "aria-valuenow": String(done) });
    const fill = el("span");
    fill.style.setProperty("width", (done / steps.length) * 100 + "%");
    bar.append(fill);
    box.append(bar);
    const ul = el("ul", null, { class: "yxh-steps" });
    for (const [t, ok, sec] of steps) {
      const li = el("li", null, { class: ok ? "is-done" : "" });
      li.append(el("span", ok ? "✓" : "", { class: "yxh-dot", "aria-hidden": "true" }), el("span", t));
      if (!ok) li.append(V.link("去填写", () => (sec ? yxGoSettings(sec) : (location.hash = "settings-accounts"))));
      ul.append(li);
    }
    box.append(ul);
    cols.append(box);
  }
  c.append(cols);
}
function yxhAgo(at) {
  const d = String(at || "").slice(0, 10),
    today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
  if (d === today) return "今天";
  const days = Math.round((new Date(today) - new Date(d)) / 864e5);
  return days === 1 ? "昨天" : days > 1 && days < 7 ? days + " 天前" : d.slice(5).replace("-", "/");
}
const YXH_SUBJ_BADGE = {
  music_interest: ["音乐兴趣", "is-purple"],
  music_exam: ["音乐艺考", "is-blue"],
  art_interest: ["少儿美术", "is-rose"],
  art_exam: ["美术艺考", "is-amber"],
  calligraphy_art: ["书法国画", "is-green"],
  dance_interest: ["舞蹈形体", "is-rose"],
};
const YXH_ST_BADGE = { draft: ["草稿", "is-slate"], sent: ["已发送", "is-blue"], signed: ["已签约", "is-green"], archived: ["已归档", "is-slate"] };

function yxhPlanRow(p, again, names) {
  const [subjText, subjTone] = YXH_SUBJ_BADGE[p.subject] || [YXS_SUBJECT?.[p.subject] || p.subject || "课程方案", "is-purple"];
  const [stText, stTone] = YXH_ST_BADGE[p.status] || [p.status || "草稿", "is-slate"];
  const who2 = p.party_name || names?.get(p.student_id) || "";
  const partyBadge = p.party === "lead" ? ["线索", "is-amber"] : p.party === "prospect" ? ["意向", "is-rose"] : ["学员", "is-slate"];
  const rawAmt = p.total_amount ?? p.amount ?? p.total?.amount;
  const quoteStr = rawAmt != null ? yxpMoney(rawAmt) : p.total?.has_tbd ? "已确定 " + yxpMoney(p.total?.known_amount || 0) + " + 另议" : p.total?.known_amount ? yxpMoney(p.total.known_amount) : "待报价";

  const line = el("button", null, { type: "button", class: "yxp-item yx-plan-card-rich" });
  const main = el("div", null, { class: "yx-plan-card-main" });
  const badges = el("div", null, { class: "yx-plan-card-badges" });
  badges.append(el("span", subjText, { class: "yx-badge " + subjTone }));
  if (who2) badges.append(el("span", partyBadge[0] + " · " + who2, { class: "yx-badge " + partyBadge[1] }));
  else if (p.party === "lead" || p.party === "prospect") badges.append(el("span", partyBadge[0], { class: "yx-badge " + partyBadge[1] }));
  badges.append(el("span", stText, { class: "yx-badge " + stTone }));
  if (Number(p.share_visits) > 0) badges.append(el("span", "分享链打开 " + Number(p.share_visits) + " 次", { class: "yx-badge is-green" }));
  else if (p.has_active_share) badges.append(el("span", "已生成分享链", { class: "yx-badge is-blue" }));

  const titleText = who2 && !String(p.title || "").startsWith(who2) ? who2 + " · " + (p.title || "学习方案") : p.title || "学习方案";
  main.append(badges, el("strong", titleText), el("small", (p.total?.units ? p.total.units + " 课时 · " : "") + "更新于 " + String(p.updated_at || "").slice(0, 10), { class: "v-muted" }));
  const aside = el("div", null, { class: "yx-plan-card-aside" });
  aside.append(el("strong", quoteStr, { class: "yx-plan-quote yx-num" }), el("span", "编辑方案 ›", { class: "yx-tpl-cta" }));
  line.append(main, aside);
  line.addEventListener("click", () => yxPlanEditor(p.id, again, { party: p.party, party_name: p.party_name }));
  return line;
}

const YXH_PLAN_STARTERS = [
  {
    title: "少儿钢琴启蒙年度方案",
    prefSubject: "music_interest",
    fallbackSubject: "music_interest",
    packId: "stp_folio",
    styleLabel: "古典黑金",
    thumb: "is-obsidian",
    tag: "器乐启蒙 · 三阶段",
    direction: "少儿钢琴启蒙与音乐素养",
    miniLines: ["① 手型音感启蒙", "② 识谱双音进阶", "③ 舞台曲目汇报"],
    miniFoot: "一对一钢琴主课 48节 + 素养与汇报排练 20节",
    desc: "手型音感启蒙 → 识谱双音进阶 → 舞台曲目汇报 · 含完整测评、节点与报价",
    assessment: "学员对旋律与节奏模仿反应积极，课堂配合度良好。现阶段重点建立自然放松的手型支撑与独立手指意识，同步培养五线谱读写与听辨习惯。",
    scores: [["节奏感知", 4, 5], ["手型放松度", 4, 5], ["听辨模仿", 4, 5], ["课堂专注度", 5, 5]],
    tags: ["器乐启蒙", "手型建立", "识谱习惯"],
    strategy: "- **主课+素养双轨推进**：每周一对一钢琴主课打磨触键与曲目，配合音乐素养课巩固视唱乐理。\n- **教学服务承诺**：每节课后出具练习重点反馈，每阶段安排一次校区沙龙汇报演出。",
    stages: [
      ["手型音感启蒙", 4, ["建立自然坐姿与圆润手型支撑", "掌握中央 C 音区单手连奏与断奏", "培养每日 20 分钟规律练琴习惯"]],
      ["识谱双音进阶", 4, ["熟练高音与低音谱表快速识读", "完成双手配合与基础音阶琶音练习", "积累 6–8 首中外经典少儿小品"]],
      ["舞台曲目汇报", 4, ["强化乐句呼吸、强弱对比与表现力", "完成年度汇报独奏与四手联弹曲目打磨", "参与校区年度音乐会登台展演"]],
    ],
    courses: [
      { stageIdx: 0, name: "一对一钢琴启蒙主课", freq: "每周 1 次 · 45分钟", minutes: 45, mode: "per_unit", qty: 16, price: 260 },
      { stageIdx: 0, name: "音乐听辨素养小组课", freq: "隔周 1 次 · 45分钟", minutes: 45, mode: "per_unit", qty: 8, price: 120 },
      { stageIdx: 1, name: "一对一钢琴进阶主课", freq: "每周 1 次 · 45分钟", minutes: 45, mode: "per_unit", qty: 16, price: 260 },
      { stageIdx: 1, name: "视唱练耳素养课", freq: "隔周 1 次 · 45分钟", minutes: 45, mode: "per_unit", qty: 8, price: 120 },
      { stageIdx: 2, name: "一对一曲目精修主课", freq: "每周 1 次 · 45分钟", minutes: 45, mode: "per_unit", qty: 16, price: 280 },
      { stageIdx: 2, name: "登台重奏与汇报排练课", freq: "考演前集中排练", minutes: 45, mode: "per_unit", qty: 4, price: 180 },
    ],
    timeline: [[3, "performance", "首阶段课堂成果沙龙"], [7, "grade_exam", "中期音乐素养能力测评"], [11, "performance", "年度舞台汇报音乐会"]],
  },
  {
    title: "英皇 / 音基考级冲刺方案",
    prefSubject: "music_exam",
    fallbackSubject: "music_exam",
    packId: "stp_stage",
    styleLabel: "舞台聚光",
    thumb: "is-navy",
    tag: "考级规划 · 冲刺",
    direction: "英皇演奏与音基考级",
    miniLines: ["① 考纲曲目精修", "② 视奏听辨强化", "③ 全真模考冲刺"],
    miniFoot: "考级一对一精修 36节 + 音基与模考专项 22节",
    desc: "考纲曲目精修 → 视奏听辨强化 → 全真模考冲刺 · 对标考级目标节点倒排进度",
    assessment: "学员具备一定演奏基础与识谱能力，但在跨时期考纲曲目的风格把握、陌生谱视奏流畅度及听觉问答反应速度上仍有较大提升空间。",
    scores: [["音阶基本功", 4, 5], ["曲目完整度", 3, 5], ["视奏流畅度", 3, 5], ["听辨乐理", 4, 5]],
    tags: ["考级规划", "视奏强化", "全真模考"],
    strategy: "- **考纲四项均衡突破**：三首不同时期曲目精修与音阶、视奏、练耳同步计分训练。\n- **教学服务承诺**：考前组织至少 2 轮全流程模拟测评并出具评分改进单，协助核对考级报名节点。",
    stages: [
      ["考纲曲目精修", 3, ["选定 A/B/C 三套适配考纲曲目并完成精准分手读谱", "系统梳理全部调性音阶与琶音速度标准", "攻克技术难点乐段"]],
      ["视奏听辨强化", 3, ["专项训练陌生乐谱快速抓拍号、调号与节奏型", "强化旋律模唱、拍子听辨与乐理高频题型", "三首考级曲目连贯背谱"]],
      ["全真模考冲刺", 2, ["还原考场流程进行 2 轮全真模拟评分", "打磨舞台台风、曲间衔接与抗压心理状态", "查漏补缺稳步迎考"]],
    ],
    courses: [
      { stageIdx: 0, name: "考纲曲目一对一精修课", freq: "每周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 12, price: 320 },
      { stageIdx: 0, name: "音阶调性与读谱专项课", freq: "隔周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 6, price: 160 },
      { stageIdx: 1, name: "考级演奏进阶一对一", freq: "每周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 12, price: 320 },
      { stageIdx: 1, name: "视奏听辨与音基强化课", freq: "每周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 12, price: 160 },
      { stageIdx: 2, name: "考前冲刺一对一精修课", freq: "每周 1–2 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 12, price: 340 },
      { stageIdx: 2, name: "全真模拟测评与讲评课", freq: "考前两轮全真模考", minutes: 60, mode: "per_unit", qty: 4, price: 220 },
    ],
    timeline: [[2, "other", "考级报名确认与曲目定稿"], [5, "grade_exam", "中期全真模拟考评"], [7, "grade_exam", "正式考级冲刺迎考"]],
  },
  {
    title: "少儿创意美术美育方案",
    prefSubject: "art_interest",
    fallbackSubject: "art_interest",
    packId: "stp_journal",
    styleLabel: "暖阳绘本",
    thumb: "is-coral",
    tag: "少儿美术 · 媒材探索",
    direction: "少儿创意美术与综合媒材",
    miniLines: ["① 观察与色彩感知", "② 多元媒材创作", "③ 年度画展作品集"],
    miniFoot: "创意美术主题课 48节 + 写生与装帧工坊 8节",
    desc: "观察与色彩感知 → 多元媒材创作 → 年度画展作品集 · 保护想象力与审美表达",
    assessment: "学员想象力丰富、敢于落笔表达，对鲜明色彩敏感度高。接下来可进一步引导细节观察方法、画面空间层次组织与多元综合媒材运用能力。",
    scores: [["色彩感知", 5, 5], ["想象创意", 4, 5], ["观察细节", 4, 5], ["画面完整度", 4, 5]],
    tags: ["创意美育", "综合媒材", "作品集沉淀"],
    strategy: "- **启发式主题探索**：拒绝千篇一律简笔画临摹，通过名画赏析与实物观察激发独立创作。\n- **教学服务承诺**：每幅作品建立成长电子档案，年度精选作品装裱参展并汇编个人作品集。",
    stages: [
      ["观察与色彩感知", 4, ["认识冷暖色调与邻近色、对比色搭配规律", "学会从自然物象中提取线条与造型特征", "建立专注完整的创作习惯"]],
      ["多元媒材创作", 4, ["探索水彩、丙烯、版画、轻粘土与拼贴综合技法", "学习前景、中景、远景的空间构图关系", "完成主题绘本故事系列创作"]],
      ["年度画展作品集", 4, ["独立构思并完成 2–3 幅大尺幅参展代表作", "结合自然采风写生积累鲜活素材", "整理个人年度艺术成长作品册"]],
    ],
    courses: [
      { stageIdx: 0, name: "色彩与造型启发主题课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 220 },
      { stageIdx: 1, name: "综合媒材与绘本创作课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 220 },
      { stageIdx: 1, name: "名画赏析与立体手工坊", freq: "每月 1 次 · 主题工坊", minutes: 90, mode: "per_unit", qty: 4, price: 240 },
      { stageIdx: 2, name: "参展大尺幅主题创作课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 240 },
      { stageIdx: 2, name: "自然采风写生与装帧工坊", freq: "阶段主题半日写生", minutes: 120, mode: "per_unit", qty: 4, price: 260 },
    ],
    timeline: [[3, "other", "户外自然采风写生周"], [7, "competition", "阶段主题画作甄选"], [11, "performance", "阶段主题画展与作品集装帧"]],
  },
  {
    title: "书法国画素养进阶方案",
    prefSubject: "calligraphy_art",
    fallbackSubject: "art_interest",
    packId: "stp_folio",
    styleLabel: "宣纸黑金",
    thumb: "is-gallery",
    tag: "书画素养 · 考级",
    direction: "软硬笔书法与国画审美",
    miniLines: ["① 执笔坐姿与基本笔画", "② 偏旁间架结构", "③ 经典碑帖章法创作"],
    miniFoot: "软硬笔书法精品课 48节 + 国画审美课 12节",
    desc: "执笔坐姿与基本笔画 → 偏旁间架结构 → 经典碑帖章法创作 · 卷面与国风双修",
    assessment: "学员书写态度认真，能够静心临习。当前需重点矫正执笔指实掌虚要领与坐姿习惯，加强基本笔画起行收笔力度及字形重心平衡感。",
    scores: [["执笔坐姿", 4, 5], ["笔画控笔", 4, 5], ["间架结构", 3, 5], ["静心专注", 5, 5]],
    tags: ["硬笔软笔", "正姿控笔", "碑帖章法"],
    strategy: "- **正姿控笔与实用卷面兼顾**：经典碑帖审美临习结合日常作业整洁度训练，书画同源滋养静气。\n- **教学服务承诺**：定期对比存档书写前后进步页，支持书画等级测评与书法条幅作品装裱展示。",
    stages: [
      ["执笔坐姿与基本笔画", 4, ["稳固双姿标准，养成手眼距离与呼吸配合习惯", "掌握横竖撇捺点折钩提八类核心笔画笔法", "提升运笔轻重缓急控制力"]],
      ["偏旁间架结构", 4, ["系统掌握左右、上下、包围等常见部首比例规律", "建立字内布白匀称与重心平稳意识", "日常汉字书写整洁度显著提升"]],
      ["经典碑帖章法创作", 4, ["临习经典楷书碑帖选字并理解古诗文章法布局", "融合传统水墨花鸟审美体验", "独立完成书画装裱作品与考级创作"]],
    ],
    courses: [
      { stageIdx: 0, name: "正姿控笔与基本笔画课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 200 },
      { stageIdx: 1, name: "偏旁部首与间架结构课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 200 },
      { stageIdx: 1, name: "水墨笔意审美初探课", freq: "隔周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 6, price: 220 },
      { stageIdx: 2, name: "经典碑帖临创精修课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 210 },
      { stageIdx: 2, name: "国画花鸟与作品装裱课", freq: "隔周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 6, price: 220 },
    ],
    timeline: [[3, "other", "首阶段控笔进步对比展"], [7, "grade_exam", "中期书画等级能力测评"], [11, "performance", "年度书画雅集作品联展"]],
  },
  {
    title: "少儿舞蹈形体考级方案",
    prefSubject: "dance_interest",
    fallbackSubject: "music_interest",
    packId: "stp_stage",
    styleLabel: "舞台聚光",
    thumb: "is-rose",
    tag: "舞蹈形体 · 展演",
    direction: "中国舞 / 芭蕾形体与考级",
    miniLines: ["① 体态软开度启蒙", "② 考级组合训练", "③ 剧目舞台剧场汇演"],
    miniFoot: "中国舞/芭蕾主课 48节 + 考级与剧目排练 12节",
    desc: "体态软开度启蒙 → 考级组合训练 → 剧目舞台剧场汇演 · 科学训练挺拔气质",
    assessment: "学员乐感灵动、肢体协调性与模仿欲强。现阶段遵循少儿骨骼发育规律，循序渐进开展挺拔体态、肩胸腰腿柔韧度及舞蹈方位韵律训练。",
    scores: [["肢体协调", 4, 5], ["音乐律动", 5, 5], ["柔韧体态", 4, 5], ["表情表现力", 4, 5]],
    tags: ["挺拔体态", "科学软开", "剧目展演"],
    strategy: "- **科学安全形体训练**：严循年龄段生理特点开展软开度与核心力量练习，杜绝过度强压。\n- **教学服务承诺**：考级组合扎实达标，年度剧目排练登上专业舞台，定格成长影像。",
    stages: [
      ["体态软开度启蒙", 4, ["改善含胸扣肩习惯，塑造修长挺拔站姿坐姿", "科学开展脚背、肩胸与胯部柔韧启蒙训练", "熟悉舞台八个方位与基础舞步律动"]],
      ["考级组合训练", 4, ["系统学习对应级别全套地面与中间考级组合", "强化动作规范度、呼吸韵律与音乐卡点", "顺利完成阶段考级测评"]],
      ["剧目舞台剧场汇演", 4, ["排练完整群舞或小剧目作品，学习队形调度配合", "提升眼神情绪传达与舞台自信感染力", "参与年度剧院专场汇演"]],
    ],
    courses: [
      { stageIdx: 0, name: "挺拔体态与科学软开基训课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 190 },
      { stageIdx: 1, name: "舞蹈考级标准组合训练课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 190 },
      { stageIdx: 1, name: "考前模拟合成强化课", freq: "考前专项强化指导", minutes: 90, mode: "per_unit", qty: 4, price: 210 },
      { stageIdx: 2, name: "成品舞蹈剧目表现力主课", freq: "每周 1 次 · 90分钟", minutes: 90, mode: "per_unit", qty: 16, price: 200 },
      { stageIdx: 2, name: "舞台队形调度与彩排合成课", freq: "展演前集中联排", minutes: 90, mode: "per_unit", qty: 8, price: 210 },
    ],
    timeline: [[3, "other", "首阶段家长开放日基训展示"], [7, "grade_exam", "中期舞蹈考级达标测评"], [11, "performance", "年度剧场舞蹈专场汇演"]],
  },
  {
    title: "艺考专业集训定制方案",
    prefSubject: "art_exam",
    fallbackSubject: "art_exam",
    packId: "stp_folio",
    styleLabel: "学院黑金",
    thumb: "is-navy",
    tag: "艺考升学 · 集训",
    direction: "省统考与名校校考专项集训",
    miniLines: ["① 专业基础重塑", "② 省统考高分突破", "③ 名校校考冲刺"],
    miniFoot: "三阶段系统集训 2期 + 名师1v1与校考冲刺 44节",
    desc: "专业基础重塑 → 省统考高分突破 → 名校校考冲刺 · 含阶段模考与院校梯度规划",
    assessment: "学员具备良好专业潜质与升学目标意识，当前需系统梳理省统考评分核心采分点，补齐造型结构/专项基本功短板，强化限时应试稳定发挥能力。",
    scores: [["专业基本功", 4, 5], ["审美品位", 4, 5], ["限时完整度", 3, 5], ["应试抗压", 4, 5]],
    tags: ["艺考升学", "统考突破", "校考定制"],
    strategy: "- **统考稳底+校考拔高**：紧扣本省最新统考考纲夯实高分卷标准，按冲刺/主申/保底三档定制校考方案。\n- **教学服务承诺**：定期全真限时模拟联考并逐卷复盘讲评，建立一人一档升学跟踪进度表。",
    stages: [
      ["专业基础重塑", 3, ["全面诊断专业薄弱环节，重构科学观察与表现方法", "高密度专项课题训练夯实核心科目造型与表现基础", "建立高标准审美观与规范作答流程"]],
      ["省统考高分突破", 4, ["对标省统考高分档评分细则开展模块化攻坚", "每周限时模拟训练，解决时间分配与画面/曲目完整度问题", "多轮全真统考模考稳步提分"]],
      ["名校校考冲刺", 2, ["结合文化课预估成绩与专业优势锁定目标院校清单", "针对目标院校历年命题风格进行小灶定向突破", "全程跟进报名确认、备考状态调整与复试指导"]],
    ],
    courses: [
      { stageIdx: 0, name: "专业基础重塑集训主课", freq: "首阶段系统集训 · 含周测讲评", minutes: 180, mode: "per_term", qty: 1, teachingUnits: 48, price: 8800 },
      { stageIdx: 0, name: "薄弱科目1v1定向补强课", freq: "每周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 12, price: 420 },
      { stageIdx: 1, name: "省统考高分攻坚集训主课", freq: "第二阶段模块化攻坚 · 含全真模考", minutes: 180, mode: "per_term", qty: 1, teachingUnits: 64, price: 11800 },
      { stageIdx: 1, name: "主专业名师1v1拔高小灶", freq: "隔周 1 次 · 60分钟", minutes: 60, mode: "per_unit", qty: 8, price: 450 },
      { stageIdx: 2, name: "目标名校校考冲刺小班课", freq: "按目标院校命题定向训练", minutes: 180, mode: "per_unit", qty: 16, price: 380 },
      { stageIdx: 2, name: "校考定校与复试1v1指导", freq: "考前专项模拟与状态精调", minutes: 60, mode: "per_unit", qty: 8, price: 480 },
    ],
    timeline: [[2, "art_exam", "首阶段专业能力分档测评"], [5, "art_exam", "全真模拟联考测评"], [7, "art_exam", "目标院校冲刺定校"]],
  },
];

async function yxhFetchPages(path, maxPages = 3, pageSize = 200) {
  const out = [];
  const seen = new Set();
  const sep = path.includes("?") ? "&" : "?";
  for (let i = 0; i < maxPages; i++) {
    const res = await api(path + sep + "limit=" + pageSize + "&offset=" + i * pageSize).catch(() => null);
    const batch = res?.items || res?.records || [];
    for (const x of batch) {
      const id = x?.id;
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      out.push(x);
    }
    const total = Number(res?.total);
    if (batch.length < pageSize || (Number.isFinite(total) && out.length >= total)) break;
  }
  return out;
}

function yxhAddPickerFilter(partEl, selectName, allOptions, placeholder) {
  const sel = partEl?.querySelector('select[name="' + selectName + '"]');
  if (!sel || allOptions.length <= 8) return;
  const search = el("input", null, {
    type: "search",
    class: "yxh-picker-search",
    placeholder,
    "aria-label": placeholder,
  });
  partEl.prepend(search);
  search.addEventListener("input", () => {
    const kw = search.value.trim().toLowerCase();
    const cur = sel.value;
    const matched = kw ? allOptions.filter(([, label]) => String(label).toLowerCase().includes(kw)) : allOptions;
    const nextOpts = matched.length ? matched : allOptions;
    sel.replaceChildren(...nextOpts.map(([val, label]) => el("option", label, { value: val })));
    if (nextOpts.some(([val]) => val === cur)) sel.value = cur;
    else if (nextOpts[0]) sel.value = nextOpts[0][0];
  });
}

async function yxhLoadPartyData(preset = {}) {
  const [rawStudents, rawLeads, subjects] = await Promise.all([
    yxhFetchPages("data/students"),
    enabled("leads") ? yxhFetchPages("tools/leads") : Promise.resolve([]),
    api("settings/subjects").catch(() => []),
  ]);
  const list = [...rawStudents];
  const leadList = rawLeads.filter((x) => (x.stage !== "enrolled" && x.stage !== "lost" && !x.student_id) || (preset?.lead_id && x.id === preset.lead_id));
  if (preset?.student_id && !list.some((s) => s.id === preset.student_id)) {
    const single = await api("data/students/" + encodeURIComponent(preset.student_id))
      .then((x) => x?.record || x)
      .catch(() => null);
    if (single?.id) list.unshift(single);
  }
  if (preset?.lead_id && !leadList.some((x) => x.id === preset.lead_id)) {
    const single = await api("tools/leads/" + encodeURIComponent(preset.lead_id))
      .then((x) => x?.record || x)
      .catch(() => null);
    if (single?.id) leadList.unshift(single);
  }
  return { list, leadList, subjects };
}

async function yxhStarterPlan(tpl, again, preset = {}) {
  const { panel, close } = drawer("用模板创建 · " + tpl.title),
    form = el("form", null, { class: "yxh-newplan" });
  form.append(el("p", "选择评测学生或直接填写潜在学生信息，建好后自动填入三阶段路径、测评维度与可编辑课程报价。", { class: "v-muted" }));
  const { list, leadList, subjects } = await yxhLoadPartyData(preset);
  const modes = [
    ["prospect", "潜在学生（评测未建档）"],
    ...(leadList.length ? [["lead", "已有线索"]] : []),
    ...(list.length ? [["student", "正式学员"]] : []),
  ];
  const wantMode = preset?.party || (preset?.student_id ? "student" : preset?.lead_id ? "lead" : "");
  let mode = modes.some(([k]) => k === wantMode) ? wantMode : "prospect";
  const seg = el("div", null, { class: "yxh-seg", role: "radiogroup", "aria-label": "方案给谁" });
  const parts = {};
  const sync = () => {
    for (const [k] of modes) {
      seg.querySelector('[data-k="' + k + '"]').setAttribute("aria-checked", String(k === mode));
      parts[k].hidden = k !== mode;
      for (const i of parts[k].querySelectorAll("input,select,textarea")) i.disabled = k !== mode;
    }
  };
  for (const [k, t] of modes) {
    const b = el("button", t, { type: "button", role: "radio", "data-k": k, class: "yxh-seg-b" });
    b.addEventListener("click", () => ((mode = k), sync()));
    seg.append(b);
  }
  form.append(seg);
  parts.prospect = el("div", null, { class: "yxh-part" });
  field(parts.prospect, "学员姓名", "p_name", "text", "");
  field(parts.prospect, "年龄 / 年级", "p_grade", "text", "", false);
  field(parts.prospect, "家长称呼", "p_parent_name", "text", "", false);
  field(parts.prospect, "家长手机", "p_parent_phone", "tel", "", false);
  field(parts.prospect, "意向方向", "p_direction", "text", tpl.direction, false);
  if (enabled("leads", "create")) yxsCheck(parts.prospect, "同时生成一条跟进线索", "create_lead", true);
  form.append(parts.prospect);
  if (leadList.length) {
    parts.lead = el("div", null, { class: "yxh-part" });
    const leadOpts = leadList.map((x) => [x.id, x.name + (x.grade ? " · " + x.grade : "") + (x.phone_last4 ? " · 尾号 " + x.phone_last4 : "")]);
    const initLeadId = preset?.lead_id && leadList.some((x) => x.id === preset.lead_id) ? preset.lead_id : leadList[0].id;
    yxsSelect(parts.lead, "选择已有线索", "lead_id", leadOpts, initLeadId);
    yxhAddPickerFilter(parts.lead, "lead_id", leadOpts, "搜索线索姓名或尾号…");
    form.append(parts.lead);
  }
  if (list.length) {
    parts.student = el("div", null, { class: "yxh-part" });
    const stuOpts = list.map((s) => [s.id, s.name + (s.grade ? " · " + s.grade : "")]);
    const initStuId = preset?.student_id && list.some((s) => s.id === preset.student_id) ? preset.student_id : list[0].id;
    yxsSelect(parts.student, "选择正式学员", "student_id", stuOpts, initStuId);
    yxhAddPickerFilter(parts.student, "student_id", stuOpts, "搜索学员姓名…");
    form.append(parts.student);
  }
  sync();
  field(form, "方案标题", "title", "text", tpl.title);
  submit(form, "生成方案并打开编辑器", async (d) => {
    const hasPref = subjects.some((s) => s.key === tpl.prefSubject);
    const chosenSubject = hasPref ? tpl.prefSubject : tpl.fallbackSubject || "music_interest";
    if (!subjects.length || !subjects.some((s) => s.key === chosenSubject)) {
      await api("settings/subjects", "POST", { key: chosenSubject }).catch(() => {});
    }
    const body = { subject: chosenSubject, title: d.title.trim() || tpl.title };
    let name = "",
      grade = "",
      dir = tpl.direction;
    if (mode === "student") {
      body.student_id = d.student_id;
      const s = list.find((x) => x.id === d.student_id);
      name = s?.name || "";
      grade = s?.grade || "";
    } else if (mode === "lead") {
      body.lead_id = d.lead_id;
      const l = leadList.find((x) => x.id === d.lead_id);
      name = l?.name || "";
      grade = l?.grade || "";
    } else {
      name = d.p_name.trim() || "评测学员";
      grade = d.p_grade.trim();
      dir = d.p_direction.trim() || tpl.direction;
      body.prospect = { name, grade, parent_name: d.p_parent_name.trim(), parent_phone: d.p_parent_phone.replace(/\s+/g, ""), direction: dir, notes: "" };
      body.create_lead = d.create_lead === "on";
    }
    if (body.title === tpl.title && name) body.title = name + " · " + tpl.title;
    const p = await api("plans", "POST", body);
    try {
      const full = await api("plans/" + encodeURIComponent(p.id));
      const doc = yxp2Body(full);
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
      const startMonth = today.slice(0, 7);
      doc.title = body.title;
      doc.style = { ...doc.style, pack_id: tpl.packId || "stp_folio", pack_version: "1.0.0" };
      doc.meta = { ...doc.meta, start_month: startMonth };
      doc.modules.basic = { ...doc.modules.basic, student_name: name || doc.modules.basic.student_name || "", grade: grade || doc.modules.basic.grade || "", plan_date: today, direction: dir, cover_visible: true, cover_eyebrow: tpl.tag, cover_subtitle: tpl.miniLines.join(" · ") };
      doc.modules.assessment = { ...doc.modules.assessment, visible: true, text: tpl.assessment, scores: tpl.scores.map(([label, value, max]) => ({ id: yxp2Tmp("sc"), label, value, max })), tags: [...tpl.tags] };
      doc.modules.strategy = { ...doc.modules.strategy, visible: true, title: "培养策略与教学承诺", text: tpl.strategy };
      let offset = 0;
      const stages = tpl.stages.map(([sname, dur, goals]) => {
        const sm = yxp2AddMonth(startMonth, offset);
        const em = yxp2AddMonth(startMonth, offset + dur - 1);
        offset += dur;
        return { key: yxp2Tmp("stage"), name: sname, stage_type_id: null, start_month: sm, end_month: em, teaching_weeks: null, weeks_note: "", goals: [...goals], nodes: [], node_tags: [] };
      });
      doc.modules.path = { ...doc.modules.path, visible: true, stages };
      doc.modules.courses = {
        ...doc.modules.courses,
        visible: true,
        stage_settings: [],
        groups: [],
        lines: tpl.courses.map((c) => ({
          line_id: yxp2Tmp("ln"),
          stage_key: stages[c.stageIdx]?.key || stages[0]?.key || null,
          group_id: null,
          pricing_source: "manual",
          course_id: null,
          origin_course_id: null,
          name: c.name,
          name_en: "",
          frequency_text: c.freq,
          minutes: c.minutes ?? null,
          billing_mode: c.mode || "per_unit",
          qty: { [YXP2_BILL[c.mode || "per_unit"][0]]: c.qty },
          teaching_units: c.teachingUnits ?? null,
          manual_unit_price: c.price,
          price_tbd: false,
          units_per_package: c.mode === "package" ? 10 : null,
          optional: false,
          note: "",
          includes: [],
          ai_filled: false,
        })),
      };
      doc.modules.timeline = {
        ...doc.modules.timeline,
        visible: true,
        items: tpl.timeline.map(([mOff, type, tname]) => ({ id: yxp2Tmp("tl"), date: yxp2AddMonth(startMonth, mOff) + "-15", name: tname, type, note: "", source_key: null })),
      };
      doc.modules.fees = { ...doc.modules.fees, visible: true, note: "支持按阶段或学期办理缴费；课程排期可根据学员实际进度灵活微调。" };
      if (doc.modules.goals) doc.modules.goals = { ...doc.modules.goals, visible: true };
      if (doc.modules.photos) doc.modules.photos = { ...doc.modules.photos, visible: true };
      await api("plans/" + encodeURIComponent(p.id), "PUT", {
        version: full.version,
        doc,
        ...(Number.isInteger(full.price_list_rev) && full.price_list_rev > 0 ? { expected_price_list_rev: full.price_list_rev } : {}),
      });
    } catch (err) {
      console.warn("starter plan populate failed:", err);
      notice("模板预设内容写入未完成，可在编辑器中核对补充");
    }
    await close();
    await yxPlanEditor(p.id, again, { party: mode, party_name: name });
  });
  panel.append(form);
}

// 新建方案（v0.4.0）：三种来源——已有学员 / 已有线索 / 新的意向学员（可同时生成线索）。
// 一般是先咨询出方案、签约后才建档，所以默认“新意向”。
async function yxhTemplateDoc(pv, subject) {
  if (subject !== pv.doc.subject) throw Error("模板学科与所选学科不一致，请选择模板对应的学科。");
  const doc = yxClone(pv.doc);
  const blocking = pv.checks?.blocking || [];
  if (blocking.some(x => x.code !== "course_unavailable")) throw Error(blocking.map(x => x.text).join("；"));
  if (blocking.length) {
    const ids = new Set(blocking.map(x => x.line_id));
    const lines = doc.modules.courses.lines.filter(x => ids.has(x.line_id));
    if (!(await UI.confirm({ title: "确认将不可用课程改为自由课程？", consequence: lines.map(x => x.name || "未命名课程").join("、") + "：本机构尚未启用或定价。继续会将这些课程明确改为自由课程并标记“价格另议”，保留数量；请在编辑器核对。也可取消，先在课程设置中启用并定价。" }))) return null;
    for (const line of lines) {
      line.origin_course_id = line.course_id;
      line.pricing_source = "manual";
      line.course_id = null;
      line.manual_unit_price = null;
      line.price_tbd = true;
      delete line.snapshot;
    }
  }
  return doc;
}

async function yxhNewPlan(again, preset = {}) {
  const { panel, close } = drawer("新建课程方案"),
    form = el("form", null, { class: "yxh-newplan" });
  const { list, leadList, subjects } = await yxhLoadPartyData(preset);
  if (!subjects.length) {
    panel.append(
      el("p", "还没有可用的学科。请先在“课程与教室 › 报价课程与价目表”里导入学科包，再来建方案。", { class: "v-muted" }),
      button("去导入学科包", async () => {
        await close();
        location.hash = "courses-quote";
      }, "primary"),
    );
    return;
  }
  const modes = [["prospect", "新的意向学员"], ...(leadList.length ? [["lead", "从线索选"]] : []), ...(list.length ? [["student", "已有学员"]] : [])];
  const wantMode = preset?.party || (preset?.student_id ? "student" : preset?.lead_id ? "lead" : "");
  let mode = modes.some(([k]) => k === wantMode) ? wantMode : "prospect";
  const seg = el("div", null, { class: "yxh-seg", role: "radiogroup", "aria-label": "方案给谁" });
  const parts = {};
  const sync = () => {
    for (const [k] of modes) {
      seg.querySelector('[data-k="' + k + '"]').setAttribute("aria-checked", String(k === mode));
      parts[k].hidden = k !== mode;
      for (const i of parts[k].querySelectorAll("input,select,textarea")) i.disabled = k !== mode;
    }
  };
  for (const [k, t] of modes) {
    const b = el("button", t, { type: "button", role: "radio", "data-k": k, class: "yxh-seg-b" });
    b.addEventListener("click", () => ((mode = k), sync()));
    seg.append(b);
  }
  form.append(seg);
  // 新意向
  parts.prospect = el("div", null, { class: "yxh-part" });
  field(parts.prospect, "学员姓名", "p_name", "text", "");
  field(parts.prospect, "年级", "p_grade", "text", "", false);
  field(parts.prospect, "家长称呼", "p_parent_name", "text", "", false);
  field(parts.prospect, "家长手机", "p_parent_phone", "tel", "", false);
  field(parts.prospect, "意向方向", "p_direction", "text", "", false);
  field(parts.prospect, "备注", "p_notes", "text", "", false);
  if (enabled("leads", "create")) yxsCheck(parts.prospect, "同时生成一条线索", "create_lead", true, "方便在“线索”里继续跟进；不勾选则只保存在这份方案里。");
  parts.prospect.append(el("p", "签约后可以在方案里一键“转为正式学员”。", { class: "v-muted yxh-hint" }));
  form.append(parts.prospect);
  if (leadList.length) {
    parts.lead = el("div", null, { class: "yxh-part" });
    const leadOpts = leadList.map((x) => [x.id, x.name + (x.grade ? " · " + x.grade : "") + (x.phone_last4 ? " · 尾号 " + x.phone_last4 : "")]);
    const initLeadId = preset?.lead_id && leadList.some((x) => x.id === preset.lead_id) ? preset.lead_id : leadList[0].id;
    yxsSelect(parts.lead, "线索", "lead_id", leadOpts, initLeadId);
    yxhAddPickerFilter(parts.lead, "lead_id", leadOpts, "搜索线索姓名或尾号…");
    form.append(parts.lead);
  }
  if (list.length) {
    parts.student = el("div", null, { class: "yxh-part" });
    const stuOpts = list.map((s) => [s.id, s.name + (s.grade ? " · " + s.grade : "")]);
    const initStuId = preset?.student_id && list.some((s) => s.id === preset.student_id) ? preset.student_id : list[0].id;
    yxsSelect(parts.student, "学员", "student_id", stuOpts, initStuId);
    yxhAddPickerFilter(parts.student, "student_id", stuOpts, "搜索学员姓名…");
    form.append(parts.student);
  }
  sync();
  yxsSelect(form, "学科", "subject", subjects.map((x) => [x.key, YXS_SUBJECT?.[x.key] || x.name || x.key]), subjects[0]?.key || "");
  field(form, "方案标题", "title", "text", "学习方案");
  // v0.5：可以从本机构模板或平台示例开始
  const tpls = await api("plan-templates?origin=all&limit=100").catch(() => ({ items: [] }));
  const tlist = tpls.items || [];
  if (tlist.length) yxsSelect(form, "从模板开始（可选）", "template_id", [["", "空白方案"], ...tlist.map((t) => [t.id, (t.origin === "platform" ? "示例 · " : "") + t.name + (t.applicability?.grades?.length ? " · " + t.applicability.grades.join("、") : "")])], "");
  form.elements.template_id?.addEventListener("change", () => {
    const subject = tlist.find(t => t.id === form.elements.template_id.value)?.applicability?.subject;
    if (subject) form.elements.subject.value = subject;
  });
  submit(form, "建好并打开", async (d) => {
    const body = { subject: d.subject, title: d.title.trim() || "学习方案" };
    let name = "";
    if (mode === "student") (body.student_id = d.student_id), (name = list.find((s) => s.id === d.student_id)?.name || "");
    else if (mode === "lead") (body.lead_id = d.lead_id), (name = leadList.find((x) => x.id === d.lead_id)?.name || "");
    else {
      name = d.p_name.trim();
      body.prospect = { name, grade: d.p_grade.trim(), parent_name: d.p_parent_name.trim(), parent_phone: d.p_parent_phone.replace(/\s+/g, ""), direction: d.p_direction.trim(), notes: d.p_notes.trim() };
      body.create_lead = d.create_lead === "on";
    }
    if (body.title === "学习方案" && name) body.title = name + " · 学习方案";
    let p;
    const tp = tlist.find((t) => t.id === d.template_id);
    if (tp) {
      // 模板实例化：先预览（价格按本机构当前价目表），再带着顾问确认的文档创建；身份信息放在 doc 里
      const pv = await api("plan-templates/" + encodeURIComponent(tp.id) + "/instantiate-preview", "POST", { version: tp.version, shift_months: 0, pricing: "current" });
      const doc = await yxhTemplateDoc(pv, d.subject);
      if (!doc) return;
      doc.title = body.title;
      if (name && doc.modules?.basic) doc.modules.basic.student_name = name;
      for (const k of ["student_id", "lead_id", "prospect", "create_lead"]) if (k in body) doc[k] = body[k];
      for (const k of ["strategy", "timeline", "goals", "photos"]) {
        if (doc.modules?.[k] && doc.modules[k].visible === false) doc.modules[k].visible = true;
      }
      p = await api("plans", "POST", { template: { id: tp.id, version: tp.version, shift_months: 0, pricing: "current" }, doc, expected_price_list_rev: pv.price_list_rev });
      if (pv.checks?.blocking?.length || pv.warnings?.length) notice("模板里有课程需要确认（停用或未定价），请在“课程计划”里看一下");
    } else {
      p = await api("plans", "POST", body);
      try {
        const full = await api("plans/" + encodeURIComponent(p.id));
        if (
          full?.doc_version === 2 &&
          (full.converted_from === 1 || ["strategy", "timeline", "goals", "photos"].some((k) => full.modules?.[k]?.visible === false)) &&
          typeof yxp2Body === "function"
        ) {
          const doc = yxp2Body(full);
          for (const k of ["strategy", "timeline", "goals", "photos"]) {
            if (doc.modules?.[k]) doc.modules[k].visible = true;
          }
          if (name && doc.modules?.basic && !doc.modules.basic.student_name) doc.modules.basic.student_name = name;
          await api("plans/" + encodeURIComponent(p.id), "PUT", {
            version: full.version,
            doc,
            ...(Number.isInteger(full.price_list_rev) && full.price_list_rev > 0 ? { expected_price_list_rev: full.price_list_rev } : {}),
          });
        }
      } catch {}
    }
    await close();
    await yxPlanEditor(p.id, again, { party: mode, party_name: name });
  });
  panel.append(form);
}

// ---------- 课程方案列表 ----------
const yxhPlanState = { status: "", q: "", party: "", tplCollapsed: false };
async function yxPlansPage(c) {
  const st = yxhPlanState,
    V = globalThis.ChannelV2;
  const [data, names] = await Promise.all([api("plans?limit=200"), yxrNames()]);
  const allItems = data.items || [];
  c.replaceChildren();
  c.classList.add("yx-page");

  const bar = el("div", null, { class: "yxs-bar" });
  const tabBtns = [];
  for (const [k, t] of [["", "全部"], ["draft", "草稿"], ["sent", "已发送"], ["signed", "已签约"], ["archived", "已归档"]]) {
    const b = button(t, () => {
      st.status = k;
      for (const btn of tabBtns) btn.setAttribute("aria-pressed", String(btn.dataset.status === st.status));
      renderRows();
    });
    b.dataset.status = k;
    b.setAttribute("aria-pressed", String(st.status === k));
    b.classList.add("yxs-tab");
    tabBtns.push(b);
    bar.append(b);
  }
  const q = el("input", null, { type: "search", placeholder: "搜方案标题", "aria-label": "搜索方案" });
  q.value = st.q;
  q.addEventListener("input", () => {
    st.q = q.value.trim();
    renderRows();
  });
  q.addEventListener("change", () => {
    st.q = q.value.trim();
    renderRows();
  });
  const who = el("select", null, { "aria-label": "方案对象", class: "yxh-party-filter" });
  for (const [k, t] of [["", "全部对象"], ["student", "正式学员"], ["lead", "线索"], ["prospect", "意向（未建档）"]]) who.append(el("option", t, { value: k }));
  who.value = st.party;
  who.addEventListener("change", () => {
    st.party = who.value;
    renderRows();
  });
  const inPage = !!c.closest?.(".v-content") && typeof vHead !== "undefined" && !!vHead?.bar;
  if (inPage) {
    bar.append(el("span", null, { class: "v-spacer" }), who, q);
    bar.classList.add("is-hoisted");
    vHead.bar(bar);
    vHead.actions(
      enabled("plans", "write") ? button("模板库", () => yxhTemplates()) : null,
      enabled("plans", "write") ? button("＋ 新建方案", () => yxhNewPlan(() => yxPlansPage(c)), "primary") : null,
    );
  } else {
    bar.append(el("span", null, { class: "v-spacer" }), who, q);
    if (enabled("plans", "write")) bar.append(button("模板库", () => yxhTemplates()), button("＋ 新建方案", () => yxhNewPlan(() => yxPlansPage(c)), "primary"));
    c.append(bar);
  }

  // 1. 顶部 4 格方案转化漏斗 KPI
  const activePlans = allItems.filter((p) => p.status !== "archived");
  const sentCount = allItems.filter((p) => p.status === "sent").length;
  const signedCount = allItems.filter((p) => p.status === "signed").length;
  const estAmount = activePlans.reduce((sum, p) => sum + Number(p.total_amount ?? p.amount ?? p.total?.amount ?? p.total?.known_amount ?? 0), 0);
  const kpis = el("div", null, { class: "yx-studio-kpis" });
  for (const [label, val, sub] of [
    ["全部评测方案", String(allItems.length), "草稿 " + allItems.filter((p) => p.status === "draft").length + " · 活跃方案 " + activePlans.length],
    ["已发送待签约", String(sentCount), "待顾问回访跟进家长反馈"],
    ["已签约转化", String(signedCount), sentCount + signedCount ? "发送后签约率 " + Math.round((signedCount / (sentCount + signedCount)) * 100) + "%" : "发送给家长后可一键签约"],
    ["方案预估总额", yxpMoney(estAmount), "在途与已签方案报价总额"],
  ]) {
    const card = el("div", null, { class: "yx-studio-kpi" });
    card.append(el("span", label, { class: "yx-studio-kpi-label" }), el("strong", val, { class: "yx-studio-kpi-val yx-num" }), el("small", sub, { class: "yx-studio-kpi-sub" }));
    kpis.append(card);
  }
  c.append(kpis);

  // 2. 6 套微缩 A4 视觉学科方案模板画廊
  if (enabled("plans", "write")) {
    const tplSec = el("section", null, { class: "yx-tpl-section is-plans" + (st.tplCollapsed ? " is-collapsed" : "") });
    const tplHead = el("div", null, { class: "yx-tpl-head" });
    const tplGrid = el("div", null, { class: "yx-tpl-grid is-six" });
    tplGrid.hidden = !!st.tplCollapsed;
    const renderTplHead = () => {
      const toggleBtn = button(st.tplCollapsed ? "展开 6 套模板" : "收起模板", () => {
        st.tplCollapsed = !st.tplCollapsed;
        tplSec.classList.toggle("is-collapsed", st.tplCollapsed);
        tplGrid.hidden = st.tplCollapsed;
        renderTplHead();
      });
      toggleBtn.classList.add("yx-tpl-toggle");
      toggleBtn.setAttribute("aria-expanded", String(!st.tplCollapsed));
      tplHead.replaceChildren(
        el("h2", "从六大专业评测方案模板快速创建"),
        el("span", "支持潜在学生直接评测出方案，全部阶段、课程与单价均可自由修改", { class: "v-muted" }),
        el("span", null, { class: "v-spacer" }),
        toggleBtn,
      );
    };
    renderTplHead();
    for (const tpl of YXH_PLAN_STARTERS) {
      const card = el("button", null, { type: "button", class: "yx-tpl-card" });
      const thumb = el("div", null, { class: "yx-tpl-thumb " + tpl.thumb });
      const miniHead = el("div", null, { class: "yx-tpl-mini-head" });
      miniHead.append(el("span", tpl.tag, { class: "yx-tpl-mini-tag" }), el("span", tpl.styleLabel, { class: "yx-tpl-mini-style" }));
      const lines = el("div", null, { class: "yx-tpl-mini-lines" });
      for (const ln of tpl.miniLines) lines.append(el("span", ln, { class: "yx-tpl-mini-line" }));
      thumb.append(miniHead, lines, el("span", tpl.miniFoot, { class: "yx-tpl-mini-foot" }));
      const meta = el("div", null, { class: "yx-tpl-meta" });
      meta.append(el("strong", tpl.title, { class: "yx-tpl-title" }), el("p", tpl.desc, { class: "yx-tpl-desc" }), el("span", "使用此模板 ›", { class: "yx-tpl-cta" }));
      card.append(thumb, meta);
      card.addEventListener("click", () => yxhStarterPlan(tpl, () => yxPlansPage(c)));
      tplGrid.append(card);
    }
    tplSec.append(tplHead, tplGrid);
    c.append(tplSec);
  }

  // 3. 课程方案富卡片列表
  const host = el("div");
  c.append(host);
  function renderRows() {
    const kw = st.q.toLowerCase();
    const filtered = allItems.filter((p) => {
      if (st.status && p.status !== st.status) return false;
      if (st.party && p.party !== st.party) return false;
      if (!kw) return true;
      const whoName = p.party_name || names?.get(p.student_id) || "";
      return String(p.title || "").toLowerCase().includes(kw) || String(whoName).toLowerCase().includes(kw);
    });
    const box = V.panel("课程方案 · " + filtered.length + " 份");
    if (!filtered.length) {
      const hasFilter = !!(st.status || st.q || st.party);
      box.append(
        UI.empty({
          text: hasFilter ? "没有符合筛选条件的课程方案。" : "还没有课程方案，可从空白或学科模板快速创建。",
          action: hasFilter
            ? {
                label: "清空筛选",
                onSelect: () => {
                  st.status = "";
                  st.q = "";
                  st.party = "";
                  q.value = "";
                  who.value = "";
                  for (const btn of tabBtns) btn.setAttribute("aria-pressed", String(btn.dataset.status === ""));
                  renderRows();
                },
              }
            : enabled("plans", "write")
              ? { label: "立即创建首份方案", onSelect: () => yxhNewPlan(() => yxPlansPage(c)) }
              : undefined,
        }),
      );
    } else {
      for (const p of filtered) box.append(yxhPlanRow(p, () => yxPlansPage(c), names));
    }
    host.replaceChildren(box);
  }
  renderRows();
  const pendingOpen = await globalThis.ChannelTrialCoach?.consumeOpen?.("yx-plans");
  if (pendingOpen?.id && typeof yxPlanEditor === "function") {
    st.status = "";
    st.q = "";
    st.party = "";
    q.value = "";
    who.value = "";
    for (const btn of tabBtns) btn.setAttribute("aria-pressed", String(btn.dataset.status === ""));
    renderRows();
    let exists = allItems.some((p) => p.id === pendingOpen.id);
    if (!exists) {
      try {
        const fetched = await api("plans/" + encodeURIComponent(pendingOpen.id));
        exists = !!fetched?.id;
      } catch {
        exists = false;
      }
    }
    if (exists) void yxPlanEditor(pendingOpen.id, () => yxPlansPage(c));
    else globalThis.ChannelTrialCoach?.showMissing?.(c, "yx-plans");
  }
}

// ---------- 日期输入（v0.4.1）----------
// 浏览器自带的日期框年份可以敲 6 位，打快了会被夹到上限（2099），也不好手输。
// 这里把每个 <input type=date|month> 包一层：可见的是文本框，支持 20261117 / 2026-11-17 / 2026.11.17 / 11-17 / 2026年11月17日；
// 原来的日期框隐藏保留（名字、取值、事件都不变），右边的日历按钮打开它的选择器。2099 年及以后显示“长期有效”。
const YXDATE_FAR = "2099-01-01";
function yxDateParse(raw, month) {
  const s = String(raw || "").trim().replace(/[年月/.\s]/g, "-").replace(/日$/, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (!s) return "";
  if (/^长期/.test(String(raw).trim())) return month ? "2099-12" : "2099-12-31";
  const y0 = new Date().getFullYear();
  let y, m, d;
  let r;
  if (month) {
    if ((r = /^(\d{4})-?(\d{1,2})$/.exec(s))) [y, m] = [+r[1], +r[2]];
    else if ((r = /^(\d{1,2})$/.exec(s))) [y, m] = [y0, +r[1]];
    else return null;
    if (m < 1 || m > 12 || y < 1900 || y > 2099) return null;
    return y + "-" + String(m).padStart(2, "0");
  }
  if ((r = /^(\d{4})(\d{2})(\d{2})$/.exec(s)) || (r = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [y, m, d] = [+r[1], +r[2], +r[3]];
  else if ((r = /^(\d{1,2})-(\d{1,2})$/.exec(s)) || (r = /^(\d{2})(\d{2})$/.exec(s))) [y, m, d] = [y0, +r[1], +r[2]];
  else return null;
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null;
  return y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}
function yxDateShow(v) {
  return v && v >= (v.length === 7 ? "2099-01" : YXDATE_FAR) ? "长期有效" : v || "";
}
function yxDateEnhance(input) {
  if (input.dataset.yxDate || input.closest(".yx-date-off")) return;
  input.dataset.yxDate = "1";
  const month = input.type === "month";
  const wrap = document.createElement("span");
  wrap.className = "yx-date" + (input.closest(".ui-field, .field, label, .v-field") ? " is-block" : "");
  const text = document.createElement("input");
  text.type = "text";
  text.inputMode = "numeric";
  text.autocomplete = "off";
  text.className = input.className;
  text.placeholder = month ? "如 2026-11" : "如 2026-11-17";
  for (const a of ["aria-label", "aria-describedby", "title"]) if (input.hasAttribute(a)) text.setAttribute(a, input.getAttribute(a));
  if (input.id) {
    text.id = input.id;
    input.removeAttribute("id");
  }
  const pick = document.createElement("button");
  pick.type = "button";
  pick.className = "yx-date-pick";
  pick.setAttribute("aria-label", "打开日历");
  pick.textContent = "▾";
  input.parentNode.insertBefore(wrap, input);
  wrap.append(text, pick, input);
  input.classList.add("yx-date-native");
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  const syncAttrs = () => {
    text.disabled = input.disabled;
    text.readOnly = input.readOnly;
    pick.disabled = input.disabled || input.readOnly;
    if (input.required) {
      text.required = true;
      input.required = false;
    }
  };
  const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  const show = () => {
    if (document.activeElement !== text) text.value = yxDateShow(desc.get.call(input));
  };
  Object.defineProperty(input, "value", {
    configurable: true,
    get() {
      return desc.get.call(this);
    },
    set(v) {
      desc.set.call(this, v);
      show();
    },
  });
  const commit = () => {
    const raw = text.value.trim();
    const v = yxDateParse(raw, month);
    if (v === null) {
      text.setCustomValidity(month ? "月份格式不对，请写成 2026-11" : "日期格式不对，请写成 2026-11-17 或 20261117");
      text.reportValidity();
      return;
    }
    const lo = input.min, hi = input.max;
    if (v && ((lo && v < lo) || (hi && v > hi && !v.startsWith("2099")))) {
      text.setCustomValidity("超出可选范围" + (lo ? "：最早 " + lo : "") + (hi ? "，最晚 " + hi : ""));
      text.reportValidity();
      return;
    }
    text.setCustomValidity("");
    if (v !== desc.get.call(input)) {
      desc.set.call(input, v);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    text.value = yxDateShow(v);
  };
  text.addEventListener("focus", () => {
    const v = desc.get.call(input);
    if (v && v >= (month ? "2099-01" : YXDATE_FAR)) text.value = "长期有效";
    text.select();
  });
  text.addEventListener("input", () => text.setCustomValidity(""));
  text.addEventListener("blur", commit);
  text.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      commit();
      if (text.validationMessage) e.preventDefault();
    }
  });
  pick.addEventListener("click", () => {
    try {
      input.showPicker();
    } catch {
      text.focus();
    }
  });
  input.addEventListener("change", show);
  new MutationObserver(syncAttrs).observe(input, { attributes: true, attributeFilter: ["disabled", "readonly", "required"] });
  syncAttrs();
  show();
}
function yxDateScan(root) {
  if (root.nodeType !== 1) return;
  if (root.matches?.('input[type="date"], input[type="month"]')) yxDateEnhance(root);
  for (const x of root.querySelectorAll?.('input[type="date"], input[type="month"]') || []) yxDateEnhance(x);
}
if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
  const go = () => {
    yxDateScan(document.body);
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) yxDateScan(n);
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) go();
  else document.addEventListener("DOMContentLoaded", go);
}

// v0.5 机构方案模板库：查看、改名、删除（平台示例只读）
async function yxhTemplates() {
  const { panel } = drawer("方案模板库");
  const draw = async () => {
    panel.replaceChildren(el("p", "在方案编辑器“更多 › 存为本机构模板”里添加。新建方案时可以从模板开始，AI 也会参考这些模板。", { class: "v-muted" }));
    const r = await api("plan-templates?origin=all&limit=100").catch((e) => ({ items: [], err: e.message }));
    if (r.err) return panel.append(el("p", r.err, { class: "v-muted" }));
    if (!r.items.length) return panel.append(UI.empty({ text: "还没有模板" }));
    for (const t of r.items) {
      const row = el("div", null, { class: "yxh-tpl" });
      const tx = el("div");
      tx.append(el("strong", t.name), el("small", [t.origin === "platform" ? "平台示例" : "本机构", t.applicability?.directions?.join("、"), t.applicability?.grades?.join("、"), t.updated_at ? String(t.updated_at).slice(0, 10) : ""].filter(Boolean).join(" · "), { class: "v-muted" }));
      if (t.description) tx.append(el("p", t.description, { class: "v-muted" }));
      row.append(tx);
      if (me?.capabilities?.plan_templates?.write !== false && enabled("plans", "write")) {
        const edit = (copy) => async () => {
          const current = (await api("plan-templates/" + encodeURIComponent(t.id))).template;
          const { panel: editor, close } = drawer(copy ? "另存为本机构模板" : "模板改名");
          const form = el("form");
          field(form, "模板名称", "name", "text", current.name + (copy ? "（副本）" : ""));
          submit(form, copy ? "另存模板" : "保存名称", async d => {
            const payload = { name: d.name.trim(), description: current.description, applicability: current.applicability, doc: current.doc };
            await api(copy ? "plan-templates" : "plan-templates/" + encodeURIComponent(t.id), copy ? "POST" : "PUT", { ...payload, ...(copy ? { source: { template_id: current.id, version: current.version } } : { version: current.version }) });
            await close();
            notice(copy ? "已另存为本机构模板" : "已改名", "success");
            await draw();
          });
          editor.append(form);
        };
        if (!t.readonly && t.origin !== "platform") row.append(button("改名", edit(false)));
        row.append(button("另存为本机构模板", edit(true)));
      }
      if (t.origin !== "platform" && !t.readonly && enabled("plans", "write"))
        row.append(
          button("删除", async () => {
            if (!(await UI.confirm({ title: "删除模板“" + t.name + "”？", consequence: "已经用这个模板做好的方案不受影响。", danger: true }))) return;
            await api("plan-templates/" + encodeURIComponent(t.id), "DELETE", { version: t.version });
            notice("已删除", "success");
            draw();
          }),
        );
      panel.append(row);
    }
  };
  await draw();
}

async function yxhRenderLeadPlans(planSec, row, refresh, closeView) {
  const V = globalThis.ChannelV2;
  planSec.replaceChildren(el("h4", "课程方案"));
  const planList = el("div", null, { class: "v-ld-plans" });
  planList.append(el("p", "正在加载课程方案…", { class: "v-muted v-small" }));
  planSec.append(planList);
  if (enabled("plans", "write")) {
    const planActs = el("div", null, { class: "v-ld-next" });
    planActs.append(
      button("＋ 为该线索出方案", () => {
        yxhNewPlan(refresh, row.student_id ? { party: "student", student_id: row.student_id } : { party: "lead", lead_id: row.id });
      }),
    );
    planSec.append(planActs);
    void closeView;
  }
  try {
    const res = await api("plans?limit=100");
    if (!planList.isConnected) return;
    const linked = (res?.items || []).filter(
      (x) => x.source_lead_id === row.id || x.lead_id === row.id || (row.student_id && x.student_id === row.student_id),
    );
    planList.replaceChildren();
    if (!linked.length) {
      planList.append(el("p", "暂无关联的课程方案。", { class: "v-muted v-small" }));
      return;
    }
    const ST = { draft: ["草稿", "muted"], sent: ["已发送", "info"], signed: ["已签约", "ok"], archived: ["已归档", "muted"] };
    const fmtMoney = (v) =>
      typeof yxpMoney === "function"
        ? yxpMoney(v)
        : "¥" + Number(v || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    for (const p of linked) {
      const line = el("button", null, { type: "button", class: "yxp-item" });
      const st = ST[p.status] || [p.status || "草稿", "muted"];
      const rawAmt = p.total_amount ?? p.amount ?? p.total?.amount;
      const amtStr =
        rawAmt != null
          ? fmtMoney(rawAmt)
          : p.total?.has_tbd
            ? "已确定 " + fmtMoney(p.total?.known_amount || 0) + " + 另议"
            : p.total?.known_amount
              ? fmtMoney(p.total.known_amount)
              : "待报价";
      const who = el("span", null, { class: "yxp-item-main" });
      who.append(
        el("strong", p.title || "学习方案"),
        el(
          "small",
          (p.total?.units ? p.total.units + " 课时 · " : "") +
            amtStr +
            (Number(p.share_visits) > 0 ? " · 分享链打开 " + p.share_visits + " 次" : "") +
            (p.updated_at ? " · 更新于 " + String(p.updated_at).slice(0, 10) : ""),
          { class: "v-muted" },
        ),
      );
      line.append(who, V ? V.chip(st[0], st[1]) : el("span", st[0], { class: "yx-badge" }));
      line.addEventListener("click", () => typeof yxPlanEditor === "function" && yxPlanEditor(p.id, refresh));
      planList.append(line);
    }
  } catch {
    if (planList.isConnected) planList.replaceChildren(el("p", "课程方案加载失败。", { class: "v-muted v-small" }));
  }
}
globalThis.yxhRenderLeadPlans = yxhRenderLeadPlans;

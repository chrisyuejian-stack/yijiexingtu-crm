// 艺界星途 · 成长报告：批次、编辑器、排版（Claude，接口 v0.3.7 §4.5.3、§4.5.4）
// 分数只由人打；AI 只写四段文字建议，人点“采用”再保存。

const YXR_PROGRESS = { not_started: ["未开始", "muted"], draft: ["草稿", "info"], ready: ["完成待发", "warn"], published: ["已发布", "ok"] };
const YXR_STATS = { lessons: ["上课", "次"], attendance: ["出勤", "次"], repertoire_done: ["完成曲目 / 作品", "首"], camp_days: ["集训", "天"], mock_count: ["模拟考", "次"], days_to_exam: ["距统考", "天"] };
const YXR_FIXED = new Set(["mock_count", "days_to_exam"]);
const YXR_TEXTS = [["progress", "这学期的进步", false], ["focus", "还需要加强", false], ["next_goals", "下阶段目标（每行一条）", true], ["home_practice", "在家练习（每行一条）", true], ["teacher_note", "老师寄语", false]];
const YXR_AI_FIELDS = ["progress", "focus", "home_practice", "teacher_note"];
const YXR_GOAL_PRESETS = {
  music: ["完成 2 首新曲目完整连奏", "强化识谱视奏与节奏稳定性", "养成每日 25 分钟慢练习惯", "筹备下一阶段考级与汇报展示"],
  art: ["提升构图比例与造型准确度", "拓展色彩冷暖层次与画面表现力", "完成 4 幅主题创作收入作品集", "加强日常速写观察与线条控制"],
  dance: ["巩固软开度与核心力量控制", "完成新剧目片段连贯呈现", "提升动作舒展度与音乐卡点", "筹备阶段汇报舞台展示"],
  vocal: ["稳定气息支撑与发声共鸣位置", "提升咬字清晰度与作品情感表达", "完成 2 首新作品独立舞台呈现", "增强台风自信与眼神交流"],
};
const yxrCache = { names: null };

async function yxrFetchAllStudents() {
  if (yxIsTeacher()) {
    const r = await api("c3/teacher-students").catch(() => ({ items: [] }));
    const byId = new Map();
    for (const x of r.items || []) {
      const sid = x.student_id || x.id;
      if (sid && !byId.has(sid)) byId.set(sid, { ...x, id: sid });
    }
    return [...byId.values()];
  }
  const out = [];
  const seen = new Set();
  for (let offset = 0; offset < 2000; offset += 200) {
    const r = await api("data/students?limit=200&offset=" + offset).catch(() => null);
    const page = r?.items || r?.records || r?.students || [];
    for (const x of page) {
      const sid = x.student_id || x.id;
      if (sid && !seen.has(sid)) {
        seen.add(sid);
        out.push({ ...x, id: sid });
      }
    }
    if (r?.next_offset != null && r.next_offset > offset) {
      offset = r.next_offset - 200;
      continue;
    }
    if (page.length < 200 || (r?.total != null && out.length >= r.total)) break;
  }
  return out;
}

async function yxrNames() {
  // 老师读“我的学生”接口；员工按每页 200 条分页拉取（最多 2000 名学员），避免超过 200 人后退化为“学员”。
  if (!yxrCache.names)
    yxrCache.names = yxrFetchAllStudents()
      .then((rows) => new Map(rows.map((x) => [x.student_id || x.id, x.name])))
      .catch(() => new Map());
  return yxrCache.names;
}
function yxrTeacherOwns(doc) {
  return !doc?.teacher_id || !me.user?.teacher_id || doc.teacher_id === me.user.teacher_id;
}
function yxrTeacherWriteAllowed(doc) {
  if (!yxIsTeacher() || me.policy?.modules?.growth_reports === false) return false;
  if (!yxrTeacherOwns(doc)) return false;
  const gp = me.permissions?.growth_reports;
  if (Array.isArray(gp)) return gp.includes("write");
  if (gp && typeof gp === "object") return gp.write !== false;
  return true;
}
function yxrCanWrite(doc) {
  if (me.policy?.modules?.growth_reports === false) return false;
  return enabled("growth_reports", "write") || yxrTeacherWriteAllowed(doc);
}
function yxrCanScore(doc) {
  return yxrCanWrite(doc);
}
function yxrCanPublish(doc) {
  if (me.policy?.modules?.growth_reports === false) return false;
  return enabled("growth_reports", "publish") || (yxIsTeacher() && yxrTeacherOwns(doc) && me.policy?.settings?.teacher_can_publish_reports === true);
}
function yxrLoadSugs(batchId) {
  if (!batchId) return {};
  try {
    const raw = sessionStorage.getItem("yxr_sugs_" + batchId);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}
function yxrSaveSugs(batchId, sugs) {
  if (!batchId) return;
  try {
    if (sugs && Object.keys(sugs).length) sessionStorage.setItem("yxr_sugs_" + batchId, JSON.stringify(sugs));
    else sessionStorage.removeItem("yxr_sugs_" + batchId);
  } catch {}
}
function yxrHydrateBatchSugs(batch, sugs) {
  if (!batch) return sugs;
  let dirty = false;
  const bMap = batch.pending_suggestions || batch.suggestions;
  if (Array.isArray(bMap)) {
    for (const sg of bMap) {
      const rid = sg?.target?.report_id || sg?.report_id;
      if (rid && !sugs[rid]) {
        sugs[rid] = sg;
        dirty = true;
      }
    }
  } else if (bMap && typeof bMap === "object") {
    for (const [rid, sg] of Object.entries(bMap)) {
      if (rid && sg && !sugs[rid]) {
        sugs[rid] = sg;
        dirty = true;
      }
    }
  }
  for (const r of batch.reports || []) {
    if (r.pending_suggestion && !sugs[r.id]) {
      sugs[r.id] = r.pending_suggestion;
      dirty = true;
    }
  }
  if (dirty) yxrSaveSugs(batch.id, sugs);
  return sugs;
}
function yxrHasPendingSug(r, sugs) {
  return !!(sugs?.[r.id] || r.has_pending_suggestion || r.pending_suggestion);
}
function yxrNeedsAiDraft(r, sugs) {
  return (r.progress === "not_started" || (r.progress === "draft" && r.has_texts === false)) && !yxrHasPendingSug(r, sugs);
}
async function yxrRunBatchDraft({ batchId, targets, sugs, progressHost, setAbort, onWave }) {
  const list = targets.slice(0, 100);
  const ac = new AbortController();
  setAbort?.(ac);
  const card = el("div", null, { class: "yxr-batch-prog" });
  const top = el("div", null, { class: "yxv-row" });
  const txt = el("strong", "正在起草 0 / " + list.length + " 位…");
  const stopBtn = button("停止", () => {
    stopBtn.disabled = true;
    ac.abort();
  });
  top.append(el("span", "✦", { class: "yxv-ai-logo", "aria-hidden": "true" }), txt, el("span", null, { class: "v-spacer" }), stopBtn);
  const track = el("div", null, { class: "yxh-progress" }),
    fill = el("span");
  fill.style.setProperty("width", "0%");
  track.append(fill);
  card.append(top, track);
  progressHost?.replaceChildren(card);
  const agg = { processed: [], skipped: [], warnings: [], suggestions: [] };
  let aborted = false;
  try {
    for (let i = 0; i < list.length; i += 4) {
      if (ac.signal.aborted) {
        aborted = true;
        break;
      }
      const chunk = list.slice(i, i + 4);
      const res = await yxAi("report/batch-draft", { batch_id: batchId, student_ids: chunk.map((r) => r.student_id) }, false, { signal: ac.signal });
      for (const sg of res.suggestions || []) {
        if (sg?.target?.report_id) sugs[sg.target.report_id] = sg;
      }
      yxrSaveSugs(batchId, sugs);
      agg.processed.push(...(res.processed || []));
      agg.skipped.push(...(res.skipped || []));
      agg.warnings.push(...(res.warnings || []));
      agg.suggestions.push(...(res.suggestions || []));
      const done = Math.min(i + chunk.length, list.length);
      txt.textContent = "正在起草 " + done + " / " + list.length + " 位…";
      fill.style.setProperty("width", Math.round((done / list.length) * 100) + "%");
      onWave?.(done, list.length);
    }
  } catch (e) {
    if (e?.name === "AbortError" || e?.code === "aborted" || ac.signal.aborted) {
      aborted = true;
    } else {
      progressHost?.replaceChildren();
      setAbort?.(null);
      if (agg.processed.length) notice("已完成前 " + agg.processed.length + " 位，后续批次中断：" + e.message);
      else throw e;
    }
  }
  progressHost?.replaceChildren();
  setAbort?.(null);
  if (aborted) {
    notice(agg.processed.length ? "已停止批量起草，已生成的 " + agg.processed.length + " 位建议已保留" : "已停止批量起草");
  }
  return { agg, aborted };
}

const YXR_DEFAULT_CLASS = {
  name: "综合艺术素养报告",
  subject: "music_interest",
  dimensions: [
    { key: "d1", name: "基础技法", order: 1 },
    { key: "d2", name: "节奏与表现", order: 2 },
    { key: "d3", name: "课堂专注度", order: 3 },
    { key: "d4", name: "识谱与理解", order: 4 },
    { key: "d5", name: "课后练习习惯", order: 5 },
  ],
  options: { compare_previous: true, require_artwork: false, renewal_suggestion: true },
};

function yxrShowcaseRadar() {
  const NS = "http://www.w3.org/2000/svg",
    labels = ["节奏音准", "技法控制", "识谱视奏", "表现张力", "课堂专注", "课后练习"],
    prevVals = [3.4, 3.2, 3.0, 3.5, 3.8, 3.2],
    curVals = [4.6, 4.4, 4.2, 4.7, 4.8, 4.5],
    n = labels.length,
    cx = 110,
    cy = 96,
    R = 56;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 220 190");
  svg.setAttribute("class", "yxr-showcase-radar");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "六维能力雷达图示意");
  const pt = (i, r) => [
    Math.round((cx + r * Math.sin((2 * Math.PI * i) / n)) * 10) / 10,
    Math.round((cy - r * Math.cos((2 * Math.PI * i) / n)) * 10) / 10,
  ];
  const poly = (pts, cls) => {
    const p = document.createElementNS(NS, "polygon");
    p.setAttribute("points", pts.map((x) => x.join(",")).join(" "));
    p.setAttribute("class", cls);
    svg.append(p);
  };
  for (const k of [1, 0.75, 0.5, 0.25]) poly(labels.map((_, i) => pt(i, R * k)), "is-grid");
  labels.forEach((_, i) => {
    const l = document.createElementNS(NS, "line");
    const [x, y] = pt(i, R);
    l.setAttribute("x1", String(cx));
    l.setAttribute("y1", String(cy));
    l.setAttribute("x2", String(x));
    l.setAttribute("y2", String(y));
    l.setAttribute("class", "is-axis");
    svg.append(l);
  });
  poly(prevVals.map((v, i) => pt(i, (R * v) / 5)), "is-prev");
  const nowPts = curVals.map((v, i) => pt(i, (R * v) / 5));
  poly(nowPts, "is-val");
  for (const [x, y] of nowPts) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", String(x));
    dot.setAttribute("cy", String(y));
    dot.setAttribute("r", "3");
    dot.setAttribute("class", "is-dot");
    svg.append(dot);
  }
  labels.forEach((name, i) => {
    const [x, y] = pt(i, R + 15);
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", String(x));
    t.setAttribute("y", String(y + 3));
    t.setAttribute("text-anchor", Math.abs(x - cx) < 6 ? "middle" : x > cx ? "start" : "end");
    t.textContent = name;
    svg.append(t);
  });
  return svg;
}

// ---------- 批次列表 ----------
const yxrPageState = { q: "" };
async function yxReportsPage(c) {
  const V = globalThis.ChannelV2,
    st = yxrPageState;
  const data = await api("report-batches?limit=100");
  const all = data.items || [];
  c.replaceChildren();
  c.classList.add("yx-page");
  const inPage = !!c.closest?.(".v-content") && typeof vHead !== "undefined" && !!vHead?.bar;
  const searchInput = all.length > 0 || st.q
    ? el("input", null, { type: "search", placeholder: "搜批次名称", "aria-label": "搜索报告批次", class: "yxv-search", value: st.q })
    : null;
  if (inPage) {
    vHead.bar(
      el("span", "支持顾问、教务与老师协同编辑维度评分、阶段评语、作品对比与续报建议", { class: "v-muted v-bar-hint" }),
      el("span", null, { class: "v-spacer" }),
      searchInput,
    );
    vHead.actions(yxrCanWrite() ? button("＋ 新建报告批次", () => yxrBatchForm(() => yxReportsPage(c)), "primary") : null);
  } else {
    const bar = el("div", null, { class: "yxs-bar" });
    if (searchInput) bar.append(searchInput);
    bar.append(el("span", null, { class: "v-spacer" }));
    if (yxrCanWrite()) bar.append(button("＋ 新建报告批次", () => yxrBatchForm(() => yxReportsPage(c)), "primary"));
    c.append(bar, el("p", "支持顾问、教务与老师协同编辑维度评分、阶段评语、作品对比与续报建议。", { class: "v-muted" }));
  }

  // 顶部视觉样例预览与实时统计横幅
  const allReports = all.flatMap((b) => b.reports || []);
  const pubCount = allReports.filter((r) => r.progress === "published").length;
  const draftCount = allReports.filter((r) => r.progress === "not_started" || r.progress === "draft").length;
  const showcase = el("section", null, { class: "yxr-showcase", "aria-label": "成长报告样例预览与概览" });
  const visual = el("div", null, { class: "yxr-showcase-visual" });
  const sample = el("div", null, { class: "yxr-showcase-sample" });
  const sampleBadges = el("div", null, { class: "yxai-tags" });
  sampleBadges.append(
    el("span", "六维能力雷达", { class: "yx-badge is-slate" }),
    el("span", "高清作品集", { class: "yx-badge is-amber" }),
    el("span", "长图/链接分享", { class: "yx-badge is-green" }),
  );
  sample.append(
    el("span", "家长端呈现预览", { class: "yx-badge is-purple" }),
    el("strong", "阶段作品对比 · 导师寄语 · 续报规划"),
    el("p", "自动读取课表出勤与已确认课后反馈，顾问、教务与老师均可调整评分、图文与续报建议。", { class: "v-muted" }),
    sampleBadges,
  );
  visual.append(yxrShowcaseRadar(), sample);

  const copy = el("div", null, { class: "yxr-showcase-copy" });
  const statsGrid = el("div", null, { class: "yxr-showcase-stats yx-studio-kpis" });
  for (const [label, val, sub] of [
    ["报告批次总数", String(all.length), "按学期或集训阶段归档"],
    ["已生成学员报告", String(allReports.length), "支持 AI 批量起草评语"],
    ["已发布家长可见", String(pubCount), "家长端实时同步查阅"],
    ["待完成草稿", String(draftCount), "支持多角色协同补全"],
  ]) {
    const kpi = el("div", null, { class: "yx-studio-kpi" });
    kpi.append(
      el("span", label, { class: "yx-studio-kpi-label" }),
      el("strong", val, { class: "yx-studio-kpi-val yx-num" }),
      el("small", sub, { class: "yx-studio-kpi-sub" }),
    );
    statsGrid.append(kpi);
  }
  copy.append(statsGrid);
  if (yxrCanWrite()) {
    const ctaRow = el("div", null, { class: "yxv-row" });
    ctaRow.append(
      button("＋ 新建报告批次", () => yxrBatchForm(() => yxReportsPage(c)), "primary"),
      el("small", "可一键为全班或指定学员初始化阶段成长档案", { class: "v-muted" }),
    );
    copy.append(ctaRow);
  }
  showcase.append(visual, copy);
  c.append(showcase);

  if (!all.length) {
    return c.append(
      UI.empty({
        text: "还没有成长报告批次，按学期或集训阶段创建后即可批量起草与打分。",
        action: yxrCanWrite() ? { label: "创建首个报告批次", onSelect: () => yxrBatchForm(() => yxReportsPage(c)) } : undefined,
      }),
    );
  }

  const listHost = el("div");
  const drawBatches = () => {
    listHost.replaceChildren();
    const kw = st.q.toLowerCase();
    const rows = kw ? all.filter((b) => String(b.name || "").toLowerCase().includes(kw)) : all;
    if (!rows.length) {
      listHost.append(
        UI.empty({
          text: "没有符合搜索条件的报告批次。",
          action: {
            label: "清空搜索",
            onSelect: () => {
              st.q = "";
              if (searchInput) searchInput.value = "";
              drawBatches();
            },
          },
        }),
      );
      return;
    }
    const grid = el("div", null, { class: "yxr-batch-grid" });
    for (const b of rows) {
      const reports = b.reports || [],
        total = reports.length,
        count = {};
      for (const r of reports) count[r.progress] = (count[r.progress] || 0) + 1;
      const done = (count.published || 0) + (count.ready || 0),
        pct = total ? Math.round((done / total) * 100) : 0;
      const card = el("article", null, { class: "v-panel yxr-batch-card" });
      const head = el("div", null, { class: "yxr-batch-head" });
      const meta = el("div", null, { class: "yxr-batch-meta" });
      meta.append(
        el("strong", b.name),
        el("small", b.from + " – " + b.to + " · 共 " + total + " 位学员", { class: "v-muted" }),
      );
      head.append(meta, button("进入批次 ›", () => yxReportBatch(c, b.id), "primary"));
      const meter = el("div", null, { class: "yxr-batch-meter" });
      const track = el("div", null, { class: "yxh-progress" }),
        fill = el("span");
      fill.style.setProperty("width", pct + "%");
      track.append(fill);
      meter.append(track, el("small", "完成进度 " + done + " / " + total + "（" + pct + "%）", { class: "v-muted" }));
      const sum = el("div", null, { class: "yxai-tags" });
      for (const [k, [t, tone]] of Object.entries(YXR_PROGRESS)) if (count[k]) sum.append(V.chip(t + " " + count[k], tone));
      card.append(head, meter, sum);
      grid.append(card);
    }
    listHost.append(grid);
  };
  searchInput?.addEventListener("input", () => {
    st.q = searchInput.value.trim();
    drawBatches();
  });
  searchInput?.addEventListener("change", () => {
    st.q = searchInput.value.trim();
    drawBatches();
  });
  drawBatches();
  c.append(listHost);
}

async function yxrBatchForm(again, opts) {
  const { panel, close } = drawer("新建报告批次"),
    form = el("form");
  const [classes, teachers, all, grpClasses, classMembers, schedTpls, schedEnrs] = await Promise.all([
    api("settings/report-classes?limit=100").catch(() => ({ items: [] })),
    !yxIsTeacher() && enabled("teachers") ? api("data/teachers?limit=200").catch(() => ({ items: [] })) : { items: [] },
    yxrFetchAllStudents(),
    !yxIsTeacher() && enabled("classes") ? api("tools/classes?limit=200").catch(() => ({ items: [] })) : { items: [] },
    !yxIsTeacher() && enabled("classes") ? api("tools/class_members?limit=200").catch(() => ({ items: [] })) : { items: [] },
    !yxIsTeacher() && enabled("schedule") ? api("data/schedule_templates?limit=200").catch(() => ({ items: [] })) : { items: [] },
    !yxIsTeacher() && enabled("schedule") ? api("data/schedule_enrollments?limit=200").catch(() => ({ items: [] })) : { items: [] },
  ]);
  yxrCache.names = Promise.resolve(new Map(all.map((x) => [x.id, x.name])));
  let activeClasses = (classes.items || []).filter((x) => x.active !== false);
  const classNames = new Map(activeClasses.map((x) => [x.id, x.name]));
  const canInitClass = enabled("settings", "write") || !!me.user?.roles?.includes("supervisor");
  const teacherRows = teachers.items || teachers.records || [];
  const classRows = grpClasses.items || grpClasses.records || [];
  const classStudents = new Map();
  const addClassMember = (cid, sid) => {
    if (!cid || !sid) return;
    if (!classStudents.has(cid)) classStudents.set(cid, new Set());
    classStudents.get(cid).add(sid);
  };
  for (const c of classRows) {
    for (const sid of c.student_ids || []) addClassMember(c.id, sid);
  }
  for (const m of classMembers.items || classMembers.records || []) addClassMember(m.class_id, m.student_id);
  for (const s of all) {
    if (s.class_id) addClassMember(s.class_id, s.id);
    for (const cid of s.class_ids || []) addClassMember(cid, s.id);
  }
  const teacherStudents = new Map();
  const addTeacherStudent = (tid, sid) => {
    if (!tid || !sid) return;
    if (!teacherStudents.has(tid)) teacherStudents.set(tid, new Set());
    teacherStudents.get(tid).add(sid);
  };
  for (const s of all) {
    if (s.teacher_id) addTeacherStudent(s.teacher_id, s.id);
    for (const tid of s.teacher_ids || []) addTeacherStudent(tid, s.id);
  }
  for (const c of classRows) {
    if (c.teacher_id && classStudents.has(c.id)) {
      for (const sid of classStudents.get(c.id)) addTeacherStudent(c.teacher_id, sid);
    }
  }
  const tplTeacher = new Map((schedTpls.items || schedTpls.records || []).map((t) => [t.id, t.teacher_id]));
  for (const e of schedEnrs.items || schedEnrs.records || []) {
    const tid = tplTeacher.get(e.template_id);
    if (tid && e.student_id) addTeacherStudent(tid, e.student_id);
  }

  field(form, "批次名称", "name", "text", "秋季学期成长报告");
  field(form, "开始日期", "from", "date", "");
  field(form, "结束日期", "to", "date", "");

  const clsSelect = yxsSelect(
    form,
    "默认报告维度模板",
    "report_class_id",
    [
      ...activeClasses.map((x) => [x.id, x.name + (YXS_SUBJECT?.[x.subject] ? " · " + YXS_SUBJECT[x.subject] : "")]),
      ["", "按学员档案已绑班型（未绑学员自动套用默认模板）"],
    ],
    activeClasses[0]?.id || "",
    true,
  );

  const initBar = el("div", null, { class: "yx-upload-bar" });
  const syncInitBar = () => {
    initBar.replaceChildren();
    if (activeClasses.length) {
      initBar.hidden = true;
      return;
    }
    initBar.hidden = false;
    initBar.append(el("small", "本机构尚未配置成长报告维度模板，未绑班型的学员需要一套默认评分维度。", { class: "v-muted" }));
    if (canInitClass) {
      initBar.append(
        button("初始化默认五维报告模板", async () => {
          const created = await api("settings/report-classes", "POST", YXR_DEFAULT_CLASS);
          activeClasses = [created];
          classNames.set(created.id, created.name);
          const opt = el("option", created.name + " · 音乐 · 兴趣", { value: created.id });
          clsSelect.prepend(opt);
          clsSelect.value = created.id;
          bindFilter.append(el("option", "班型：" + created.name, { value: "cls:" + created.id }));
          syncInitBar();
          draw();
          notice("已初始化「综合艺术素养报告」五维模板", "success");
        }, "primary"),
      );
    }
  };
  syncInitBar();
  form.append(initBar);

  let formTeacherSel = null;
  if (!yxIsTeacher()) {
    formTeacherSel = yxsSelect(form, "负责老师", "teacher_id", [["", "暂不分配"], ...teacherRows.map((x) => [x.id, x.name])], "");
  }

  const pick = el("fieldset", null, { class: "yxs-group" });
  pick.append(el("legend", "选择学员"));
  const toolbar = el("div", null, { class: "yxr-stu-toolbar" });
  const q = el("input", null, { type: "search", placeholder: "搜学员姓名", "aria-label": "搜索学员", class: "yxv-search" });
  let teacherFilter = null;
  if (!yxIsTeacher() && teacherRows.length) {
    teacherFilter = el("select", null, { "aria-label": "按负责老师筛选" });
    teacherFilter.append(el("option", "全部老师", { value: "" }));
    for (const t of teacherRows) teacherFilter.append(el("option", "老师：" + t.name, { value: t.id }));
  }
  let classFilter = null;
  if (classRows.length) {
    classFilter = el("select", null, { "aria-label": "按班级筛选" });
    classFilter.append(el("option", "全部班级", { value: "" }));
    for (const c of classRows) classFilter.append(el("option", "班级：" + c.name, { value: c.id }));
  }
  const bindFilter = el("select", null, { "aria-label": "班型绑定筛选" });
  for (const [val, txt] of [
    ["all", "全部学员"],
    ["bound", "已绑班型"],
    ["unbound", "未绑班型"],
    ...activeClasses.map((x) => ["cls:" + x.id, "班型：" + x.name]),
  ]) {
    bindFilter.append(el("option", txt, { value: val }));
  }
  const countPill = el("span", "已选 0 位学员", { class: "yx-badge is-purple" });
  const chosen = new Set(opts?.studentIds || []);
  const updateCount = () => {
    countPill.textContent = "已选 " + chosen.size + " 位学员";
  };
  const visibleStudents = (allMatching = false) => {
    const kw = q.value.trim().toLowerCase();
    const mode = bindFilter.value;
    const tid = teacherFilter?.value || "";
    const cid = classFilter?.value || "";
    const matched = all.filter((x) => {
      if (kw && !String(x.name || "").toLowerCase().includes(kw)) return false;
      if (tid && !teacherStudents.get(tid)?.has(x.id)) return false;
      if (cid && !classStudents.get(cid)?.has(x.id)) return false;
      const hasCls = !!(x.report_class_id && classNames.has(x.report_class_id));
      if (mode === "bound") return hasCls;
      if (mode === "unbound") return !hasCls;
      if (mode.startsWith("cls:")) return x.report_class_id === mode.slice(4);
      return true;
    });
    return allMatching ? matched : matched.slice(0, 500);
  };
  const list = el("div", null, { class: "yxc-checks" });
  const draw = () => {
    list.replaceChildren();
    const shown = visibleStudents();
    if (!shown.length) {
      list.append(el("p", all.length ? "没有符合筛选条件的学员。" : "暂无可选学员。", { class: "v-muted" }));
      updateCount();
      return;
    }
    for (const s of shown) {
      const clsLabel = s.report_class_id && classNames.get(s.report_class_id) ? "已绑：" + classNames.get(s.report_class_id) : "未绑班型";
      const ck = yxsCheck(list, s.name, "stu_" + s.id, chosen.has(s.id), clsLabel);
      ck.addEventListener("change", () => {
        ck.checked ? chosen.add(s.id) : chosen.delete(s.id);
        updateCount();
      });
    }
    updateCount();
  };
  const selAllBtn = button("全选当前可见", () => {
    for (const s of visibleStudents(true)) chosen.add(s.id);
    draw();
  });
  const clearBtn = button("清空已选", () => {
    chosen.clear();
    draw();
  });
  q.addEventListener("input", draw);
  teacherFilter?.addEventListener("change", draw);
  classFilter?.addEventListener("change", draw);
  bindFilter.addEventListener("change", draw);
  formTeacherSel?.addEventListener("change", () => {
    if (teacherFilter && formTeacherSel.value && teacherStudents.get(formTeacherSel.value)?.size) {
      teacherFilter.value = formTeacherSel.value;
      draw();
    }
  });
  toolbar.append(q);
  if (teacherFilter) toolbar.append(teacherFilter);
  if (classFilter) toolbar.append(classFilter);
  toolbar.append(bindFilter, selAllBtn, clearBtn, countPill);
  draw();
  pick.append(toolbar, list);
  form.append(pick);

  submit(form, "建好报告", async (d) => {
    if (!chosen.size) throw Error("至少选一位学员");
    if (!d.from || !d.to || d.from > d.to) throw Error("日期不正确");
    let classId = d.report_class_id || "";
    const selectedRows = all.filter((s) => chosen.has(s.id));
    const hasUnbound = selectedRows.some((s) => !s.report_class_id || !classNames.has(s.report_class_id));
    if (!classId && hasUnbound) {
      if (activeClasses.length) {
        classId = activeClasses[0].id;
      } else if (canInitClass) {
        const created = await api("settings/report-classes", "POST", YXR_DEFAULT_CLASS);
        activeClasses = [created];
        classNames.set(created.id, created.name);
        classId = created.id;
      } else {
        throw Error("所选学员尚未绑定报告班型，请先让主管初始化默认报告维度模板");
      }
    }
    await api("report-batches", "POST", {
      name: d.name.trim(),
      from: d.from,
      to: d.to,
      ...(classId ? { report_class_id: classId } : {}),
      ...(d.teacher_id ? { teacher_id: d.teacher_id } : {}),
      student_ids: [...chosen],
    });
    await close();
    await again();
  });
  panel.append(form);
}

// ---------- 批次详情 ----------
const yxrBatchState = {};
async function yxReportBatch(c, batchId) {
  const V = globalThis.ChannelV2;
  const [list, names] = await Promise.all([api("report-batches?limit=200"), yxrNames()]);
  const b = (list.items || []).find((x) => x.id === batchId);
  if (!b) return yxReportsPage(c);
  const st = (yxrBatchState[batchId] ||= { sugs: yxrLoadSugs(batchId), result: null, progress: "", q: "" });
  yxrHydrateBatchSugs(b, st.sugs);
  const again = () => yxReportBatch(c, batchId);
  c.classList.add("yx-page");
  const inPage = !!c.closest?.(".v-content") && typeof vHead !== "undefined" && !!vHead?.bar;
  const fresh = b.reports.filter((r) => yxrCanWrite(r) && yxrNeedsAiDraft(r, st.sugs));
  const ready = b.reports.filter((r) => r.progress === "ready" && yxrCanPublish(r));
  const progHost = el("div");
  const aiBtn =
    fresh.length && yxrCanWrite() && (enabled("ai", "use") || yxIsTeacher())
      ? yxAiButton("AI 批量起草（待起草 " + fresh.length + " 位）", async () => {
          const { agg } = await yxrRunBatchDraft({
            batchId,
            targets: fresh,
            sugs: st.sugs,
            progressHost: progHost,
          });
          if (agg.processed.length || agg.skipped.length) st.result = agg;
          await again();
        }, "primary")
      : null;
  const pubBtn =
    ready.length && yxrCanPublish()
      ? button("发布完成待发的 " + ready.length + " 份", async () => {
          if (!(await UI.confirm({ title: "发布 " + ready.length + " 份报告？", consequence: "发布后家长端立即可以看到。" }))) return;
          const r = await api("report-batches/" + encodeURIComponent(batchId) + "/publish", "POST", { report_ids: ready.map((x) => x.id) });
          notice("已发布 " + (r.published || []).length + " 份" + (r.skipped?.length ? "，" + r.skipped.length + " 份没发布" : ""), "success");
          await again();
        })
      : null;
  if (inPage) {
    vHead.bar(
      button("‹ 全部批次", () => yxReportsPage(c)),
      el("strong", b.name),
      el("span", b.from + " – " + b.to + " · " + b.reports.length + " 位学员", { class: "v-muted v-bar-hint" }),
    );
    vHead.actions(yxAiUsageChip(), pubBtn, aiBtn);
    c.replaceChildren(progHost);
  } else {
    const backRow = el("div");
    backRow.append(button("‹ 全部批次", () => yxReportsPage(c)));
    c.replaceChildren(backRow, el("h1", b.name), el("p", b.from + " – " + b.to + " · " + b.reports.length + " 位学员", { class: "v-muted" }));
    const acts = el("div", null, { class: "yxai-acts" });
    if (aiBtn) acts.append(aiBtn);
    if (pubBtn) acts.append(pubBtn);
    acts.append(yxAiUsageChip());
    c.append(acts, progHost);
  }
  if (st.result) {
    const r = st.result;
    const box = el("div", null, { class: "yxai-card" });
    box.append(el("strong", "AI 已起草 " + r.processed.length + " 位" + (r.skipped.length ? "，" + r.skipped.length + " 位没处理" : "") + "。打开每份报告查看和采用，没采用前不会写进报告。"));
    const why = { already_started: "已经开始写了", quota_exceeded: "今天 AI 次数不够", model_error: "AI 出错", deadline: "超时" };
    for (const s of r.skipped) box.append(el("small", (names.get(s.student_id) || s.student_id) + "：" + (why[s.reason] || s.reason), { class: "v-muted" }));
    const w = yxAiWarnings(r.warnings);
    if (w) box.append(w);
    c.append(box);
  }
  const panel = V.panel("学员报告 · " + b.reports.length + " 份");
  const fbar = el("div", null, { class: "yxv-filter yxr-filter-bar" });
  const seg = el("div", null, { class: "yxv-seg" });
  for (const [k, t] of [["", "全部"], ...Object.entries(YXR_PROGRESS).map(([key, [label]]) => [key, label])]) {
    const n = k ? b.reports.filter((x) => x.progress === k).length : b.reports.length;
    const btn = el("button", null, { type: "button", "aria-pressed": String(st.progress === k) });
    btn.append(t + " ", el("span", String(n), { class: "v-muted" }));
    btn.addEventListener("click", () => ((st.progress = k), again()));
    seg.append(btn);
  }
  const rq = el("input", null, { type: "search", placeholder: "搜学员姓名", "aria-label": "搜索学员报告", class: "yxv-search", value: st.q });
  fbar.append(seg, el("span", null, { class: "v-spacer" }), rq);
  panel.append(fbar);
  const rowsHost = el("div");
  const drawRows = () => {
    rowsHost.replaceChildren();
    const kw = st.q.toLowerCase();
    const shown = b.reports.filter((r) => (!st.progress || r.progress === st.progress) && (!kw || String(names.get(r.student_id) || "").toLowerCase().includes(kw)));
    if (!shown.length) {
      rowsHost.append(el("p", "没有符合筛选条件的学员报告。", { class: "v-muted v-pad" }));
      return;
    }
    for (const r of shown) {
      const s = YXR_PROGRESS[r.progress] || [r.progress, "muted"];
      const line = el("button", null, { type: "button", class: "yxp-item" }),
        who = el("span", null, { class: "yxp-item-main" });
      who.append(el("strong", names.get(r.student_id) || "学员"), el("small", yxrHasPendingSug(r, st.sugs) ? "有 AI 草稿待采用" : "", { class: "v-muted" }));
      line.append(who, V.chip(s[0], s[1]));
      line.addEventListener("click", () => yxReportEditor(r.id, { batch: b, names, sugs: st.sugs, onClose: again, name: names.get(r.student_id) || "学员", sug: st.sugs[r.id] || r.pending_suggestion }, again));
      rowsHost.append(line);
    }
  };
  rq.addEventListener("input", () => {
    st.q = rq.value.trim();
    drawRows();
  });
  rq.addEventListener("change", () => {
    st.q = rq.value.trim();
    drawRows();
  });
  drawRows();
  panel.append(rowsHost);
  c.append(panel);
}

// ---------- 报告编辑器 ----------
function yxrMedia(id) {
  return typeof yxcMedia === "function" ? yxcMedia(id) : base + "api/gallery/" + encodeURIComponent(id) + "/file";
}
function yxrUploadImage(st, tagLabel, done) {
  const inp = el("input", null, { type: "file", accept: "image/png,image/jpeg,image/webp", class: "yxc-offscreen" });
  document.body.append(inp);
  inp.addEventListener("cancel", () => inp.remove(), { once: true });
  inp.addEventListener("change", async () => {
    const f = inp.files?.[0];
    inp.remove();
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) return notice("图片不能超过 2MB");
    try {
      const g = await yxsUpload("gallery", { file: f, tags: JSON.stringify([tagLabel, "家长已同意展示"]) });
      (st.gallery ||= []).unshift(g);
      notice("图片已上传并填入报告", "success");
      done(g.id);
    } catch (e) {
      if (e.status === 403 || e.code === "forbidden") notice("当前账号暂无直接上传机构图库权限，可从已有图库选择或联系主管上传。");
      else notice(e.message || "上传失败");
    }
  });
  inp.click();
}

function yxrAskDirtySwitch(targetName) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const d = UI.drawer({
      title: "当前报告有未保存的修改",
      subtitle: targetName ? "即将切换到「" + targetName + "」" : "",
      onClose: () => finish("cancel"),
    });
    d.body.append(el("p", "可以先保存当前学员的报告修改再切换，避免打分或评语丢失。", { class: "v-muted" }));
    const acts = el("div", null, { class: "yxv-row" });
    acts.append(
      button("保存并切换", async () => {
        finish("save");
        await d.close();
      }, "primary"),
      button("不保存直接切换", async () => {
        finish("discard");
        await d.close();
      }),
      button("留在当前页", async () => {
        finish("cancel");
        await d.close();
      }),
    );
    d.body.append(acts);
  });
}

async function yxrFeedbackDrawer(st, ctx) {
  const doc = st.doc;
  const { panel } = drawer((ctx.name || "学员") + " · 本期课后反馈与曲目参考");
  panel.append(UI.tableSkeleton());
  const from = ctx.batch?.from || doc.period?.from || "";
  const to = ctx.batch?.to || doc.period?.to || "";
  let fbRows = Array.isArray(doc.confirmed_feedback) ? doc.confirmed_feedback : null;
  if (!fbRows) {
    if (yxIsTeacher()) {
      const rows = await api("c3/teacher-students/" + encodeURIComponent(doc.student_id)).then((r) => r.items || r || []).catch(() => []);
      fbRows = (Array.isArray(rows) ? rows : []).filter((x) => {
        const day = String(x.start_at || x.at || "").slice(0, 10);
        if (from && day && day < from) return false;
        if (to && day && day > to) return false;
        return !!(x.private_comment || x.public_text || x.text || x.comment);
      });
    } else {
      const det = await api("c2/students/" + encodeURIComponent(doc.student_id) + "/history")
        .then((r) => r.items || [])
        .catch(() => []);
      fbRows = det.filter((x) => {
        const day = String(x.start_at || "").slice(0, 10);
        if (from && day && day < from) return false;
        if (to && day && day > to) return false;
        return x.status !== "planned" && !!(x.private_comment || x.public_text);
      });
    }
  }
  const repRows = st.repertoire || (await api("students/" + encodeURIComponent(doc.student_id) + "/repertoire").then((r) => r.items || []).catch(() => []));
  panel.replaceChildren();
  if (from || to) {
    panel.append(el("p", "统计区间：" + [from, to].filter(Boolean).join(" – "), { class: "v-muted" }));
  }
  if (repRows.length) {
    const repSec = el("section", null, { class: "yxe-card" });
    repSec.append(el("h3", "曲目 / 作品进展 · " + repRows.length));
    for (const r of repRows) {
      const row = el("div", null, { class: "yxv-row yxr-ref-rep" });
      row.append(
        el("strong", r.name),
        el("small", [r.start_date, r.completed_date ? "→ " + r.completed_date : ""].filter(Boolean).join(" "), { class: "v-muted" }),
        el("span", null, { class: "v-spacer" }),
        el("span", r.status === "done" ? "已完成 ✓" : "在练", { class: "yx-badge " + (r.status === "done" ? "is-green" : "is-slate") }),
      );
      repSec.append(row);
    }
    panel.append(repSec);
  }
  const fbSec = el("section", null, { class: "yxe-card" });
  fbSec.append(el("h3", "本期已确认课后反馈 · " + (fbRows?.length ?? doc.feedback_count ?? 0) + " 条"));
  if (!fbRows?.length) {
    fbSec.append(
      el(
        "p",
        doc.feedback_count
          ? "本期共有 " + doc.feedback_count + " 条已确认课后反馈（AI 起草时会自动读取原话依据）。"
          : "本区间内暂无已确认的课后反馈记录。",
        { class: "v-muted" },
      ),
    );
  } else {
    for (const fb of fbRows) {
      const item = el("div", null, { class: "yxr-ref-item" });
      const top = el("div", null, { class: "yxv-row" });
      const dt = String(fb.at || fb.start_at || fb.date || "").slice(0, 16).replace("T", " ");
      const title = [dt, fb.course_name || fb.title, fb.teacher_name].filter(Boolean).join(" · ");
      const text =
        fb.text ||
        fb.quote ||
        (fb.message && typeof yxgText === "function" ? yxgText(fb.message) : "") ||
        [fb.private_comment, fb.public_text].filter(Boolean).join("\n") ||
        "";
      top.append(el("strong", title || "课后反馈"), el("span", null, { class: "v-spacer" }));
      if (text) {
        top.append(
          button("复制原话", async () => {
            if (typeof yxcCopyText === "function") await yxcCopyText(text);
            else {
              await navigator.clipboard?.writeText?.(text);
              notice("已复制原话", "success");
            }
          }),
        );
      }
      item.append(top);
      if (fb.tags?.length) {
        const tg = el("div", null, { class: "yxai-tags" });
        for (const g of fb.tags) tg.append(el("span", g, { class: "yx-badge is-slate" }));
        item.append(tg);
      }
      if (text) item.append(el("p", text, { class: "preserve-text" }));
      fbSec.append(item);
    }
  }
  panel.append(fbSec);
}

async function yxrFollowupTaskDrawer(st, ctx) {
  const { panel, close } = drawer("记一条续费跟进任务"),
    form = el("form");
  const owners = (await api("followup-assignees").catch(() => ({ items: [] }))).items || [];
  const defDate =
    typeof dateShift === "function" && typeof todayBJ === "function"
      ? dateShift(todayBJ(), 3)
      : new Date(Date.now() + 3 * 86400000).toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
  field(form, "跟进事项", "title", "text", "跟进" + (ctx.name || "学员") + "阶段成长报告反馈与下期续报");
  field(form, "截止日期", "due_date", "date", defDate);
  if (owners.length) {
    const defOwner = owners.some((o) => o.id === me.user?.id) ? me.user.id : "";
    yxsSelect(form, "负责人", "assignee_id", [["", "待指派"], ...owners.map((o) => [o.id, o.name])], defOwner);
  }
  submit(form, "保存跟进任务", async (d) => {
    if (!d.title?.trim()) throw Error("请填写跟进事项");
    await api("tools/followup_tasks", "POST", {
      student_id: st.doc.student_id,
      title: d.title.trim(),
      due_date: d.due_date || defDate,
      ...(d.assignee_id ? { assignee_id: d.assignee_id } : {}),
      done: false,
    });
    await close();
    notice("已记入续费跟进待办", "success");
  });
  panel.append(form);
}

async function yxrCopyStr(text, okMsg) {
  if (typeof yxcCopyText === "function") {
    await yxcCopyText(text);
    if (okMsg) notice(okMsg, "success");
    return;
  }
  await navigator.clipboard?.writeText?.(text);
  notice(okMsg || "已复制", "success");
}

async function yxrShare(st, ctx) {
  const doc = st.doc;
  const { panel, close } = drawer("分享成长报告给家长");
  panel.append(UI.tableSkeleton());
  const bName = st.brandInfo?.name || brand?.display_name || "";
  const rTitle = ctx.batch?.name || "阶段成长报告";
  const stuName = ctx.name || "学员";
  const makeUrl = (lk) => {
    const raw = lk?.url || (lk?.token ? "/s/" + lk.token : "");
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    return location.origin + (raw.startsWith("/") ? raw : "/" + raw);
  };
  const makeWeChatCopy = (fullUrl) =>
    stuName +
    "家长您好，" +
    (bName ? "【" + bName + "】" : "") +
    "为您整理了孩子本阶段的《" +
    rTitle +
    "》，点击链接即可查看能力雷达、导师评语与下阶段规划：\n" +
    fullUrl;
  const renderFallback = () => {
    panel.replaceChildren();
    const box = el("div", null, { class: "yxe-card" });
    box.append(
      el("strong", "通过微信长图与通知话术发送"),
      el("p", "当前环境暂未启用在线报告短链，可一键复制家长微信通知话术并下载高清微信长图直接发送。", { class: "v-muted" }),
    );
    const msg =
      stuName +
      "家长您好，" +
      (bName ? "【" + bName + "】" : "") +
      "老师已为您整理好孩子本阶段的《" +
      rTitle +
      "》（见长图），欢迎随时沟通孩子下阶段学习规划！";
    box.append(
      el("p", msg, { class: "yxc-pre yxr-share-preview" }),
      button(
        "一键复制微信通知话术并下载长图",
        async () => {
          await yxrCopyStr(msg, "已复制微信通知话术，正在生成高清长图…");
          await close();
          await yxrExportLongPng(st, ctx);
        },
        "primary",
      ),
    );
    panel.append(box);
  };
  const load = async () => {
    let data;
    try {
      data = await api("reports/" + encodeURIComponent(doc.id) + "/share-links");
    } catch (e) {
      if (e.status === 404 || e.code === "not_found") return renderFallback();
      panel.replaceChildren(el("p", e.message || "读取分享链接失败", { class: "v-muted" }));
      return;
    }
    const items = (Array.isArray(data) ? data : data?.items || data?.links || []).filter((x) => !x.revoked_at && x.active !== false);
    panel.replaceChildren();
    const intro = el("p", "生成专属只读分享链接（/s/r_...），家长在微信内点开即可查阅阶段报告，也可随时停用。", { class: "v-muted" });
    panel.append(intro);
    if (!items.length) {
      panel.append(
        button(
          "生成家长分享链接",
          async () => {
            try {
              await api("reports/" + encodeURIComponent(doc.id) + "/share-links", "POST", {});
              notice("已生成分享链接", "success");
              await load();
            } catch (e) {
              if (e.status === 404 || e.code === "not_found") return renderFallback();
              notice(e.message || "生成链接失败");
            }
          },
          "primary",
        ),
      );
    }
    for (const lk of items) {
      const fullUrl = makeUrl(lk);
      const card = el("div", null, { class: "yxe-card yxr-share-card" });
      card.append(
        el("strong", fullUrl),
        el(
          "small",
          [
            lk.created_at ? "创建于 " + String(lk.created_at).slice(0, 10) : "",
            lk.expires_at ? "有效期至 " + String(lk.expires_at).slice(0, 10) : "长期有效",
            lk.view_count != null || lk.views != null ? "已浏览 " + (lk.view_count ?? lk.views) + " 次" : "",
          ]
            .filter(Boolean)
            .join(" · "),
          { class: "v-muted" },
        ),
        el("p", makeWeChatCopy(fullUrl), { class: "yxc-pre yxr-share-preview" }),
      );
      const acts = el("div", null, { class: "yxv-row" });
      acts.append(
        button("复制链接与微信发送话术", () => yxrCopyStr(makeWeChatCopy(fullUrl), "已复制链接与微信发送话术"), "primary"),
        button("仅复制链接", () => yxrCopyStr(fullUrl, "已复制分享链接")),
        button("停用链接", async () => {
          if (!(await UI.confirm({ title: "停用这条分享链接？", consequence: "停用后家长点开旧链接将无法继续查看。", danger: true }))) return;
          const lid = lk.id || lk.token;
          try {
            await api("reports/" + encodeURIComponent(doc.id) + "/share-links/" + encodeURIComponent(lid), "DELETE", {});
          } catch (e) {
            if (e.status === 404 || e.status === 405) {
              await api("reports/" + encodeURIComponent(doc.id) + "/share-links", "DELETE", { id: lk.id, token: lk.token });
            } else throw e;
          }
          notice("分享链接已停用", "success");
          await load();
        }),
      );
      card.append(acts);
      panel.append(card);
    }
    if (items.length) {
      const moreRow = el("div", null, { class: "yxv-row" });
      moreRow.append(
        button("＋ 再建一条新链接", async () => {
          await api("reports/" + encodeURIComponent(doc.id) + "/share-links", "POST", {});
          await load();
        }),
        button("同时导出微信长图", async () => {
          await close();
          await yxrExportLongPng(st, ctx);
        }),
      );
      panel.append(moreRow);
    }
  };
  await load();
}

async function yxReportEditor(id, ctx, onClose) {
  yxDisposeEditors();
  ctx ||= {};
  if (ctx.batch?.id) {
    ctx.sugs ||= yxrLoadSugs(ctx.batch.id);
    yxrHydrateBatchSugs(ctx.batch, ctx.sugs);
  }
  const cache = (ctx._sharedCache ||= { manifests: new Map() });
  const shell = el("div", null, { class: "yxp-editor yxv-editor yxr-editor ui-root", role: "dialog", "aria-modal": "true", "aria-label": "成长报告" });
  document.body.append(shell);
  shell.append(UI.tableSkeleton());
  const st = {
    doc: null,
    dirty: false,
    stats: {},
    undo: [],
    manifest: null,
    gallery: [],
    styles: [],
    teachers: [],
    brandInfo: null,
    profileInfo: null,
    student: null,
    packages: null,
    repertoire: [],
    styleChanged: false,
    teacherChanged: false,
    teacherName: "",
    aiJob: null,
    batchJob: null,
    mpane: ctx._mpane || "all",
    mpaneScroll: {},
  };
  shell.yxDispose = () => {
    st.closed = true;
    st.aiJob?.abort();
    st.aiJob = null;
    st.batchJob?.abort();
    st.batchJob = null;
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
    st.doc = await api("reports/" + encodeURIComponent(id));
    if (st.doc.pending_suggestion && !ctx.sug) {
      ctx.sug = st.doc.pending_suggestion;
      if (ctx.sugs) {
        ctx.sugs[st.doc.id] = st.doc.pending_suggestion;
        yxrSaveSugs(ctx.batch?.id, ctx.sugs);
      }
    }
    const s = st.doc.style || {};
    const mfKey = s.pack_id && s.pack_version ? s.pack_id + "::" + s.pack_version : "";
    if (mfKey && !cache.manifests.has(mfKey)) {
      cache.manifests.set(
        mfKey,
        api("styles/" + encodeURIComponent(s.pack_id) + "/versions/" + encodeURIComponent(s.pack_version))
          .then((r) => r?.manifest || null)
          .catch(() => null),
      );
    }
    cache.galleryP ||= api("gallery?limit=200").then((r) => r.items || []).catch(() => []);
    cache.stylesP ||= api("styles?doc_type=report").then((r) => r.items || []).catch(() => []);
    cache.teachersP ||= yxIsTeacher() ? Promise.resolve([]) : api("data/teachers?limit=200").then((r) => r.items || r.records || []).catch(() => []);
    cache.brandP ||= api("settings/brand").catch(() => null);
    cache.profileP ||= api("settings/profile").catch(() => null);

    const sid = st.doc.student_id;
    const pkgPromise =
      !yxIsTeacher() && enabled("packages")
        ? api("credits/packages?student_id=" + encodeURIComponent(sid)).then((r) => r.items || r.records || []).catch(() => null)
        : yxIsTeacher() && me.policy?.settings?.teacher_view_student_balance === true
          ? api("c3/teacher-students")
              .then((r) => (r.items || []).filter((x) => x.student_id === sid))
              .catch(() => null)
          : Promise.resolve(null);

    const [mf, gal, styles, teachers, brandInfo, profileInfo, studentRec, packages, repList] = await Promise.all([
      mfKey ? cache.manifests.get(mfKey) : null,
      cache.galleryP,
      cache.stylesP,
      cache.teachersP,
      cache.brandP,
      cache.profileP,
      !yxIsTeacher() ? api("data/students/" + encodeURIComponent(sid)).catch(() => null) : null,
      pkgPromise,
      api("students/" + encodeURIComponent(sid) + "/repertoire").then((r) => r.items || []).catch(() => []),
    ]);
    st.manifest = mf || null;
    st.gallery = gal;
    st.styles = styles;
    st.teachers = teachers;
    st.brandInfo = brandInfo;
    st.profileInfo = profileInfo;
    st.student = studentRec;
    st.packages = packages;
    st.repertoire = repList;
    st.teacherName = st.doc.teacher?.name || teachers.find((t) => t.id === st.doc.teacher_id)?.name || "";
  } catch (e) {
    shell.replaceChildren(UI.empty({ text: e.message, action: { label: "关闭", onSelect: close } }));
    return;
  }
  const render = () => shell.isConnected && yxrRender(shell, st, ctx, close, render);
  render();
}
function yxrPreview(st, ctx) {
  const teacherObj = st.teacherName ? { ...(st.doc.teacher || {}), name: st.teacherName } : st.doc.teacher;
  const bInfo = st.brandInfo,
    prof = st.profileInfo,
    db = st.doc.brand || {};
  const logoSrc =
    bInfo?.logo ||
    bInfo?.logo_url ||
    (bInfo?.logo_image_id ? yxrMedia(bInfo.logo_image_id) : null) ||
    brand?.logo ||
    brand?.logo_url ||
    db.logo ||
    db.logo_url ||
    null;
  const qrSrc =
    bInfo?.qr_url ||
    (bInfo?.qr_image_id ? yxrMedia(bInfo.qr_image_id) : null) ||
    prof?.qr_url ||
    (prof?.qr_image_id ? yxrMedia(prof.qr_image_id) : null) ||
    db.qr_url ||
    (db.qr_image_id ? yxrMedia(db.qr_image_id) : null) ||
    null;
  const primaryColor =
    bInfo?.primary_color ||
    db.primary_color ||
    getComputedStyle(document.documentElement).getPropertyValue("--theme").trim() ||
    null;
  const from = ctx.batch?.from || st.doc.period?.from || "";
  const to = ctx.batch?.to || st.doc.period?.to || "";
  const fallbackReps =
    !st.doc.repertoire && !st.doc.completed_repertoire && st.repertoire?.length
      ? st.repertoire.filter((r) => {
          if (r.status !== "done") return false;
          if (from && r.completed_date && r.completed_date < from) return false;
          if (to && r.completed_date && r.completed_date > to) return false;
          return true;
        })
      : undefined;
  return {
    ...st.doc,
    ...(fallbackReps?.length ? { completed_repertoire: fallbackReps } : {}),
    teacher: teacherObj,
    student: { nickname: ctx.name },
    brand: {
      name: bInfo?.name || bInfo?.display_name || brand?.display_name || db.name || "",
      logo: logoSrc,
      qr_url: qrSrc,
      contact_phone: prof?.contact_phone || prof?.phone || bInfo?.contact_phone || db.contact_phone || "",
      address: prof?.address || bInfo?.address || db.address || "",
      primary_color: primaryColor,
    },
    title: ctx.batch?.name,
  };
}
function yxrRender(shell, st, ctx, close, rerender) {
  const V = globalThis.ChannelV2,
    doc = st.doc;
  const prevMid = shell.querySelector(".yxr-mid"),
    prevRight = shell.querySelector(".yxr-right"),
    prevClass = shell.querySelector(".yxr-class-list"),
    prevBody = shell.querySelector(".yxv-body");
  const midScroll = prevMid ? prevMid.scrollTop : st.midScroll || 0;
  const rightScroll = prevRight ? prevRight.scrollTop : st.rightScroll || 0;
  const classScroll = prevClass ? prevClass.scrollTop : st.classScroll || 0;
  const bodyScroll = prevBody ? prevBody.scrollTop : st.bodyScroll || 0;

  const ro = !yxrCanWrite(doc);
  const canAi = !ro && (enabled("ai", "use") || yxIsTeacher());
  let syncConsentBar = () => {};
  const mark = () => {
    st.dirty = true;
    save.disabled = false;
    saved.textContent = "有未保存的修改";
    saved.classList.add("is-dirty");
    syncConsentBar();
    pv.replaceChildren(yxReportDocument(yxrPreview(st, ctx), st.manifest, yxrMedia));
  };
  // 第一次打开：批量起草的结果放进各段文字下方的建议框
  if (ctx.sug && !st.sugInit) {
    st.sugInit = true;
    yxrTakeSug(st, ctx.sug);
  }
  shell.classList.add("yxv-editor", "yxr-v3");
  shell.dataset.mpane = st.mpane || "all";
  shell.replaceChildren(yxvRail(close));
  const main = el("div", null, { class: "yxv-main" });
  shell.append(main);
  const b = ctx.batch;
  const list = b?.reports || [];
  // 顶栏：面包屑 · 批次名 · 日期；右侧 今日 AI / 导出微信长图 / 打印 PDF / 分享链接 / 发布已完成的
  const bar = el("header", null, { class: "yxp-bar yxv-bar" });
  const crumbs = el("nav", null, { class: "yxv-crumbs", "aria-label": "位置" });
  const back = button("‹ 返回", close);
  back.classList.add("yxv-back");
  crumbs.append(back);
  for (const x of [V.link("招生", close), el("span", "›", { "aria-hidden": "true" }), V.link("成长报告", close), el("span", "›", { "aria-hidden": "true" })]) {
    x.classList.add("yxv-crumb");
    crumbs.append(x);
  }
  crumbs.append(el("strong", b?.name || "成长报告"));
  bar.append(crumbs);
  if (b) bar.append(el("span", b.from.replaceAll("-", ".") + " – " + b.to.replaceAll("-", "."), { class: "yxv-saved" }));
  bar.append(el("span", null, { class: "v-spacer" }));
  if (enabled("ai", "use") || yxIsTeacher()) bar.append(yxAiUsageChip());
  bar.append(
    button("导出微信长图", () => yxrExportLongPng(st, ctx)),
    button("打印 / PDF", () => {
      if (/MicroMessenger/i.test(navigator.userAgent || "")) {
        notice("微信内置浏览器不支持直接打印 PDF，建议使用“导出微信长图”或点右上角在系统浏览器中打开打印。");
      }
      if (typeof yxPrintAs === "function" && typeof yxExportName === "function") {
        yxPrintAs(yxExportName("成长报告", (ctx.name || "学员") + (b?.name ? "-" + b.name : "")));
      } else {
        print();
      }
    }),
  );
  if (doc.status === "published") {
    bar.append(button("分享链接", () => yxrShare(st, ctx)));
  }
  if (b && yxrCanPublish()) {
    const readyAll = list.filter((r) => r.progress === "ready" && yxrCanPublish(r));
    const pub = button("发布已完成的 " + readyAll.length + " 份", async () => {
      if (st.dirty) await yxrSave(st, ctx);
      if (!(await UI.confirm({ title: "发布 " + readyAll.length + " 份报告？", consequence: "发布后家长端立即可以看到。" }))) return;
      const r = await api("report-batches/" + encodeURIComponent(b.id) + "/publish", "POST", { report_ids: readyAll.map((x) => x.id) });
      notice("已发布 " + (r.published || []).length + " 份" + (r.skipped?.length ? "，" + r.skipped.length + " 份没发布" : ""), "success");
      await yxrReloadBatch(st, ctx, rerender);
    }, "primary");
    pub.disabled = !readyAll.length;
    bar.append(pub);
  }
  main.append(bar);

  // 窄屏（<=1024px）粘性分栏聚焦条：默认“全部”保持所有分栏可见，切换时记忆滚动位置
  const mpaneBar = el("nav", null, { class: "yxv-mpane-bar", "aria-label": "窄屏视图切换" });
  const body = el("div", null, { class: "yxv-body yxr-grid" + (list.length > 1 ? "" : " is-single") });
  body.dataset.mpane = st.mpane || "all";
  const mpaneOpts = [["all", "全部"], ["edit", "编辑"], ["preview", "预览"], ...(canAi ? [["ai", "助手"]] : [])];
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
      ctx._mpane = pk;
      shell.dataset.mpane = pk;
      body.dataset.mpane = pk;
      syncMpaneBtns();
      if (pk === "ai") {
        shell.querySelector(".yxr-aibar")?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        body.scrollTop = st.mpaneScroll[pk] || 0;
      }
    });
    mpaneBar.append(pb);
  }
  main.append(mpaneBar, body);

  // 左：全班学员
  if (list.length > 1) body.append(yxrClassList(st, ctx, rerender));
  // 中：表单
  const mid = el("div", null, { class: "yxr-mid", role: "main", "aria-label": "填写报告" });
  body.append(mid);
  const head = el("div", null, { class: "yxe-head" });
  const nm = el("div");
  nm.append(el("h1", ctx.name || "学员"));
  if (YXS_SUBJECT?.[doc.subject]) nm.append(el("span", YXS_SUBJECT[doc.subject], { class: "v-muted" }));
  const fbCount = doc.feedback_count ?? (Array.isArray(doc.confirmed_feedback) ? doc.confirmed_feedback.length : null);
  const fbBtn = el(
    "button",
    fbCount != null ? "本期已确认的课后反馈 " + fbCount + " 条 ›" : "查看本期课后反馈与曲目 ›",
    { type: "button", class: "yxr-fb-link" },
  );
  fbBtn.addEventListener("click", () => yxrFeedbackDrawer(st, ctx));
  nm.append(fbBtn);
  head.append(nm, el("span", null, { class: "v-spacer" }));
  const at = list.findIndex((r) => r.id === doc.id);
  const go = async (i) => {
    const r = list[i];
    if (!r) return;
    const targetName = ctx.names?.get(r.student_id) || "学员";
    if (st.dirty) {
      const choice = await yxrAskDirtySwitch(targetName);
      if (choice === "cancel") return;
      if (choice === "save") {
        try {
          await yxrSave(st, ctx);
        } catch (e) {
          return notice(e.message);
        }
      }
    }
    st.dirty = false;
    shell.yxDispose?.();
    shell.remove();
    await yxReportEditor(
      r.id,
      { ...ctx, name: targetName, sug: ctx.sugs?.[r.id] || r.pending_suggestion },
      ctx.onClose,
    );
  };
  ctx.go = go;
  if (list.length > 1) {
    const prev = button("上一位", () => go(at - 1));
    prev.disabled = at <= 0;
    const next = button("下一位", () => go(at + 1));
    next.disabled = at >= list.length - 1;
    head.append(prev, next);
  }
  mid.append(head);
  // 状态与操作
  const p = YXR_PROGRESS[doc.progress] || [doc.status, "muted"];
  const save = button("保存", () => yxrSave(st, ctx).then(rerender).catch((e) => notice(e.message)));
  save.disabled = !st.dirty;
  const saved = el("span", st.dirty ? "有未保存的修改" : doc.updated_at ? "已保存 " + String(doc.updated_at).slice(11, 16) : "", { class: "yxv-saved" + (st.dirty ? " is-dirty" : "") });
  const act = async (path, body2, okText) => {
    if (st.dirty) await yxrSave(st, ctx);
    try {
      const fc = st.doc.feedback_count;
      st.doc = await api("reports/" + encodeURIComponent(doc.id) + "/" + path, "POST", body2 || {});
      if (st.doc.feedback_count == null) st.doc.feedback_count = fc;
      notice(okText, "success");
      await yxrReloadBatch(st, ctx, rerender);
    } catch (e) {
      if (e.code === "check_failed") return yxrCheck(e.details?.items || [], doc);
      throw e;
    }
  };
  const ops = el("div", null, { class: "yxr-ops" });
  ops.append(el("span", p[0], { class: "yx-dot is-" + (p[1] === "info" ? "muted" : p[1]) }), saved, el("span", null, { class: "v-spacer" }));
  if (!ro) ops.append(save);
  if (!ro && doc.status === "draft") ops.append(button("完成", () => act("ready", {}, "已完成，等待发布")));
  if (!ro && doc.status === "ready")
    ops.append(
      button("退回修改", async () => {
        const reason = await yxrReason("退回修改原因");
        if (reason) await act("return", { reason }, "已退回草稿状态");
      }),
    );
  if (yxrCanPublish(doc) && (doc.status === "ready" || doc.status === "draft"))
    ops.append(
      button("发布给家长", async () => {
        if (!(await UI.confirm({ title: "发布这份报告？", consequence: "发布后家长端立即可以看到。" }))) return;
        if (st.dirty) await yxrSave(st, ctx);
        const fc = st.doc.feedback_count;
        try {
          if (st.doc.status === "draft" && !(yxIsTeacher() && me.policy?.settings?.teacher_can_publish_reports === true)) {
            st.doc = await api("reports/" + encodeURIComponent(doc.id) + "/ready", "POST", {});
          }
          st.doc = await api("reports/" + encodeURIComponent(doc.id) + "/publish", "POST", {});
          if (st.doc.feedback_count == null) st.doc.feedback_count = fc;
          notice("已发布，家长端可以看到了", "success");
          await yxrReloadBatch(st, ctx, rerender);
        } catch (e) {
          if (e.code === "check_failed") return yxrCheck(e.details?.items || [], doc);
          throw e;
        }
      }, "primary"),
    );
  if (doc.status === "published" && (enabled("growth_reports", "unpublish") || yxrCanPublish(doc)))
    ops.append(
      button("撤回发布", async () => {
        const reason = await yxrReason("撤回原因");
        if (reason) await act("unpublish", { reason }, "已撤回，家长端不再显示");
      }),
    );
  mid.append(ops);
  if (doc.status === "published") mid.append(el("p", "这份报告已发布。现在修改会生成新的草稿，家长继续看到已发布的版本，重新发布后才替换。", { class: "yxp-hint" }));
  if (doc.reason) mid.append(el("p", "退回原因：" + doc.reason, { class: "yxai-warn" }));
  const w = yxAiWarnings(doc.warnings);
  if (w) mid.append(w);

  // 家长同意展示照片提醒条（未开启且报告含头图或作品图时透明提示）
  const consentHost = el("div");
  syncConsentBar = () => {
    consentHost.replaceChildren();
    const stuRec = st.student?.record || st.student;
    const noConsent =
      doc.parent_consent_media === false ||
      doc.parent_consent_media === 0 ||
      stuRec?.parent_consent_media === 0 ||
      stuRec?.parent_consent_media === false;
    const hasImgs = !!(doc.style?.header_image_id || doc.style?.header_image_url || doc.artwork_image_ids?.length);
    if (!noConsent || !hasImgs) return;
    const warnBar = el("div", null, { class: "yxr-consent-warn" });
    warnBar.append(el("span", "该学员档案尚未开启“家长同意展示照片”，家长端与分享链将隐藏照片"));
    if (!yxIsTeacher() && enabled("students")) {
      warnBar.append(
        button("去学员档案开启 ›", async () => {
          const sid = doc.student_id;
          await close();
          if (st.closed) {
            if (typeof globalThis.ChannelRebuild?.goStudent === "function") globalThis.ChannelRebuild.goStudent(sid);
            else location.hash = "students";
          }
        }),
      );
    }
    consentHost.append(warnBar);
  };
  syncConsentBar();
  mid.append(consentHost);

  st.refreshCrm = () => act("refresh-crm", {}, "已重新读取课表与销课数字（你手改过的保留）");
  yxrForm(mid, st, ctx, close, ro, mark, rerender);
  // 右：家长看到的报告
  const right = el("div", null, { class: "yxr-right", role: "complementary", "aria-label": "家长看到的报告" });
  right.append(el("p", "家长看到的报告 · 实时预览", { class: "yxr-right-h" }));
  const pv = el("div", null, { class: "yxr-phone" });
  pv.append(yxReportDocument(yxrPreview(st, ctx), st.manifest, yxrMedia));
  right.append(pv);
  body.append(right);

  const curClass = shell.querySelector(".yxr-class-list");
  mid.scrollTop = midScroll;
  right.scrollTop = rightScroll;
  if (curClass) curClass.scrollTop = classScroll;
  body.scrollTop = bodyScroll;
  requestAnimationFrame(() => {
    if (!shell.isConnected) return;
    mid.scrollTop = midScroll;
    right.scrollTop = rightScroll;
    if (curClass) curClass.scrollTop = classScroll;
  });
}
// 全班列表（设计稿 v3 左栏）
function yxrClassList(st, ctx, rerender) {
  const b = ctx.batch,
    list = b.reports;
  ctx.sugs ||= yxrLoadSugs(b.id);
  yxrHydrateBatchSugs(b, ctx.sugs);
  const box = el("div", null, { class: "yxr-class", role: "navigation", "aria-label": "全班学员" });
  const cnt = {};
  for (const r of list) cnt[r.progress] = (cnt[r.progress] || 0) + 1;
  const h = el("div", null, { class: "yxr-class-h" });
  h.append(el("strong", "全班 " + list.length + " 人"), el("small", "已发 " + (cnt.published || 0) + " · 待发 " + (cnt.ready || 0) + " · 草稿 " + (cnt.draft || 0), { class: "v-muted" }));
  const prog = el("div", null, { class: "yxr-prog" });
  for (const k of ["published", "ready", "draft"]) {
    const s = el("span", null, { class: "is-" + k });
    s.style.setProperty("width", ((cnt[k] || 0) / list.length) * 100 + "%");
    prog.append(s);
  }
  box.append(h, prog);
  const ul = el("div", null, { class: "yxr-class-list" });
  for (const r of list) {
    const s = YXR_PROGRESS[r.progress] || [r.progress, "muted"];
    const on = r.id === st.doc.id;
    const hasSug = yxrHasPendingSug(r, ctx.sugs);
    const it = el("button", null, { type: "button", class: "yxr-class-item" + (on ? " is-on" : "") + (r.progress === "not_started" ? " is-fresh" : ""), "aria-current": on ? "true" : "false" });
    it.append(
      el("span", ctx.names?.get(r.student_id) || "学员"),
      r.progress === "not_started" || (r.progress === "draft" && hasSug)
        ? el("small", hasSug ? "AI 草稿待看" : "未开始", { class: "v-muted" })
        : el("span", r.progress === "published" ? "已发" : s[0], { class: "yx-dot is-" + (r.progress === "published" ? "ok" : r.progress === "ready" ? "warn" : "muted") }),
    );
    it.addEventListener("click", () => !on && ctx.go?.(list.indexOf(r)));
    ul.append(it);
  }
  box.append(ul);
  const fresh = list.filter((r) => yxrCanWrite(r) && yxrNeedsAiDraft(r, ctx.sugs));
  if (fresh.length && yxrCanWrite() && (enabled("ai", "use") || yxIsTeacher())) {
    const foot = el("div", null, { class: "yxr-class-foot" });
    const progHost = el("div");
    foot.append(
      progHost,
      yxAiButton("为待起草的 " + fresh.length + " 人起草", async () => {
        if (st.aiJob || st.batchJob) return notice("已有 AI 任务正在进行，请等待或先停止");
        const { agg } = await yxrRunBatchDraft({
          batchId: b.id,
          targets: fresh,
          sugs: ctx.sugs,
          progressHost: progHost,
          setAbort: (ac) => (st.batchJob = ac),
        });
        if (agg.processed.length || agg.skipped.length) {
          const skipped = agg.skipped?.length ? "，" + agg.skipped.length + " 位没处理" : "";
          notice("AI 已起草 " + (agg.processed?.length || 0) + " 位" + skipped + "。打开每份报告查看，填入后才写进报告。", "success");
        }
        const mine = ctx.sugs[st.doc.id];
        if (mine) yxrTakeSug(st, mine);
        rerender();
      }, "primary"),
      el("p", "起草只填进编辑框下方的建议，不会自动发布。确认采用后才写入报告。", { class: "v-muted" }),
    );
    box.append(foot);
  }
  return box;
}
async function yxrReloadBatch(st, ctx, rerender) {
  if (ctx.batch) {
    const l = await api("report-batches?limit=200").catch(() => null);
    const nb = l?.items?.find((x) => x.id === ctx.batch.id);
    if (nb) {
      ctx.batch = nb;
      if (ctx.sugs) yxrHydrateBatchSugs(nb, ctx.sugs);
    }
  }
  rerender();
}
// 把一条 AI 建议拆进各段文字的建议框
function yxrTakeSug(st, sg) {
  st.sugText ||= {};
  const t = sg.payload?.texts || {};
  for (const k of Object.keys(t)) if (t[k] != null && (Array.isArray(t[k]) ? t[k].length : String(t[k]).trim())) st.sugText[k] = { value: t[k], sg };
}
async function yxrReason(title) {
  return new Promise((done) => {
    const { panel, close } = drawer(title),
      form = el("form");
    field(form, title, "reason", "text", "");
    submit(form, "确定", async (d) => {
      if (!d.reason.trim()) throw Error("请填写原因");
      await close();
      done(d.reason.trim());
    });
    panel.append(form);
  });
}
function yxrCheck(items, doc) {
  const names = Object.fromEntries(YXR_TEXTS.map(([k, t]) => [k, t.replace(/（.*）/, "")]));
  const { panel } = drawer("还差这些才能完成");
  const ul = el("ul", null, { class: "yxp-checks" });
  for (const x of items) ul.append(el("li", String(x).replace(/文字未填：(\w+)/, (_, k) => "还没写：" + (names[k] || k))));
  panel.append(ul);
  void doc;
}
function yxrGoalChipsFor(subject) {
  const s = String(subject || "");
  if (s.startsWith("art") || s.startsWith("calligraphy")) return YXR_GOAL_PRESETS.art;
  if (s.startsWith("dance")) return YXR_GOAL_PRESETS.dance;
  if (s.startsWith("vocal")) return YXR_GOAL_PRESETS.vocal;
  return YXR_GOAL_PRESETS.music;
}
function yxrForm(left, st, ctx, close, ro, mark, rerender) {
  const doc = st.doc;
  const card = (t, sub, extra) => {
    const s = el("section", null, { class: "yxe-card" });
    const h = el("div", null, { class: "yxe-card-h" });
    h.append(el("h3", t));
    if (sub) h.append(el("small", sub, { class: "v-muted" }));
    if (extra) h.append(el("span", null, { class: "v-spacer" }), ...extra);
    s.append(h);
    left.append(s);
    return s;
  };
  // 版式风格、封面头图与署名老师
  const sStyle = card("版式风格与头图", "可切换报告版式、上传封面横幅与调整负责老师");
  const styleGrid = el("div", null, { class: "yxp-grid" });
  const packs = [...(st.styles || [])];
  if (doc.style?.pack_id && !packs.some((p) => p.id === doc.style.pack_id)) {
    packs.unshift({ id: doc.style.pack_id, version: doc.style.pack_version || "1.0.0", name: st.manifest?.name || "当前报告风格" });
  }
  if (packs.length) {
    const packWrap = el("label", null, { class: "yxp-field" });
    packWrap.append(el("span", "报告风格模板"));
    const packSel = el("select", null, { "aria-label": "报告风格模板" });
    for (const p of packs) packSel.append(el("option", p.name || p.id, { value: p.id + "::" + p.version }));
    if (doc.style?.pack_id) packSel.value = doc.style.pack_id + "::" + doc.style.pack_version;
    packSel.disabled = ro;
    packSel.addEventListener("change", async () => {
      const [pid, pver] = packSel.value.split("::");
      doc.style = { ...(doc.style || {}), pack_id: pid, pack_version: pver };
      st.styleChanged = true;
      const mfKey = pid + "::" + pver;
      const cache = ctx?._sharedCache;
      if (cache?.manifests && !cache.manifests.has(mfKey)) {
        cache.manifests.set(
          mfKey,
          api("styles/" + encodeURIComponent(pid) + "/versions/" + encodeURIComponent(pver))
            .then((r) => r?.manifest || null)
            .catch(() => null),
        );
      }
      st.manifest = (cache?.manifests ? await cache.manifests.get(mfKey) : null) || st.manifest;
      mark();
    });
    packWrap.append(packSel);
    styleGrid.append(packWrap);
  }
  if (!yxIsTeacher() && st.teachers?.length) {
    const tWrap = el("label", null, { class: "yxp-field" });
    tWrap.append(el("span", "署名 / 负责老师"));
    const tSel = el("select", null, { "aria-label": "负责老师" });
    tSel.append(el("option", "暂不指定", { value: "" }));
    for (const t of st.teachers) tSel.append(el("option", t.name, { value: t.id }));
    tSel.value = doc.teacher_id || "";
    tSel.disabled = ro;
    tSel.addEventListener("change", () => {
      doc.teacher_id = tSel.value || null;
      st.teacherChanged = true;
      st.teacherName = st.teachers.find((t) => t.id === doc.teacher_id)?.name || "";
      mark();
    });
    tWrap.append(tSel);
    styleGrid.append(tWrap);
  }
  if (styleGrid.childElementCount) sStyle.append(styleGrid);
  const headBar = el("div", null, { class: "yx-upload-bar" });
  const drawHeadBar = () => {
    headBar.replaceChildren();
    const hid = doc.style?.header_image_id;
    const hurl = doc.style?.header_image_url || (hid ? yxrMedia(hid) : "");
    if (hurl) {
      const thumb = el("img", null, { src: hurl, alt: "封面头图", class: "yxr-head-thumb", loading: "lazy" });
      headBar.append(thumb, el("small", "已设封面头图", { class: "v-muted" }));
    } else {
      headBar.append(el("small", "未设封面头图（默认展示品牌色质感横幅）", { class: "v-muted" }));
    }
    if (!ro) {
      headBar.append(el("span", null, { class: "v-spacer" }));
      headBar.append(
        button("从图库选头图", () =>
          yxcPickImage({ gallery: st.gallery || [] }, (id) => {
            doc.style = { ...(doc.style || {}), header_image_id: id };
            delete doc.style.header_image_url;
            st.styleChanged = true;
            drawHeadBar();
            mark();
          }),
        ),
        button("上传封面图", () =>
          yxrUploadImage(st, "报告封面", (id) => {
            doc.style = { ...(doc.style || {}), header_image_id: id };
            delete doc.style.header_image_url;
            st.styleChanged = true;
            drawHeadBar();
            mark();
          }),
        ),
      );
      if (hid || hurl) {
        headBar.append(
          button("移除头图", () => {
            doc.style = { ...(doc.style || {}), header_image_id: null };
            delete doc.style.header_image_url;
            st.styleChanged = true;
            drawHeadBar();
            mark();
          }),
        );
      }
    }
  };
  drawHeadBar();
  sStyle.append(headBar);

  // 本期概况：数字来自课表和销课记录，可以手动改
  const keys = Object.keys(doc.stats || {});
  if (keys.length) {
    const s = card("本期概况", "从课表和销课记录读取，可以手动改", ro ? null : [button("同步课表数字", () => st.refreshCrm?.())]);
    const g = el("div", null, { class: "yxe-stats" });
    for (const k of keys) {
      const v = doc.stats[k],
        [name, unit] = YXR_STATS[k] || [k.replace(/^manual_/, ""), ""];
      const lab = el("label", null, { class: "yxe-stat" });
      const box = el("span", null, { class: "yxe-statbox" });
      const inp = el("input", null, { type: "number", min: "0", step: "1", value: v.value ?? "", "aria-label": name + (unit ? "（" + unit + "）" : "") });
      inp.disabled = ro || YXR_FIXED.has(k);
      const tag = el("span", "", { class: "yxe-src" });
      const upd = () => {
        const manual = v.crm_value != null && v.value !== v.crm_value;
        tag.textContent = YXR_FIXED.has(k) ? "自动计算" : manual ? "已手动改 · 原 " + v.crm_value : v.source === "crm" || v.crm_value != null ? "来自课表" : "手填";
        tag.classList.toggle("is-manual", manual);
        box.classList.toggle("is-manual", manual);
      };
      inp.addEventListener("input", () => {
        v.value = inp.value === "" ? null : Number(inp.value);
        st.stats[k] = v.value;
        upd();
        mark();
      });
      upd();
      box.append(inp, tag);
      lab.append(el("span", name), box);
      g.append(lab);
    }
    s.append(g);
  }
  // 维度打分：圆点 1–5，顾问、教务与老师均可协同评定
  const noScore = ro || !yxrCanScore();
  const s2 = card("维度打分", "1–5 分 · 顾问、教务与老师均可协同评定，自动对比上期变化");
  const scores = new Map((doc.scores || []).map((x) => [x.key, x]));
  const tbl = el("div", null, { class: "yxe-scores" });
  const th = el("div", null, { class: "yxe-score is-head" });
  th.append(el("span", "维度"), el("span", "本期"), el("span", "上期"), el("span", ""));
  tbl.append(th);
  for (const d of doc.dimensions_snapshot || []) {
    const cur = scores.get(d.key);
    const row = el("div", null, { class: "yxe-score" });
    const g = el("div", null, { class: "yxe-dots", role: "radiogroup", "aria-label": d.name });
    const delta = el("small", "", { class: "yxe-delta" });
    const paint = () => {
      const v = scores.get(d.key)?.value || 0;
      g.querySelectorAll("button").forEach((y, i) => {
        y.classList.toggle("is-on", i < v);
        y.setAttribute("aria-checked", String(i + 1 === v));
      });
      const pv = cur?.previous;
      delta.textContent = pv == null || !v ? "" : v > pv ? "↑ " + (v - pv) : v < pv ? "↓ " + (pv - v) : "持平";
      delta.className = "yxe-delta" + (pv != null && v > pv ? " is-up" : pv != null && v && v < pv ? " is-down" : "");
    };
    for (let n = 1; n <= 5; n++) {
      const b = el("button", null, { type: "button", role: "radio", "aria-label": d.name + " " + n + " 分" });
      b.disabled = noScore;
      b.addEventListener("click", () => {
        const x = scores.get(d.key) || { key: d.key };
        x.value = n;
        scores.set(d.key, x);
        doc.scores = [...scores.values()].filter((y) => y.value);
        paint();
        mark();
      });
      g.append(b);
    }
    row.append(el("span", d.name), g, el("span", cur?.previous != null ? String(cur.previous) : "—", { class: "v-muted" }), delta);
    tbl.append(row);
    paint();
  }
  s2.append(tbl);
  // 模拟考
  if (doc.options?.mock_exam || doc.mock_exams?.length || !noScore) {
    const s3 = card("模拟考成绩", "选填 · 记录阶段测评或艺考模拟考各科得分");
    const draw = () => {
      s3.querySelectorAll(".yxr-mock").forEach((n) => n.remove());
      (doc.mock_exams ||= []).forEach((m, i) => {
        const box = el("div", null, { class: "yxr-mock" });
        const mon = el("input", null, { type: "month", value: m.month || "", "aria-label": "月份" });
        mon.disabled = noScore;
        mon.addEventListener("change", () => ((m.month = mon.value), mark()));
        box.append(mon);
        m.items.forEach((it) => {
          const r = el("div", null, { class: "yxc-row" });
          const sub = el("input", null, { type: "text", value: it.subject, placeholder: "科目", "aria-label": "科目" });
          const sc = el("input", null, { type: "number", value: it.score ?? "", placeholder: "分数", "aria-label": "分数", min: "0" });
          const fu = el("input", null, { type: "number", value: it.full ?? 100, placeholder: "满分", "aria-label": "满分", min: "1" });
          for (const x of [sub, sc, fu]) {
            x.disabled = noScore;
            x.addEventListener("input", () => {
              it.subject = sub.value;
              it.score = sc.value === "" ? null : Number(sc.value);
              it.full = Number(fu.value);
              mark();
            });
          }
          r.append(sub, sc, fu);
          box.append(r);
        });
        if (!noScore) {
          const rowActs = el("div", null, { class: "yxv-row" });
          rowActs.append(
            button("＋ 科目", () => (m.items.push({ subject: "", score: null, full: 100 }), draw(), mark())),
            button("删除这次", () => (doc.mock_exams.splice(i, 1), draw(), mark())),
          );
          box.append(rowActs);
        }
        s3.append(box);
      });
    };
    if (!noScore) s3.append(button("＋ 一次模拟考", () => ((doc.mock_exams ||= []).push({ month: "", items: [{ subject: "", score: null, full: 100 }], image_ids: [] }), draw(), mark())));
    draw();
  }
  // AI 起草：单航道飞行锁（st.aiJob），一行操作条 + 一键填入全部建议
  const canAi = !ro && (enabled("ai", "use") || yxIsTeacher());
  const flightHost = el("div");
  const run = async (fields, instruction, fresh, label = "AI 正在起草评语…") => {
    if (st.aiJob || st.batchJob) return notice("AI 正在生成中，请等待完成或点停止");
    if (st.dirty) await yxrSave(st, ctx);
    const ac = new AbortController();
    st.aiJob = ac;
    const fbar = el("div", null, { class: "yxc-ai-flight-bar" });
    const stopBtn = el("button", "停止", { type: "button", class: "yxc-ai-abort-btn" });
    stopBtn.addEventListener("click", () => ac.abort());
    fbar.append(el("span", "✦", { class: "yxc-ai-flight-dot", "aria-hidden": "true" }), el("span", label, { class: "yxc-ai-flight-text" }), stopBtn);
    flightHost.replaceChildren(fbar);
    try {
      const res = await yxAi("report/draft", { report_id: doc.id, fields, ...(instruction ? { instruction } : {}) }, fresh, { signal: ac.signal });
      const w2 = yxAiWarnings(res.warnings);
      st.aiWarn = w2 ? res.warnings : null;
      if (!res.suggestions.length) notice("这次没有可用的建议。先确认本期有已确认的课后反馈。");
      for (const sg of res.suggestions) yxrTakeSug(st, sg);
      if (ctx.sugs && res.suggestions[0]) {
        ctx.sugs[doc.id] = res.suggestions[0];
        yxrSaveSugs(ctx.batch?.id, ctx.sugs);
      }
      rerender();
    } finally {
      if (st.aiJob === ac) st.aiJob = null;
      flightHost.replaceChildren();
    }
  };
  if (canAi) {
    const bar = el("div", null, { class: "yxr-aibar" });
    const ask = el("input", null, {
      type: "text",
      placeholder: "对当前内容不满意？输入修改要求后按回车微调",
      "aria-label": "对当前内容不满意？输入修改要求后按回车微调",
      maxlength: "300",
    });
    let syncTweak = () => {};
    const tweakBtn = yxAiButton("按要求微调", async () => {
      const v = ask.value.replace(/[<>]/g, "").trim();
      if (!v) return notice("先写一句要怎么调整");
      try {
        await run(YXR_AI_FIELDS, v, true, "正在按要求微调四段评语…");
        ask.value = "";
      } finally {
        setTimeout(syncTweak, 0);
      }
    });
    syncTweak = () => {
      if (!tweakBtn.hasAttribute("aria-busy")) tweakBtn.disabled = !ask.value.trim();
    };
    syncTweak();
    ask.addEventListener("input", syncTweak);
    ask.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.isComposing) {
        ev.preventDefault();
        if (ask.value.trim() && !tweakBtn.disabled) tweakBtn.click();
      }
    });
    bar.append(
      el("span", "✦", { class: "yxv-ai-logo", "aria-hidden": "true" }),
      yxAiButton("起草四段文字", () => run(YXR_AI_FIELDS, null, false, "正在读取课后反馈起草四段文字…"), "primary"),
      ask,
      tweakBtn,
    );
    left.append(bar, flightHost, el("p", "AI 只读这位学员本期已确认的课后反馈和维度打分，每段附反馈原话；不自动打分、不和其他学员比较。", { class: "v-muted yxr-ainote" }));
    if (st.aiWarn) left.append(yxAiWarnings(st.aiWarn));
    const sugKeys = Object.keys(st.sugText || {});
    if (sugKeys.length > 0) {
      const adoptBar = el("div", null, { class: "yxr-adopt-all" });
      adoptBar.append(
        el("span", "已有 " + sugKeys.length + " 段 AI 建议待确认"),
        el("span", null, { class: "v-spacer" }),
        button(
          "一键填入全部建议",
          () => {
            doc.texts ||= {};
            st.aiFilled ||= new Set();
            for (const [k, , isList] of YXR_TEXTS) {
              const sug = st.sugText?.[k];
              if (!sug) continue;
              st.undo.push({ key: k, text: yxClone(doc.texts[k] ?? (isList ? [] : "")), applied: [...(doc.applied_suggestion_ids || [])] });
              doc.texts[k] = yxClone(sug.value);
              doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sug.sg.id])];
              st.aiFilled.add(k);
              delete st.sugText[k];
            }
            mark();
            rerender();
            notice("已填入全部 AI 建议，核对无误后点“保存”", "success");
          },
          "primary",
        ),
      );
      left.append(adoptBar);
    }
  }
  st.aiFilled ||= new Set();
  doc.texts ||= {};
  for (const [k, t, isList] of YXR_TEXTS) {
    const name = t.replace(/（.*）/, "");
    const sug = st.sugText?.[k];
    const filled = st.aiFilled.has(k);
    const extra = [];
    const u = st.undo.findLast?.((x) => x.key === k);
    if (u) {
      extra.push(
        button("↶ 撤销", () => {
          st.undo = st.undo.filter((x) => x !== u);
          doc.texts[k] = u.text;
          doc.applied_suggestion_ids = u.applied;
          st.aiFilled.delete(k);
          mark();
          rerender();
        }),
      );
    }
    const sec = card(name, isList ? "每行一条" : sug && !doc.texts?.[k] ? "编辑框还空着，下面是 AI 的建议" : "", extra);
    if (filled) sec.querySelector(".yxe-card-h h3").after(el("span", "AI 起草 · 已填入", { class: "yxv-tag is-ai" }));
    const v = doc.texts?.[k];
    const area = yxcArea(isList ? (v || []).join("\n") : v || "", name, (x) => {
      doc.texts[k] = isList ? x.split("\n").map((y) => y.trim()).filter(Boolean) : x;
      if (st.aiFilled.delete(k)) area.classList.remove("yx-ai-filled");
      mark();
    }, ro, isList ? 3 : 3);
    if (filled) area.classList.add("yx-ai-filled");
    sec.append(area);
    if (k === "next_goals" && !ro) {
      const quickBox = el("div", null, { class: "yxv-chips yxr-goal-chips" });
      for (const goalTxt of yxrGoalChipsFor(doc.subject)) {
        const gb = el("button", "＋ " + goalTxt, { type: "button" });
        gb.addEventListener("click", () => {
          const curGoals = Array.isArray(doc.texts.next_goals) ? [...doc.texts.next_goals] : String(doc.texts.next_goals || "").split("\n").map((y) => y.trim()).filter(Boolean);
          if (!curGoals.includes(goalTxt)) {
            curGoals.push(goalTxt);
            doc.texts.next_goals = curGoals;
            area.value = curGoals.join("\n");
            mark();
          }
        });
        quickBox.append(gb);
      }
      sec.append(quickBox);
    }
    if (sug && canAi) {
      const box = el("div", null, { class: "yxr-sug" });
      box.append(el("p", Array.isArray(sug.value) ? sug.value.map((x) => "• " + x).join("\n") : sug.value, { class: "yxc-pre" }));
      const basisList = sug.sg?.basis || [];
      const quotes = basisList.filter((x) => x.type !== "unsupported" && x.quote).slice(0, 2);
      if (quotes.length) {
        box.append(el("p", "依据：" + quotes.map((x) => (x.label ? x.label + "「" : "「") + x.quote + "」").join(" · "), { class: "yxr-basis" }));
      }
      if (basisList.some((x) => x.type === "unsupported")) {
        box.append(el("p", "含未在课后反馈原文逐字命中的表述，请人工核对后再采用", { class: "yxr-basis-warn" }));
      }
      const acts = el("div", null, { class: "yxv-row" });
      const fill = button("填入", () => {
        st.undo.push({ key: k, text: yxClone(doc.texts[k] ?? (isList ? [] : "")), applied: [...(doc.applied_suggestion_ids || [])] });
        doc.texts[k] = yxClone(sug.value);
        doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sug.sg.id])];
        st.aiFilled.add(k);
        delete st.sugText[k];
        mark();
        rerender();
      }, "primary");
      fill.classList.add("yxai-btn");
      acts.append(fill);
      if (YXR_AI_FIELDS.includes(k)) acts.append(yxAiButton("换个说法", () => run([k], null, true, "正在重新起草「" + name + "」…")));
      acts.append(
        button("不要", () => {
          delete st.sugText[k];
          if (!Object.keys(st.sugText || {}).length && ctx.sugs) {
            delete ctx.sugs[doc.id];
            yxrSaveSugs(ctx.batch?.id, ctx.sugs);
          }
          rerender();
        }),
      );
      box.append(acts);
      sec.append(box);
    }
  }
  // 作品
  const s5 = card("本阶段作品" + (doc.options?.require_artwork ? "（必填）" : ""), "可从机构图库挑选或直接上传学员阶段作品照片");
  const grid = el("div", null, { class: "yxc-imgs" });
  const drawArt = () => {
    grid.replaceChildren();
    (doc.artwork_image_ids || []).forEach((id, i) => {
      const f = el("button", null, { type: "button", class: "yxc-pick", "aria-label": "去掉这张" });
      f.append(el("img", null, { src: yxrMedia(id), alt: "作品", loading: "lazy" }));
      f.disabled = ro;
      f.addEventListener("click", () => (doc.artwork_image_ids.splice(i, 1), drawArt(), mark()));
      grid.append(f);
    });
  };
  drawArt();
  s5.append(grid);
  if (!ro) {
    const artBar = el("div", null, { class: "yx-upload-bar" });
    artBar.append(
      button("＋ 从图库添加", () => yxcPickImage({ gallery: st.gallery || [] }, (id) => ((doc.artwork_image_ids ||= []).push(id), drawArt(), mark()))),
      button("＋ 本地上传作品图", () => yxrUploadImage(st, "作品", (id) => ((doc.artwork_image_ids ||= []).push(id), drawArt(), mark()))),
    );
    s5.append(artBar);
  }
  // 续报建议：展示实时剩余课时胶囊 + 记续费跟进待办 + 新建下阶段课程方案闭环
  const s6 = card("续报建议", "勾选后附在报告末尾，支持顾问、教务与老师协同完善");
  if (Array.isArray(st.packages)) {
    const activePkgs = st.packages.filter((p) => !p.status || p.status === "active");
    const hasBalanceField = activePkgs.some((p) => p.balance !== undefined);
    if (hasBalanceField || !st.packages.length) {
      const totalBal = Math.round(activePkgs.reduce((sum, p) => sum + Number(p.balance || 0), 0) * 100) / 100;
      const unitStr = typeof UI?.fmt?.units === "function" ? UI.fmt.units(totalBal) : totalBal + " 课时";
      const pkgNames = [...new Set(activePkgs.map((p) => p.course_name).filter(Boolean))];
      const tone = totalBal <= 0 ? "is-rose" : totalBal <= 3 ? "is-amber" : "is-green";
      const balRow = el("div", null, { class: "yxv-row yxr-renew-meta" });
      balRow.append(
        el("span", "当前剩余课时：" + unitStr + (pkgNames.length ? "（" + pkgNames.slice(0, 2).join("、") + "）" : ""), {
          class: "yx-badge " + tone,
        }),
      );
      s6.append(balRow);
    }
  }
  const ck = yxsCheck(s6, "在报告末尾附上续报建议", "yxr_renew", doc.renewal?.visible);
  ck.disabled = ro;
  ck.addEventListener("change", () => ((doc.renewal = { ...(doc.renewal || {}), visible: ck.checked }), mark()));
  s6.append(yxcArea(doc.renewal?.text || "", "续报建议", (x) => ((doc.renewal = { ...(doc.renewal || {}), text: x }), mark()), ro, 2));
  const renewOps = el("div", null, { class: "yxv-row yxr-renew-tools" });
  if (enabled("followup", "create")) {
    renewOps.append(button("＋ 记一条续费跟进任务", () => yxrFollowupTaskDrawer(st, ctx)));
  }
  if (enabled("plans") && typeof yxhNewPlan === "function") {
    renewOps.append(
      button("＋ 新建下阶段课程方案 ›", async () => {
        if (st.dirty) {
          try {
            await yxrSave(st, ctx);
          } catch (e) {
            return notice(e.message);
          }
        }
        const sid = doc.student_id;
        await close();
        if (!st.closed) return;
        yxhNewPlan(ctx.onClose, { party: "student", student_id: sid });
      }),
    );
  }
  if (renewOps.childElementCount) s6.append(renewOps);
}
async function yxrSave(st, ctx) {
  const d = st.doc;
  const body = {
    version: d.version,
    ...(yxrCanScore()
      ? {
          scores: (d.scores || []).filter((x) => x.value).map((x) => ({ key: x.key, value: x.value })),
          mock_exams: (d.mock_exams || [])
            .filter((m) => m.month)
            .map((m) => ({
              month: m.month,
              items: (m.items || []).filter((it) => String(it.subject || "").trim() && it.score != null),
              image_ids: m.image_ids || [],
            })),
        }
      : {}),
    texts: d.texts,
    artwork_image_ids: d.artwork_image_ids || [],
    renewal: { visible: !!d.renewal?.visible, text: d.renewal?.text || "" },
    applied_suggestion_ids: d.applied_suggestion_ids || [],
    ...(st.styleChanged && d.style
      ? {
          style: {
            ...(d.style.pack_id ? { pack_id: d.style.pack_id } : {}),
            ...(d.style.pack_version ? { pack_version: d.style.pack_version } : {}),
            header_image_id: d.style.header_image_id ?? null,
          },
        }
      : {}),
    ...(st.teacherChanged ? { teacher_id: d.teacher_id ?? null } : {}),
  };
  if (Object.keys(st.stats).length) body.stats = Object.fromEntries(Object.entries(st.stats).map(([k, v]) => [k, { value: v }]));
  try {
    st.doc = await api("reports/" + encodeURIComponent(d.id), "PUT", body);
    // feedback_count 只在 GET 里返回（只读），保存后沿用原值；st.undo 在同一会话内保留供撤销。
    if (st.doc.feedback_count == null && d.feedback_count != null) st.doc.feedback_count = d.feedback_count;
    st.dirty = false;
    st.stats = {};
    st.styleChanged = false;
    st.teacherChanged = false;
    if (!Object.keys(st.sugText || {}).length && ctx?.sugs?.[d.id]) {
      delete ctx.sugs[d.id];
      yxrSaveSugs(ctx.batch?.id, ctx.sugs);
    }
    notice("已保存", "success");
  } catch (e) {
    if (e.code !== "version_conflict") throw e;
    if (await UI.confirm({ title: "报告已被别人修改", consequence: "要载入最新内容吗？你这次的修改会丢失。", danger: true })) {
      st.doc = e.details?.latest || (await api("reports/" + encodeURIComponent(d.id)));
      st.dirty = false;
      st.stats = {};
      st.styleChanged = false;
      st.teacherChanged = false;
    }
    throw Error("没有保存");
  }
}
// ---------- 报告排版（编辑器预览、家长端、公开分享页共用） ----------
function yxReportDocument(rd, manifest, mediaUrl) {
  const tok = manifest?.tokens?.color || {};
  const variant = String(manifest?.components?.["report.header"] || "band").replace(/[^a-z]/g, "");
  const page = el("article", null, { class: "yxr-doc yxrd is-" + variant });
  page.setAttribute("data-pack", rd.style?.pack_id || "stp_growth_folio");
  const primary = (tok.use_tenant_primary !== false && /^#[0-9a-f]{6}$/i.test(rd.brand?.primary_color || "") && rd.brand.primary_color) || (/^#[0-9a-f]{6}$/i.test(tok.primary || "") ? tok.primary : "#16a394");
  page.style.setProperty("--yxr-primary", primary);
  // 主色太浅时，标题、小字改用深色字（对比度不低于 4.5）
  page.style.setProperty("--yxr-on-primary", yxdContrast("#ffffff", primary) >= 4.5 ? "#ffffff" : "#211a30");
  page.style.setProperty("--yxr-accent-text", yxdContrast(primary, "#ffffff") >= 3 ? primary : "#211a30");
  const from = String(rd.period?.from || ""),
    to = String(rd.period?.to || "");
  const m = Number(from.slice(5, 7));
  const term = !m ? "阶段成长报告" : from.slice(0, 4) + " · " + (m >= 8 || m <= 1 ? "秋季学期" : m <= 6 ? "春季学期" : "暑期阶段");
  // 头部：只要设置了 header_image_id 或 header_image_url 即渲染照片头图，否则展示质感主色带
  const head = el("div", null, { class: "yxrd-head" });
  const headerSrc = rd.style?.header_image_url || (rd.style?.header_image_id && mediaUrl ? mediaUrl(rd.style.header_image_id) : "");
  const img = headerSrc ? el("img", null, { src: headerSrc, alt: "", class: "yxrd-photo" }) : null;
  if (img) {
    head.classList.add("has-photo");
    head.append(img);
  } else {
    head.classList.add("is-band");
  }
  const bName = rd.brand?.name || "";
  const bLogo = rd.brand?.logo || (rd.brand?.logo_image_id && mediaUrl ? mediaUrl(rd.brand.logo_image_id) : "");
  const logo = el("span", null, { class: "yxrd-logo" });
  if (bLogo) {
    logo.append(el("img", null, { src: bLogo, alt: bName }));
    if (bName) logo.append(el("span", bName, { class: "yxrd-logo-name" }));
  } else {
    const ch = [...bName.trim()][0] || "艺";
    logo.append(el("i", ch, { class: "yxrd-logo-mark", "aria-hidden": "true" }));
    if (bName) logo.append(el("span", bName, { class: "yxrd-logo-name" }));
  }
  head.append(logo);
  const box = el("div", null, { class: "yxrd-title" });
  box.append(
    el("p", term, { class: "yxrd-latin" }),
    el("h2", (rd.student?.nickname || "") + "的" + (rd.title ? rd.title.replace(/(成长)?报告$/, "") : "") + "成长报告"),
    el("p", [rd.teacher?.name, [from, to].filter(Boolean).join(" – ").replaceAll("-", ".")].filter(Boolean).join(" · "), { class: "yxrd-meta" }),
  );
  head.append(box);
  const stats = Object.entries(rd.stats || {}).filter(([, v]) => v?.value != null);
  if (stats.length) {
    const row = el("div", null, { class: "yxrd-stats" });
    for (const [k, v] of stats) {
      const [name] = YXR_STATS[k] || [k.replace(/^manual_/, ""), ""];
      const s = el("div");
      s.append(el("b", String(v.value), { class: "yxd-num" }), el("span", name));
      row.append(s);
    }
    head.append(row);
  }
  page.append(head);
  const sec = (latin, title) => {
    const s = el("section", null, { class: "yxrd-sec" });
    s.append(el("p", latin, { class: "yxrd-eyebrow" }), el("h3", title));
    page.append(s);
    return s;
  };
  // 维度评分：雷达图（含上期虚线 / 部分维度上期折线与节点）+ 进步标签
  const scores = new Map((rd.scores || []).map((x) => [x.key, x]));
  const scored = (rd.dimensions_snapshot || []).filter((d) => scores.get(d.key)?.value);
  if (scored.length) {
    const s = sec("教学评分", "维度能力评估");
    const cmp = rd.options?.compare_previous !== false;
    if (scored.length >= 3) {
      s.append(yxrRadar(scored, scores, cmp));
      if (cmp && scored.some((d) => scores.get(d.key)?.previous != null)) {
        const lg = el("p", null, { class: "yxrd-legend" });
        lg.append(el("i", null, { class: "is-now" }), "本期", el("i", null, { class: "is-prev" }), "上期");
        s.append(lg);
      }
    } else {
      const g = el("div", null, { class: "yxrd-bars" });
      for (const d of scored) {
        const r = el("div");
        r.append(el("span", d.name), el("b", "●".repeat(scores.get(d.key).value) + "○".repeat(5 - scores.get(d.key).value), { "aria-label": scores.get(d.key).value + " 分" }));
        g.append(r);
      }
      s.append(g);
    }
    if (cmp) {
      const up = scored.filter((d) => scores.get(d.key).previous != null && scores.get(d.key).value > scores.get(d.key).previous);
      if (up.length) {
        const chips = el("div", null, { class: "yxrd-chips" });
        for (const d of up) chips.append(el("span", d.name + " " + scores.get(d.key).previous + " → " + scores.get(d.key).value));
        s.append(chips);
      }
    }
    s.append(el("p", "每项 1–5 分；只和" + (rd.student?.nickname || "自己") + "自己上一期比较。", { class: "yxrd-note" }));
  }
  // 本期完成曲目 / 作品单
  const rawReps = rd.completed_repertoire?.length ? rd.completed_repertoire : rd.repertoire || [];
  if (rawReps.length > 0) {
    const s = sec("作品积累", "本期完成曲目 / 作品单");
    const repBox = el("div", null, { class: "yxrd-reps" });
    for (const r of rawReps) {
      const name = typeof r === "string" ? r : r?.name || "";
      if (!name) continue;
      const row = el("div", null, { class: "yxrd-rep-row" });
      const meta = typeof r === "object" ? (r.status === "learning" ? "在练" : r.completed_date || "已完成 ✓") : "已完成 ✓";
      row.append(el("span", "♪", { class: "yxrd-rep-ico", "aria-hidden": "true" }), el("strong", name), el("small", meta, { class: "yxrd-rep-date" }));
      repBox.append(row);
    }
    s.append(repBox);
  }
  // 模拟考：表格（去 lazy 保证打印零白框）
  if (rd.mock_exams?.length) {
    const s = sec("模拟测验", "模拟考成绩");
    const subs = [...new Set(rd.mock_exams.flatMap((x) => (x?.items || []).map((i) => i.subject)))];
    const t = el("table", null, { class: "yxrd-table" });
    const hr = el("tr");
    for (const x of ["月份", ...subs, "总分"]) hr.append(el("th", x));
    t.append(hr);
    for (const mx of rd.mock_exams) {
      const mItems = mx?.items || [];
      const tr = el("tr");
      tr.append(el("td", Number(String(mx?.month || "").slice(5, 7)) + " 月"));
      for (const sub of subs) tr.append(el("td", String(mItems.find((i) => i.subject === sub)?.score ?? "—")));
      tr.append(el("td", String(mItems.reduce((a, i) => a + (Number(i.score) || 0), 0)), { class: "is-total" }));
      t.append(tr);
    }
    s.append(t);
    const mockUrls = rd.mock_exams.flatMap((x) => x.image_urls || (mediaUrl ? (x.image_ids || []).map(mediaUrl) : []));
    if (mockUrls.length) {
      const g = el("div", null, { class: "yxrd-imgs" });
      for (const u of mockUrls.slice(0, 6)) g.append(el("img", null, { src: u, alt: "模拟考试卷" }));
      s.append(g);
    }
  }
  const tx = rd.texts || {};
  const textSec = (k, latin, title) => {
    if (!tx[k]) return;
    const s = sec(latin, title);
    s.append(el("p", tx[k], { class: "yxrd-text" }));
  };
  const listSec = (s, k, title) => {
    const v = tx[k];
    if (!v?.length) return;
    const b = el("div", null, { class: "yxrd-box" });
    b.append(el("strong", title));
    const ul = el("ul");
    for (const x of Array.isArray(v) ? v : [v]) ul.append(el("li", x));
    b.append(ul);
    s.append(b);
  };
  textSec("progress", "阶段进步", "这学期的进步");
  if (tx.focus) {
    const s = sec("后续重点", "还需要加强");
    const parts = String(tx.focus).split(/\n+/).filter(Boolean);
    if (parts.length > 1) {
      const ul = el("ul", null, { class: "yxrd-list" });
      for (const x of parts) ul.append(el("li", x));
      s.append(ul);
    } else s.append(el("p", tx.focus, { class: "yxrd-text" }));
  }
  const artUrls = rd.artwork_image_urls?.length ? rd.artwork_image_urls : rd.artwork_image_ids?.length && mediaUrl ? rd.artwork_image_ids.map(mediaUrl) : [];
  if (artUrls.length) {
    const s = sec("课堂留影", "本阶段作品与课堂照片");
    const g = el("div", null, { class: "yxrd-imgs" });
    for (const u of artUrls) g.append(el("img", null, { src: u, alt: "作品" }));
    s.append(g);
  }
  if (tx.next_goals?.length || tx.home_practice?.length) {
    const s = sec("下期规划", "下阶段目标与在家练习");
    listSec(s, "next_goals", "下阶段目标");
    listSec(s, "home_practice", "在家怎么练");
  }
  if (tx.teacher_note) {
    const s = sec("教师寄语", "老师寄语");
    const q = el("blockquote", null, { class: "yxrd-quote" });
    q.append(el("p", tx.teacher_note));
    if (rd.teacher?.name) q.append(el("cite", "—— " + rd.teacher.name));
    s.append(q);
  }
  if (rd.renewal?.visible && rd.renewal.text) page.append(el("p", rd.renewal.text, { class: "yxr-renew" }));

  // 机构品牌封底卡：Logo/首字徽标 + 机构名称 + 电话/地址 + 咨询二维码
  const foot = el("footer", null, { class: "yxrd-foot" });
  const fInfo = el("div", null, { class: "yxrd-foot-info" });
  const fBrand = el("div", null, { class: "yxrd-foot-brand" });
  if (bLogo) fBrand.append(el("img", null, { src: bLogo, alt: bName }));
  else fBrand.append(el("i", [...bName.trim()][0] || "艺", { class: "yxrd-logo-mark", "aria-hidden": "true" }));
  fBrand.append(el("strong", bName || "阶段成长档案"));
  fInfo.append(fBrand);
  if (rd.brand?.contact_phone) fInfo.append(el("p", "咨询电话：" + rd.brand.contact_phone, { class: "yxrd-foot-meta" }));
  if (rd.brand?.address) fInfo.append(el("p", "校区地址：" + rd.brand.address, { class: "yxrd-foot-meta" }));
  const dateNote = rd.published_at ? "发布于 " + String(rd.published_at).slice(0, 10).replaceAll("-", ".") : [from, to].filter(Boolean).join(" – ").replaceAll("-", ".");
  if (dateNote) fInfo.append(el("small", dateNote, { class: "yxrd-foot-date" }));
  foot.append(fInfo);
  const qrUrl = rd.brand?.qr_url || (rd.brand?.qr_image_id && mediaUrl ? mediaUrl(rd.brand.qr_image_id) : "");
  if (qrUrl) {
    const qrFig = el("figure", null, { class: "yxrd-foot-qr" });
    qrFig.append(el("img", null, { src: qrUrl, alt: "机构咨询二维码" }), el("figcaption", "扫码咨询老师"));
    foot.append(qrFig);
  }
  page.append(foot);
  return page;
}

// 雷达图（设计稿 v3）：宽幅防裁切 viewBox + >6 字自动双行 + 部分维度上期折线对齐图例
function yxrRadar(dims, scores, cmp = true) {
  const NS = "http://www.w3.org/2000/svg",
    n = dims.length,
    R = 88,
    cx = 150,
    cy = 125;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "-44 -6 388 262");
  svg.setAttribute("class", "yxr-radar");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", dims.map((d) => d.name + " " + scores.get(d.key).value + " 分").join("，"));
  const pt = (i, r) => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)];
  const poly = (pts, cls) => {
    const p = document.createElementNS(NS, "polygon");
    p.setAttribute("points", pts.map((x) => x.join(",")).join(" "));
    p.setAttribute("class", cls);
    svg.append(p);
  };
  for (const k of [1, 0.8, 0.6, 0.4, 0.2]) poly(dims.map((_, i) => pt(i, R * k)), "is-grid");
  dims.forEach((_, i) => {
    const l = document.createElementNS(NS, "line");
    const [x, y] = pt(i, R);
    l.setAttribute("x1", String(cx));
    l.setAttribute("y1", String(cy));
    l.setAttribute("x2", String(x));
    l.setAttribute("y2", String(y));
    l.setAttribute("class", "is-axis");
    svg.append(l);
  });
  const hasAnyPrev = cmp && dims.some((d) => scores.get(d.key)?.previous != null);
  const hasAllPrev = hasAnyPrev && dims.every((d) => scores.get(d.key)?.previous != null);
  if (hasAllPrev) {
    poly(dims.map((d, i) => pt(i, (R * scores.get(d.key).previous) / 5)), "is-prev");
  } else if (hasAnyPrev) {
    const prevPts = [];
    dims.forEach((d, i) => {
      const pv = scores.get(d.key)?.previous;
      if (pv != null) prevPts.push(pt(i, (R * pv) / 5));
    });
    if (prevPts.length >= 2) {
      const pl = document.createElementNS(NS, "polyline");
      pl.setAttribute("points", prevPts.map((x) => x.join(",")).join(" "));
      pl.setAttribute("class", "is-prev");
      svg.append(pl);
    }
    for (const [px, py] of prevPts) {
      const pc = document.createElementNS(NS, "circle");
      pc.setAttribute("cx", String(px));
      pc.setAttribute("cy", String(py));
      pc.setAttribute("r", "2.5");
      pc.setAttribute("class", "is-prev-dot");
      svg.append(pc);
    }
  }
  const now = dims.map((d, i) => pt(i, (R * scores.get(d.key).value) / 5));
  poly(now, "is-val");
  for (const [x, y] of now) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", String(x));
    c.setAttribute("cy", String(y));
    c.setAttribute("r", "3");
    c.setAttribute("class", "is-dot");
    svg.append(c);
  }
  dims.forEach((d, i) => {
    const [x, y] = pt(i, R + 16);
    const t = document.createElementNS(NS, "text");
    const rawName = String(d.name || "");
    const multi = rawName.length > 6;
    t.setAttribute("x", String(x));
    t.setAttribute("y", String(y + (multi && y < cy ? -3 : 4)));
    t.setAttribute("text-anchor", Math.abs(x - cx) < 6 ? "middle" : x > cx ? "start" : "end");
    if (multi) {
      const mid = Math.ceil(rawName.length / 2);
      const ts1 = document.createElementNS(NS, "tspan");
      ts1.setAttribute("x", String(x));
      ts1.setAttribute("dy", "0");
      ts1.textContent = rawName.slice(0, mid);
      const ts2 = document.createElementNS(NS, "tspan");
      ts2.setAttribute("x", String(x));
      ts2.setAttribute("dy", "13");
      ts2.textContent = rawName.slice(mid);
      t.append(ts1, ts2);
    } else {
      t.textContent = rawName;
    }
    svg.append(t);
  });
  return svg;
}

// ---------- 纯 Canvas2D 高清微信竖版长图生成器（1080px 宽） ----------
function yxrLoadCanvasImg(src) {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 6000);
    if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => finish(img.naturalWidth > 0 ? img : null);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function yxrRoundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

function yxrDrawCoverImg(g, img, x, y, w, h, radius) {
  g.save();
  if (radius) {
    yxrRoundRect(g, x, y, w, h, radius);
    g.clip();
  }
  const ir = img.naturalWidth / Math.max(img.naturalHeight, 1);
  const tr = w / Math.max(h, 1);
  let sx = 0,
    sy = 0,
    sw = img.naturalWidth,
    sh = img.naturalHeight;
  if (ir > tr) {
    sw = img.naturalHeight * tr;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / tr;
    sy = (img.naturalHeight - sh) / 2;
  }
  g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  g.restore();
}

function yxrWrapLines(g, text, maxW) {
  const out = [];
  for (const para of String(text || "").split(/\n/)) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const ch of para) {
      const test = line + ch;
      if (line && g.measureText(test).width > maxW) {
        out.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out.length ? out : [""];
}

async function yxrExportLongPng(st, ctx) {
  const rd = yxrPreview(st, ctx);
  const b = ctx?.batch;
  const baseName = ((ctx?.name || "学员") + (b?.name ? "-" + b.name : "") + "-成长报告").replace(/[\\/:*?"<>|]+/g, "-");
  return yxrExportDocPng(rd, st.manifest, yxrMedia, baseName);
}

async function yxrExportDocPng(rd, manifest, mediaUrl, rawTitle) {
  notice("正在生成高清微信长图…");
  const W = 1080,
    PAD = 64,
    CW = W - PAD * 2;
  const tok = manifest?.tokens?.color || {};
  const primary =
    (tok.use_tenant_primary !== false && /^#[0-9a-f]{6}$/i.test(rd.brand?.primary_color || "") && rd.brand.primary_color) ||
    (/^#[0-9a-f]{6}$/i.test(tok.primary || "") ? tok.primary : "#16a394");
  const onPrimary = typeof yxdContrast === "function" && yxdContrast("#ffffff", primary) < 4.5 ? "#211a30" : "#ffffff";
  const accentText = typeof yxdContrast === "function" && yxdContrast(primary, "#ffffff") < 3 ? "#211a30" : primary;

  const headerSrc = rd.style?.header_image_url || (rd.style?.header_image_id && mediaUrl ? mediaUrl(rd.style.header_image_id) : "");
  const bLogoSrc = rd.brand?.logo || (rd.brand?.logo_image_id && mediaUrl ? mediaUrl(rd.brand.logo_image_id) : "");
  const qrSrc = rd.brand?.qr_url || (rd.brand?.qr_image_id && mediaUrl ? mediaUrl(rd.brand.qr_image_id) : "");
  const artUrls = (rd.artwork_image_urls?.length ? rd.artwork_image_urls : rd.artwork_image_ids?.length && mediaUrl ? rd.artwork_image_ids.map(mediaUrl) : []).slice(0, 8);
  const mockUrls = (rd.mock_exams || []).flatMap((x) => x.image_urls || (mediaUrl ? (x.image_ids || []).map(mediaUrl) : [])).slice(0, 6);

  const [headerImg, logoImg, qrImg, loadedArts, loadedMocks] = await Promise.all([
    yxrLoadCanvasImg(headerSrc),
    yxrLoadCanvasImg(bLogoSrc),
    yxrLoadCanvasImg(qrSrc),
    Promise.all(artUrls.map(yxrLoadCanvasImg)),
    Promise.all(mockUrls.map(yxrLoadCanvasImg)),
  ]);
  const artImgs = loadedArts.filter(Boolean);
  const mockImgs = loadedMocks.filter(Boolean);

  const sans = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  const serif = '"Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif';

  const paintAll = (cv, draw) => {
    const g = cv.getContext("2d");
    g.textBaseline = "top";
    if (draw) {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, W, cv.height);
    }
    const from = String(rd.period?.from || ""),
      to = String(rd.period?.to || "");
    const m = Number(from.slice(5, 7));
    const term = !m ? "阶段成长报告" : from.slice(0, 4) + " · " + (m >= 8 || m <= 1 ? "秋季学期" : m <= 6 ? "春季学期" : "暑期阶段");
    const bName = rd.brand?.name || "艺界星途";
    const fullTitle = (rd.student?.nickname || "") + "的" + (rd.title ? rd.title.replace(/(成长)?报告$/, "") : "") + "成长报告";
    const metaLine = [rd.teacher?.name, [from, to].filter(Boolean).join(" – ").replaceAll("-", ".")].filter(Boolean).join(" · ");
    const stats = Object.entries(rd.stats || {}).filter(([, v]) => v?.value != null);

    let y = 0;
    // 1. 头部横幅 / 头图
    g.font = "700 52px " + serif;
    const titleLines = yxrWrapLines(g, fullTitle, CW);
    const titleBlockH = titleLines.length * 68;
    const statsRows = stats.length ? Math.ceil(stats.length / 3) : 0;
    const statsCardH = statsRows ? statsRows * 136 + 36 : 0;

    if (headerImg) {
      const photoH = 580;
      if (draw) {
        yxrDrawCoverImg(g, headerImg, 0, 0, W, photoH, 0);
        const grad = g.createLinearGradient(0, photoH * 0.48, 0, photoH);
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(1, "#ffffff");
        g.fillStyle = grad;
        g.fillRect(0, photoH * 0.48, W, photoH * 0.52);
        // 顶部品牌胶囊
        g.font = "600 26px " + sans;
        const pillW = Math.min(CW, (logoImg ? 56 : 48) + g.measureText(bName).width + 44);
        g.fillStyle = "rgba(255,255,255,0.88)";
        yxrRoundRect(g, PAD, 44, pillW, 58, 14);
        g.fill();
        if (logoImg) {
          yxrDrawCoverImg(g, logoImg, PAD + 14, 53, 40, 40, 8);
        } else {
          g.fillStyle = primary;
          yxrRoundRect(g, PAD + 14, 53, 40, 40, 20);
          g.fill();
          g.fillStyle = onPrimary;
          g.font = "700 22px " + serif;
          g.fillText([...bName.trim()][0] || "艺", PAD + 23, 61);
        }
        g.fillStyle = "#211a30";
        g.font = "600 26px " + sans;
        g.fillText(bName, PAD + 66, 59);
      }
      y = photoH - 24;
      if (draw) {
        g.fillStyle = accentText;
        g.font = "italic 600 30px " + serif;
        g.fillText(term, PAD, y);
      }
      y += 46;
      if (draw) {
        g.fillStyle = "#211a30";
        g.font = "700 52px " + serif;
        for (const tl of titleLines) {
          g.fillText(tl, PAD, y);
          y += 68;
        }
      } else {
        y += titleBlockH;
      }
      if (metaLine) {
        if (draw) {
          g.fillStyle = "#6b6280";
          g.font = "400 28px " + sans;
          g.fillText(metaLine, PAD, y + 4);
        }
        y += 46;
      }
    } else {
      const bandBaseH = 152 + 46 + titleBlockH + (metaLine ? 48 : 0) + (statsCardH ? statsCardH + 36 : 24) + 44;
      if (draw) {
        g.fillStyle = primary;
        g.fillRect(0, 0, W, bandBaseH);
        // 品牌标识行
        if (logoImg) {
          g.fillStyle = "rgba(255,255,255,0.92)";
          yxrRoundRect(g, PAD, 52, 56, 56, 12);
          g.fill();
          yxrDrawCoverImg(g, logoImg, PAD + 6, 58, 44, 44, 8);
        } else {
          g.fillStyle = "rgba(255,255,255,0.18)";
          yxrRoundRect(g, PAD, 52, 56, 56, 28);
          g.fill();
          g.fillStyle = onPrimary;
          g.font = "700 28px " + serif;
          g.fillText([...bName.trim()][0] || "艺", PAD + 14, 65);
        }
        g.fillStyle = onPrimary;
        g.font = "600 28px " + sans;
        g.fillText(bName, PAD + 72, 65);
      }
      y = 148;
      if (draw) {
        g.save();
        g.globalAlpha = 0.86;
        g.fillStyle = onPrimary;
        g.font = "italic 600 30px " + serif;
        g.fillText(term, PAD, y);
        g.restore();
      }
      y += 46;
      if (draw) {
        g.fillStyle = onPrimary;
        g.font = "700 52px " + serif;
        for (const tl of titleLines) {
          g.fillText(tl, PAD, y);
          y += 68;
        }
      } else {
        y += titleBlockH;
      }
      if (metaLine) {
        if (draw) {
          g.save();
          g.globalAlpha = 0.8;
          g.fillStyle = onPrimary;
          g.font = "400 28px " + sans;
          g.fillText(metaLine, PAD, y + 4);
          g.restore();
        }
        y += 48;
      }
    }

    // 2. 本期概况数字卡
    if (stats.length) {
      y += 28;
      if (draw) {
        g.save();
        g.shadowColor = "rgba(27,21,40,0.09)";
        g.shadowBlur = 22;
        g.shadowOffsetY = 6;
        g.fillStyle = "#ffffff";
        yxrRoundRect(g, PAD, y, CW, statsCardH, 24);
        g.fill();
        g.restore();
        g.strokeStyle = "#efebf3";
        g.lineWidth = 2;
        yxrRoundRect(g, PAD, y, CW, statsCardH, 24);
        g.stroke();
        const cols = Math.min(3, stats.length);
        const colW = CW / cols;
        stats.forEach(([k, v], idx) => {
          const rIdx = Math.floor(idx / 3),
            cIdx = idx % 3;
          const cx0 = PAD + cIdx * colW + colW / 2;
          const cy0 = y + 24 + rIdx * 136;
          if (cIdx > 0) {
            g.beginPath();
            g.moveTo(PAD + cIdx * colW, cy0 + 14);
            g.lineTo(PAD + cIdx * colW, cy0 + 96);
            g.strokeStyle = "#efebf3";
            g.lineWidth = 2;
            g.stroke();
          }
          const [sName] = YXR_STATS[k] || [k.replace(/^manual_/, ""), ""];
          g.save();
          g.textAlign = "center";
          g.fillStyle = "#211a30";
          g.font = "700 54px " + serif;
          g.fillText(String(v.value), cx0, cy0 + 6);
          g.fillStyle = "#6b6280";
          g.font = "400 25px " + sans;
          g.fillText(sName, cx0, cy0 + 74);
          g.restore();
        });
      }
      y += statsCardH + (headerImg ? 16 : 44);
    } else if (!headerImg) {
      y += 56;
    }

    const drawSecHead = (eyebrow, title) => {
      y += 52;
      if (draw) {
        g.fillStyle = primary;
        g.fillRect(PAD, y + 15, 34, 4);
        g.fillStyle = accentText;
        g.font = "italic 600 27px " + serif;
        g.fillText(eyebrow, PAD + 48, y);
        g.fillStyle = "#211a30";
        g.font = "700 40px " + serif;
        g.fillText(title, PAD, y + 38);
      }
      y += 106;
    };

    // 3. 维度能力评估雷达图 / 圆点条
    const scoreMap = new Map((rd.scores || []).map((x) => [x.key, x]));
    const scored = (rd.dimensions_snapshot || []).filter((d) => scoreMap.get(d.key)?.value);
    if (scored.length) {
      drawSecHead("教学评分", "维度能力评估");
      const cmp = rd.options?.compare_previous !== false;
      if (scored.length >= 3) {
        const radarH = 540,
          rcx = W / 2,
          rcy = y + 258,
          rR = 186,
          dn = scored.length;
        const rpt = (i, rad) => [rcx + rad * Math.sin((2 * Math.PI * i) / dn), rcy - rad * Math.cos((2 * Math.PI * i) / dn)];
        if (draw) {
          for (const k of [1, 0.8, 0.6, 0.4, 0.2]) {
            g.beginPath();
            scored.forEach((_, i) => {
              const [px, py] = rpt(i, rR * k);
              i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
            });
            g.closePath();
            g.strokeStyle = "#e6e1ec";
            g.lineWidth = 2;
            g.stroke();
          }
          scored.forEach((_, i) => {
            const [px, py] = rpt(i, rR);
            g.beginPath();
            g.moveTo(rcx, rcy);
            g.lineTo(px, py);
            g.strokeStyle = "#ece8f0";
            g.lineWidth = 2;
            g.stroke();
          });
          const anyPrev = cmp && scored.some((d) => scoreMap.get(d.key)?.previous != null);
          const allPrev = anyPrev && scored.every((d) => scoreMap.get(d.key)?.previous != null);
          if (anyPrev) {
            g.save();
            g.setLineDash([10, 8]);
            g.strokeStyle = "#8a8296";
            g.lineWidth = 3;
            g.beginPath();
            const prevPts = [];
            scored.forEach((d, i) => {
              const pv = scoreMap.get(d.key)?.previous;
              if (pv != null) prevPts.push(rpt(i, (rR * pv) / 5));
            });
            prevPts.forEach(([px, py], idx) => (idx === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
            if (allPrev) g.closePath();
            if (prevPts.length >= 2) g.stroke();
            g.setLineDash([]);
            if (!allPrev) {
              for (const [px, py] of prevPts) {
                g.beginPath();
                g.arc(px, py, 6, 0, Math.PI * 2);
                g.fillStyle = "#ffffff";
                g.fill();
                g.stroke();
              }
            }
            g.restore();
          }
          const nowPts = scored.map((d, i) => rpt(i, (rR * scoreMap.get(d.key).value) / 5));
          g.save();
          g.beginPath();
          nowPts.forEach(([px, py], i) => (i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
          g.closePath();
          g.fillStyle = primary;
          g.globalAlpha = 0.18;
          g.fill();
          g.globalAlpha = 1;
          g.strokeStyle = primary;
          g.lineWidth = 4.5;
          g.stroke();
          for (const [px, py] of nowPts) {
            g.beginPath();
            g.arc(px, py, 7, 0, Math.PI * 2);
            g.fillStyle = primary;
            g.fill();
          }
          g.restore();
          // 维度文字（>6 字自动双行，绝不超出 1080 画布）
          scored.forEach((d, i) => {
            const [lx, ly] = rpt(i, rR + 34);
            const raw = String(d.name || "");
            const valTxt = " " + scoreMap.get(d.key).value + "分";
            g.save();
            g.font = "600 25px " + sans;
            g.fillStyle = "#3b3346";
            const mid = Math.abs(lx - rcx) < 14;
            g.textAlign = mid ? "center" : lx > rcx ? "left" : "right";
            if (raw.length > 6) {
              const sp = Math.ceil(raw.length / 2);
              const y0 = ly < rcy ? ly - 24 : ly - 10;
              g.fillText(raw.slice(0, sp), lx, y0);
              g.fillText(raw.slice(sp) + valTxt, lx, y0 + 30);
            } else {
              g.fillText(raw + valTxt, lx, ly - 12);
            }
            g.restore();
          });
        }
        y += radarH;
        if (cmp && scored.some((d) => scoreMap.get(d.key)?.previous != null)) {
          if (draw) {
            g.save();
            g.font = "400 24px " + sans;
            g.fillStyle = "#6b6280";
            g.strokeStyle = primary;
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(W / 2 - 140, y + 14);
            g.lineTo(W / 2 - 102, y + 14);
            g.stroke();
            g.fillText("本期", W / 2 - 92, y);
            g.setLineDash([8, 6]);
            g.strokeStyle = "#8a8296";
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(W / 2 + 12, y + 14);
            g.lineTo(W / 2 + 50, y + 14);
            g.stroke();
            g.setLineDash([]);
            g.fillText("上期", W / 2 + 60, y);
            g.restore();
          }
          y += 44;
        }
      } else {
        for (const d of scored) {
          const val = scoreMap.get(d.key).value;
          if (draw) {
            g.fillStyle = "#211a30";
            g.font = "500 30px " + sans;
            g.fillText(d.name, PAD, y + 8);
            g.save();
            g.textAlign = "right";
            g.fillStyle = primary;
            g.font = "400 32px " + sans;
            g.fillText("●".repeat(val) + "○".repeat(5 - val), W - PAD, y + 6);
            g.restore();
            g.strokeStyle = "#f1eef5";
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(PAD, y + 58);
            g.lineTo(W - PAD, y + 58);
            g.stroke();
          }
          y += 66;
        }
      }
      if (cmp) {
        const up = scored.filter((d) => scoreMap.get(d.key).previous != null && scoreMap.get(d.key).value > scoreMap.get(d.key).previous);
        if (up.length) {
          y += 10;
          g.font = "500 24px " + sans;
          let cxChip = PAD;
          for (const d of up) {
            const txt = d.name + " " + scoreMap.get(d.key).previous + " → " + scoreMap.get(d.key).value;
            const cw = g.measureText(txt).width + 40;
            if (cxChip + cw > W - PAD) {
              cxChip = PAD;
              y += 54;
            }
            if (draw) {
              g.save();
              g.fillStyle = primary;
              g.globalAlpha = 0.12;
              yxrRoundRect(g, cxChip, y, cw, 44, 22);
              g.fill();
              g.globalAlpha = 1;
              g.fillStyle = "#211a30";
              g.fillText(txt, cxChip + 20, y + 9);
              g.restore();
            }
            cxChip += cw + 14;
          }
          y += 56;
        }
      }
    }

    // 4. 本期完成曲目 / 作品单
    const rawReps = (rd.completed_repertoire?.length ? rd.completed_repertoire : rd.repertoire || []).filter((r) => (typeof r === "string" ? r.trim() : r?.name));
    if (rawReps.length) {
      drawSecHead("作品积累", "本期完成曲目 / 作品单");
      const boxH = rawReps.length * 68 + 32;
      if (draw) {
        g.fillStyle = "#f8f7fa";
        yxrRoundRect(g, PAD, y, CW, boxH, 20);
        g.fill();
      }
      let ry = y + 20;
      for (const r of rawReps) {
        const name = typeof r === "string" ? r : r.name;
        const meta = typeof r === "object" ? (r.status === "learning" ? "在练" : r.completed_date || "已完成 ✓") : "已完成 ✓";
        if (draw) {
          g.fillStyle = primary;
          g.font = "700 28px " + sans;
          g.fillText("♪", PAD + 26, ry + 10);
          g.fillStyle = "#211a30";
          g.font = "600 28px " + sans;
          g.fillText(name.slice(0, 26), PAD + 64, ry + 10);
          g.save();
          g.textAlign = "right";
          g.fillStyle = "#6b6280";
          g.font = "500 24px " + sans;
          g.fillText(meta, W - PAD - 26, ry + 13);
          g.restore();
        }
        ry += 68;
      }
      y += boxH;
    }

    // 5. 模拟考表格与试卷图
    if (rd.mock_exams?.length) {
      drawSecHead("模拟测验", "模拟考成绩");
      const subs = [...new Set(rd.mock_exams.flatMap((x) => (x?.items || []).map((i) => i.subject)))];
      const cols = ["月份", ...subs, "总分"];
      const colW = CW / Math.max(cols.length, 1);
      if (draw) {
        g.fillStyle = "#6b6280";
        g.font = "600 25px " + sans;
        cols.forEach((ch, ci) => g.fillText(String(ch).slice(0, 6), PAD + ci * colW + 8, y + 8));
        g.strokeStyle = "#e6e1ec";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(PAD, y + 52);
        g.lineTo(W - PAD, y + 52);
        g.stroke();
      }
      y += 60;
      for (const mx of rd.mock_exams) {
        const mItems = mx?.items || [];
        if (draw) {
          g.fillStyle = "#211a30";
          g.font = "400 26px " + sans;
          g.fillText(Number(String(mx?.month || "").slice(5, 7)) + " 月", PAD + 8, y + 10);
          subs.forEach((sub, si) => {
            const sc = mItems.find((i) => i.subject === sub)?.score ?? "—";
            g.fillText(String(sc), PAD + (si + 1) * colW + 8, y + 10);
          });
          const tot = mItems.reduce((a, i) => a + (Number(i.score) || 0), 0);
          g.font = "700 26px " + sans;
          g.fillText(String(tot), PAD + (cols.length - 1) * colW + 8, y + 10);
          g.strokeStyle = "#f1eef5";
          g.beginPath();
          g.moveTo(PAD, y + 56);
          g.lineTo(W - PAD, y + 56);
          g.stroke();
        }
        y += 62;
      }
      if (mockImgs.length) {
        y += 16;
        const cellW = (CW - 20) / 2,
          cellH = Math.round(cellW * 0.75);
        mockImgs.forEach((im, idx) => {
          const rIdx = Math.floor(idx / 2),
            cIdx = idx % 2;
          if (draw) yxrDrawCoverImg(g, im, PAD + cIdx * (cellW + 20), y + rIdx * (cellH + 20), cellW, cellH, 16);
        });
        y += Math.ceil(mockImgs.length / 2) * (cellH + 20) - 8;
      }
    }

    // 6. 五段文字与阶段作品集
    const tx = rd.texts || {};
    const drawParaBlock = (text) => {
      g.font = "400 30px " + sans;
      const lines = yxrWrapLines(g, text, CW);
      for (const ln of lines) {
        if (draw && ln) {
          g.fillStyle = "#211a30";
          g.fillText(ln, PAD, y);
        }
        y += ln ? 54 : 24;
      }
    };
    if (tx.progress) {
      drawSecHead("阶段进步", "这学期的进步");
      drawParaBlock(tx.progress);
    }
    if (tx.focus) {
      drawSecHead("后续重点", "还需要加强");
      drawParaBlock(tx.focus);
    }
    if (artImgs.length) {
      drawSecHead("课堂留影", "本阶段作品与课堂照片");
      const cellW = artImgs.length === 1 ? CW : (CW - 20) / 2;
      const cellH = Math.round(cellW * 0.75);
      artImgs.forEach((im, idx) => {
        const rIdx = artImgs.length === 1 ? idx : Math.floor(idx / 2);
        const cIdx = artImgs.length === 1 ? 0 : idx % 2;
        if (draw) yxrDrawCoverImg(g, im, PAD + cIdx * (cellW + 20), y + rIdx * (cellH + 20), cellW, cellH, 18);
      });
      const rows = artImgs.length === 1 ? artImgs.length : Math.ceil(artImgs.length / 2);
      y += rows * (cellH + 20) - 8;
    }
    const drawBulletCard = (boxTitle, arr) => {
      const items = (Array.isArray(arr) ? arr : [arr]).filter((x) => String(x || "").trim());
      if (!items.length) return;
      g.font = "400 28px " + sans;
      const wrappedItems = items.map((it) => yxrWrapLines(g, String(it).trim(), CW - 92));
      const totalLines = wrappedItems.reduce((s, lns) => s + lns.length, 0);
      const boxH = 82 + totalLines * 48 + (wrappedItems.length - 1) * 10 + 24;
      if (draw) {
        g.fillStyle = "#f6f5f3";
        yxrRoundRect(g, PAD, y, CW, boxH, 20);
        g.fill();
        g.fillStyle = accentText;
        g.font = "700 28px " + sans;
        g.fillText(boxTitle, PAD + 32, y + 26);
      }
      let by = y + 76;
      for (const lns of wrappedItems) {
        if (draw) {
          g.fillStyle = primary;
          g.beginPath();
          g.arc(PAD + 42, by + 18, 5.5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#211a30";
          g.font = "400 28px " + sans;
        }
        for (const ln of lns) {
          if (draw) g.fillText(ln, PAD + 62, by);
          by += 48;
        }
        by += 10;
      }
      y += boxH + 18;
    };
    if (tx.next_goals?.length || tx.home_practice?.length) {
      drawSecHead("下期规划", "下阶段目标与在家练习");
      drawBulletCard("下阶段目标", tx.next_goals || []);
      drawBulletCard("在家怎么练", tx.home_practice || []);
    }
    if (tx.teacher_note) {
      drawSecHead("教师寄语", "老师寄语");
      g.font = "600 30px " + sans;
      const qLines = yxrWrapLines(g, tx.teacher_note, CW - 80);
      const qH = 44 + qLines.length * 54 + (rd.teacher?.name ? 52 : 0) + 20;
      if (draw) {
        g.fillStyle = "#faf6f0";
        yxrRoundRect(g, PAD, y, CW, qH, 20);
        g.fill();
        g.fillStyle = "#211a30";
        g.font = "600 30px " + sans;
      }
      let qy = y + 32;
      for (const ln of qLines) {
        if (draw && ln) g.fillText(ln, PAD + 40, qy);
        qy += 54;
      }
      if (rd.teacher?.name && draw) {
        g.save();
        g.textAlign = "right";
        g.fillStyle = "#6b6280";
        g.font = "400 26px " + sans;
        g.fillText("—— " + rd.teacher.name, W - PAD - 40, qy + 8);
        g.restore();
      }
      y += qH;
    }
    if (rd.renewal?.visible && rd.renewal.text) {
      y += 38;
      g.font = "500 27px " + sans;
      const rLines = yxrWrapLines(g, rd.renewal.text, CW - 72);
      const rH = 44 + rLines.length * 46;
      if (draw) {
        g.fillStyle = "#fff9f0";
        yxrRoundRect(g, PAD, y, CW, rH, 18);
        g.fill();
        g.strokeStyle = "#f4d8b4";
        g.lineWidth = 2;
        yxrRoundRect(g, PAD, y, CW, rH, 18);
        g.stroke();
        g.fillStyle = "#7c4d12";
        g.font = "500 27px " + sans;
        rLines.forEach((ln, idx) => g.fillText(ln, PAD + 36, y + 22 + idx * 46));
      }
      y += rH;
    }

    // 7. 机构品牌封底卡 + 咨询二维码
    y += 56;
    const infoMaxW = qrImg ? CW - 270 : CW - 80;
    g.font = "400 24px " + sans;
    const phoneLines = rd.brand?.contact_phone ? yxrWrapLines(g, "咨询电话：" + rd.brand.contact_phone, infoMaxW) : [];
    const addrLines = rd.brand?.address ? yxrWrapLines(g, "校区地址：" + rd.brand.address, infoMaxW) : [];
    const dateNote = rd.published_at ? "发布于 " + String(rd.published_at).slice(0, 10).replaceAll("-", ".") : [from, to].filter(Boolean).join(" – ").replaceAll("-", ".");
    const leftH = 68 + (phoneLines.length + addrLines.length) * 38 + (dateNote ? 40 : 0);
    const footH = Math.max(leftH + 56, qrImg ? 268 : 140);
    if (draw) {
      g.fillStyle = "#f8f7fb";
      yxrRoundRect(g, PAD, y, CW, footH, 24);
      g.fill();
      g.strokeStyle = "#ece8f0";
      g.lineWidth = 2;
      yxrRoundRect(g, PAD, y, CW, footH, 24);
      g.stroke();
      let fy = y + 32;
      if (logoImg) {
        yxrDrawCoverImg(g, logoImg, PAD + 34, fy, 46, 46, 10);
      } else {
        g.fillStyle = primary;
        yxrRoundRect(g, PAD + 34, fy, 46, 46, 23);
        g.fill();
        g.fillStyle = onPrimary;
        g.font = "700 24px " + serif;
        g.fillText([...bName.trim()][0] || "艺", PAD + 45, fy + 10);
      }
      g.fillStyle = "#211a30";
      g.font = "700 30px " + serif;
      g.fillText(bName, PAD + 94, fy + 8);
      fy += 64;
      g.fillStyle = "#5d5470";
      g.font = "400 24px " + sans;
      for (const pl of phoneLines) {
        g.fillText(pl, PAD + 34, fy);
        fy += 38;
      }
      for (const al of addrLines) {
        g.fillText(al, PAD + 34, fy);
        fy += 38;
      }
      if (dateNote) {
        g.fillStyle = "#8a8296";
        g.font = "400 22px " + sans;
        g.fillText(dateNote, PAD + 34, fy + 6);
      }
      if (qrImg) {
        const qBox = 180;
        const qx = W - PAD - qBox - 32;
        const qy = y + Math.round((footH - qBox - 34) / 2);
        g.fillStyle = "#ffffff";
        yxrRoundRect(g, qx, qy, qBox, qBox, 16);
        g.fill();
        g.drawImage(qrImg, qx + 12, qy + 12, qBox - 24, qBox - 24);
        g.save();
        g.textAlign = "center";
        g.fillStyle = "#6b6280";
        g.font = "500 21px " + sans;
        g.fillText("长按或扫码咨询", qx + qBox / 2, qy + qBox + 10);
        g.restore();
      }
    }
    y += footH + 64;
    return y;
  };

  const probe = document.createElement("canvas");
  probe.width = W;
  probe.height = 100;
  const totalH = Math.max(900, Math.ceil(paintAll(probe, false)));

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = totalH;
  paintAll(cv, true);

  const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
  if (!blob) return notice("生成长图失败，请改用打印 / PDF");
  const fname = (String(rawTitle || "成长报告").replace(/\.png$/i, "") || "成长报告") + ".png";
  const objUrl = URL.createObjectURL(blob);
  const ua = navigator.userAgent || "";
  const isWeChat = /MicroMessenger/i.test(ua);
  const isMobile = isWeChat || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const dlFile = () => {
    const a = el("a", null, { href: objUrl, download: fname, class: "yxc-offscreen" });
    document.body.append(a);
    a.click();
    a.remove();
  };
  if (isMobile) {
    let shareFile = null;
    try {
      if (typeof File === "function") {
        const f = new File([blob], fname, { type: "image/png" });
        if (navigator.canShare?.({ files: [f] })) shareFile = f;
      }
    } catch {}
    const d = UI.drawer({
      title: isWeChat ? "长按保存微信长图" : "导出微信长图",
      onClose: () => setTimeout(() => URL.revokeObjectURL(objUrl), 1500),
    });
    d.body.append(
      el(
        "p",
        isWeChat ? "微信内请直接长按下方长图 → 保存到手机或发送给家长。" : "可调用系统分享直发微信，或长按下方长图保存。",
        { class: "v-muted" },
      ),
    );
    const acts = el("div", null, { class: "yxv-row" });
    if (shareFile) {
      acts.append(
        button(
          "系统分享 / 发送到微信",
          async () => {
            try {
              await navigator.share({ files: [shareFile], title: fname });
            } catch (e) {
              if (e?.name !== "AbortError") dlFile();
            }
          },
          "primary",
        ),
      );
    }
    acts.append(button("下载 PNG 原图", dlFile, shareFile ? "" : "primary"));
    const pvImg = el("img", null, { src: objUrl, alt: fname, class: "yxr-longpng-preview" });
    d.body.append(acts, pvImg);
    return;
  }
  dlFile();
  setTimeout(() => URL.revokeObjectURL(objUrl), 10000);
  notice("已导出高清微信长图：" + fname, "success");
}

// ---------- 学员档案详情：成长报告分页 ----------
async function yxStudentReportsTab(body, studentId, row, again) {
  const V = globalThis.ChannelV2;
  body.replaceChildren(UI.tableSkeleton());
  const [batchesRes, classesRes, names] = await Promise.all([
    api("report-batches?limit=200").catch(() => ({ items: [] })),
    api("settings/report-classes?limit=100").catch(() => ({ items: [] })),
    yxrNames(),
  ]);
  const refresh = () => yxStudentReportsTab(body, studentId, row, again);
  const activeClasses = (classesRes.items || []).filter((x) => x.active !== false);
  const classNames = new Map((classesRes.items || []).map((x) => [x.id, x.name]));
  const mine = [];
  for (const b of batchesRes.items || []) {
    const r = (b.reports || []).find((x) => x.student_id === studentId);
    if (r) mine.push({ batch: b, report: r });
  }
  mine.sort((a, b) => String(b.batch.to || "").localeCompare(String(a.batch.to || "")));

  body.replaceChildren();
  const topPanel = V.panel("成长报告设置与记录");

  // 默认报告班型绑定（对有 students.update 权限的角色开放）
  const topBar = el("div", null, { class: "yxv-row yxr-stu-tabbar" });
  if (enabled("students", "update") && row) {
    const bindWrap = el("label", null, { class: "yxv-row yxr-stu-bind" });
    bindWrap.append(el("span", "默认报告班型：", { class: "v-muted" }));
    const sel = el("select", null, { "aria-label": "默认报告班型" });
    sel.append(el("option", "未绑定（建批次时按默认模板）", { value: "" }));
    for (const cls of activeClasses) {
      sel.append(el("option", cls.name + (YXS_SUBJECT?.[cls.subject] ? " · " + YXS_SUBJECT[cls.subject] : ""), { value: cls.id }));
    }
    if (row.report_class_id && !activeClasses.some((c) => c.id === row.report_class_id)) {
      sel.append(el("option", classNames.get(row.report_class_id) || row.report_class_id, { value: row.report_class_id }));
    }
    sel.value = row.report_class_id || "";
    sel.addEventListener("change", async () => {
      sel.disabled = true;
      try {
        const res = await api("data/students/" + encodeURIComponent(studentId), "PATCH", {
          report_class_id: sel.value || null,
          version: row.version,
        });
        const updated = res?.record || res;
        row.report_class_id = sel.value || null;
        if (updated?.version != null) row.version = updated.version;
        else if (row.version != null) row.version += 1;
        yxrCache.names = null;
        notice("已保存默认报告班型", "success");
      } catch (e) {
        sel.value = row.report_class_id || "";
        notice(e.message || "更新报告班型失败");
      } finally {
        sel.disabled = false;
      }
    });
    bindWrap.append(sel);
    topBar.append(bindWrap);
  } else if (row?.report_class_id && classNames.get(row.report_class_id)) {
    topBar.append(el("span", "默认报告班型：" + classNames.get(row.report_class_id), { class: "yx-badge is-slate" }));
  }
  topBar.append(el("span", null, { class: "v-spacer" }));
  if (yxrCanWrite()) {
    topBar.append(button("＋ 新建报告批次", () => yxrBatchForm(refresh, { studentIds: [studentId] }), "primary"));
  }
  if (topBar.childElementCount) topPanel.append(topBar);

  if (!mine.length) {
    topPanel.append(
      UI.empty({
        text: "这位学员还没有阶段成长报告。",
        action: yxrCanWrite() ? { label: "＋ 新建报告批次", onSelect: () => yxrBatchForm(refresh, { studentIds: [studentId] }) } : undefined,
      }),
    );
    body.append(topPanel);
    return;
  }

  for (const { batch, report } of mine) {
    const sugs = yxrLoadSugs(batch.id);
    yxrHydrateBatchSugs(batch, sugs);
    const s = YXR_PROGRESS[report.progress] || [report.progress, "muted"];
    const line = el("button", null, { type: "button", class: "yxp-item" }),
      who = el("span", null, { class: "yxp-item-main" });
    const m = Number(String(batch.from || "").slice(5, 7));
    const term = !m ? "阶段报告" : String(batch.from).slice(0, 4) + " " + (m >= 8 || m <= 1 ? "秋季" : m <= 6 ? "春季" : "暑期");
    const subParts = [term, [batch.from, batch.to].filter(Boolean).join(" – ")];
    if (yxrHasPendingSug(report, sugs)) subParts.push("有 AI 草稿待采用");
    who.append(el("strong", batch.name || "成长报告"), el("small", subParts.filter(Boolean).join(" · "), { class: "v-muted" }));
    line.append(who, V.chip(s[0], s[1]));
    line.addEventListener("click", () =>
      yxReportEditor(
        report.id,
        {
          batch,
          names,
          sugs,
          onClose: refresh,
          name: row?.name || names.get(studentId) || "学员",
          sug: sugs[report.id] || report.pending_suggestion,
        },
        refresh,
      ),
    );
    topPanel.append(line);
  }
  body.append(topPanel);
}

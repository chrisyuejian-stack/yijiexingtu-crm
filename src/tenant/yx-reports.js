// 艺界星途 · 成长报告：批次、编辑器、排版（Claude，接口 v0.3.7 §4.5.3、§4.5.4）
// 分数只由人打；AI 只写四段文字建议，人点“采用”再保存。

const YXR_PROGRESS = { not_started: ["未开始", "muted"], draft: ["草稿", "info"], ready: ["完成待发", "warn"], published: ["已发布", "ok"] };
const YXR_STATS = { lessons: ["上课", "次"], attendance: ["出勤", "次"], repertoire_done: ["完成曲目 / 作品", "首"], camp_days: ["集训", "天"], mock_count: ["模拟考", "次"], days_to_exam: ["距统考", "天"] };
const YXR_FIXED = new Set(["mock_count", "days_to_exam"]);
const YXR_TEXTS = [["progress", "这学期的进步", false], ["focus", "还需要加强", false], ["next_goals", "下阶段目标（每行一条）", true], ["home_practice", "在家练习（每行一条）", true], ["teacher_note", "老师寄语", false]];
const YXR_AI_FIELDS = ["progress", "focus", "home_practice", "teacher_note"];
const yxrCache = { names: null };

async function yxrNames() {
  // 老师读不了全部学员，用“我的学生”接口取名字。
  if (!yxrCache.names)
    yxrCache.names = (yxIsTeacher() ? api("c3/teacher-students") : api("data/students?limit=1000"))
      .then((r) => new Map((r.items || r.records || r.students || []).map((x) => [x.student_id || x.id, x.name])))
      .catch(() => new Map());
  return yxrCache.names;
}
function yxrCanWrite() {
  return enabled("growth_reports", "write") || yxIsTeacher() || !!me.user?.roles?.some((r) => ["supervisor", "academic", "consultant", "teacher"].includes(r));
}
function yxrCanScore() {
  return yxrCanWrite() || !!me.user?.roles?.some((r) => ["supervisor", "academic", "consultant", "teacher"].includes(r));
}
function yxrCanPublish() {
  return enabled("growth_reports", "publish") || !!me.user?.roles?.some((r) => ["supervisor", "academic", "consultant"].includes(r)) || (yxIsTeacher() && me.policy?.settings?.teacher_can_publish_reports === true);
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

async function yxrBatchForm(again) {
  const { panel, close } = drawer("新建报告批次"),
    form = el("form");
  const [classes, teachers, students] = await Promise.all([
    api("settings/report-classes?limit=100").catch(() => ({ items: [] })),
    yxIsTeacher() ? { items: [] } : api("data/teachers?limit=200").catch(() => ({ items: [] })),
    yxIsTeacher() ? api("c3/teacher-students").catch(() => ({ items: [] })) : api("data/students?limit=1000").catch(() => ({ items: [] })),
  ]);
  let activeClasses = (classes.items || []).filter((x) => x.active !== false);
  const classNames = new Map(activeClasses.map((x) => [x.id, x.name]));
  const canInitClass = enabled("settings", "write") || !!me.user?.roles?.includes("supervisor");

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
          syncInitBar();
          draw();
          notice("已初始化「综合艺术素养报告」五维模板", "success");
        }, "primary"),
      );
    }
  };
  syncInitBar();
  form.append(initBar);

  if (!yxIsTeacher()) yxsSelect(form, "负责老师", "teacher_id", [["", "暂不分配"], ...(teachers.items || teachers.records || []).map((x) => [x.id, x.name])], "");

  const pick = el("fieldset", null, { class: "yxs-group" });
  pick.append(el("legend", "选择学员"));
  const toolbar = el("div", null, { class: "yxr-stu-toolbar" });
  const q = el("input", null, { type: "search", placeholder: "搜学员姓名", "aria-label": "搜索学员", class: "yxv-search" });
  const bindFilter = el("select", null, { "aria-label": "班型绑定筛选" });
  for (const [val, txt] of [["all", "全部学员"], ["bound", "已绑班型"], ["unbound", "未绑班型"]]) {
    bindFilter.append(el("option", txt, { value: val }));
  }
  const countPill = el("span", "已选 0 位学员", { class: "yx-badge is-purple" });
  const chosen = new Set();
  const all = (students.items || students.records || students.students || []).map((s) => ({ ...s, id: s.student_id || s.id }));
  const updateCount = () => {
    countPill.textContent = "已选 " + chosen.size + " 位学员";
  };
  const visibleStudents = () => {
    const kw = q.value.trim().toLowerCase();
    const mode = bindFilter.value;
    return all
      .filter((x) => {
        if (kw && !String(x.name || "").toLowerCase().includes(kw)) return false;
        const hasCls = !!(x.report_class_id && classNames.has(x.report_class_id));
        if (mode === "bound") return hasCls;
        if (mode === "unbound") return !hasCls;
        return true;
      })
      .slice(0, 300);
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
    for (const s of visibleStudents()) chosen.add(s.id);
    draw();
  });
  const clearBtn = button("清空已选", () => {
    chosen.clear();
    draw();
  });
  q.addEventListener("input", draw);
  bindFilter.addEventListener("change", draw);
  toolbar.append(q, bindFilter, selAllBtn, clearBtn, countPill);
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
  const st = (yxrBatchState[batchId] ||= { sugs: {}, result: null, progress: "", q: "" });
  const again = () => yxReportBatch(c, batchId);
  c.classList.add("yx-page");
  const inPage = !!c.closest?.(".v-content") && typeof vHead !== "undefined" && !!vHead?.bar;
  const fresh = b.reports.filter((r) => r.progress === "not_started");
  const ready = b.reports.filter((r) => r.progress === "ready");
  const aiBtn =
    fresh.length && yxrCanWrite()
      ? yxAiButton("AI 批量起草（未开始的 " + fresh.length + " 位）", async () => {
          const res = await yxAi("report/batch-draft", { batch_id: batchId, student_ids: fresh.slice(0, 100).map((r) => r.student_id) });
          for (const sg of res.suggestions) st.sugs[sg.target.report_id] = sg;
          st.result = res;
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
    c.replaceChildren();
  } else {
    const backRow = el("div");
    backRow.append(button("‹ 全部批次", () => yxReportsPage(c)));
    c.replaceChildren(backRow, el("h1", b.name), el("p", b.from + " – " + b.to + " · " + b.reports.length + " 位学员", { class: "v-muted" }));
    const acts = el("div", null, { class: "yxai-acts" });
    if (aiBtn) acts.append(aiBtn);
    if (pubBtn) acts.append(pubBtn);
    acts.append(yxAiUsageChip());
    c.append(acts);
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
      who.append(el("strong", names.get(r.student_id) || "学员"), el("small", st.sugs[r.id] ? "有 AI 草稿待采用" : "", { class: "v-muted" }));
      line.append(who, V.chip(s[0], s[1]));
      line.addEventListener("click", () => yxReportEditor(r.id, { batch: b, names, sugs: st.sugs, onClose: again, name: names.get(r.student_id) || "学员", sug: st.sugs[r.id] }, again));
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

async function yxReportEditor(id, ctx, onClose) {
  yxDisposeEditors();
  const shell = el("div", null, { class: "yxp-editor yxv-editor yxr-editor ui-root", role: "dialog", "aria-modal": "true", "aria-label": "成长报告" });
  document.body.append(shell);
  shell.append(UI.tableSkeleton());
  const st = { doc: null, dirty: false, stats: {}, undo: [], manifest: null, gallery: [], styles: [], teachers: [], styleChanged: false, teacherChanged: false, teacherName: "" };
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
    st.doc = await api("reports/" + encodeURIComponent(id));
    const s = st.doc.style || {};
    const [mf, gal, styles, teachers] = await Promise.all([
      s.pack_id && s.pack_version ? api("styles/" + encodeURIComponent(s.pack_id) + "/versions/" + encodeURIComponent(s.pack_version)).catch(() => null) : null,
      api("gallery?limit=200").then((r) => r.items || []).catch(() => []),
      api("styles?doc_type=report").then((r) => r.items || []).catch(() => []),
      yxIsTeacher() ? [] : api("data/teachers?limit=200").then((r) => r.items || r.records || []).catch(() => []),
    ]);
    st.manifest = mf?.manifest || null;
    st.gallery = gal;
    st.styles = styles;
    st.teachers = teachers;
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
  return {
    ...st.doc,
    teacher: teacherObj,
    student: { nickname: ctx.name },
    brand: { name: brand.display_name, logo: brand.logo_url || null, primary_color: getComputedStyle(document.documentElement).getPropertyValue("--theme").trim() || null },
    title: ctx.batch?.name,
  };
}
function yxrRender(shell, st, ctx, close, rerender) {
  const V = globalThis.ChannelV2,
    doc = st.doc;
  const ro = !yxrCanWrite();
  const mark = () => {
    st.dirty = true;
    save.disabled = false;
    saved.textContent = "有未保存的修改";
    saved.classList.add("is-dirty");
    pv.replaceChildren(yxReportDocument(yxrPreview(st, ctx), st.manifest, yxrMedia));
  };
  // 第一次打开：批量起草的结果放进各段文字下方的建议框
  if (ctx.sug && !st.sugInit) {
    st.sugInit = true;
    yxrTakeSug(st, ctx.sug);
  }
  shell.classList.add("yxv-editor", "yxr-v3");
  shell.replaceChildren(yxvRail(close));
  const main = el("div", null, { class: "yxv-main" });
  shell.append(main);
  const b = ctx.batch;
  const list = b?.reports || [];
  // 顶栏：面包屑 · 批次名 · 日期；右侧 今日 AI / 生成长图 / 发布已完成的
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
    button("生成长图", () => {
      if (typeof yxPrintAs === "function" && typeof yxExportName === "function") {
        yxPrintAs(yxExportName("成长报告", (ctx.name || "学员") + (b?.name ? "-" + b.name : "")));
      } else {
        print();
      }
    }),
  );
  const ready = list.filter((r) => r.progress === "ready" && r.id !== doc.id);
  if (b && yxrCanPublish()) {
    const readyAll = list.filter((r) => r.progress === "ready");
    const pub = button("发布已完成的 " + readyAll.length + " 份", async () => {
      if (st.dirty) await yxrSave(st);
      if (!(await UI.confirm({ title: "发布 " + readyAll.length + " 份报告？", consequence: "发布后家长端立即可以看到。" }))) return;
      const r = await api("report-batches/" + encodeURIComponent(b.id) + "/publish", "POST", { report_ids: readyAll.map((x) => x.id) });
      notice("已发布 " + (r.published || []).length + " 份" + (r.skipped?.length ? "，" + r.skipped.length + " 份没发布" : ""), "success");
      await yxrReloadBatch(st, ctx, rerender);
    }, "primary");
    pub.disabled = !readyAll.length;
    bar.append(pub);
  }
  void ready;
  main.append(bar);
  const body = el("div", null, { class: "yxv-body yxr-grid" + (list.length > 1 ? "" : " is-single") });
  main.append(body);
  // 左：全班学员
  if (list.length > 1) body.append(yxrClassList(st, ctx, rerender));
  // 中：表单
  const mid = el("div", null, { class: "yxr-mid", role: "main", "aria-label": "填写报告" });
  body.append(mid);
  const head = el("div", null, { class: "yxe-head" });
  const nm = el("div");
  nm.append(el("h1", ctx.name || "学员"), el("span", [YXS_SUBJECT?.[doc.subject] || "", doc.feedback_count != null ? "本期已确认的课后反馈 " + doc.feedback_count + " 条" : ""].filter(Boolean).join(" · "), { class: "v-muted" }));
  head.append(nm, el("span", null, { class: "v-spacer" }));
  const at = list.findIndex((r) => r.id === doc.id);
  const go = async (i) => {
    const r = list[i];
    if (!r) return;
    if (st.dirty && !(await UI.confirm({ title: "有未保存的修改，确定切换？", consequence: "切换后这些修改会丢失。", danger: true }))) return;
    st.dirty = false;
    shell.remove();
    await yxReportEditor(r.id, { ...ctx, name: ctx.names?.get(r.student_id) || "学员", sug: ctx.sugs?.[r.id] }, ctx.onClose);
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
  const save = button("保存", () => yxrSave(st).then(rerender).catch((e) => notice(e.message)));
  save.disabled = !st.dirty;
  const saved = el("span", st.dirty ? "有未保存的修改" : doc.updated_at ? "已保存 " + String(doc.updated_at).slice(11, 16) : "", { class: "yxv-saved" + (st.dirty ? " is-dirty" : "") });
  const act = async (path, body2, okText) => {
    if (st.dirty) await yxrSave(st);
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
  if (yxrCanPublish() && (doc.status === "ready" || doc.status === "draft"))
    ops.append(
      button("发布给家长", async () => {
        if (!(await UI.confirm({ title: "发布这份报告？", consequence: "发布后家长端立即可以看到。" }))) return;
        if (st.dirty) await yxrSave(st);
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
  if (doc.status === "published" && (enabled("growth_reports", "unpublish") || yxrCanPublish()))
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
  st.refreshCrm = () => act("refresh-crm", {}, "已重新读取课表与销课数字（你手改过的保留）");
  yxrForm(mid, st, ro, mark, rerender);
  // 右：家长看到的报告
  const right = el("div", null, { class: "yxr-right", role: "complementary", "aria-label": "家长看到的报告" });
  right.append(el("p", "家长看到的报告 · 实时预览", { class: "yxr-right-h" }));
  const pv = el("div", null, { class: "yxr-phone" });
  pv.append(yxReportDocument(yxrPreview(st, ctx), st.manifest, yxrMedia));
  right.append(pv);
  body.append(right);
}
// 全班列表（设计稿 v3 左栏）
function yxrClassList(st, ctx, rerender) {
  const b = ctx.batch,
    list = b.reports;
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
    const it = el("button", null, { type: "button", class: "yxr-class-item" + (on ? " is-on" : "") + (r.progress === "not_started" ? " is-fresh" : ""), "aria-current": on ? "true" : "false" });
    it.append(el("span", ctx.names?.get(r.student_id) || "学员"), r.progress === "not_started" ? el("small", ctx.sugs?.[r.id] ? "AI 草稿待看" : "未开始", { class: "v-muted" }) : el("span", r.progress === "published" ? "已发" : s[0], { class: "yx-dot is-" + (r.progress === "published" ? "ok" : r.progress === "ready" ? "warn" : "muted") }));
    it.addEventListener("click", () => !on && ctx.go?.(list.indexOf(r)));
    ul.append(it);
  }
  box.append(ul);
  const fresh = list.filter((r) => r.progress === "not_started" && !ctx.sugs?.[r.id]);
  if (fresh.length && yxrCanWrite() && (enabled("ai", "use") || yxIsTeacher())) {
    const foot = el("div", null, { class: "yxr-class-foot" });
    foot.append(
      yxAiButton("为未开始的 " + fresh.length + " 人起草", async () => {
        const res = await yxAi("report/batch-draft", { batch_id: b.id, student_ids: fresh.slice(0, 100).map((r) => r.student_id) });
        for (const sg of res.suggestions) ctx.sugs[sg.target.report_id] = sg;
        const skipped = res.skipped?.length ? "，" + res.skipped.length + " 位没处理" : "";
        notice("AI 已起草 " + (res.processed?.length || 0) + " 位" + skipped + "。打开每份报告查看，填入后才写进报告。", "success");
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
    if (nb) ctx.batch = nb;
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
function yxrForm(left, st, ro, mark, rerender) {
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
      st.manifest = (await api("styles/" + encodeURIComponent(pid) + "/versions/" + encodeURIComponent(pver)).catch(() => null))?.manifest || st.manifest;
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
  // AI 起草：一行操作条，建议出现在每段文字下面
  const canAi = !ro && (enabled("ai", "use") || yxIsTeacher());
  const run = async (fields, instruction, fresh) => {
    if (st.dirty) await yxrSave(st);
    const res = await yxAi("report/draft", { report_id: doc.id, fields, ...(instruction ? { instruction } : {}) }, fresh);
    const w2 = yxAiWarnings(res.warnings);
    st.aiWarn = w2 ? res.warnings : null;
    if (!res.suggestions.length) notice("这次没有可用的建议。先确认本期有已确认的课后反馈。");
    for (const sg of res.suggestions) yxrTakeSug(st, sg);
    rerender();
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
        await run(YXR_AI_FIELDS, v, true);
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
      yxAiButton("起草四段文字", () => run(YXR_AI_FIELDS), "primary"),
      ask,
      tweakBtn,
    );
    left.append(bar, el("p", "AI 只读这位学员本期已确认的课后反馈和维度打分，每段附反馈原话；不自动打分、不和其他学员比较。", { class: "v-muted yxr-ainote" }));
    if (st.aiWarn) left.append(yxAiWarnings(st.aiWarn));
  }
  st.aiFilled ||= new Set();
  for (const [k, t, isList] of YXR_TEXTS) {
    const name = t.replace(/（.*）/, "");
    const sug = st.sugText?.[k];
    const filled = st.aiFilled.has(k);
    const extra = [];
    if (filled) {
      const u = st.undo.findLast?.((x) => x.key === k);
      if (u)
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
    if (sug && canAi) {
      const box = el("div", null, { class: "yxr-sug" });
      box.append(el("p", Array.isArray(sug.value) ? sug.value.map((x) => "• " + x).join("\n") : sug.value, { class: "yxc-pre" }));
      const quotes = (sug.sg.basis || []).filter((x) => x.quote || x.text).slice(0, 2);
      if (quotes.length) box.append(el("p", "依据：" + quotes.map((x) => (x.label ? x.label + "「" : "「") + (x.quote || x.text) + "」").join(" · "), { class: "yxr-basis" }));
      const acts = el("div", null, { class: "yxv-row" });
      const fill = button("填入", () => {
        st.undo.push({ key: k, text: yxClone(doc.texts[k] ?? (isList ? [] : "")), applied: [...(doc.applied_suggestion_ids || [])] });
        doc.texts[k] = sug.value;
        doc.applied_suggestion_ids = [...new Set([...(doc.applied_suggestion_ids || []), sug.sg.id])];
        st.aiFilled.add(k);
        delete st.sugText[k];
        mark();
        rerender();
      }, "primary");
      fill.classList.add("yxai-btn");
      acts.append(fill);
      if (YXR_AI_FIELDS.includes(k)) acts.append(yxAiButton("换个说法", () => run([k], null, true)));
      acts.append(button("不要", () => (delete st.sugText[k], rerender())));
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
  // 续报建议：对所有可写角色开放，勾选后展示在报告末尾
  const s6 = card("续报建议", "勾选后附在报告末尾，支持顾问、教务与老师协同完善");
  const ck = yxsCheck(s6, "在报告末尾附上续报建议", "yxr_renew", doc.renewal?.visible);
  ck.disabled = ro;
  ck.addEventListener("change", () => ((doc.renewal = { ...(doc.renewal || {}), visible: ck.checked }), mark()));
  s6.append(yxcArea(doc.renewal?.text || "", "续报建议", (x) => ((doc.renewal = { ...(doc.renewal || {}), text: x }), mark()), ro, 2));
}
async function yxrSave(st) {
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
    // feedback_count 只在 GET 里返回（只读），保存后沿用原值。
    if (st.doc.feedback_count == null && d.feedback_count != null) st.doc.feedback_count = d.feedback_count;
    st.dirty = false;
    st.stats = {};
    st.undo = [];
    st.styleChanged = false;
    st.teacherChanged = false;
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
// ---------- 报告排版（编辑器预览、家长端共用） ----------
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
  const logo = el("span", null, { class: "yxrd-logo" });
  if (rd.brand?.logo) logo.append(el("img", null, { src: rd.brand.logo, alt: rd.brand?.name || "" }));
  else logo.textContent = rd.brand?.name || "";
  head.append(logo);
  const box = el("div", null, { class: "yxrd-title" });
  box.append(el("p", term, { class: "yxrd-latin" }), el("h2", (rd.student?.nickname || "") + "的" + (rd.title ? rd.title.replace(/(成长)?报告$/, "") : "") + "成长报告"), el("p", [rd.teacher?.name, from.replaceAll("-", ".") + " – " + to.replaceAll("-", ".")].filter(Boolean).join(" · "), { class: "yxrd-meta" }));
  head.append(box);
  const stats = Object.entries(rd.stats || {}).filter(([, v]) => v.value != null);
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
  // 维度评分：雷达图（含上期虚线）+ 进步标签
  const scores = new Map((rd.scores || []).map((x) => [x.key, x]));
  const scored = (rd.dimensions_snapshot || []).filter((d) => scores.get(d.key)?.value);
  if (scored.length) {
    const s = sec("教学评分", "维度能力评估");
    const cmp = rd.options?.compare_previous !== false;
    if (scored.length >= 3) {
      s.append(yxrRadar(scored, scores, cmp));
      if (cmp && scored.some((d) => scores.get(d.key).previous != null)) {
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
  // 模拟考：表格
  if (rd.mock_exams?.length) {
    const s = sec("模拟测验", "模拟考成绩");
    const subs = [...new Set(rd.mock_exams.flatMap((x) => x.items.map((i) => i.subject)))];
    const t = el("table", null, { class: "yxrd-table" });
    const hr = el("tr");
    for (const x of ["月份", ...subs, "总分"]) hr.append(el("th", x));
    t.append(hr);
    for (const mx of rd.mock_exams) {
      const tr = el("tr");
      tr.append(el("td", Number(String(mx.month).slice(5, 7)) + " 月"));
      for (const sub of subs) tr.append(el("td", String(mx.items.find((i) => i.subject === sub)?.score ?? "—")));
      tr.append(el("td", String(mx.items.reduce((a, i) => a + (Number(i.score) || 0), 0)), { class: "is-total" }));
      t.append(tr);
    }
    s.append(t);
    const mockUrls = rd.mock_exams.flatMap((x) => x.image_urls || (mediaUrl ? (x.image_ids || []).map(mediaUrl) : []));
    if (mockUrls.length) {
      const g = el("div", null, { class: "yxrd-imgs" });
      for (const u of mockUrls.slice(0, 6)) g.append(el("img", null, { src: u, alt: "模拟考试卷", loading: "lazy" }));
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
    for (const u of artUrls) g.append(el("img", null, { src: u, alt: "作品", loading: "lazy" }));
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
  const foot = el("div", null, { class: "yxrd-foot" });
  foot.append(el("span", (rd.brand?.name || "") + (rd.published_at ? " · " + String(rd.published_at).slice(0, 10).replaceAll("-", ".") : "")));
  page.append(foot);
  return page;
}

// 雷达图（设计稿 v3）：本期实线、上期虚线；SVG 用 DOM 生成，颜色由样式表控制。
function yxrRadar(dims, scores, cmp = true) {
  const NS = "http://www.w3.org/2000/svg",
    n = dims.length,
    R = 88,
    cx = 150,
    cy = 125;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 300 250");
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
  if (cmp && dims.every((d) => scores.get(d.key).previous != null)) poly(dims.map((d, i) => pt(i, (R * scores.get(d.key).previous) / 5)), "is-prev");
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
    t.setAttribute("x", String(x));
    t.setAttribute("y", String(y + 4));
    t.setAttribute("text-anchor", Math.abs(x - cx) < 4 ? "middle" : x > cx ? "start" : "end");
    t.textContent = d.name;
    svg.append(t);
  });
  return svg;
}

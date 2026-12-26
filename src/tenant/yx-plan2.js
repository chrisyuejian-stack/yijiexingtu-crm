// 学员方案 v2 编辑器（v0.5，doc_version=2）：11 个版块、自由课程/老师、模版库、长输入框 AI 卡组。
// 约定见《v0.5 doc_v2 字段表与接口约定》。系统数据只做“一键带入”的辅助，不做限制；金额只由服务器计算。
const YXP2_MODS = { basic: "基本信息", assessment: "学员测评", strategy: "学习 / 申请策略", path: "学习路径", timeline: "关键节点时间线", courses: "课程计划", teachers: "师资", fees: "费用与缴费", goals: "目标院校 / 目标", photos: "附加照片页", about: "机构介绍" };
const YXP2_TL = { grade_exam: "考级", competition: "比赛", art_exam: "艺考", application_deadline: "申请截止", performance: "演出", other: "其他" };
const YXP2_BILL = { per_unit: ["units", "课时"], per_term: ["terms", "期"], per_semester: ["semesters", "学期"], per_month: ["months", "个月"], package: ["packages", "包"] };
const YXP2_QTY = YXP2_BILL;
const YXP2_DOCKEYS = ["doc_version", "student_id", "source_lead_id", "subject", "title", "style", "meta", "module_order", "modules"];
const YXP2_READONLY = ["id", "version", "status", "current_revision_id", "sent_revision_id", "signed_revision_id", "updated_at", "updated_by", "party", "party_name", "stored_doc_version", "converted_from", "brief", "warnings", "reference", "id_map", "computed", "applied_suggestion_ids"];
const yxp2Money = (v) => (v == null ? "—" : "¥" + Number(v).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const yxp2Tmp = (p) => "tmp_" + p + "_" + Math.random().toString(36).slice(2, 9);
const yxp2Media = (id) => (id ? base + "api/gallery/" + encodeURIComponent(id) + "/file" : null);

// 只取业务 doc（去掉元信息和只读字段），用于 PUT / quote-preview / AI 本地候选
function yxp2Body(doc) {
  const out = {};
  for (const k of YXP2_DOCKEYS) if (k in doc) out[k] = doc[k];
  return yxClone(out);
}

function yxp2EnsureOpenSet(st) {
  if (!(st.open instanceof Set)) {
    st.open = new Set(typeof st.open === "string" ? (st.open ? [st.open] : []) : Array.isArray(st.open) ? st.open : ["basic"]);
  }
  return st.open;
}

function yxp2HistSnap(doc) {
  return JSON.stringify(yxp2Body(doc));
}
function yxp2HistInit(st) {
  if (!st?.doc) return;
  if (!st.hist) {
    st.hist = { past: [], future: [], cur: yxp2HistSnap(st.doc), timer: 0 };
  }
}
function yxp2HistFlush(st) {
  if (!st?.doc) return false;
  yxp2HistInit(st);
  clearTimeout(st.hist.timer);
  const next = yxp2HistSnap(st.doc);
  if (next === st.hist.cur) return false;
  st.hist.past.push(st.hist.cur);
  if (st.hist.past.length > 50) st.hist.past.shift();
  st.hist.cur = next;
  st.hist.future = [];
  st._syncHistBtns?.();
  return true;
}
function yxp2HistCommit(st) {
  return yxp2HistFlush(st);
}
function yxp2HistSoon(st) {
  if (!st?.doc) return;
  yxp2HistInit(st);
  clearTimeout(st.hist.timer);
  if (yxp2HistSnap(st.doc) !== st.hist.cur) st.hist.future = [];
  st._syncHistBtns?.();
  st.hist.timer = setTimeout(() => yxp2HistCommit(st), 500);
}
function yxp2HistGo(st, isUndo) {
  if (!st?.v2 || !st.doc || yxpLocked(st.doc) || !enabled("plans", "write")) return false;
  yxp2HistInit(st);
  clearTimeout(st.hist.timer);
  const live = yxp2HistSnap(st.doc);
  if (isUndo) {
    if (live !== st.hist.cur) {
      st.hist.past.push(st.hist.cur);
      if (st.hist.past.length > 50) st.hist.past.shift();
      st.hist.cur = live;
      st.hist.future = [];
    }
    if (!st.hist.past.length) return false;
    st.hist.future.push(st.hist.cur);
    if (st.hist.future.length > 50) st.hist.future.shift();
    st.hist.cur = st.hist.past.pop();
  } else {
    if (!st.hist.future.length) return false;
    st.hist.past.push(st.hist.cur);
    if (st.hist.past.length > 50) st.hist.past.shift();
    st.hist.cur = st.hist.future.pop();
  }
  const snap = JSON.parse(st.hist.cur);
  for (const k of YXP2_DOCKEYS) {
    if (k in snap) st.doc[k] = snap[k];
    else delete st.doc[k];
  }
  st.appliedCards = [];
  st._applyHistRestore?.();
  return true;
}

async function yxp2Open(st) {
  st.v2 = true;
  st.priceRev = st.doc.price_list_rev ?? null;
  yxp2EnsureOpenSet(st);
  st.activeMod ||= "basic";
  yxp2HistInit(st);
  st._histFlush = () => yxp2HistFlush(st);
  st._histCommit = () => yxp2HistCommit(st);
  st.brief = await api("plans/" + encodeURIComponent(st.doc.id) + "/brief")
    .then((r) => r.brief)
    .catch(() => ({ version: 0, text: "", updated_at: null }));
  st.briefText = st.brief?.text || "";
  const [prof, br, leadRes] = await Promise.all([
    api("settings/profile").catch(() => null),
    api("settings/brand").catch(() => null),
    st.doc.source_lead_id ? api("tools/leads/" + encodeURIComponent(st.doc.source_lead_id)).catch(() => null) : Promise.resolve(null),
  ]);
  st.profile = prof?.profile || prof || null;
  st.leadRecord = leadRes?.record || leadRes || null;
  const bObj = br?.brand || br || null;
  st.brandQr = bObj?.qr_image_id || null;
  st.brandQrUrl = bObj?.qr_url || null;
  st.brandLogo = bObj?.logo || null;
  st.cards = null;
}

function yxp2ModSummary(doc, key) {
  const M = doc.modules,
    C = doc.computed || {};
  switch (key) {
    case "basic":
      return [M.basic.student_name, M.basic.grade, M.basic.direction].filter(Boolean).join(" · ") || "待填写";
    case "assessment":
      if (M.assessment.scores.length && M.assessment.text) return M.assessment.scores.length + " 项维度 · 已诊断";
      if (M.assessment.scores.length) return M.assessment.scores.length + " 项维度";
      return M.assessment.text ? "已填写诊断" : "待填写";
    case "strategy":
      return M.strategy.text ? "已填写" : "待填写";
    case "path":
      return M.path.stages.length ? M.path.stages.length + " 个阶段" : "待排阶段";
    case "timeline":
      return M.timeline.items.length ? M.timeline.items.length + " 个节点" : "待加节点";
    case "courses": {
      if (!M.courses.lines.length) return "待配课";
      const cAmt = C.subtotal?.amount ?? C.subtotal?.known_amount;
      if (cAmt != null && cAmt > 0) return M.courses.lines.length + " 门课 · " + yxp2Money(cAmt);
      return M.courses.lines.length + " 门课 · " + (C.total?.units ?? C.total?.known_units ?? 0) + " 课时";
    }
    case "teachers": {
      const tCnt = M.teachers.groups.reduce((n, g) => n + g.members.length, 0);
      return tCnt ? tCnt + " 位导师" : "待添加";
    }
    case "fees":
      return C.total ? (C.total.amount != null ? "实付 " + yxp2Money(C.total.amount) : "已定 " + yxp2Money(C.total.known_amount) + (C.total.has_tbd ? " + 另议" : " · 待报价")) : "—";
    case "goals": {
      const gCnt = M.goals.groups.reduce((n, g) => n + g.items.length, 0);
      return gCnt ? gCnt + " 项" : "待添加";
    }
    case "photos":
      return M.photos.pages.length ? M.photos.pages.length + " 页" : "无照片页";
    case "about":
      return M.about.text == null ? "机构档案" : "自定义介绍";
    default:
      return "";
  }
}

function yxp2LineAmtText(ln, cl) {
  return cl?.amount != null ? yxp2Money(cl.amount) : ln.price_tbd ? "另议" : ln.pricing_source === "manual" && ln.manual_unit_price == null ? "待报价" : "—";
}

function yxp2CourseTotalText(t) {
  if (!t) return "";
  return "合计 " + (t.units ?? t.known_units ?? 0) + " 课时 · " + (t.amount != null ? yxp2Money(t.amount) : "已确定 " + yxp2Money(t.known_amount) + (t.has_tbd ? " + 另议" : "（还有课程待报价）"));
}

function yxp2FillFeeKpis(kpiEl, doc) {
  if (!kpiEl) return;
  const F = doc.modules.fees,
    C = doc.computed || {},
    T = C.total || {},
    optList = C.optional_fees || [];
  kpiEl.replaceChildren();
  const cell = (label, val, sub, cls = "") => {
    const c = el("div", null, { class: "yxp2-kpi-cell" + (cls ? " " + cls : "") });
    c.append(el("span", label, { class: "yxp2-kpi-label" }), el("strong", val, { class: "yxp2-kpi-val" }));
    if (sub) c.append(el("small", sub, { class: "yxp2-kpi-sub" }));
    kpiEl.append(c);
  };
  const reqVal = yxp2Money(C.subtotal?.amount ?? C.subtotal?.known_amount ?? 0);
  const reqUnits = (T.units ?? T.known_units ?? 0) + " 课时";
  cell("必选合计", reqVal, reqUnits);

  const optKnown = optList.reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const optHasTbd = optList.some((x) => x.price_tbd);
  const optVal = !optList.length ? "¥0.00" : optKnown > 0 ? yxp2Money(optKnown) + (optHasTbd ? "+" : "") : optHasTbd ? "另议" : "待报价";
  cell("可选课程", optVal, optList.length ? optList.length + " 门不计总价" : "无可选课");

  const overBudget = Boolean(C.budget_comparison?.over || C.budget?.over);
  const totVal = yxp2Money(T.amount ?? T.known_amount ?? 0);
  const discAmt = F.discount?.type !== "none" ? C.discount?.amount ?? C.discount?.known_amount : null;
  const totSub = overBudget
    ? "超出家长预算"
    : T.amount != null
      ? discAmt
        ? "已减 " + yxp2Money(discAmt)
        : "全部已确定"
      : T.has_tbd
        ? "另有价格另议"
        : "含待报价项";
  cell(T.amount != null ? "方案实付总额" : "已确定总额", totVal, totSub, "is-primary" + (overBudget ? " is-warn" : ""));
}

function yxp2FillFeeSum(sumEl, doc) {
  if (!sumEl) return;
  const F = doc.modules.fees,
    C = doc.computed || {},
    T = C.total || {};
  sumEl.replaceChildren();
  const row = (k, v, cls) => {
    const r = el("div", null, { class: cls || "" });
    r.append(el("span", k), el("strong", v));
    sumEl.append(r);
  };
  row("课程与附加费", yxp2Money(C.subtotal?.amount ?? C.subtotal?.known_amount));
  if (F.discount?.type !== "none") row("优惠", "− " + yxp2Money(C.discount?.amount ?? C.discount?.known_amount));
  row(T.amount != null ? "应付总额" : "已确定费用", yxp2Money(T.amount ?? T.known_amount) + (T.amount == null ? (T.has_tbd ? " + 另议" : " · 待报价") : ""), "is-total");
  if (C.budget_comparison?.over) row("家长预算", "超出预算", "is-warn");
}

function yxp2FillFeeInstPreview(boxEl, doc) {
  if (!boxEl) return;
  const C = doc.computed || {};
  boxEl.replaceChildren();
  const ist = C.installment_status;
  if (ist === "unbalanced") boxEl.append(el("p", "各期合计和应付总额对不上，可以先存草稿，发送前要调平。", { class: "yxs-warn" }));
  if (ist === "pending_quote") boxEl.append(el("p", "还有课程待报价，报完价才能算出分期。", { class: "v-muted" }));
  for (const x of C.installments || []) boxEl.append(el("p", (x.label || "") + (x.due ? " · " + x.due : "") + " · " + yxp2Money(x.amount), { class: "yxp2-inst" }));
}

function yxp2SyncComputedDom(shell, st) {
  if (!shell?.isConnected || !st?.doc) return;
  const doc = st.doc,
    M = doc.modules,
    C = doc.computed || {},
    CL = Object.fromEntries((C.lines || []).map((x) => [x.line_id, x])),
    CS = Object.fromEntries((C.stages || []).map((x) => [x.key, x]));
  for (const node of shell.querySelectorAll("[data-mod-sum]")) {
    const k = node.dataset.modSum;
    const mod = M[k];
    if (mod) node.textContent = mod.visible === false ? "已隐藏" : yxp2ModSummary(doc, k);
  }
  const lineById = Object.fromEntries((M.courses?.lines || []).map((x) => [x.line_id, x]));
  for (const node of shell.querySelectorAll("[data-line-amt]")) {
    const lid = node.dataset.lineAmt;
    const ln = lineById[lid];
    if (!ln) continue;
    const amt = yxp2LineAmtText(ln, CL[lid]);
    node.textContent = amt;
    node.classList.toggle("is-warn", amt === "待报价");
  }
  for (const node of shell.querySelectorAll("[data-stage-sum]")) {
    const sk = node.dataset.stageSum;
    const cs = sk === "__unassigned" ? C.unassigned : CS[sk];
    node.textContent = cs ? (cs.units ?? cs.known_units ?? 0) + " 课时 · " + (cs.amount != null ? yxp2Money(cs.amount) : "已确定 " + yxp2Money(cs.known_amount)) : "";
  }
  for (const node of shell.querySelectorAll("[data-path-stage-sum]")) {
    const sk = node.dataset.pathStageSum;
    const cs = CS[sk];
    node.textContent = cs?.months ? cs.months + " 个月 · " + (cs.weeks_display ?? "—") + " 周" : "";
  }
  for (const totEl of shell.querySelectorAll(".yxp2-total")) {
    const txt = yxp2CourseTotalText(C.total);
    totEl.textContent = txt;
    totEl.hidden = !txt;
  }
  for (const kpiEl of shell.querySelectorAll(".yxp2-fee-kpis")) yxp2FillFeeKpis(kpiEl, doc);
  for (const sumEl of shell.querySelectorAll(".yxp2-feesum")) yxp2FillFeeSum(sumEl, doc);
  for (const instEl of shell.querySelectorAll(".yxp2-inst-preview")) yxp2FillFeeInstPreview(instEl, doc);
  yxp2SyncCheckBtn(shell, st);
}

function yxp2SyncCheckBtn(shell, st) {
  const sh = shell || st?._shell;
  if (!sh?.isConnected) return;
  const label = st.checkCount ? "检查 · " + st.checkCount + " 项" : "检查";
  for (const btn of sh.querySelectorAll(".yxv-check-btn")) {
    const face = btn.querySelector(".ui-button-face > span:last-child");
    if (face) face.textContent = label;
    else btn.textContent = label;
    btn.classList.toggle("yxv-warn-btn", Boolean(st.checkCount));
  }
}

// 编辑后 0.8 秒：服务器试算（不写库、不扣次数），金额和分期实时更新
function yxp2CancelQuote(st) {
  clearTimeout(st.qTimer);
  st.qSeq = (st.qSeq || 0) + 1;
}
function yxp2QuoteSoon(st, onDone, shell) {
  yxp2CancelQuote(st);
  const seq = st.qSeq;
  st.qTimer = setTimeout(async () => {
    const version = st.doc.version;
    try {
      const r = await api("plans/" + encodeURIComponent(st.doc.id) + "/quote-preview", "POST", { version, doc: yxp2Body(st.doc), ...(st.priceRev != null ? { expected_price_list_rev: st.priceRev } : {}) });
      if (seq !== st.qSeq || version !== st.doc.version || st.closed) return;
      st.doc.computed = r.computed;
      st.priceRev = r.price_list_rev;
      st.quoteWarn = r.warnings || [];
      if (r.checks && (Array.isArray(r.checks.blocking) || Array.isArray(r.checks.warnings))) {
        st.checkCount = (r.checks.blocking?.length || 0) + (r.checks.warnings?.length || 0);
      }
      const sh = shell || st._shell;
      if (sh?.isConnected) yxp2SyncComputedDom(sh, st);
      onDone?.();
    } catch {}
  }, 800);
}

function yxp2Pulse(elNode) {
  if (!elNode) return;
  elNode.classList.remove("is-focus-pulse");
  void elNode.offsetWidth;
  elNode.classList.add("is-focus-pulse");
  clearTimeout(elNode._pulseTimer);
  elNode._pulseTimer = setTimeout(() => elNode.classList.remove("is-focus-pulse"), 800);
}

function yxp2MoveItem(arr, fromIdx, toIdx) {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return false;
  const [moved] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, moved);
  return true;
}

function yxp2MoveSubsetItem(fullArr, subsetArr, fromIdx, toIdx) {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= subsetArr.length || toIdx >= subsetArr.length) return false;
  const slots = subsetArr.map((item) => fullArr.indexOf(item));
  if (slots.some((idx) => idx < 0)) return false;
  const reordered = [...subsetArr];
  const [moved] = reordered.splice(fromIdx, 1);
  reordered.splice(toIdx, 0, moved);
  slots.forEach((pos, idx) => {
    fullArr[pos] = reordered[idx];
  });
  return true;
}

let yxp2ActiveDrag = null;

function yxp2DragHandle(locked) {
  if (locked) return null;
  const h = el("span", "⠿", {
    class: "yxp2-drag yxp2-drag-handle",
    draggable: "true",
    title: "按住上下拖动排序",
    "aria-label": "拖动排序",
  });
  const arm = () => {
    const row = h.closest("[data-drag-row]");
    if (row && row.dataset.dragPinned !== "true") row.draggable = true;
  };
  const disarm = () => {
    const row = h.closest("[data-drag-row]");
    if (row) row.draggable = false;
  };
  h.addEventListener("pointerdown", arm);
  h.addEventListener("mousedown", arm);
  h.addEventListener("pointerup", disarm);
  h.addEventListener("mouseup", disarm);
  h.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  return h;
}

function yxp2BindDragSort(container, rowSelector, onMove) {
  if (!container) return;
  const getRows = () =>
    [...container.children].filter((c) => {
      c.dataset.dragRow = "1";
      return c.matches(rowSelector) && c.dataset.dragPinned !== "true";
    });
  getRows();
  const clearDropMarks = () => {
    for (const r of getRows()) r.classList.remove("is-dragging", "is-drop-before", "is-drop-after");
  };
  const computeDropSide = (rows, fromIdx, overRow, e) => {
    const overIdx = rows.indexOf(overRow);
    const tEl = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
    const onHandle = Boolean(tEl?.closest?.(".yxp2-drag") && overRow.contains(tEl));
    const rect = overRow.getBoundingClientRect();
    if (rect.height <= 0) return overIdx > fromIdx;
    if (onHandle) return overIdx > fromIdx;
    if (overIdx === fromIdx + 1) return e.clientY >= rect.top + Math.min(24, rect.height * 0.28);
    if (overIdx === fromIdx - 1) return !(e.clientY <= rect.bottom - Math.min(24, rect.height * 0.28));
    return e.clientY >= rect.top + rect.height / 2;
  };
  const findOverRow = (rows, e) => {
    const tEl = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
    const direct = rows.find((r) => r === tEl || r.contains(tEl));
    if (direct) return direct;
    if (!rows.length || !e.clientY) return null;
    let best = null,
      bestDist = Infinity;
    for (const r of rows) {
      const rect = r.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      const d = Math.abs(e.clientY - midY);
      if (d < bestDist) {
        bestDist = d;
        best = r;
      }
    }
    return best;
  };
  container.addEventListener("dragstart", (e) => {
    const rows = getRows();
    const tEl = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
    const handle = tEl?.closest?.(".yxp2-drag");
    const fromRow = handle
      ? rows.find((r) => r === handle.closest("[data-drag-row]"))
      : rows.find((r) => r === tEl);
    if (!fromRow) return;
    e.stopPropagation();
    const fromIdx = rows.indexOf(fromRow);
    if (fromIdx < 0) return;
    yxp2ActiveDrag = { container, fromRow, fromIdx, overIdx: fromIdx, after: false };
    fromRow.classList.add("is-dragging");
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      try {
        e.dataTransfer.setData("text/plain", String(fromIdx));
        if (fromRow.offsetWidth) e.dataTransfer.setDragImage(fromRow, 24, 16);
      } catch {}
    }
  });
  container.addEventListener("dragover", (e) => {
    if (!yxp2ActiveDrag || yxp2ActiveDrag.container !== container) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    const rows = getRows();
    for (const r of rows) r.classList.remove("is-drop-before", "is-drop-after");
    const overRow = findOverRow(rows, e);
    if (!overRow || overRow === yxp2ActiveDrag.fromRow) {
      yxp2ActiveDrag.overIdx = yxp2ActiveDrag.fromIdx;
      return;
    }
    const after = computeDropSide(rows, yxp2ActiveDrag.fromIdx, overRow, e);
    yxp2ActiveDrag.overIdx = rows.indexOf(overRow);
    yxp2ActiveDrag.after = after;
    overRow.classList.add(after ? "is-drop-after" : "is-drop-before");
  });
  container.addEventListener("dragleave", (e) => {
    if (!yxp2ActiveDrag || yxp2ActiveDrag.container !== container) return;
    if (!container.contains(e.relatedTarget)) {
      for (const r of getRows()) r.classList.remove("is-drop-before", "is-drop-after");
    }
  });
  container.addEventListener("drop", (e) => {
    if (!yxp2ActiveDrag || yxp2ActiveDrag.container !== container) return;
    e.preventDefault();
    e.stopPropagation();
    const rows = getRows();
    const fromIdx = yxp2ActiveDrag.fromIdx;
    const overRow = findOverRow(rows, e);
    let overIdx = overRow ? rows.indexOf(overRow) : yxp2ActiveDrag.overIdx;
    let after = overRow && overRow !== yxp2ActiveDrag.fromRow ? computeDropSide(rows, fromIdx, overRow, e) : yxp2ActiveDrag.after;
    clearDropMarks();
    for (const r of rows) r.draggable = false;
    yxp2ActiveDrag = null;
    if (overIdx < 0 || overIdx === fromIdx) return;
    const rawInsert = overIdx + (after ? 1 : 0);
    const toIdx = rawInsert > fromIdx ? rawInsert - 1 : rawInsert;
    if (toIdx !== fromIdx && toIdx >= 0 && toIdx < rows.length) onMove(fromIdx, toIdx);
  });
  container.addEventListener("dragend", (e) => {
    if (yxp2ActiveDrag?.container === container) {
      e.stopPropagation();
      yxp2ActiveDrag = null;
    }
    clearDropMarks();
    for (const r of getRows()) r.draggable = false;
  });
}

function yxp2Accept(st, r) {
  st.doc = { ...st.doc, ...r };
  st.priceRev = r.price_list_rev ?? st.priceRev;
}
function yxp2InstallmentError(doc) {
  const f = doc.modules.fees;
  if (f.installments !== "custom") return null;
  if (!f.custom.length || f.custom.some((x) => !Number.isInteger(x.ratio_bps) || x.ratio_bps <= 0 || x.ratio_bps > 10000)) return "每期比例须大于 0% 且不超过 100%。";
  if (f.custom.reduce((n, x) => n + x.ratio_bps, 0) !== 10000) return "各期比例合计须为 100%。";
  return null;
}
function yxp2DeleteStage(doc, key) {
  const c = doc.modules.courses,
    f = doc.modules.fees;
  if (c.lines.some((x) => x.stage_key === key)) return false;
  c.groups = c.groups.filter((x) => x.stage_key !== key);
  c.stage_settings = c.stage_settings.filter((x) => x.stage_key !== key);
  if (f.due_dates) delete f.due_dates[key];
  for (const x of [...f.stage_extras, ...f.custom, ...f.fixed]) if (x.stage_key === key) x.stage_key = null;
  return true;
}

function yxp2Render(shell, st, close, rerender) {
  const prevLeftScroll = shell.querySelector(".yxv-left")?.scrollTop ?? 0;
  const prevMidScroll = shell.querySelector(".yxv-mid")?.scrollTop ?? 0;
  const prevAiScroll = shell.querySelector(".yxv-ai-body")?.scrollTop ?? 0;
  st._shell = shell;
  yxp2EnsureOpenSet(st);
  st.activeMod ||= "basic";
  yxp2HistInit(st);
  st._histFlush = () => yxp2HistFlush(st);
  st._histCommit = () => yxp2HistCommit(st);
  const V = globalThis.ChannelV2,
    doc = st.doc,
    locked = yxpLocked(doc) || !enabled("plans", "write");
  if (Array.isArray(doc.module_order) && doc.module_order[0] !== "basic" && doc.module_order.includes("basic")) {
    doc.module_order = ["basic", ...doc.module_order.filter((k) => k !== "basic")];
  }
  st.zoom ||= 80;
  st.aiCollapsed ??= false;
  let timer = 0;
  const isEditingInCanvas = () =>
    Boolean(pagesBox.isConnected && document.activeElement && pagesBox.contains(document.activeElement) && document.activeElement.closest?.('[contenteditable="true"]'));
  const markDirtyStatus = () => {
    st.dirty = true;
    saveBtn.disabled = false;
    saved.textContent = "有未保存的修改";
    saved.classList.add("is-dirty");
  };
  const mark = (opts = {}) => {
    markDirtyStatus();
    if (!opts.skipHist) yxp2HistSoon(st);
    clearTimeout(timer);
    if (!opts.skipDraw) {
      timer = setTimeout(() => {
        if (!isEditingInCanvas()) drawPreview();
        else st._deferredDraw = true;
      }, 400);
    }
    yxp2QuoteSoon(st, () => {
      if (!isEditingInCanvas()) drawPreview();
      else st._deferredDraw = true;
    }, shell);
  };
  st.mark = mark;
  shell.classList.add("yxv-editor", "yxv-plan", "yxp2");
  shell.classList.toggle("is-ai-collapsed", !!st.aiCollapsed);
  shell.replaceChildren(yxvRail(close));
  const main = el("div", null, { class: "yxv-main" });
  shell.append(main);
  // 顶栏
  const bar = el("header", null, { class: "yxp-bar yxv-bar" });
  const crumbs = el("nav", null, { class: "yxv-crumbs", "aria-label": "位置" });
  const back = button("‹ 返回", close);
  back.classList.add("yxv-back");
  crumbs.append(back);
  for (const x of [V.link("招生", close), el("span", "›", { "aria-hidden": "true" }), V.link("学员方案", close), el("span", "›", { "aria-hidden": "true" })]) {
    x.classList.add("yxv-crumb");
    crumbs.append(x);
  }
  const title = el("input", null, { type: "text", class: "yxv-title-input", "aria-label": "方案标题", value: doc.title || "", maxlength: "200", placeholder: "未命名方案" });
  title.disabled = locked;
  title.addEventListener("input", () => ((doc.title = title.value), mark()));
  crumbs.append(title);
  const s = YXP_STATUS[doc.status] || [doc.status, "muted"];
  const who0 = st.student?.name || (st.partyName ? st.partyName + (st.party === "lead" ? "（线索）" : "（意向）") : "");
  const canConvert = !doc.student_id && enabled("plans", "write") && enabled("students", "create");
  const saved = el("span", st.dirty ? "有未保存的修改" : [who0, doc.updated_at ? "已保存 " + String(doc.updated_at).slice(11, 16) : ""].filter(Boolean).join(" · "), { class: "yxv-saved" + (st.dirty ? " is-dirty" : "") });
  const saveBtn = button("保存", () => yxp2Save(st, rerender));
  saveBtn.disabled = !st.dirty;
  const check = button(st.checkCount ? "检查 · " + st.checkCount + " 项" : "检查", () => yxpCheck(st));
  check.classList.add("yxv-check-btn");
  if (st.checkCount) check.classList.add("yxv-warn-btn");
  const capT = me?.capabilities?.plan_templates || {};
  const more = UI.actionMenu({
    label: "更多",
    items: [
      ...(!locked ? [{ label: "整体平移日期", onSelect: () => yxp2Shift(st, rerender) }] : []),
      ...(capT.write !== false && enabled("plans", "write") ? [{ label: "存为本机构模板", onSelect: () => yxp2SaveTemplate(st) }] : []),
      ...(enabled("plans", "write") && doc.reference ? [{ label: doc.reference.enabled ? "取消“优秀方案”" : "标为优秀方案（供 AI 参考）", onSelect: () => yxp2Reference(st, rerender) }] : []),
      { label: "历史版本", onSelect: () => yxpRevisions(st, rerender) },
      ...(locked ? [] : [{ label: "价格刷新", onSelect: () => yxpReprice(st, rerender) }]),
      ...(doc.sent_revision_id ? [{ label: "分享链接", onSelect: () => yxpShare(st) }] : []),
      ...(doc.status === "sent" && enabled("plans", "write") ? [{ label: "签约", onSelect: () => yxpSign(st, rerender) }] : []),
      ...(canConvert ? [{ label: "转为正式学员", onSelect: () => yxpConvert(st, rerender) }] : []),
      ...(enabled("plans", "write") ? [{ label: "复制为新方案", onSelect: () => yxpDuplicate(st, shell, close) }] : []),
      ...(!locked ? [{ label: "归档", onSelect: () => yxpArchive(st, rerender) }] : []),
      ...(doc.status === "draft" && !doc.sent_revision_id ? [{ label: "删除草稿", danger: true, onSelect: () => yxpDelete(st, shell, close) }] : []),
    ],
  }).element;
  const shareBtn = doc.sent_revision_id ? button("分享给家长", () => yxpShare(st)) : null;
  const send = !locked ? button(doc.sent_revision_id ? "重新发送给家长" : "发送给家长", () => yxpSend(st, rerender), "primary") : null;
  const convert = canConvert && doc.status === "signed" ? button("转为正式学员", () => yxpConvert(st, rerender), "primary") : null;
  bar.append(
    crumbs,
    el("span", s[0], { class: "yx-dot is-" + s[1] }),
    saved,
    el("span", null, { class: "v-spacer" }),
    ...(convert ? [convert] : []),
    ...(locked ? [] : [saveBtn]),
    check,
    button("导出 PDF", () => yxpExport(st, null, rerender)),
    ...(shareBtn ? [shareBtn] : []),
    ...(send ? [send] : []),
    more,
  );
  main.append(bar);
  void globalThis.ChannelTrialCoach?.mountEditor?.(main, bar, {
    kind: "plan",
    id: doc.id,
    saveBtn,
    onClose: close,
  });
  yxpNextStepBanner(main, doc, st, shell, close, locked);
  const body = el("div", null, { class: "yxv-body" });
  body.dataset.zoom = String(st.zoom);
  const left = el("div", null, { class: "yxv-left", role: "region", "aria-label": "方案内容" }),
    mid = el("div", null, { class: "yxv-mid yxp-a4", role: "main", "aria-label": "家长看到的样子" }),
    right = el("div", null, { class: "yxv-ai", role: "complementary", "aria-label": "方案助手" });
  body.append(left, mid, right);
  main.append(body);
  // 中间 A4 预览
  const strip = el("div", null, { class: "yxv-insert yxp-strip" });
  const privacyHint = !st.student?.parent_consent_media
    ? el("p", "外发隐私保护：未开启展示授权时，家长端与分享链自动隐藏学员真名", { class: "yxp2-privacy-hint v-muted" })
    : null;
  const pagesBox = el("div", null, { class: "yxp-pages" });
  mid.append(strip, ...(privacyHint ? [privacyHint] : []), pagesBox);

  let undoBtn = null,
    redoBtn = null;
  const syncHistBtns = () => {
    const hasPending = Boolean(st.hist && yxp2HistSnap(doc) !== st.hist.cur);
    if (undoBtn) undoBtn.disabled = locked || !(st.hist?.past.length || hasPending);
    if (redoBtn) redoBtn.disabled = locked || !st.hist?.future.length;
  };
  st._syncHistBtns = syncHistBtns;

  const syncActiveThumb = () => {
    if (!mid.isConnected) return;
    const pages = [...pagesBox.querySelectorAll(".yxd-page")];
    const btns = [...strip.querySelectorAll(".yxp-thumb")];
    if (!pages.length || !btns.length) return;
    const midRect = mid.getBoundingClientRect();
    const focalY = midRect.top + midRect.height * 0.36;
    let activeIdx = 0,
      bestDist = Infinity;
    pages.forEach((p, idx) => {
      const r = p.getBoundingClientRect();
      if (r.top <= focalY && r.bottom >= focalY) {
        activeIdx = idx;
        bestDist = -1;
      } else if (bestDist >= 0) {
        const dist = Math.min(Math.abs(r.top - focalY), Math.abs(r.bottom - focalY));
        if (dist < bestDist) {
          bestDist = dist;
          activeIdx = idx;
        }
      }
    });
    btns.forEach((b, idx) => {
      const on = idx === activeIdx;
      b.classList.toggle("is-on", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  };
  mid.addEventListener("scroll", syncActiveThumb, { passive: true });

  const syncActiveSec = () => {
    const act = st.activeMod || "";
    for (const node of pagesBox.querySelectorAll("[data-mod]")) {
      node.classList.toggle("is-active-sec", node.dataset.mod === act);
    }
    for (const node of left.querySelectorAll("[data-left-mod]")) {
      node.classList.toggle("is-active", node.dataset.leftMod === act);
    }
  };

  const scrollPreviewToMod = (modKey, pulse = true) => {
    syncActiveSec();
    const targets = [...pagesBox.querySelectorAll("[data-mod]")].filter((n) => n.dataset.mod === modKey);
    if (!targets.length) return;
    targets[0].scrollIntoView({ behavior: "smooth", block: modKey === "basic" ? "start" : "center" });
    if (pulse) for (const t of targets) yxp2Pulse(t);
  };

  const refreshLeft = (keepScroll = true, pulseSelector = null) => {
    const prevL = keepScroll ? left.scrollTop : 0;
    body.dataset.mpane = st.tab || "content";
    left.replaceChildren();
    yxp2Left(left, st, locked, mark, rerender, ui);
    if (keepScroll) left.scrollTop = prevL;
    syncActiveSec();
    if (pulseSelector) {
      const target =
        typeof pulseSelector === "function"
          ? pulseSelector(left)
          : [...left.querySelectorAll("[data-left-item], [data-left-mod]")].find(
              (n) => n.dataset.leftItem === pulseSelector || n.dataset.leftMod === pulseSelector,
            );
      if (target) yxp2Pulse(target);
    }
  };

  const refreshLeftAndPreview = (pulseTarget = null) => {
    clearTimeout(timer);
    refreshLeft(true, pulseTarget);
    drawPreview(true);
  };

  const focusLeftFromPreview = (modKey, itemId) => {
    if (!modKey) return;
    st.tab = "content";
    yxp2EnsureOpenSet(st).add(modKey);
    st.activeMod = modKey;
    refreshLeft(true);
    const modBox = [...left.querySelectorAll("[data-left-mod]")].find((n) => n.dataset.leftMod === modKey) || null;
    let targetCard = null;
    if (itemId && modBox) {
      targetCard = [...modBox.querySelectorAll("[data-left-item]")].find((n) => n.dataset.leftItem === itemId) || null;
    }
    if (!targetCard && itemId) {
      targetCard = [...left.querySelectorAll("[data-left-item]")].find((n) => n.dataset.leftItem === itemId) || null;
    }
    targetCard ||= modBox;
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      yxp2Pulse(targetCard);
    }
  };

  const silentFocusFromPreview = (modKey, itemId) => {
    if (!modKey) return;
    st.activeMod = modKey;
    const isDesktopContent = (st.tab || "content") === "content" && left.offsetParent !== null;
    if (!st.open.has(modKey) && isDesktopContent) {
      st.open.add(modKey);
      refreshLeft(true);
    } else {
      syncActiveSec();
    }
    if (isDesktopContent) {
      const modBox = [...left.querySelectorAll("[data-left-mod]")].find((n) => n.dataset.leftMod === modKey) || null;
      const targetCard =
        (itemId && modBox && [...modBox.querySelectorAll("[data-left-item]")].find((n) => n.dataset.leftItem === itemId)) ||
        (itemId && [...left.querySelectorAll("[data-left-item]")].find((n) => n.dataset.leftItem === itemId)) ||
        modBox;
      if (targetCard) {
        const lRect = left.getBoundingClientRect();
        const tRect = targetCard.getBoundingClientRect();
        if (tRect.top < lRect.top + 24 || tRect.bottom > lRect.bottom - 24) {
          const nextTop = left.scrollTop + (tRect.top - lRect.top) - Math.max(24, (lRect.height - Math.min(tRect.height, lRect.height * 0.6)) / 2);
          left.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
        }
      }
    }
  };

  const onInlineInputFromPreview = (modKey) => {
    if (title.value !== (doc.title || "")) title.value = doc.title || "";
    markDirtyStatus();
    yxp2HistSoon(st);
    refreshLeft(true);
    yxp2QuoteSoon(st, () => {
      if (!isEditingInCanvas()) drawPreview();
      else st._deferredDraw = true;
    }, shell);
  };

  const onInlineCommitFromPreview = (_modKey, _itemId, changed) => {
    if (changed) yxp2HistCommit(st);
    setTimeout(() => {
      if (!shell.isConnected) return;
      if (!isEditingInCanvas()) drawPreview(true);
      else st._deferredDraw = true;
    }, 0);
  };

  const ui = {
    refreshLeft,
    refreshLeftAndPreview,
    scrollPreviewToMod,
    syncActiveSec,
    openAndFocusMod(modKey) {
      st.open.add(modKey);
      st.activeMod = modKey;
      refreshLeft(true);
      scrollPreviewToMod(modKey, true);
    },
  };

  st._applyHistRestore = () => {
    if (title.value !== (st.doc.title || "")) title.value = st.doc.title || "";
    markDirtyStatus();
    syncHistBtns();
    yxp2QuoteSoon(st, () => {
      if (!isEditingInCanvas()) drawPreview();
      else st._deferredDraw = true;
    }, shell);
    refreshLeft(true);
    drawPreview(true);
  };

  if (shell._yxp2KeyHandler) shell.removeEventListener("keydown", shell._yxp2KeyHandler);
  shell._yxp2KeyHandler = (e) => {
    if (locked || e.defaultPrevented || !(e.metaKey || e.ctrlKey) || e.altKey) return;
    const ae = document.activeElement;
    if (ae && ae.matches?.("input, textarea, select")) return;
    if (document.querySelector("dialog[open], .ui-overlay")) return;
    const k = String(e.key || "").toLowerCase();
    if (k === "z" && !e.shiftKey) {
      e.preventDefault();
      if (ae?.closest?.('[contenteditable="true"]')) ae.blur();
      yxp2HistGo(st, true);
    } else if ((k === "z" && e.shiftKey) || (k === "y" && !e.shiftKey)) {
      e.preventDefault();
      if (ae?.closest?.('[contenteditable="true"]')) ae.blur();
      yxp2HistGo(st, false);
    }
  };
  shell.addEventListener("keydown", shell._yxp2KeyHandler);

  const thumbs = (d) => {
    const pages = d ? [...d.querySelectorAll(".yxp-page")] : [];
    const leftPages = el("div", null, { class: "yxp-strip-pages" });
    leftPages.append(el("span", "A4 · 共 " + pages.length + " 页", { class: "v-muted" }));
    pages.forEach((p, i) => {
      const b = el("button", String(i + 1), { type: "button", class: "yxp-thumb", "aria-label": "第 " + (i + 1) + " 页" });
      b.addEventListener("click", () => p.scrollIntoView({ behavior: "smooth", block: "start" }));
      leftPages.append(b);
    });
    const zoomBar = el("div", null, { class: "yxp-zoom-bar" });
    for (const z of [65, 80, 100]) {
      const zb = el("button", z + "%", { type: "button", class: "yxp-zoom-btn" + (st.zoom === z ? " is-on" : ""), "aria-pressed": String(st.zoom === z) });
      zb.addEventListener("click", () => {
        st.zoom = z;
        body.dataset.zoom = String(z);
        const curDoc = pagesBox.querySelector(".yxp-doc");
        if (curDoc) curDoc.dataset.zoom = String(z);
        thumbs(curDoc || d);
        syncActiveThumb();
      });
      zoomBar.append(zb);
    }
    undoBtn = el("button", "↶ 撤销", { type: "button", class: "yxp-hist", title: "撤销 (Ctrl/⌘+Z)", "aria-label": "撤销" });
    undoBtn.addEventListener("click", () => yxp2HistGo(st, true));
    redoBtn = el("button", "↷ 重做", { type: "button", class: "yxp-hist", title: "重做 (Ctrl/⌘+Shift+Z)", "aria-label": "重做" });
    redoBtn.addEventListener("click", () => yxp2HistGo(st, false));
    syncHistBtns();
    const aiToggle = button(st.aiCollapsed ? "展开 AI 助手" : "收起 AI 助手", () => ((st.aiCollapsed = !st.aiCollapsed), rerender()));
    aiToggle.classList.add("yxp-ai-toggle");
    aiToggle.setAttribute("aria-expanded", String(!st.aiCollapsed));
    zoomBar.append(undoBtn, redoBtn, aiToggle);
    strip.replaceChildren(leftPages, zoomBar);
  };

  const drawPreview = (force = false) => {
    if (!force && isEditingInCanvas()) {
      st._deferredDraw = true;
      return;
    }
    st._deferredDraw = false;
    const keepMidScroll = st._initialMidScroll != null ? st._initialMidScroll : mid.scrollTop;
    st._initialMidScroll = null;
    const prevBoxH = pagesBox.offsetHeight;
    if (prevBoxH > 0) pagesBox.style.setProperty("min-height", prevBoxH + "px");
    const d = yxPlanDocument2(yxp2PreviewData(st), yxpManifest(st), yxp2Media, {
      editable: !locked,
      interactive: true,
      activeMod: st.activeMod || "basic",
      rawDoc: st.doc,
      onFocusLeft: focusLeftFromPreview,
      onSilentFocus: silentFocusFromPreview,
      onInlineInput: onInlineInputFromPreview,
      onInlineCommit: onInlineCommitFromPreview,
      onPickCoverImage: () => {
        if (locked) return;
        yxcPickImage(st, (id) => {
          yxp2HistFlush(st);
          st.doc.style.cover_image_id = id;
          yxp2HistCommit(st);
          mark({ skipHist: true, skipDraw: true });
          refreshLeft(true);
          drawPreview(true);
        });
      },
      onPickQrImage: () => {
        if (locked) return;
        yxcPickImage(st, (id) => {
          yxp2HistFlush(st);
          st.doc.meta ||= {};
          const raw = { ...(st.doc.meta.contact || {}), qr_image_id: id };
          const next = {};
          for (const k of ["name", "phone", "address", "qr_image_id"]) {
            if (raw[k] !== undefined && raw[k] !== null && raw[k] !== "") next[k] = raw[k];
          }
          if (Object.keys(next).length) st.doc.meta.contact = next;
          else delete st.doc.meta.contact;
          yxp2HistCommit(st);
          mark({ skipHist: true, skipDraw: true });
          refreshLeft(true);
          drawPreview(true);
        });
      },
    });
    d.dataset.zoom = String(st.zoom);
    let pagedOnce = false;
    d.addEventListener("yxd-paged", () => {
      pagesBox.style.removeProperty("min-height");
      if (st._pendingScrollToMod) {
        const modKey = st._pendingScrollToMod;
        st._pendingScrollToMod = null;
        scrollPreviewToMod(modKey, true);
      } else if (!pagedOnce && mid.isConnected) {
        pagedOnce = true;
        mid.scrollTop = keepMidScroll;
      }
      syncActiveSec();
      thumbs(d);
      syncActiveThumb();
    });
    pagesBox.replaceChildren(d);
    if (mid.isConnected && !st._pendingScrollToMod) mid.scrollTop = keepMidScroll;
    syncActiveSec();
    thumbs(d);
    syncActiveThumb();
  };

  body.dataset.mpane = st.tab || "content";
  yxp2Left(left, st, locked, mark, rerender, ui);
  yxp2Ai(right, st, locked, mark, rerender);
  st._initialMidScroll = prevMidScroll;
  drawPreview(true);
  const restoreScrolls = () => {
    if (left.isConnected) {
      if (st._pendingScrollLeftMod) {
        const modKey = st._pendingScrollLeftMod;
        st._pendingScrollLeftMod = null;
        const modNode = [...left.querySelectorAll("[data-left-mod]")].find((n) => n.dataset.leftMod === modKey);
        if (modNode) {
          modNode.scrollIntoView({ behavior: "smooth", block: "start" });
          yxp2Pulse(modNode);
        }
      } else {
        left.scrollTop = prevLeftScroll;
      }
    }
    if (mid.isConnected && !st._pendingScrollToMod) mid.scrollTop = prevMidScroll;
    const nextAi = shell.querySelector(".yxv-ai-body");
    if (nextAi?.isConnected) nextAi.scrollTop = prevAiScroll;
    syncActiveThumb();
  };
  restoreScrolls();
  requestAnimationFrame(restoreScrolls);
}

// ---------- 左栏：11 个版块（多面板手风琴；支持收起/展开全部、拖拽排序、双向定位）----------
function yxp2Left(left, st, locked, mark, rerender, ui) {
  const pane = st.tab || "content";
  const tabs = el("div", null, { class: "yxv-seg yxv-seg-full yxv-seg-top", role: "tablist" });
  for (const [k, t, mobile] of [["content", "内容", false], ["style", "样式", false], ["preview", "预览", true], ["ai", "AI 助手", true]]) {
    const b = el("button", t, { type: "button", role: "tab", class: mobile ? "yxv-tab-m" : "", "aria-selected": String(pane === k), "aria-pressed": String(pane === k) });
    b.addEventListener("click", () => {
      st.tab = k;
      if (ui && !mobile) ui.refreshLeft(false);
      else rerender();
    });
    tabs.append(b);
  }
  left.append(tabs);
  if (pane === "style") yxpStyleTab(left, st, locked, mark, rerender);
  else yxp2Modules(left, st, locked, mark, rerender, ui);
}

function yxp2Field(label, controlEl, extraCls = "") {
  const w = el("label", null, { class: "yxp-field yxp2-field" + (extraCls ? " " + extraCls : "") });
  w.append(el("span", label, { class: "yxp2-field-label" }), controlEl);
  return w;
}

function yxp2PillCheck(label, checked, onChange, ro = false, extraCls = "") {
  const w = el("label", null, {
    class: "yxp2-pill-check" + (checked ? " is-on" : "") + (ro ? " is-disabled" : "") + (extraCls ? " " + extraCls : ""),
  });
  const c = el("input", null, { type: "checkbox" });
  c.checked = !!checked;
  c.disabled = !!ro;
  const dot = el("span", null, { class: "yxp2-pill-dot", "aria-hidden": "true" });
  const txt = el("span", label, { class: "yxp2-pill-text" });
  c.addEventListener("change", () => {
    w.classList.toggle("is-on", c.checked);
    onChange?.(c.checked);
  });
  w.append(c, dot, txt);
  return w;
}

function yxp2ActBtn(label, onClick, { danger = false, icon = false, title = "", disabled = false, ariaLabel = "", cls = "" } = {}) {
  const b = el("button", label, {
    type: "button",
    class: (icon ? "yxp2-icon-btn" : "yxp2-act-btn") + (danger ? " is-danger" : "") + (cls ? " " + cls : ""),
    ...(title ? { title } : {}),
    ...(ariaLabel ? { "aria-label": ariaLabel } : title ? { "aria-label": title } : {}),
  });
  b.disabled = !!disabled;
  if (onClick) b.addEventListener("click", onClick);
  return b;
}

function yxp2StageSetting(doc, stageKey, create = false) {
  if (!stageKey) return null;
  const arr = (doc.modules.courses.stage_settings ||= []);
  let s = arr.find((x) => x.stage_key === stageKey);
  if (!s && create) {
    s = { stage_key: stageKey, pending: false, pending_note: "" };
    arr.push(s);
  }
  return s || null;
}

function yxp2Kit(locked, mark, st, ui) {
  const actRefresh = (pulseTarget = null) => (ui ? ui.refreshLeftAndPreview(pulseTarget) : st?._shell && mark());
  const runDiscrete = (fn, pulseTarget = null) => {
    yxp2HistFlush(st);
    if (fn() === false) return false;
    yxp2HistCommit(st);
    mark({ skipHist: true, skipDraw: Boolean(ui) });
    actRefresh(pulseTarget);
    return true;
  };
  const inp = (parent, label, value, on, type = "text", attrs = {}) => {
    if (type === "date") {
      const picker = UI.dateControl({
        label,
        value: value || "",
        allowEmpty: true,
        disabled: locked,
        onChange: (v) => {
          yxp2HistFlush(st);
          on(v);
          yxp2HistCommit(st);
          mark({ skipHist: true });
        },
      });
      picker.element.classList.add("yxp-field", "yxp2-field", "yx-date-off");
      parent.append(picker.element);
      return picker.input || picker.trigger;
    }
    const i = type === "textarea" ? el("textarea", null, { rows: attrs.rows || "3", ...attrs }) : el("input", null, { type, ...attrs });
    i.value = value ?? "";
    i.disabled = locked;
    i.addEventListener(type === "month" ? "change" : "input", () => (on(i.value), mark()));
    const w = yxp2Field(label, i);
    parent.append(w);
    return i;
  };
  const num = (parent, label, value, on, attrs = {}) => inp(parent, label, value ?? "", (v) => on(v === "" ? null : Number(v)), "number", { step: "any", min: "0", ...attrs });
  const sel = (parent, label, value, opts, on) => {
    const s = el("select");
    for (const [k, t] of opts) s.append(el("option", t, { value: k }));
    s.value = value ?? "";
    s.disabled = locked;
    s.addEventListener("change", () => {
      yxp2HistFlush(st);
      on(s.value);
      yxp2HistCommit(st);
      mark({ skipHist: true });
    });
    const w = yxp2Field(label, s);
    parent.append(w);
    return s;
  };
  const pill = (parent, label, value, on, ro = locked, extraCls = "") => {
    const p = yxp2PillCheck(
      label,
      value,
      (checked) => {
        yxp2HistFlush(st);
        on(checked);
        yxp2HistCommit(st);
        mark({ skipHist: true });
      },
      ro,
      extraCls,
    );
    parent.append(p);
    return p;
  };
  const chk = (parent, label, value, on) => pill(parent, label, value, on, locked);
  const grid = (parent, cols = 2) => {
    const cls = cols === 3 ? "yxp2-grid-3" : cols === 12 ? "yxp2-grid-12" : "yxp-grid yxp2-grid-2";
    const g = el("div", null, { class: cls });
    parent.append(g);
    return g;
  };
  const group = (parent, caption = "", rightEl = null) => {
    const box = el("div", null, { class: "yxp2-form-group" });
    if (caption || rightEl) {
      const gh = el("div", null, { class: "yxp2-group-head" });
      if (caption) gh.append(el("span", caption, { class: "yxp2-group-label" }));
      if (rightEl) gh.append(rightEl);
      box.append(gh);
    }
    parent.append(box);
    return box;
  };
  // 紧凑操作簇：上移 / 下移 / 删除
  const ops = (arr, i, rerender, extra = [], beforeDelete = () => true, pulseFn = null, compactDel = true) => {
    const r = el("div", null, { class: "yxp2-ops yxp2-action-cluster" });
    if (locked) return r;
    const go = (fn, targetIdx = null) => () => {
      yxp2HistFlush(st);
      if (fn() !== false) {
        yxp2HistCommit(st);
        mark({ skipHist: true, skipDraw: Boolean(ui) });
        if (ui) ui.refreshLeftAndPreview(targetIdx != null && pulseFn ? pulseFn(targetIdx) : null);
        else rerender();
      }
    };
    const upBtn = yxp2ActBtn("↑", go(() => (i > 0 ? ([arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]) : false), i - 1), {
      icon: true,
      title: "上移",
      disabled: i <= 0,
    });
    const dnBtn = yxp2ActBtn("↓", go(() => (i < arr.length - 1 ? ([arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]) : false), i + 1), {
      icon: true,
      title: "下移",
      disabled: i >= arr.length - 1,
    });
    const delBtn = yxp2ActBtn(
      compactDel ? "×" : "删除",
      go(() => (beforeDelete() !== false ? arr.splice(i, 1) : false)),
      { danger: true, icon: compactDel, title: "删除" },
    );
    r.append(...extra, upBtn, dnBtn, delBtn);
    return r;
  };
  const bindSort = (container, rowSelector, arr, pulseFn = null) => {
    if (locked) return;
    yxp2BindDragSort(container, rowSelector, (fromIdx, toIdx) => {
      runDiscrete(
        () => yxp2MoveItem(arr, fromIdx, toIdx),
        pulseFn
          ? pulseFn(toIdx)
          : () => {
              const rows = container.isConnected ? [...container.querySelectorAll(":scope > " + rowSelector)] : [];
              return rows[toIdx] || null;
            },
      );
    });
  };
  const lines = (parent, label, arr, set, rows = "3") =>
    inp(parent, label + "（每行一条）", (arr || []).join("\n"), (v) => set(v.split("\n").map((x) => x.trim()).filter(Boolean)), "textarea", { rows });
  return { inp, num, sel, chk, pill, grid, group, ops, bindSort, runDiscrete, lines };
}

function yxp2Modules(left, st, locked, mark, rerender, ui) {
  const doc = st.doc,
    M = doc.modules,
    K = yxp2Kit(locked, mark, st, ui),
    openSet = yxp2EnsureOpenSet(st);
  const en = !!M.basic.english_enabled;
  const doRefresh = (keepScroll = true, pulse = null) => (ui ? ui.refreshLeft(keepScroll, pulse) : rerender());
  const doRefreshBoth = (pulse = null) => (ui ? ui.refreshLeftAndPreview(pulse) : rerender());

  const accTools = el("div", null, { class: "yxp2-acc-tools" });
  const accBtnCluster = el("div", null, { class: "yxp2-action-cluster" });
  accBtnCluster.append(
    yxp2ActBtn("收起全部", () => {
      openSet.clear();
      doRefresh(true);
    }),
    yxp2ActBtn("展开全部", () => {
      for (const k of doc.module_order) openSet.add(k);
      doRefresh(true);
    }),
  );
  accTools.append(accBtnCluster);
  if (!locked) accTools.append(el("span", "按住 ⠿ 拖动排序", { class: "v-muted yxp2-acc-hint" }));
  left.append(accTools);

  doc.module_order.forEach((key, idx) => {
    const mod = M[key],
      isBasic = key === "basic",
      open = openSet.has(key),
      isActive = st.activeMod === key;
    const box = el("section", null, {
      class: "yxp-acc" + (open ? " is-open" : "") + (isActive ? " is-active" : "") + (mod.visible === false ? " is-hidden" : ""),
      "data-left-mod": key,
      "data-plan-mod": key,
    });
    if (isBasic) box.dataset.dragPinned = "true";
    const head = el("div", null, { class: "yxp-acc-head yxp-acc-h" });
    if (!locked) {
      if (!isBasic) {
        const dh = yxp2DragHandle(false);
        if (dh) head.append(dh);
      } else {
        head.append(el("span", "·", { class: "yxp2-drag-spacer", "aria-hidden": "true", title: "基本信息固定置顶" }));
      }
    }
    const tgl = el("button", null, { type: "button", class: "yxp-acc-btn", "aria-expanded": String(open) });
    tgl.append(
      el("span", String(idx + 1).padStart(2, "0"), { class: "yx-num yxp-acc-num" }),
      el("strong", ("title" in mod && mod.title) || YXP2_MODS[key], { class: "yxp-acc-title" }),
      el("span", mod.visible === false ? "已隐藏" : yxp2ModSummary(doc, key), { class: "v-muted yxp-acc-sum", "data-mod-sum": key }),
      el("span", "▾", { class: "yxp-acc-chev", "aria-hidden": "true" }),
    );
    tgl.addEventListener("click", () => {
      if (open) {
        openSet.delete(key);
        doRefresh(true);
      } else if (ui) {
        ui.openAndFocusMod(key);
      } else {
        openSet.add(key);
        st.activeMod = key;
        rerender();
      }
    });
    head.append(tgl);
    const eye = el("button", null, {
      type: "button",
      class: "yxp-eye",
      "aria-pressed": String(mod.visible !== false),
      "aria-label": (mod.visible === false ? "给家长显示" : "不给家长显示") + "：" + YXP2_MODS[key],
      title: mod.visible === false ? "家长看不到，点一下显示" : "家长能看到，点一下隐藏",
    });
    eye.append(UI.icon("eye"));
    eye.disabled = locked;
    eye.addEventListener("click", () => {
      K.runDiscrete(() => {
        mod.visible = mod.visible === false;
      });
    });
    head.append(eye);
    box.append(head);
    if (open) {
      const b = el("div", null, { class: "yxp-acc-body" });
      if (!locked && !isBasic) {
        const metaRow = el("div", null, { class: "yxp2-sec-meta" });
        const bar = el("div", null, { class: "yxp2-sec-titlebar" });
        if ("title" in mod) {
          bar.append(el("span", "显示标题", { class: "yxp2-sec-micro" }));
          const ti = el("input", null, {
            type: "text",
            class: "yxp2-sec-title-input",
            value: mod.title ?? "",
            maxlength: "80",
            placeholder: YXP2_MODS[key],
            "aria-label": "显示标题",
          });
          ti.addEventListener("input", () => {
            mod.title = ti.value;
            const headTitle = head.querySelector(".yxp-acc-title");
            if (headTitle) headTitle.textContent = mod.title || YXP2_MODS[key];
            mark();
          });
          bar.append(ti);
        } else {
          bar.append(el("span", YXP2_MODS[key] + " · 版块顺序", { class: "yxp2-sec-micro is-fill" }));
        }
        const minIdx = doc.module_order[0] === "basic" ? 1 : 0;
        const mv = (d) => () => {
          const o = doc.module_order,
            j = idx + d;
          if (j < minIdx || j >= o.length) return;
          K.runDiscrete(() => {
            [o[idx], o[j]] = [o[j], o[idx]];
          }, key);
        };
        const moves = el("div", null, { class: "yxp2-sec-moves yxp2-action-cluster" });
        moves.append(
          yxp2ActBtn("↑", mv(-1), { icon: true, title: "上移版块", disabled: idx <= minIdx }),
          yxp2ActBtn("↓", mv(1), { icon: true, title: "下移版块", disabled: idx >= doc.module_order.length - 1 }),
        );
        bar.append(moves);
        metaRow.append(bar);
        b.append(metaRow);
      }
      yxp2Mod[key](b, st, K, locked, mark, doRefreshBoth, en, ui);
      box.append(b);
    }
    left.append(box);
  });

  if (!locked) {
    yxp2BindDragSort(left, ".yxp-acc", (fromIdx, toIdx) => {
      const o = doc.module_order;
      const offset = o[0] === "basic" ? 1 : 0;
      const movedKey = o[fromIdx + offset];
      K.runDiscrete(() => yxp2MoveItem(o, fromIdx + offset, toIdx + offset), movedKey);
    });
  }
}

function yxp2ContactCard(b, st, K, locked, mark, rerender) {
  const cbox = el("div", null, { class: "yxp2-card yxp2-subcard yxp2-contact-card", "data-left-item": "contact:card" });
  const gh = el("div", null, { class: "yxp2-group-head" });
  gh.append(el("span", "封底顾问名片（仅本方案生效）", { class: "yxp2-group-label" }));
  cbox.append(gh);
  const getC = () => st.doc.meta?.contact || {};
  const setC = (patch, discrete = false) => {
    if (discrete) yxp2HistFlush(st);
    st.doc.meta ||= {};
    const raw = { ...getC(), ...patch };
    const next = {};
    for (const k of ["name", "phone", "address", "qr_image_id"]) {
      if (raw[k] !== undefined && raw[k] !== null && raw[k] !== "") next[k] = raw[k];
    }
    if (Object.keys(next).length) st.doc.meta.contact = next;
    else delete st.doc.meta.contact;
    if (discrete) {
      yxp2HistCommit(st);
      mark({ skipHist: true });
    } else {
      mark();
    }
  };
  const cg = K.grid(cbox, 2);
  K.inp(cg, "顾问称呼", getC().name ?? "", (v) => setC({ name: v === "" ? null : v }), "text", { maxlength: "100", placeholder: me?.user?.name || "默认经办顾问" });
  K.inp(cg, "咨询电话 / 微信", getC().phone ?? "", (v) => setC({ phone: v === "" ? null : v }), "text", { maxlength: "100", placeholder: st.profile?.contact_phone || "默认机构电话" });
  K.inp(cbox, "本单校区地址", getC().address ?? "", (v) => setC({ address: v === "" ? null : v }), "text", { maxlength: "300", placeholder: st.profile?.address || "留空默认展示机构统一地址" });
  if (!locked) {
    const curQr = getC().qr_image_id || null;
    const autoQrSrc = !curQr ? st.brandQrUrl || (st.brandQr ? yxp2Media(st.brandQr) : null) : null;
    const mediaBar = el("div", null, { class: "yxp2-media-card" });
    if (curQr || autoQrSrc) {
      const thumb = el("img", null, { src: curQr ? yxp2Media(curQr) : autoQrSrc, alt: "顾问二维码", class: "yxp2-media-thumb" });
      mediaBar.append(thumb);
    } else {
      mediaBar.append(el("span", "码", { class: "yxp2-media-placeholder", "aria-hidden": "true" }));
    }
    mediaBar.append(el("span", curQr ? "已设专属咨询二维码" : autoQrSrc ? "已自动带入机构二维码" : "默认使用机构二维码", { class: "yxp2-media-caption" }));
    const qActs = el("div", null, { class: "yxp2-action-cluster" });
    qActs.append(
      yxp2ActBtn(curQr ? "更换二维码" : "上传二维码", () =>
        yxcPickImage(st, (id) => {
          setC({ qr_image_id: id }, true);
          rerender("contact:card");
        }),
      ),
      ...(curQr
        ? [
            yxp2ActBtn("恢复默认", () => {
              setC({ qr_image_id: null }, true);
              rerender("contact:card");
            }),
          ]
        : []),
    );
    mediaBar.append(qActs);
    cbox.append(mediaBar);
  }
  b.append(cbox);
}

const yxp2Mod = {
  basic(b, st, K, locked, mark, rerender) {
    const doc = st.doc,
      m = doc.modules.basic,
      sty = doc.style,
      meta = (doc.meta ||= {});
    meta.target ||= { node_key: null, month: null, text: "" };
    meta.budget ||= { amount: null, period: "unspecified", note: "" };

    // 分组 A：封面与标题
    const grpCover = K.group(b, "封面与标题");
    const subCover = el("div", null, { class: "yxp2-subcard" });
    const titleInp = K.inp(
      subCover,
      "方案主标题",
      doc.title || "",
      (v) => {
        doc.title = v;
        const barInp = st._shell?.querySelector(".yxv-title-input");
        if (barInp && barInp.value !== v) barInp.value = v;
      },
      "text",
      { maxlength: "200", placeholder: "如：专属声乐进阶学习方案" },
    );
    titleInp.classList.add("yxp2-strong-input");

    const pillRow = el("div", null, { class: "yxp2-pill-group" });
    K.pill(pillRow, "展示封面页", m.cover_visible, (v) => ((m.cover_visible = v), rerender()));
    K.pill(pillRow, "双语名称", m.english_enabled, (v) => ((m.english_enabled = v), rerender()));
    subCover.append(pillRow);

    if (m.cover_visible) {
      const cg = K.grid(subCover, 2);
      K.inp(cg, "封面眉题（如 声乐学习方案）", m.cover_eyebrow, (v) => (m.cover_eyebrow = v), "text", { maxlength: "200", placeholder: "如：声乐学习方案" });
      K.inp(cg, "封面副标题 / 寄语", m.cover_subtitle, (v) => (m.cover_subtitle = v), "text", { maxlength: "1000", placeholder: "选填：阶段周期或寄语" });

      const coverMedia = el("div", null, { class: "yxp2-media-card" });
      if (sty.cover_image_id) {
        coverMedia.append(el("img", null, { src: yxp2Media(sty.cover_image_id), alt: "封面配图", class: "yxp2-media-thumb" }));
      } else {
        coverMedia.append(el("span", "图", { class: "yxp2-media-placeholder", "aria-hidden": "true" }));
      }
      coverMedia.append(el("span", sty.cover_image_id ? "已设封面配图" : "未设封面配图（纯色画册风）", { class: "yxp2-media-caption" }));
      if (!locked) {
        const cActs = el("div", null, { class: "yxp2-action-cluster" });
        cActs.append(
          yxp2ActBtn(sty.cover_image_id ? "更换封面图" : "上传封面图", () =>
            yxcPickImage(st, (id) =>
              K.runDiscrete(() => {
                sty.cover_image_id = id;
              }, "basic"),
            ),
          ),
          ...(sty.cover_image_id
            ? [
                yxp2ActBtn(
                  "移除",
                  () =>
                    K.runDiscrete(() => {
                      sty.cover_image_id = null;
                    }, "basic"),
                  { danger: true },
                ),
              ]
            : []),
        );
        coverMedia.append(cActs);
      }
      subCover.append(coverMedia);
    }
    grpCover.append(subCover);

    // 分组 B：学员与规划参数
    const fillBtn =
      !locked && (st.student || st.partyName)
        ? yxp2ActBtn("从档案带入", () => {
            K.runDiscrete(() => {
              m.student_name = st.student?.name || st.partyName || m.student_name;
              if (st.student?.grade) m.grade = st.student.grade;
              if (st.student?.direction) m.direction = st.student.direction;
            });
          })
        : null;
    const grpParam = K.group(b, "学员与规划参数", fillBtn);
    const subParam = el("div", null, { class: "yxp2-subcard" });
    const gStudent = K.grid(subParam, 2);
    K.inp(gStudent, "学员姓名", m.student_name, (v) => (m.student_name = v), "text", { maxlength: "100", placeholder: "仅用于本方案展示" });
    K.inp(gStudent, "年级", m.grade, (v) => (m.grade = v), "text", { maxlength: "100", placeholder: "如：初二 / 高一" });
    const gDir = K.grid(subParam, 2);
    K.inp(gDir, "方案日期", m.plan_date || "", (v) => (m.plan_date = v || null), "date");
    K.inp(gDir, "专业方向", m.direction, (v) => (m.direction = v), "text", { maxlength: "200", placeholder: "如：钢琴 / 声乐艺考" });
    if (m.english_enabled) K.inp(subParam, "英文专业方向", m.direction_en, (v) => (m.direction_en = v), "text", { maxlength: "200", placeholder: "e.g. Classical Piano" });

    const gPlan = K.grid(subParam, 2);
    const startMonthInp = K.inp(
      gPlan,
      "起始月份",
      meta.start_month || "",
      (v) => {
        if (/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(v)) meta.start_month = v;
        else startMonthInp.value = meta.start_month || "";
      },
      "month",
    );
    K.inp(gPlan, "目标月份（选填）", meta.target?.month || "", (v) => (meta.target = { ...(meta.target || { node_key: null, text: "" }), month: v || null }), "month");

    const gTarget = K.grid(subParam, 2);
    K.inp(gTarget, "目标档位", meta.target?.text || "", (v) => (meta.target = { ...(meta.target || { node_key: null, month: null }), text: v }), "text", { maxlength: "1000", placeholder: "如：英皇 8 级优秀" });
    K.num(gTarget, "预算参考(元)", meta.budget?.amount, (v) => {
      const nextPeriod = meta.budget?.period || "unspecified";
      meta.budget = { ...(meta.budget || { period: nextPeriod, note: "" }), amount: v };
      meta.budget_cap = nextPeriod === "total" ? (v ?? null) : null;
    });
    grpParam.append(subParam);

    yxp2ContactCard(b, st, K, locked, mark, rerender);
  },
  assessment(b, st, K, locked, mark, rerender) {
    const m = st.doc.modules.assessment;
    const addDimBtn =
      !locked && m.scores.length < 20
        ? yxp2ActBtn("＋ 添加维度", () =>
            K.runDiscrete(() => {
              m.scores.push({ id: yxp2Tmp("sc"), label: "", value: null, max: 5 });
            }, "score:" + m.scores.length),
          )
        : null;
    const grpDim = K.group(b, "能力维度评分（可选）", addDimBtn);
    const dimCard = el("div", null, { class: "yxp2-subcard" });
    if (m.scores.length) {
      const scRows = el("div", null, { class: "yxp2-list yxp2-dim-list" });
      m.scores.forEach((x, i) => {
        const r = el("div", null, { class: "yxp2-dim-row", "data-left-item": "score:" + i });
        const dh = yxp2DragHandle(locked);
        if (dh) r.append(dh);
        const nmInp = el("input", null, {
          type: "text",
          class: "yxp2-dim-name",
          value: x.label ?? "",
          maxlength: "50",
          placeholder: "维度（如：音准节奏）",
          "aria-label": "评分维度",
        });
        nmInp.disabled = locked;
        nmInp.addEventListener("input", () => ((x.label = nmInp.value), mark()));

        const scoreBox = el("div", null, { class: "yxp2-dim-score" });
        const valInp = el("input", null, {
          type: "number",
          class: "yxp2-dim-val",
          value: x.value ?? "",
          min: "0",
          max: String(x.max || 100),
          step: "any",
          placeholder: "得分",
          "aria-label": "得分",
        });
        valInp.disabled = locked;
        valInp.addEventListener("input", () => {
          const raw = valInp.value === "" ? null : Number(valInp.value);
          x.value = raw != null && x.max != null && raw > x.max ? x.max : raw;
          mark();
        });
        const sep = el("span", "/", { class: "yxp2-dim-sep", "aria-hidden": "true" });
        const maxInp = el("input", null, {
          type: "number",
          class: "yxp2-dim-max",
          value: x.max ?? 5,
          min: "1",
          max: "100",
          step: "1",
          placeholder: "满分",
          "aria-label": "满分",
        });
        maxInp.disabled = locked;
        maxInp.addEventListener("input", () => {
          const mx = maxInp.value === "" ? 5 : Math.max(1, Math.min(100, Number(maxInp.value)));
          x.max = mx;
          valInp.max = String(mx);
          if (x.value != null && x.value > mx) {
            x.value = mx;
            valInp.value = String(mx);
          }
          mark();
        });
        scoreBox.append(valInp, sep, maxInp);

        r.append(nmInp, scoreBox, K.ops(m.scores, i, rerender, [], () => true, (idx) => "score:" + idx, true));
        scRows.append(r);
      });
      K.bindSort(scRows, ".yxp2-dim-row", m.scores, (idx) => "score:" + idx);
      dimCard.append(scRows);
    } else {
      dimCard.append(el("p", "暂无维度评分，点右上角「＋ 添加维度」可展示可视化评分条。", { class: "v-muted yxp2-empty-hint" }));
    }
    K.inp(dimCard, "特征亮点标签（逗号分隔）", m.tags.join("，"), (v) => (m.tags = v.split(/[,，、]/).map((x) => x.trim()).filter(Boolean).slice(0, 30)), "text", {
      placeholder: "如：乐感敏锐，识谱扎实，手型待巩固",
    });
    grpDim.append(dimCard);

    const grpDiag = K.group(b, "综合测评诊断");
    const diagCard = el("div", null, { class: "yxp2-subcard" });
    K.inp(diagCard, "诊断正文（支持 **加粗** 与 - 列表）", m.text, (v) => (m.text = v), "textarea", {
      rows: "7",
      maxlength: "12000",
      placeholder: "结合体验课或测评表现，总结学员现阶段优势与核心突破点…",
    });
    grpDiag.append(diagCard);
  },
  strategy(b, st, K) {
    const m = st.doc.modules.strategy;
    const grp = K.group(b, "培养策略与升学建议");
    const sub = el("div", null, { class: "yxp2-subcard" });
    K.inp(sub, "策略说明（支持 **加粗** 与 - 列表）", m.text, (v) => (m.text = v), "textarea", {
      rows: "8",
      maxlength: "12000",
      placeholder: "阐述阶段推进逻辑、日常练习频次要求及家校配合建议…",
    });
    grp.append(sub);
  },
  path(b, st, K, locked, mark, rerender, _en, ui) {
    const P = st.doc.modules.path,
      C = Object.fromEntries((st.doc.computed?.stages || []).map((x) => [x.key, x]));
    const stageList = el("div", null, { class: "yxp2-list" });
    P.stages.forEach((sg, i) => {
      const stageItemKey = "stage:" + sg.key;
      const card = el("div", null, {
        class: "yxp-stage yxp2-card yxp2-subcard yxp2-stage-card",
        "data-left-item": stageItemKey,
        "data-plan-stage": sg.key,
      });
      const head = el("div", null, { class: "yxp-stage-head yxp2-stage-head" });
      const dh = yxp2DragHandle(locked);
      if (dh) head.append(dh);
      head.append(el("span", "阶段 " + (i + 1), { class: "yxp2-stage-badge" }));
      const nmInp = el("input", null, {
        type: "text",
        class: "yxp2-stage-name",
        value: sg.name ?? "",
        maxlength: "100",
        placeholder: "阶段名称（如：基础夯实期）",
        "aria-label": "阶段名称",
      });
      nmInp.disabled = locked;
      nmInp.addEventListener("input", () => ((sg.name = nmInp.value), mark()));
      head.append(
        nmInp,
        el("span", C[sg.key]?.months ? C[sg.key].months + " 个月 · " + (C[sg.key].weeks_display ?? "—") + " 周" : "", {
          class: "v-muted yxp2-stage-dur",
          "data-path-stage-sum": sg.key,
        }),
        K.ops(
          P.stages,
          i,
          rerender,
          [],
          () => {
            if (yxp2DeleteStage(st.doc, sg.key)) return true;
            notice("请先移走或删除该阶段的课程，再删除阶段。");
            return false;
          },
          (idx) => "stage:" + (P.stages[idx]?.key || sg.key),
          true,
        ),
      );
      card.append(head);

      if (st.types.length && !locked) {
        const presetBar = el("div", null, { class: "yxp2-line-originbar" });
        presetBar.append(el("span", "阶段模板", { class: "yxp2-sec-micro" }));
        const s = el("select", null, { "aria-label": "按机构阶段类型带入", class: "yxp2-mini yxp2-mini-select" });
        s.append(el("option", "带入机构阶段预设…", { value: "" }));
        for (const t of st.types) s.append(el("option", t.name, { value: t.id }));
        s.addEventListener("change", () => {
          const t = st.types.find((x) => x.id === s.value);
          if (!t) return;
          K.runDiscrete(() => {
            sg.stage_type_id = t.id;
            sg.name = sg.name || t.name;
            if (!sg.goals.length && t.goals?.length) sg.goals = [...t.goals];
          }, stageItemKey);
        });
        presetBar.append(s);
        card.append(presetBar);
      }

      const gMonths = K.grid(card, 2);
      K.inp(gMonths, "开始月份", sg.start_month || "", (v) => (sg.start_month = v || null), "month");
      K.inp(gMonths, "结束月份", sg.end_month || "", (v) => (sg.end_month = v || null), "month");

      const gWeeks = K.grid(card, 2);
      K.num(gWeeks, "手填周数（选填）", sg.teaching_weeks, (v) => (sg.teaching_weeks = v), { min: "1", step: "1", placeholder: "默认按月折算" });
      K.inp(gWeeks, "周数说明", sg.weeks_note, (v) => (sg.weeks_note = v), "text", { maxlength: "500", placeholder: "手填周数时必填原因" });

      K.lines(card, "阶段培养目标", sg.goals, (v) => (sg.goals = v.slice(0, 30)), "2");

      // 阶段内里程碑小节点
      const ndWrap = el("div", null, { class: "yxp2-stage-nodes" });
      const ndHead = el("div", null, { class: "yxp2-group-head" });
      ndHead.append(el("span", "阶段内节点（汇报 / 集训）", { class: "yxp2-group-label" }));
      if (!locked && sg.nodes.length < 50) {
        ndHead.append(
          yxp2ActBtn("＋ 加节点", () =>
            K.runDiscrete(() => {
              sg.nodes.push({ id: yxp2Tmp("nd"), date: null, name: "", note: "" });
            }, stageItemKey),
          ),
        );
      }
      ndWrap.append(ndHead);
      if (sg.nodes.length) {
        const ndRows = el("div", null, { class: "yxp2-list" });
        sg.nodes.forEach((x, k) => {
          const r = el("div", null, { class: "yxp2-ms-mini-row" });
          const ndh = yxp2DragHandle(locked);
          if (ndh) r.append(ndh);
          const gNd = K.grid(r, 2);
          K.inp(gNd, "日期", x.date || "", (v) => (x.date = v || null), "date");
          K.inp(gNd, "节点名称", x.name, (v) => (x.name = v), "text", { maxlength: "200", placeholder: "如：学期汇报演出" });
          const ndFoot = el("div", null, { class: "yxp2-ms-mini-foot" });
          const noteInp = el("input", null, {
            type: "text",
            class: "yxp2-note-compact",
            value: x.note ?? "",
            maxlength: "1000",
            placeholder: "备注（选填）",
            "aria-label": "节点备注",
          });
          noteInp.disabled = locked;
          noteInp.addEventListener("input", () => ((x.note = noteInp.value), mark()));
          ndFoot.append(noteInp, K.ops(sg.nodes, k, rerender, [], () => true, null, true));
          r.append(ndFoot);
          ndRows.append(r);
        });
        K.bindSort(ndRows, ".yxp2-ms-mini-row", sg.nodes);
        ndWrap.append(ndRows);
      }
      card.append(ndWrap);

      // 底部：本阶段课程待定胶囊开关
      const curSet = yxp2StageSetting(st.doc, sg.key, false);
      const foot = el("div", null, { class: "yxp2-line-footer yxp2-stage-foot" });
      const pillBox = el("div", null, { class: "yxp2-pill-group" });
      pillBox.append(
        yxp2PillCheck(
          "本阶段课程待定",
          !!curSet?.pending,
          (checked) => {
            K.runDiscrete(() => {
              const sObj = yxp2StageSetting(st.doc, sg.key, true);
              sObj.pending = checked;
            }, stageItemKey);
          },
          locked,
        ),
      );
      foot.append(pillBox);
      card.append(foot);
      if (curSet?.pending) {
        K.inp(card, "待定说明（展示给家长）", curSet.pending_note, (v) => (curSet.pending_note = v), "text", {
          maxlength: "2000",
          placeholder: "如：视上一阶段掌握进度动态排课",
        });
      }
      stageList.append(card);
    });
    K.bindSort(stageList, ".yxp-stage", P.stages, (idx) => "stage:" + P.stages[idx]?.key);
    b.append(stageList);
    if (!locked) {
      const addBar = el("div", null, { class: "yxp2-add-bar" });
      addBar.append(
        button("按机构规则排阶段", () => yxp2Skeleton(st, mark, rerender, ui)),
        button("＋ 新增阶段", () => {
          const last = P.stages[P.stages.length - 1];
          const sm = last?.end_month ? yxp2AddMonth(last.end_month, 1) : st.doc.meta?.start_month || null;
          const newKey = yxp2Tmp("stage");
          K.runDiscrete(() => {
            P.stages.push({ key: newKey, name: "新阶段", stage_type_id: null, start_month: sm, end_month: null, teaching_weeks: null, weeks_note: "", goals: [], nodes: [], node_tags: [] });
          }, "stage:" + newKey);
        }),
      );
      b.append(addBar);
    }
  },
  timeline(b, st, K, locked, mark, rerender) {
    const T = st.doc.modules.timeline;
    const tlList = el("div", null, { class: "yxp2-list" });
    T.items.forEach((x, i) => {
      const tlId = "tl:" + (x.id || i);
      const card = el("div", null, { class: "yxp2-card yxp2-subcard yxp2-ms-card", "data-left-item": tlId });
      const head = el("div", null, { class: "yxp2-ms-head" });
      const dh = yxp2DragHandle(locked);
      if (dh) head.append(dh);
      head.append(el("span", "#" + (i + 1), { class: "yxp2-ms-idx" }));
      const nmInp = el("input", null, {
        type: "text",
        class: "yxp2-ms-title",
        value: x.name ?? "",
        maxlength: "200",
        placeholder: "关键节点名称（如：英皇五级考级 / 年度音乐会）",
        "aria-label": "节点事件名称",
      });
      nmInp.disabled = locked;
      nmInp.addEventListener("input", () => ((x.name = nmInp.value), mark()));
      head.append(nmInp, K.ops(T.items, i, rerender, [], () => true, (idx) => "tl:" + (T.items[idx]?.id || idx), true));
      card.append(head);

      const g = K.grid(card, 2);
      K.inp(g, "节点日期", x.date || "", (v) => (x.date = v || null), "date");
      K.sel(g, "节点类型", x.type, Object.entries(YXP2_TL), (v) => (x.type = v));

      const noteInp = el("input", null, {
        type: "text",
        class: "yxp2-note-compact",
        value: x.note ?? "",
        maxlength: "2000",
        placeholder: "选填备注：报名截止、曲目要求或备赛重点",
        "aria-label": "节点备注",
      });
      noteInp.disabled = locked;
      noteInp.addEventListener("input", () => ((x.note = noteInp.value), mark()));
      card.append(noteInp);
      tlList.append(card);
    });
    K.bindSort(tlList, ".yxp2-card", T.items, (idx) => "tl:" + (T.items[idx]?.id || idx));
    b.append(tlList);
    if (!locked) {
      const r = el("div", null, { class: "yxp2-add-bar" });
      r.append(
        button("＋ 添加节点", () => {
          const nid = yxp2Tmp("tl");
          K.runDiscrete(() => {
            T.items.push({ id: nid, date: null, name: "", type: "other", note: "", source_key: null });
          }, "tl:" + nid);
        }),
      );
      const cal = st.calendar?.items || [];
      if (cal.length) {
        const s = el("select", null, { "aria-label": "从机构节点日历带入", class: "yxp2-mini yxp2-mini-select" });
        s.append(el("option", "从机构日历带入…", { value: "" }));
        for (const c of cal) s.append(el("option", c.name + (c.date ? " · " + c.date : ""), { value: c.key }));
        s.addEventListener("change", () => {
          const c = cal.find((x) => x.key === s.value);
          if (!c) return;
          const nid = yxp2Tmp("tl");
          K.runDiscrete(() => {
            T.items.push({ id: nid, date: c.date || null, name: c.name, type: YXP2_TL[c.type] ? c.type : "other", note: "", source_key: c.key });
          }, "tl:" + nid);
        });
        r.append(s);
      }
      b.append(r);
    }
  },
  courses: (...a) => yxp2Courses(...a),
  teachers(b, st, K, locked, mark, rerender) {
    const T = st.doc.modules.teachers;
    const grpList = el("div", null, { class: "yxp2-list" });
    T.groups.forEach((g, gi) => {
      const card = el("div", null, { class: "yxp2-card yxp2-subcard yxp2-role-card" });
      const h = el("div", null, { class: "yxp2-role-head" });
      const gdh = yxp2DragHandle(locked);
      if (gdh) h.append(gdh);
      const roleInp = el("input", null, {
        type: "text",
        class: "yxp2-role-input",
        value: g.role ?? "",
        maxlength: "100",
        placeholder: "导师组别（如：声乐主专业导师 / 艺术指导）",
        "aria-label": "导师角色组别",
      });
      roleInp.disabled = locked;
      roleInp.addEventListener("input", () => ((g.role = roleInp.value), mark()));
      h.append(roleInp, K.ops(T.groups, gi, rerender, [], () => true, null, true));
      card.append(h);

      const memList = el("div", null, { class: "yxp2-list" });
      g.members.forEach((p, pi) => {
        const tId = "teacher:" + (p.id || pi);
        const pc = el("div", null, { class: "yxp2-sub yxp2-subcard yxp2-teacher-card", "data-left-item": tId });
        const topBar = el("div", null, { class: "yxp2-teacher-head" });
        const mdh = yxp2DragHandle(locked);
        if (mdh) topBar.append(mdh);

        const avatar = el("div", null, { class: "yxp2-avatar-badge" });
        if (p.photo_image_id) {
          avatar.append(el("img", null, { src: yxp2Media(p.photo_image_id), alt: p.name || "导师照片" }));
        } else {
          avatar.append(el("span", Array.from(String(p.name || "").trim())[0] || "师", { "aria-hidden": "true" }));
        }
        const namePreview = el("strong", p.name || "导师 " + (pi + 1), { class: "yxp2-teacher-name-preview" });
        topBar.append(avatar, namePreview);

        const photoExtras = [];
        if (!locked) {
          photoExtras.push(
            yxp2ActBtn(p.photo_image_id ? "换图" : "传图", () =>
              yxcPickImage(st, (id) =>
                K.runDiscrete(() => {
                  p.photo_image_id = id;
                }, tId),
              ),
            ),
          );
          if (p.photo_image_id) {
            photoExtras.push(
              yxp2ActBtn("删图", () =>
                K.runDiscrete(() => {
                  p.photo_image_id = null;
                }, tId),
              ),
            );
          }
        }
        topBar.append(K.ops(g.members, pi, rerender, photoExtras, () => true, (idx) => "teacher:" + (g.members[idx]?.id || idx), true));
        pc.append(topBar);

        const r = K.grid(pc, 2);
        K.inp(
          r,
          "教师姓名",
          p.name,
          (v) => {
            p.name = v;
            namePreview.textContent = v || "导师 " + (pi + 1);
            if (!p.photo_image_id && avatar.firstChild) avatar.firstChild.textContent = Array.from(String(v || "").trim())[0] || "师";
          },
          "text",
          { maxlength: "100", placeholder: "如：林知夏" },
        );
        K.inp(r, "教学头衔 / 教龄", p.title, (v) => (p.title = v), "text", { maxlength: "200", placeholder: "如：旅欧青年女高音 · 8年教龄" });
        K.inp(pc, "履历与教学特色", p.introduction, (v) => (p.introduction = v), "textarea", {
          rows: "3",
          maxlength: "12000",
          placeholder: "毕业院校、演出获奖经历及授课风格…",
        });

        const foot = el("div", null, { class: "yxp2-line-footer" });
        const pills = el("div", null, { class: "yxp2-pill-group" });
        K.pill(pills, "标为「拟派」导师", p.proposed, (v) => (p.proposed = v));
        foot.append(pills);
        pc.append(foot);
        memList.append(pc);
      });
      K.bindSort(memList, ".yxp2-sub", g.members, (idx) => "teacher:" + (g.members[idx]?.id || idx));
      card.append(memList);
      if (!locked && T.groups.reduce((n, x) => n + x.members.length, 0) < 60) {
        const r = el("div", null, { class: "yxp2-add-bar" });
        r.append(
          yxp2ActBtn("＋ 手填导师", () => {
            const tid = yxp2Tmp("tm");
            K.runDiscrete(() => {
              g.members.push({ id: tid, teacher_id: null, name: "", title: "", introduction: "", photo_image_id: null, proposed: false });
            }, "teacher:" + tid);
          }),
        );
        if (st.teachers.length) {
          const s = el("select", null, { "aria-label": "从系统老师带入", class: "yxp2-mini yxp2-mini-select" });
          s.append(el("option", "从机构师资库带入…", { value: "" }));
          for (const t of st.teachers) s.append(el("option", t.name, { value: t.id }));
          s.addEventListener("change", () => {
            const t = st.teachers.find((x) => x.id === s.value);
            if (!t) return;
            const profT = (st.profile?.teachers || []).find((pt) => pt.teacher_id === t.id || (pt.name && pt.name === t.name));
            const tid = yxp2Tmp("tm");
            K.runDiscrete(() => {
              g.members.push({
                id: tid,
                teacher_id: t.id,
                name: t.name,
                title: t.title || profT?.title || "",
                introduction: t.bio || t.introduction || profT?.introduction || profT?.bio || "",
                photo_image_id: profT?.photo_image_id || null,
                proposed: false,
              });
            }, "teacher:" + tid);
          });
          r.append(s);
        }
        card.append(r);
      }
      grpList.append(card);
    });
    K.bindSort(grpList, ".yxp2-card", T.groups);
    b.append(grpList);
    if (!locked) {
      const addBar = el("div", null, { class: "yxp2-add-bar" });
      addBar.append(button("＋ 新增导师角色组", () => K.runDiscrete(() => T.groups.push({ id: yxp2Tmp("tg"), role: "", members: [] }))));
      b.append(addBar);
    }
  },
  fees: (...a) => yxp2Fees(...a),
  goals(b, st, K, locked, mark, rerender, en) {
    const G = st.doc.modules.goals;
    const grpList = el("div", null, { class: "yxp2-list" });
    G.groups.forEach((g, gi) => {
      const goalId = "goal:" + (g.id || gi);
      const card = el("div", null, { class: "yxp2-card yxp2-subcard yxp2-role-card", "data-left-item": goalId });
      const h = el("div", null, { class: "yxp2-role-head" });
      const gdh = yxp2DragHandle(locked);
      if (gdh) h.append(gdh);
      const grpInp = el("input", null, {
        type: "text",
        class: "yxp2-role-input",
        value: g.title ?? "",
        maxlength: "100",
        placeholder: "目标分组（如：冲刺院校 / 考级目标）",
        "aria-label": "目标分组标题",
      });
      grpInp.disabled = locked;
      grpInp.addEventListener("input", () => ((g.title = grpInp.value), mark()));
      h.append(grpInp, K.ops(G.groups, gi, rerender, [], () => true, (idx) => "goal:" + (G.groups[idx]?.id || idx), true));
      card.append(h);

      const itemList = el("div", null, { class: "yxp2-list" });
      g.items.forEach((x, k) => {
        const r = el("div", null, { class: "yxp2-sub yxp2-subcard yxp2-goal-card" });
        const topBar = el("div", null, { class: "yxp2-ms-head" });
        const idh = yxp2DragHandle(locked);
        if (idh) topBar.append(idh);
        topBar.append(el("span", "#" + (k + 1), { class: "yxp2-ms-idx" }));
        const nmInp = el("input", null, {
          type: "text",
          class: "yxp2-ms-title",
          value: x.name ?? "",
          maxlength: "200",
          placeholder: "院校或考级目标名称",
          "aria-label": "目标名称",
        });
        nmInp.disabled = locked;
        nmInp.addEventListener("input", () => ((x.name = nmInp.value), mark()));
        topBar.append(nmInp, K.ops(g.items, k, rerender, [], () => true, null, true));
        r.append(topBar);

        const gg = K.grid(r, 2);
        K.inp(gg, "目标档次", x.tier, (v) => (x.tier = v), "text", { maxlength: "50", placeholder: "冲刺 / 主申 / 保底" });
        if (en) {
          K.inp(gg, "英文名", x.name_en, (v) => (x.name_en = v), "text", { maxlength: "200", placeholder: "English Name" });
          K.inp(r, "备注说明", x.note, (v) => (x.note = v), "text", { maxlength: "2000", placeholder: "选填：专业要求或曲目说明" });
        } else {
          K.inp(gg, "备注说明", x.note, (v) => (x.note = v), "text", { maxlength: "2000", placeholder: "选填：录取或曲目要求" });
        }
        itemList.append(r);
      });
      K.bindSort(itemList, ".yxp2-sub", g.items);
      card.append(itemList);
      if (!locked && g.items.length < 100) {
        const addItemBar = el("div", null, { class: "yxp2-add-bar" });
        addItemBar.append(
          yxp2ActBtn("＋ 添加目标项", () =>
            K.runDiscrete(() => {
              g.items.push({ id: yxp2Tmp("gl"), name: "", name_en: "", tier: "", note: "" });
            }, goalId),
          ),
        );
        card.append(addItemBar);
      }
      grpList.append(card);
    });
    K.bindSort(grpList, ".yxp2-card", G.groups, (idx) => "goal:" + (G.groups[idx]?.id || idx));
    b.append(grpList);
    if (!locked && G.groups.length < 30) {
      const addGrpBar = el("div", null, { class: "yxp2-add-bar" });
      addGrpBar.append(
        button("＋ 新增目标分组", () => {
          const gid = yxp2Tmp("gg");
          K.runDiscrete(() => {
            G.groups.push({ id: gid, title: "", items: [] });
          }, "goal:" + gid);
        }),
      );
      b.append(addGrpBar);
    }
  },
  photos(b, st, K, locked, mark, rerender) {
    const Ph = st.doc.modules.photos;
    const pgList = el("div", null, { class: "yxp2-list" });
    Ph.pages.forEach((p, i) => {
      const pgId = "photo:" + (p.id || i);
      const card = el("div", null, { class: "yxp2-card yxp2-subcard", "data-left-item": pgId });
      const topBar = el("div", null, { class: "yxp2-ms-head" });
      const dh = yxp2DragHandle(locked);
      if (dh) topBar.append(dh);
      topBar.append(
        el("span", "照片页 " + (i + 1), { class: "yxp2-stage-badge" }),
        el("span", p.image_ids.length + " / 8 张", { class: "v-muted yxp2-stage-dur" }),
        K.ops(Ph.pages, i, rerender, [], () => true, (idx) => "photo:" + (Ph.pages[idx]?.id || idx), true),
      );
      card.append(topBar);
      const g = K.grid(card, 2);
      K.inp(g, "页标题", p.title, (v) => (p.title = v), "text", { maxlength: "100", placeholder: "如：校区环境与演出剪影" });
      K.sel(g, "网格版式", p.layout, [["grid_2x3", "2 列大图"], ["grid_3x3", "3 列紧凑"]], (v) => ((p.layout = v), rerender(pgId)));
      if (p.image_ids.length) {
        const strip = el("div", null, { class: "yxp2-thumbs" });
        p.image_ids.forEach((id, k) => {
          const t = el("figure");
          t.append(el("img", null, { src: yxp2Media(id), alt: "照片 " + (k + 1) }));
          if (!locked) {
            const x = el("button", "✕", { type: "button", "aria-label": "去掉这张" });
            x.addEventListener("click", () => K.runDiscrete(() => p.image_ids.splice(k, 1), pgId));
            t.append(x);
          }
          strip.append(t);
        });
        card.append(strip);
      }
      if (!locked && p.image_ids.length < 8) {
        const addImgBar = el("div", null, { class: "yxp2-add-bar" });
        addImgBar.append(
          yxp2ActBtn("＋ 从图库选照片", () =>
            yxcPickImage(st, (id) =>
              p.image_ids.includes(id)
                ? notice("这张已经在这一页了")
                : K.runDiscrete(() => p.image_ids.push(id), pgId),
            ),
          ),
        );
        card.append(addImgBar);
      }
      pgList.append(card);
    });
    K.bindSort(pgList, ".yxp2-card", Ph.pages, (idx) => "photo:" + (Ph.pages[idx]?.id || idx));
    b.append(pgList);
    if (!locked && Ph.pages.length < 20) {
      const addPgBar = el("div", null, { class: "yxp2-add-bar" });
      addPgBar.append(
        button("＋ 新增照片页", () => {
          const pid = yxp2Tmp("pg");
          K.runDiscrete(() => Ph.pages.push({ id: pid, title: "", layout: "grid_2x3", image_ids: [] }), "photo:" + pid);
        }),
      );
      b.append(addPgBar);
    }
  },
  about(b, st, K, locked, mark, rerender) {
    const A = st.doc.modules.about;
    const grp = K.group(b, "机构实力与简介");
    const sub = el("div", null, { class: "yxp2-subcard" });
    const pillRow = el("div", null, { class: "yxp2-pill-group" });
    K.pill(pillRow, "自定义本方案机构介绍（不勾选则沿用机构档案）", A.text != null, (v) => ((A.text = v ? A.text ?? "" : null), rerender()));
    sub.append(pillRow);
    if (A.text != null) {
      K.inp(sub, "机构介绍正文", A.text, (v) => (A.text = v), "textarea", {
        rows: "5",
        maxlength: "12000",
        placeholder: "支持 **加粗** 与 - 列表，介绍机构教学理念、教研体系与办学成果…",
      });
    }
    const imgHead = el("div", null, { class: "yxp2-group-head" });
    imgHead.append(el("span", "机构环境与荣誉配图", { class: "yxp2-group-label" }));
    if (!locked) {
      imgHead.append(
        yxp2ActBtn("＋ 从图库加图", () =>
          yxcPickImage(st, (id) =>
            K.runDiscrete(() => {
              (A.image_ids ||= []).push(id);
            }),
          ),
        ),
      );
    }
    sub.append(imgHead);
    if ((A.image_ids || []).length) {
      const strip = el("div", null, { class: "yxp2-thumbs" });
      (A.image_ids || []).forEach((id, k) => {
        const t = el("figure");
        t.append(el("img", null, { src: yxp2Media(id), alt: "图片 " + (k + 1) }));
        if (!locked) {
          const x = el("button", "✕", { type: "button", "aria-label": "去掉这张" });
          x.addEventListener("click", () => K.runDiscrete(() => A.image_ids.splice(k, 1)));
          t.append(x);
        }
        strip.append(t);
      });
      sub.append(strip);
    }
    grp.append(sub);
  },
};
function yxp2AddMonth(m, n) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
}

// 课程计划：按 阶段 → 分组 → 课程 显示；库课程带入价目表价格，自由课程手填单价或标“价格另议”。
function yxp2Courses(b, st, K, locked, mark, rerender, en) {
  const doc = st.doc,
    Cm = doc.modules.courses,
    stages = doc.modules.path.stages,
    CL = Object.fromEntries((doc.computed?.lines || []).map((x) => [x.line_id, x])),
    CS = Object.fromEntries((doc.computed?.stages || []).map((x) => [x.key, x]));
  const sections = [...stages.map((s) => [s.key, s.name || "未命名阶段"]), [null, stages.length ? "未分阶段课程" : "课程列表（也可先在「学习路径」排阶段）"]];
  for (const [key, name] of sections) {
    const lines = Cm.lines.filter((l) => (l.stage_key ?? null) === key);
    const groups = Cm.groups.filter((g) => (g.stage_key ?? null) === key);
    if (key === null && !lines.length && !groups.length && stages.length) continue;
    const sec = el("div", null, {
      class: "yxp2-card yxp2-subcard yxp2-csec",
      ...(key ? { "data-left-item": "stage:" + key, "data-plan-stage": key } : {}),
    });
    const cs = key ? CS[key] : doc.computed?.unassigned;
    const curSet = key ? yxp2StageSetting(doc, key, false) : null;
    const head = el("div", null, { class: "yxp-stage-head yxp2-csec-head" });
    head.append(
      el("strong", name, { class: "yxp2-csec-title" }),
      el("span", cs ? (cs.units ?? cs.known_units ?? 0) + " 课时 · " + (cs.amount != null ? yxp2Money(cs.amount) : "已确定 " + yxp2Money(cs.known_amount)) : "", {
        class: "v-muted yxp2-csec-sum",
        "data-stage-sum": key || "__unassigned",
      }),
    );
    if (key) {
      head.append(
        yxp2PillCheck(
          "待定",
          !!curSet?.pending,
          (checked) => {
            K.runDiscrete(() => {
              const sObj = yxp2StageSetting(doc, key, true);
              sObj.pending = checked;
            }, "stage:" + key);
          },
          locked,
        ),
      );
    }
    sec.append(head);
    if (key && curSet?.pending) {
      K.inp(sec, "待定说明（家长可见）", curSet.pending_note, (v) => (curSet.pending_note = v), "text", {
        maxlength: "2000",
        placeholder: "如：根据上一阶段考评进度再确定具体排课",
      });
    }
    const drawSubsetBox = (subset) => {
      const lbox = el("div", null, { class: "yxp2-list yxp2-lines-box" });
      subset.forEach((ln, idx) => lbox.append(yxp2Line(st, ln, K, locked, mark, rerender, en, CL[ln.line_id], groups, subset, idx)));
      if (!locked && subset.length > 1) {
        yxp2BindDragSort(lbox, ".yxp2-line", (fromIdx, toIdx) => {
          const movedLine = subset[fromIdx];
          K.runDiscrete(() => yxp2MoveSubsetItem(Cm.lines, subset, fromIdx, toIdx), movedLine ? "line:" + movedLine.line_id : null);
        });
      }
      if (subset.length) sec.append(lbox);
    };
    const loose = lines.filter((l) => !l.group_id || !groups.some((g) => g.id === l.group_id));
    drawSubsetBox(loose);
    for (const g of groups) {
      const gh = el("div", null, { class: "yxp2-ghead" });
      const gi = el("input", null, { type: "text", value: g.name, placeholder: "分组名称（如：主修核心课 / 素养辅修课）", "aria-label": "分组名", maxlength: "100" });
      gi.disabled = locked;
      gi.addEventListener("input", () => ((g.name = gi.value), mark()));
      gh.append(gi);
      if (!locked) {
        gh.append(
          yxp2ActBtn(
            "删分组",
            () =>
              K.runDiscrete(() => {
                for (const l of Cm.lines) if (l.group_id === g.id) l.group_id = null;
                Cm.groups = Cm.groups.filter((x) => x !== g);
              }),
            { danger: true },
          ),
        );
      }
      sec.append(gh);
      drawSubsetBox(lines.filter((l) => l.group_id === g.id));
    }
    if (!locked) {
      const add = el("div", null, { class: "yxp2-add-bar yxp2-add" });
      const pick = el("select", null, { "aria-label": "从课程库加课", class: "yxp2-mini yxp2-mini-select is-grow" });
      pick.append(el("option", "＋ 从课程库选课…", { value: "" }));
      for (const c of st.courses.filter((c) => c.active)) {
        const hasPrice = !!(c.pricing && c.pricing.amount != null && c.price_cents !== null);
        pick.append(
          el("option", (c.optional ? "[可选] " : "") + c.name + (hasPrice ? " · " + yxsPrice(c.pricing) : "（未设基准价 · 选入后手填）"), { value: c.id }),
        );
      }
      pick.addEventListener("change", () => {
        const c = st.courses.find((x) => x.id === pick.value);
        pick.value = "";
        if (!c) return;
        const hasPrice = !!(c.pricing && c.pricing.amount != null && c.price_cents !== null);
        const mode = c.pricing?.mode || "per_unit";
        const [qk] = YXP2_QTY[mode] || ["units"];
        const lid = yxp2Tmp("ln");
        K.runDiscrete(() => {
          if (hasPrice) {
            Cm.lines.push({
              line_id: lid,
              stage_key: key,
              group_id: groups[groups.length - 1]?.id || null,
              pricing_source: "catalog",
              course_id: c.id,
              origin_course_id: null,
              name: c.name,
              name_en: c.name_en || "",
              frequency_text: c.frequency_text || "",
              minutes: c.minutes || null,
              billing_mode: mode,
              qty: { [qk]: null },
              teaching_units: null,
              manual_unit_price: null,
              price_tbd: false,
              units_per_package: null,
              optional: !!c.optional,
              note: "",
              includes: [],
              ai_filled: false,
            });
          } else {
            Cm.lines.push({
              line_id: lid,
              stage_key: key,
              group_id: groups[groups.length - 1]?.id || null,
              pricing_source: "manual",
              course_id: null,
              origin_course_id: c.id,
              name: c.name,
              name_en: c.name_en || "",
              frequency_text: c.frequency_text || "",
              minutes: c.minutes || null,
              billing_mode: mode,
              qty: { [qk]: 1 },
              teaching_units: null,
              manual_unit_price: 0,
              price_tbd: false,
              units_per_package: mode === "package" ? c.pricing?.units_per_package || 10 : null,
              optional: !!c.optional,
              note: "",
              includes: [],
              ai_filled: false,
            });
            notice("已选入未设基准价课程，请直接填写本方案单价与课时", "success");
          }
        }, "line:" + lid);
      });
      add.append(
        pick,
        yxp2ActBtn("＋ 自定义课程", () => {
          const lid = yxp2Tmp("ln");
          K.runDiscrete(() => {
            Cm.lines.push({
              line_id: lid,
              stage_key: key,
              group_id: groups[groups.length - 1]?.id || null,
              pricing_source: "manual",
              course_id: null,
              origin_course_id: null,
              name: "",
              name_en: "",
              frequency_text: "",
              minutes: null,
              billing_mode: "per_unit",
              qty: { units: null },
              teaching_units: null,
              manual_unit_price: null,
              price_tbd: false,
              units_per_package: null,
              optional: false,
              note: "",
              includes: [],
              ai_filled: false,
            });
          }, "line:" + lid);
        }),
        yxp2ActBtn("＋ 分组", () => K.runDiscrete(() => Cm.groups.push({ id: yxp2Tmp("grp"), stage_key: key, name: "" }))),
      );
      sec.append(add);
    }
    b.append(sec);
  }
  const totTxt = yxp2CourseTotalText(doc.computed?.total);
  const totEl = el("p", totTxt, { class: "yxp2-total" });
  totEl.hidden = !totTxt;
  b.append(totEl);
  if (!locked && Cm.lines.some((l) => l.pricing_source === "manual")) {
    st.manualAcked = st.manualAcked !== false;
    const ackBox = el("div", null, { class: "yxp2-subcard yxp2-ack-bar" });
    ackBox.append(
      yxp2PillCheck(
        "已核对自定义单价与另议项（导出/发送一键放行）",
        st.manualAcked,
        (checked) => {
          st.manualAcked = checked;
        },
        false,
        "is-wide",
      ),
    );
    b.append(ackBox);
  }
}

const YXP2_MODE_LABELS = {
  per_unit: ["按课时", "课时数", "单价(¥)"],
  per_month: ["按月", "月数", "月费(¥)"],
  package: ["一口价", "课包数", "总价(¥)"],
  per_term: ["按期", "期数", "期费(¥)"],
  per_semester: ["按学期", "学期数", "学期费(¥)"],
};

function yxp2Line(st, ln, K, locked, mark, rerender, en, cl, groups, subset = [], idxInSubset = 0) {
  const lineItemKey = "line:" + ln.line_id;
  const isCatalog = ln.pricing_source === "catalog";
  const catCourse = isCatalog ? st.courses.find((x) => x.id === ln.course_id) : null;
  const row = el("div", null, {
    class: "yxp2-line yxp2-line-card" + (ln.pricing_source === "manual" ? " is-manual" : " is-catalog") + (ln.optional ? " is-optional" : ""),
    "data-left-item": lineItemKey,
    "data-plan-line": ln.line_id,
  });

  // Row 1: 拖拽把手 + 全宽不截断课程名称 + 右侧小计胶囊
  const top = el("div", null, { class: "yxp2-line-top yxp2-line-head" });
  const dh = yxp2DragHandle(locked);
  if (dh) top.append(dh);
  const nm = el("input", null, {
    type: "text",
    value: ln.name ?? "",
    placeholder: "填写课程名称",
    "aria-label": "课程名称",
    maxlength: "200",
    class: "yxp2-line-name",
  });
  nm.disabled = locked;
  nm.addEventListener("input", () => ((ln.name = nm.value), mark()));
  top.append(nm);
  const amt = yxp2LineAmtText(ln, cl);
  top.append(el("strong", amt, { class: "yxp2-amt yxp2-line-amt" + (amt === "待报价" ? " is-warn" : ""), "data-line-amt": ln.line_id }));
  row.append(top);

  // Sub-Strip: 计价来源状态条 + 一键转自定义调价 + 可选分组选择
  const originBar = el("div", null, { class: "yxp2-line-originbar" });
  if (isCatalog) {
    originBar.append(el("span", "价目表标准价", { class: "yxp2-origin-pill is-catalog" }));
    if (ln.optional) originBar.append(el("span", "可选课", { class: "yxp2-origin-pill is-soft" }));
    if (!locked) {
      const convertBtn = el("button", "转为本方案自定义调价", { type: "button", class: "yxp2-link-btn" });
      convertBtn.addEventListener("click", () => {
        K.runDiscrete(() => {
          ln.origin_course_id = ln.course_id;
          ln.course_id = null;
          ln.pricing_source = "manual";
          ln.manual_unit_price =
            ln.snapshot?.pricing?.amount_cents != null
              ? ln.snapshot.pricing.amount_cents / 100
              : catCourse?.pricing?.amount != null
                ? Number(catCourse.pricing.amount)
                : 200;
          ln.billing_mode = ln.billing_mode || ln.snapshot?.pricing?.mode || catCourse?.pricing?.mode || "per_unit";
          if (ln.billing_mode === "package" && ln.units_per_package == null) {
            ln.units_per_package = ln.snapshot?.pricing?.units_per_package || catCourse?.pricing?.units_per_package || 10;
          }
          const [qk0] = YXP2_QTY[ln.billing_mode] || ["units"];
          const prevQty = ln.qty?.[qk0] ?? Object.values(ln.qty || {})[0] ?? null;
          ln.qty = { [qk0]: prevQty != null && prevQty > 0 ? prevQty : null };
          delete ln.snapshot;
        }, lineItemKey);
        notice("已解锁为本方案自定义课程，可自由修改单价、计费方式与课时，不影响全局价目表", "success");
      });
      originBar.append(convertBtn);
    }
  } else {
    originBar.append(
      el("span", ln.origin_course_id ? "本方案自定义调价" : "自定义课程", {
        class: "yxp2-origin-pill is-manual",
      }),
    );
  }
  if (groups.length > 0) {
    const grpSel = el("select", null, { "aria-label": "所属分组", class: "yxp2-mini yxp2-mini-select is-right" });
    grpSel.append(el("option", "不分组", { value: "" }));
    for (const g of groups) grpSel.append(el("option", g.name || "未命名分组", { value: g.id }));
    grpSel.value = ln.group_id || "";
    grpSel.disabled = locked;
    grpSel.addEventListener("change", () => {
      K.runDiscrete(() => {
        ln.group_id = grpSel.value || null;
      }, lineItemKey);
    });
    originBar.append(grpSel);
  }
  row.append(originBar);

  // Row 2: 3 列核心计价网格（计价方式 | 数量 | 单价）
  const [qk] = YXP2_BILL[ln.billing_mode] || ["units", "课时"];
  const [, qtyLabel, unitPriceLabel] = YXP2_MODE_LABELS[ln.billing_mode] || ["按课时", "课时数", "单价(¥)"];
  const g3 = el("div", null, { class: "yxp2-grid-3" });

  const modeSel = el("select");
  for (const k of ["per_unit", "per_month", "package", "per_term", "per_semester"]) {
    modeSel.append(el("option", YXP2_MODE_LABELS[k][0], { value: k }));
  }
  modeSel.value = ln.billing_mode || "per_unit";
  modeSel.disabled = locked || isCatalog;
  modeSel.addEventListener("change", () => {
    K.runDiscrete(() => {
      ln.billing_mode = modeSel.value;
      ln.qty = { [YXP2_QTY[ln.billing_mode][0]]: null };
      if (ln.billing_mode === "package" && ln.units_per_package == null) ln.units_per_package = 10;
    }, lineItemKey);
  });
  g3.append(yxp2Field("计价方式", modeSel));

  const posDec = (raw) => {
    if (raw === "") return null;
    const n = Math.round(Number(raw) * 100) / 100;
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const qtyInp = el("input", null, { type: "number", step: "any", min: "0.01", placeholder: "待定" });
  qtyInp.value = ln.qty?.[qk] ?? "";
  qtyInp.disabled = locked;
  qtyInp.addEventListener("input", () => {
    ln.qty = { [qk]: posDec(qtyInp.value) };
    mark();
  });
  g3.append(yxp2Field(qtyLabel, qtyInp));

  const catUnitVal =
    ln.snapshot?.pricing?.amount_cents != null
      ? ln.snapshot.pricing.amount_cents / 100
      : catCourse?.pricing?.amount != null
        ? Number(catCourse.pricing.amount)
        : "";
  const priceInp = el("input", null, {
    type: "number",
    step: "any",
    min: "0",
    placeholder: !isCatalog && ln.price_tbd ? "另议" : "0.00",
  });
  priceInp.value = isCatalog ? catUnitVal : ln.price_tbd ? "" : (ln.manual_unit_price ?? "");
  priceInp.disabled = locked || isCatalog || Boolean(ln.price_tbd);
  if (!isCatalog) {
    priceInp.addEventListener("input", () => {
      const raw = priceInp.value;
      const n = raw === "" ? null : Math.round(Number(raw) * 100) / 100;
      ln.manual_unit_price = n != null && Number.isFinite(n) && n >= 0 ? n : null;
      mark();
    });
  }
  g3.append(yxp2Field(unitPriceLabel, priceInp));
  row.append(g3);

  // Row 3: 12 列紧凑排课参数与单行备注网格
  const g12 = el("div", null, { class: "yxp2-grid-12" });
  if (en) {
    const enInp = el("input", null, { type: "text", maxlength: "200", placeholder: "Course English Name" });
    enInp.value = ln.name_en ?? "";
    enInp.disabled = locked;
    enInp.addEventListener("input", () => ((ln.name_en = enInp.value), mark()));
    g12.append(yxp2Field("英文课程名", enInp, "yxp2-col-12"));
  }
  const hasExtraUnitCol = ln.billing_mode === "package" || ln.billing_mode !== "per_unit";
  if (ln.billing_mode === "package") {
    const pkgInp = el("input", null, { type: "number", min: "1", step: "1", placeholder: "10" });
    pkgInp.value = ln.units_per_package ?? "";
    pkgInp.disabled = locked || isCatalog;
    pkgInp.addEventListener("input", () => {
      const n = pkgInp.value === "" ? null : Math.round(Number(pkgInp.value));
      ln.units_per_package = n != null && Number.isFinite(n) && n >= 1 ? n : null;
      mark();
    });
    g12.append(yxp2Field("每包课时", pkgInp, "yxp2-col-3"));
  } else if (ln.billing_mode !== "per_unit") {
    const tuInp = el("input", null, { type: "number", min: "0.01", step: "any", placeholder: "可空" });
    tuInp.value = ln.teaching_units ?? "";
    tuInp.disabled = locked;
    tuInp.addEventListener("input", () => {
      ln.teaching_units = posDec(tuInp.value);
      mark();
    });
    g12.append(yxp2Field("折合课时", tuInp, "yxp2-col-3"));
  }

  const minInp = el("input", null, { type: "number", min: "1", max: "1440", step: "1", placeholder: "45" });
  minInp.value = ln.minutes ?? "";
  minInp.disabled = locked;
  minInp.addEventListener("input", () => {
    const n = minInp.value === "" ? null : Math.round(Number(minInp.value));
    ln.minutes = n != null && Number.isFinite(n) && n >= 1 ? Math.min(1440, n) : null;
    mark();
  });
  g12.append(yxp2Field("单节分钟", minInp, hasExtraUnitCol ? "yxp2-col-3" : "yxp2-col-4"));

  const freqInp = el("input", null, { type: "text", maxlength: "500", placeholder: "如：每周 1 节" });
  freqInp.value = ln.frequency_text ?? "";
  freqInp.disabled = locked;
  freqInp.addEventListener("input", () => ((ln.frequency_text = freqInp.value), mark()));
  g12.append(yxp2Field("上课频率", freqInp, hasExtraUnitCol ? "yxp2-col-6" : "yxp2-col-8"));

  const noteInp = el("input", null, {
    type: "text",
    class: "yxp2-note-compact",
    maxlength: "2000",
    placeholder: "选填：教材、陪练或赠课说明",
  });
  noteInp.value = ln.note ?? "";
  noteInp.disabled = locked;
  noteInp.addEventListener("input", () => ((ln.note = noteInp.value), mark()));
  g12.append(yxp2Field("备注（选填）", noteInp, "yxp2-col-12"));
  row.append(g12);

  // Row 4: 统一底栏工具条（左侧胶囊开关 + 右侧移动与操作簇）
  const foot = el("div", null, { class: "yxp2-line-footer" });
  const pillGroup = el("div", null, { class: "yxp2-pill-group" });
  const tbdPill = yxp2PillCheck(
    "价格另议",
    !!ln.price_tbd,
    (v) => {
      K.runDiscrete(() => {
        ln.price_tbd = v;
        if (v) ln.manual_unit_price = null;
      }, lineItemKey);
    },
    locked || isCatalog,
  );
  const optPill = yxp2PillCheck(
    "可选课",
    !!ln.optional,
    (v) => {
      K.runDiscrete(() => {
        ln.optional = v;
      }, lineItemKey);
    },
    locked || isCatalog,
  );
  if (isCatalog && !locked) {
    tbdPill.title = "请先点上方「转为本方案自定义调价」后再修改";
    optPill.title = "请先点上方「转为本方案自定义调价」后再修改";
  }
  pillGroup.append(tbdPill, optPill);
  foot.append(pillGroup);

  if (!locked) {
    const actCluster = el("div", null, { class: "yxp2-ops yxp2-action-cluster" });
    const stages = st.doc.modules.path.stages;
    if (stages.length > 0) {
      const mv = el("select", null, { "aria-label": "移到阶段", class: "yxp2-mini yxp2-mini-select" });
      mv.append(el("option", "移至…", { value: "" }));
      for (const s of stages) if (s.key !== ln.stage_key) mv.append(el("option", s.name || "未命名阶段", { value: s.key }));
      if (ln.stage_key) mv.append(el("option", "未分阶段", { value: "__none" }));
      if (mv.options.length > 1) {
        mv.addEventListener("change", () => {
          if (!mv.value) return;
          const targetStage = mv.value === "__none" ? null : mv.value;
          K.runDiscrete(() => {
            ln.stage_key = targetStage;
            ln.group_id = null;
          }, lineItemKey);
        });
        actCluster.append(mv);
      }
    }
    actCluster.append(
      yxp2ActBtn(
        "↑",
        () => {
          if (idxInSubset <= 0) return;
          K.runDiscrete(() => yxp2MoveSubsetItem(st.doc.modules.courses.lines, subset, idxInSubset, idxInSubset - 1), lineItemKey);
        },
        { icon: true, title: "上移课程", disabled: idxInSubset <= 0 },
      ),
      yxp2ActBtn(
        "↓",
        () => {
          if (idxInSubset >= subset.length - 1) return;
          K.runDiscrete(() => yxp2MoveSubsetItem(st.doc.modules.courses.lines, subset, idxInSubset, idxInSubset + 1), lineItemKey);
        },
        { icon: true, title: "下移课程", disabled: idxInSubset >= subset.length - 1 },
      ),
      yxp2ActBtn("复制", () => {
        const copyId = yxp2Tmp("ln");
        K.runDiscrete(() => {
          st.doc.modules.courses.lines.push({ ...yxClone(ln), line_id: copyId, snapshot: undefined });
        }, "line:" + copyId);
      }),
      yxp2ActBtn(
        "删除",
        () =>
          K.runDiscrete(() => {
            st.doc.modules.courses.lines = st.doc.modules.courses.lines.filter((x) => x !== ln);
          }),
        { danger: true },
      ),
    );
    foot.append(actCluster);
  }
  row.append(foot);
  return row;
}

// 费用与缴费：顶部三格 KPI 概览 + 优惠与预算对比 + 附加费 + 分期明细卡
function yxp2Fees(b, st, K, locked, mark, rerender) {
  const doc = st.doc,
    F = doc.modules.fees,
    stages = doc.modules.path.stages,
    meta = (doc.meta ||= {});
  meta.budget ||= { amount: null, period: "unspecified", note: "" };

  // 顶部三指标 KPI 横幅（必选合计 | 可选课程 | 方案实付总额）
  const kpiStrip = el("div", null, { class: "yxp2-fee-kpis" });
  yxp2FillFeeKpis(kpiStrip, doc);
  b.append(kpiStrip);

  // 分组 A：优惠与家长预算对比
  const d = (F.discount ||= { type: "none", amount: null, rate_bps: null, note: "" });
  const grpDisc = K.group(b, "优惠减免与预算参考");
  const subDisc = el("div", null, { class: "yxp2-subcard" });
  const g1 = K.grid(subDisc, 2);
  K.sel(
    g1,
    "优惠方式",
    d.type,
    [
      ["none", "无优惠"],
      ["fixed", "减免固定金额"],
      ["percent", "按比例折扣"],
    ],
    (v) => {
      d.type = v;
      d.amount = v === "fixed" ? (d.amount ?? 0) : null;
      d.rate_bps = v === "percent" ? (d.rate_bps ?? 500) : null;
      rerender();
    },
  );
  if (d.type === "fixed") {
    K.num(g1, "减免金额(¥)", d.amount, (v) => (d.amount = v ?? 0));
  } else if (d.type === "percent") {
    K.num(g1, "减免比例(%)", d.rate_bps == null ? null : d.rate_bps / 100, (v) => (d.rate_bps = v == null ? 100 : Math.max(1, Math.min(10000, Math.round(v * 100)))), {
      min: "0.01",
      max: "100",
    });
  } else {
    const noneHint = el("input", null, { type: "text", value: "原价计算", disabled: true });
    g1.append(yxp2Field("当前减免", noneHint));
  }
  if (d.type !== "none") {
    K.inp(subDisc, "优惠说明", d.note, (v) => (d.note = v), "text", { maxlength: "1000", placeholder: "如：老学员续费减免 / 早鸟报名礼遇" });
  }

  const gBudget = K.grid(subDisc, 2);
  K.num(gBudget, "家长预算(¥)", meta.budget?.amount, (v) => {
    const curPeriod = meta.budget?.period || "unspecified";
    meta.budget = { ...(meta.budget || { period: curPeriod, note: "" }), amount: v };
    meta.budget_cap = curPeriod === "total" ? (v ?? null) : null;
  });
  K.sel(
    gBudget,
    "预算周期",
    meta.budget?.period || "unspecified",
    [
      ["unspecified", "未说明"],
      ["total", "全程总预算"],
      ["year", "按年"],
      ["month", "按月"],
    ],
    (v) => {
      meta.budget = { ...(meta.budget || { amount: null, note: "" }), period: v };
      meta.budget_cap = v === "total" ? (meta.budget.amount ?? null) : null;
    },
  );
  K.inp(subDisc, "预算备注", meta.budget?.note || "", (v) => (meta.budget = { ...(meta.budget || { amount: null, period: "unspecified" }), note: v }), "text", {
    maxlength: "500",
    placeholder: "选填：家长对预算或付款节奏的期望",
  });
  grpDisc.append(subDisc);

  // 分组 B：附加费与其他费用
  const renderFeeList = (title, arr, withStage, mk) => {
    const addBtn = !locked && arr.length < 100 ? yxp2ActBtn("＋ 添加", () => K.runDiscrete(() => arr.push(mk()))) : null;
    const grp = K.group(b, title, addBtn);
    const sub = el("div", null, { class: "yxp2-subcard" });
    if (arr.length) {
      const rowsBox = el("div", null, { class: "yxp2-list" });
      arr.forEach((x, i) => {
        const r = el("div", null, { class: "yxp2-inst-card" });
        const headRow = el("div", null, { class: "yxp2-inst-head" });
        const dh = yxp2DragHandle(locked);
        if (dh) headRow.append(dh);
        const lblInp = el("input", null, {
          type: "text",
          class: "yxp2-ms-title",
          value: x.label ?? "",
          maxlength: "100",
          placeholder: "费用名称（如：教材费 / 报名费）",
          "aria-label": "费用名称",
        });
        lblInp.disabled = locked;
        lblInp.addEventListener("input", () => ((x.label = lblInp.value), mark()));
        headRow.append(lblInp, K.ops(arr, i, rerender, [], () => true, null, true));
        r.append(headRow);
        const fg = K.grid(r, 2);
        if (withStage) {
          K.sel(fg, "归属阶段", x.stage_key || "", [["", "未分阶段"], ...stages.map((s) => [s.key, s.name || "未命名阶段"])], (v) => (x.stage_key = v || null));
        }
        K.num(fg, "金额(¥)", x.amount, (v) => (x.amount = v), { placeholder: "0.00" });
        if (!withStage) {
          K.inp(fg, "费用说明", x.note || "", (v) => (x.note = v), "text", { maxlength: "1000", placeholder: "选填" });
        }
        rowsBox.append(r);
      });
      K.bindSort(rowsBox, ".yxp2-inst-card", arr);
      sub.append(rowsBox);
    } else {
      sub.append(el("p", "暂无附加项，需要时点右上角「＋ 添加」。", { class: "v-muted yxp2-empty-hint" }));
    }
    grp.append(sub);
  };
  renderFeeList("阶段附加费（教材 / 集训 / 报名费）", F.stage_extras, true, () => ({ id: yxp2Tmp("fee"), stage_key: null, label: "", amount: null, note: "" }));
  renderFeeList("其他综合费用（申请服务费等）", F.other_fees, false, () => ({ id: yxp2Tmp("fee"), label: "", amount: null, note: "" }));

  // 分组 C：分期与缴费计划
  const addInstBtn =
    !locked && F.installments !== "per_stage"
      ? yxp2ActBtn("＋ 加一期", () =>
          K.runDiscrete(() => {
            if (F.installments === "custom") {
              F.custom.push({ stage_key: null, label: "第" + (F.custom.length + 1) + "期", due: null, ratio_bps: 0 });
            } else {
              F.fixed.push({ id: yxp2Tmp("ins"), stage_key: null, label: "第" + (F.fixed.length + 1) + "期", due: null, amount: null });
            }
          }),
        )
      : null;
  const grpInst = K.group(b, "缴费方式与分期计划", addInstBtn);
  const subInst = el("div", null, { class: "yxp2-subcard" });
  K.sel(
    subInst,
    "缴费方式",
    F.installments,
    [
      ["per_stage", "按培养阶段分期缴费"],
      ["custom", "按比例分期（合计 100%）"],
      ["fixed", "手动指定每期金额"],
    ],
    (v) => {
      F.installments = v;
      if (v === "custom" && !F.custom.length) F.custom = [{ stage_key: null, label: "第1期", due: null, ratio_bps: 10000 }];
      if (v !== "custom") F.custom = [];
      if (v !== "fixed") F.fixed = [];
      rerender();
    },
  );

  const inst = el("div", null, { class: "yxp2-list" });
  if (F.installments === "per_stage") {
    if (stages.length) {
      for (const s of stages) {
        const r = el("div", null, { class: "yxp2-inst-card is-stage-due" });
        r.append(el("span", s.name || "未命名阶段", { class: "yxp2-stage-badge" }));
        K.inp(r, "应付日期", F.due_dates?.[s.key] || "", (v) => (F.due_dates = { ...(F.due_dates || {}), [s.key]: v || null }), "date");
        inst.append(r);
      }
    } else {
      inst.append(el("p", "当前未划分阶段，默认按一次性缴费展示。", { class: "v-muted yxp2-empty-hint" }));
    }
  } else if (F.installments === "custom") {
    const custRows = el("div", null, { class: "yxp2-list" });
    F.custom.forEach((x, i) => {
      const r = el("div", null, { class: "yxp2-inst-card" });
      const headRow = el("div", null, { class: "yxp2-inst-head" });
      const dh = yxp2DragHandle(locked);
      if (dh) headRow.append(dh);
      const lblInp = el("input", null, {
        type: "text",
        class: "yxp2-ms-title",
        value: x.label ?? "",
        maxlength: "30",
        placeholder: "期次名称（如：首期款）",
        "aria-label": "期次名称",
      });
      lblInp.disabled = locked;
      lblInp.addEventListener("input", () => ((x.label = lblInp.value), mark()));
      headRow.append(lblInp, K.ops(F.custom, i, rerender, [], () => true, null, true));
      r.append(headRow);
      const ig = K.grid(r, 2);
      K.num(ig, "比例(%)", x.ratio_bps / 100, (v) => (x.ratio_bps = Math.round((v || 0) * 100)), { min: "0.01", max: "100", step: "0.01" });
      K.inp(ig, "应付日期", x.due || "", (v) => (x.due = v || null), "date");
      custRows.append(r);
    });
    K.bindSort(custRows, ".yxp2-inst-card", F.custom);
    inst.append(custRows);
  } else {
    const fixRows = el("div", null, { class: "yxp2-list" });
    F.fixed.forEach((x, i) => {
      const r = el("div", null, { class: "yxp2-inst-card" });
      const headRow = el("div", null, { class: "yxp2-inst-head" });
      const dh = yxp2DragHandle(locked);
      if (dh) headRow.append(dh);
      const lblInp = el("input", null, {
        type: "text",
        class: "yxp2-ms-title",
        value: x.label ?? "",
        maxlength: "100",
        placeholder: "期次名称（如：第 1 期）",
        "aria-label": "期次名称",
      });
      lblInp.disabled = locked;
      lblInp.addEventListener("input", () => ((x.label = lblInp.value), mark()));
      headRow.append(lblInp, K.ops(F.fixed, i, rerender, [], () => true, null, true));
      r.append(headRow);
      const ig = K.grid(r, 2);
      K.num(ig, "应付金额(¥)", x.amount, (v) => (x.amount = v));
      K.inp(ig, "应付日期", x.due || "", (v) => (x.due = v || null), "date");
      fixRows.append(r);
    });
    K.bindSort(fixRows, ".yxp2-inst-card", F.fixed);
    inst.append(fixRows);
  }
  const validation = el("p", null, { class: "yxs-warn", role: "status" });
  const updateValidation = () => {
    validation.textContent = yxp2InstallmentError(doc) || "";
    validation.hidden = !validation.textContent;
  };
  inst.append(validation);
  inst.addEventListener("input", updateValidation);
  updateValidation();
  const instPreview = el("div", null, { class: "yxp2-inst-preview" });
  yxp2FillFeeInstPreview(instPreview, doc);
  inst.append(instPreview);
  subInst.append(inst);
  K.inp(subInst, "费用与退费说明", F.note, (v) => (F.note = v), "textarea", {
    rows: "2",
    maxlength: "3000",
    placeholder: "选填：考级报名费说明、课时有效期或退转规则…",
  });
  grpInst.append(subInst);
}

function yxp2RewriteIds(val, idMap) {
  if (typeof val === "string") return Object.hasOwn(idMap, val) ? idMap[val] : val;
  if (Array.isArray(val)) return val.map((x) => yxp2RewriteIds(x, idMap));
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const nk = Object.hasOwn(idMap, k) ? idMap[k] : k;
      out[nk] = yxp2RewriteIds(v, idMap);
    }
    return out;
  }
  return val;
}

function yxp2RemapHistSnap(snapStr, idMap) {
  try {
    return JSON.stringify(yxp2RewriteIds(JSON.parse(snapStr), idMap));
  } catch {
    return snapStr;
  }
}

// ---------- 保存 / 平移日期 / 模板 / 优秀方案 / 规则排阶段 ----------
async function yxp2Save(st, rerender) {
  const error = yxp2InstallmentError(st.doc);
  if (error) { notice(error); return false; }
  yxp2CancelQuote(st);
  const body = { version: st.doc.version, doc: yxp2Body(st.doc) };
  if (st.priceRev != null) body.expected_price_list_rev = st.priceRev;
  if (st.applied?.length) body.applied_suggestion_ids = [...new Set(st.applied)].slice(-30);
  if (st.appliedCards?.length) {
    const validCards = st.appliedCards
      .filter((x) => x && (x._baseVer == null || x._baseVer === st.doc.version))
      .map(({ _baseVer, ...rest }) => rest);
    if (validCards.length) body.applied_cards = validCards;
  }
  if (st.dateShift) body.date_shift = st.dateShift;
  try {
    let r;
    try {
      r = await api("plans/" + encodeURIComponent(st.doc.id), "PUT", body);
    } catch (firstErr) {
      const canRetryWithoutCards =
        Boolean(body.applied_cards) &&
        firstErr?.code !== "version_conflict" &&
        firstErr?.code !== "price_changed" &&
        (firstErr?.status === 422 || firstErr?.statusCode === 422 || !firstErr?.status);
      if (!canRetryWithoutCards) throw firstErr;
      st.appliedCards = [];
      delete body.applied_cards;
      r = await api("plans/" + encodeURIComponent(st.doc.id), "PUT", body);
    }
    yxp2Accept(st, r);
    st.dirty = false;
    globalThis.ChannelTrialCoach?.notify?.("plan-saved", st.doc.id);
    st.applied = [];
    st.appliedCards = [];
    st.dateShift = null;
    st.priceRev = r.price_list_rev ?? st.priceRev;
    if (r.checks && (Array.isArray(r.checks.blocking) || Array.isArray(r.checks.warnings))) {
      st.checkCount = (r.checks.blocking?.length || 0) + (r.checks.warnings?.length || 0);
    }
    if (st.hist) {
      clearTimeout(st.hist.timer);
      const idMap = r.id_map && typeof r.id_map === "object" && Object.keys(r.id_map).length ? r.id_map : null;
      if (idMap) {
        st.hist.past = st.hist.past.map((s) => yxp2RemapHistSnap(s, idMap));
        st.hist.future = st.hist.future.map((s) => yxp2RemapHistSnap(s, idMap));
      }
      st.hist.cur = yxp2HistSnap(st.doc);
    }
    notice("已保存", "success");
    const savedId = st.doc.id;
    void api("plans/" + encodeURIComponent(savedId) + "/check")
      .then((chk) => {
        if (st.closed || st.doc?.id !== savedId) return;
        st.checkCount = (chk.blocking?.length || 0) + (chk.warnings?.length || 0);
        yxp2SyncCheckBtn(st._shell, st);
      })
      .catch(() => {});
  } catch (e) {
    if (e.code === "version_conflict") {
      if (!(await UI.confirm({ title: "方案已被别人修改", consequence: "要载入最新内容吗？你这次的修改会丢失。", danger: true }))) return;
      st.doc = e.details?.latest || (await api("plans/" + encodeURIComponent(st.doc.id)));
      st.dirty = false;
      st.applied = [];
      st.appliedCards = [];
      st.dateShift = null;
      st.priceRev = st.doc.price_list_rev ?? null;
      clearTimeout(st.hist?.timer);
      st.hist = null;
      yxp2HistInit(st);
    } else if (e.code === "price_changed") {
      const d = e.details || {};
      if (d.price_list_rev == null) return notice("价目表刚更新过，请检查后再保存。");
      const ok = await UI.confirm({ title: "价目表刚更新过", consequence: "按最新价格，方案总价从 " + yxp2Money(st.doc.computed?.total?.amount ?? st.doc.computed?.total?.known_amount) + " 变为 " + yxp2Money(d.computed?.total?.amount ?? d.computed?.total?.known_amount) + "。确定按新价格保存？" });
      if (!ok) return;
      st.priceRev = d.price_list_rev;
      if (d.computed) st.doc.computed = d.computed;
      return yxp2Save(st, rerender);
    } else throw e;
  }
  rerender();
}
// 有自由课程时，默认已勾选核对（直接附带 manual_pricing: true）；若顾问取消勾选则一键弹窗确认（v0.5 §4.8）
async function yxp2Ack(st) {
  if (!st.v2) return {};
  const manual = (st.doc.modules?.courses?.lines || []).filter((l) => l.pricing_source === "manual");
  if (!manual.length) return {};
  if (st.manualAcked !== false) return { acknowledgements: { manual_pricing: true } };
  const ok = await UI.confirm({ title: "确认非价目表课程的价格", consequence: "这份方案里有 " + manual.length + " 门自由课程（" + manual.slice(0, 3).map((l) => l.name || "未命名").join("、") + (manual.length > 3 ? " 等" : "") + "），价格是手填或“另议”。确认无误后继续。" });
  if (!ok) return null;
  st.manualAcked = true;
  return { acknowledgements: { manual_pricing: true } };
}
async function yxp2Shift(st, rerender) {
  if (st.dirty) {
    await (st.v2 ? yxp2Save(st, () => {}) : yxpSave(st, () => {}));
    if (st.dirty) return;
    rerender?.();
  }
  const { panel, close } = drawer("整体平移日期");
  const form = el("form");
  form.append(el("p", "学习路径、阶段节点、时间线、缴费日期和方案日期一起前后移动。正文里写到的日期不会改，课时和价格也不会变。", { class: "v-muted" }));
  field(form, "移动几个月（往后填正数，往前填负数）", "months", "number", "1");
  const out = el("div");
  form.append(out);
  let pv = null;
  const months = () => Math.round(Number(form.elements.months.value));
  form.append(
    button("预览改动", async () => {
      const n = months();
      if (!n || Math.abs(n) > 120) return notice("请填 -120 到 120 之间、不为 0 的整数");
      pv = await api("plans/" + encodeURIComponent(st.doc.id) + "/shift-dates/preview", "POST", { version: st.doc.version, months: n });
      pv.n = n;
      out.replaceChildren(el("p", "会改动 " + (pv.changes?.length || 0) + " 处日期。" + (pv.warnings?.length ? pv.warnings.join("；") : ""), { class: "v-muted" }));
      const ul = el("ul", null, { class: "yxp-check" });
      for (const c of (pv.changes || []).slice(0, 30)) ul.append(el("li", (c.label || c.path || "") + "：" + (c.before || "—") + " → " + (c.after || "—")));
      out.append(ul);
    }),
  );
  submit(form, "确认平移并保存", async () => {
    if (!pv || pv.n !== months()) throw Error("先点“预览改动”看一下");
    st.doc = { ...st.doc, ...pv.doc, computed: pv.computed };
    st.dateShift = pv.save_options?.date_shift || { months: pv.n, base_version: st.doc.version };
    st.dirty = true;
    await close();
    await yxp2Save(st, rerender);
  });
  panel.append(form);
}
async function yxp2SaveTemplate(st) {
  if (st.dirty) {
    await (st.v2 ? yxp2Save(st, st._rerender || (() => {})) : yxpSave(st, st._rerender || (() => {})));
    if (st.dirty) return;
  }
  const pv = await api("plans/" + encodeURIComponent(st.doc.id) + "/template-preview", "POST", { version: st.doc.version });
  const { panel, close } = drawer("存为本机构模板");
  const form = el("form");
  form.append(el("p", "模板会去掉学员姓名、家长信息、电话、学校、照片和咨询原文，只留下结构、课程搭配和文字写法。下一位学员可以从这个模板开始。", { class: "v-muted" }));
  if (pv.redactions?.length) form.append(el("p", "已自动去掉 " + pv.redactions.length + " 处个人信息。", { class: "v-muted" }));
  const M = st.doc.modules;
  field(form, "模板名称", "name", "text", [M.basic.direction, M.basic.grade].filter(Boolean).join(" · ") || st.doc.title || "学习方案模板");
  field(form, "适用说明（可空）", "description", "text", "", false);
  field(form, "适用方向（逗号分开，可空）", "directions", "text", M.basic.direction || "", false);
  field(form, "适用年级（逗号分开，可空）", "grades", "text", M.basic.grade || "", false);
  submit(form, "保存模板", async (d) => {
    const split = (x) => String(x || "").split(/[,，、]/).map((s) => s.trim()).filter(Boolean).slice(0, 20);
    try {
      await api("plan-templates", "POST", { name: d.name.trim(), description: d.description.trim(), applicability: { subject: st.doc.subject, directions: split(d.directions), grades: split(d.grades), budget: { min: null, max: null, period: "unspecified" }, target_types: [] }, source: { plan_id: st.doc.id, version: st.doc.version }, doc: pv.doc });
    } catch (e) {
      if (e.code === "template_privacy_review_required") throw Error("方案里还有学员个人信息（如姓名、学校、电话），请先在方案里改掉再存模板。");
      throw e;
    }
    await close();
    notice("已存为本机构模板", "success");
  });
  panel.append(form);
}
async function yxp2Reference(st, rerender) {
  const r = st.doc.reference || {};
  const on = !r.enabled;
  if (st.dirty) {
    await (st.v2 ? yxp2Save(st, () => {}) : yxpSave(st, () => {}));
    if (st.dirty) return;
  }
  const res = await api("plans/" + encodeURIComponent(st.doc.id) + "/reference", "PUT", { version: st.doc.version, reference_version: r.version || 0, enabled: on });
  st.doc.reference = res.reference;
  notice(on ? "已标为优秀方案，以后 AI 会参考它的写法" : "已取消", "success");
  rerender();
}
async function yxp2Skeleton(st, mark, rerender, ui) {
  const doc = st.doc;
  if (
    doc.modules.path.stages.length &&
    !(await UI.confirm({ title: "替换现有阶段？", consequence: "将按本机构阶段规则重排学习路径。", danger: true }))
  ) {
    return;
  }
  if (st.dirty) {
    await (st.v2 ? yxp2Save(st, () => {}) : yxpSave(st, () => {}));
    if (st.dirty) return;
  }
  const startMonth = doc.meta?.start_month || new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }).slice(0, 7);
  let res;
  try {
    res = await api("plans/" + encodeURIComponent(doc.id) + "/skeleton", "POST", {
      start_month: startMonth,
      target: { node_key: doc.meta?.target?.node_key || null, month: doc.meta?.target?.month || null },
      options: {},
    });
  } catch (err) {
    if (!doc.meta?.target?.month) {
      res = await api("plans/" + encodeURIComponent(doc.id) + "/skeleton", "POST", {
        start_month: startMonth,
        target: { node_key: doc.meta?.target?.node_key || null, month: yxp2AddMonth(startMonth, 11) },
        options: {},
      });
    } else {
      throw err;
    }
  }
  const isFullV2 = Boolean(res?.doc_version === 2 && res?.modules?.basic && res?.modules?.courses && res?.modules?.fees && res?.modules?.path);
  if (isFullV2) {
    if (typeof res.version === "number") {
      yxp2Accept(st, res);
      st.dirty = false;
      clearTimeout(st.hist?.timer);
      st.hist = null;
      yxp2HistInit(st);
    } else {
      yxp2HistFlush(st);
      yxp2Accept(st, res);
      yxp2HistCommit(st);
      mark({ skipHist: true, skipDraw: Boolean(ui) });
    }
  } else {
    st.hints = {};
    yxp2HistFlush(st);
    doc.meta ||= {};
    if (!doc.meta.start_month) doc.meta.start_month = startMonth;
    const oldKeys = new Set((doc.modules.path?.stages || []).map((x) => x?.key).filter(Boolean));
    const rawStages = res?.modules?.path?.stages || res?.stages || [];
    doc.modules.path.visible = true;
    doc.modules.path.stages = rawStages.map((s) => {
      const key = typeof s.key === "string" && (s.key.startsWith("tmp_") || oldKeys.has(s.key)) ? s.key : yxp2Tmp("stage");
      if (s.hints?.length) st.hints[key] = s.hints;
      return {
        key,
        name: s.name || "阶段",
        stage_type_id: s.stage_type_id || null,
        start_month: String(s.start_month || s.start || "").slice(0, 7) || null,
        end_month: String(s.end_month || s.end || "").slice(0, 7) || null,
        teaching_weeks: s.teaching_weeks ?? null,
        weeks_note: s.weeks_note || "",
        goals: Array.isArray(s.goals) ? [...s.goals] : [],
        nodes: Array.isArray(s.nodes) ? [...s.nodes] : [],
        node_tags: Array.isArray(s.node_tags) ? [...s.node_tags] : [],
      };
    });
    const validStageKeys = new Set(doc.modules.path.stages.map((s) => s.key));
    const firstKey = doc.modules.path.stages[0]?.key || null;
    for (const ln of doc.modules.courses.lines || []) {
      if (ln.stage_key && !validStageKeys.has(ln.stage_key)) ln.stage_key = firstKey;
    }
    for (const grp of doc.modules.courses.groups || []) {
      if (grp.stage_key && !validStageKeys.has(grp.stage_key)) grp.stage_key = firstKey;
    }
    doc.modules.courses.stage_settings = (doc.modules.courses.stage_settings || []).filter((x) => validStageKeys.has(x.stage_key));
    if (doc.modules.fees?.due_dates) {
      for (const k of Object.keys(doc.modules.fees.due_dates)) {
        if (!validStageKeys.has(k)) delete doc.modules.fees.due_dates[k];
      }
    }
    for (const x of [...(doc.modules.fees?.stage_extras || []), ...(doc.modules.fees?.custom || []), ...(doc.modules.fees?.fixed || [])]) {
      if (x.stage_key && !validStageKeys.has(x.stage_key)) x.stage_key = null;
    }
    yxp2HistCommit(st);
    mark({ skipHist: true, skipDraw: Boolean(ui) });
  }
  if (ui) ui.refreshLeftAndPreview("path");
  else rerender();
  notice("已按机构规则排出 " + (st.doc.modules.path.stages?.length || 0) + " 个阶段", "success");
}

// ---------- 右栏：方案助手（线性可控 AI 助手：摘句透明 → 单飞锁 → 零跳动建议卡 → 底部微调润色）----------
const YXP2_COLL = {
  stage: { arr: (d) => d.modules.path.stages, id: "key" },
  stage_node: { arr: (d, p) => d.modules.path.stages.find((s) => s.key === p)?.nodes, id: "id" },
  timeline_item: { arr: (d) => d.modules.timeline.items, id: "id" },
  course_group: { arr: (d) => d.modules.courses.groups, id: "id" },
  course_line: { arr: (d) => d.modules.courses.lines, id: "line_id" },
  teacher_group: { arr: (d) => d.modules.teachers.groups, id: "id" },
  teacher: { arr: (d, p) => d.modules.teachers.groups.find((g) => g.id === p)?.members, id: "id" },
  goal_group: { arr: (d) => d.modules.goals.groups, id: "id" },
  goal: { arr: (d, p) => d.modules.goals.groups.find((g) => g.id === p)?.items, id: "id" },
  photo_page: { arr: (d) => d.modules.photos.pages, id: "id" },
};
function yxp2ApplyCard(doc, c) {
  if (c.module && doc.modules?.[c.module] && "visible" in doc.modules[c.module] && c.op !== "remove") {
    doc.modules[c.module].visible = true;
  }
  if (c.entity_type === "budget") {
    doc.meta.budget = c.after?.budget ?? doc.meta.budget;
    if (c.after && "budget_cap" in c.after) doc.meta.budget_cap = c.after.budget_cap;
    return;
  }
  if (c.entity_type === "module") {
    if (c.module === "basic" && c.field === "title") doc.title = c.after;
    else doc.modules[c.module][c.field] = yxClone(c.after);
    return;
  }
  const C = YXP2_COLL[c.entity_type];
  const arr = C?.arr(doc, c.parent_id);
  if (!arr) return;
  const i = arr.findIndex((x) => x[C.id] === c.entity_id);
  if (c.op === "add") {
    if (i < 0) arr.push(yxClone(c.after));
  } else if (c.op === "remove") {
    if (i >= 0) arr.splice(i, 1);
  } else if (i >= 0) {
    if (c.field) arr[i][c.field] = yxClone(c.after);
    else arr[i] = { ...arr[i], ...yxClone(c.after) };
  }
}
// 卡片里“改成什么”的一句话
function yxp2CardText(c, v) {
  if (v == null) return "";
  if (typeof v === "string") return v.replace(/\*\*/g, "");
  if (Array.isArray(v)) {
    return v
      .map((x) => {
        if (typeof x === "string") return x;
        if (x && typeof x === "object") {
          const base = x.label || x.name || x.title || "";
          if (base && x.value != null && x.max != null) return base + " " + x.value + "/" + x.max;
          return base;
        }
        return "";
      })
      .filter(Boolean)
      .join("、");
  }
  if (c.entity_type === "stage") return [v.name, v.start_month && v.end_month ? v.start_month + " – " + v.end_month : "", (v.goals || []).join("；")].filter(Boolean).join(" · ");
  if (c.entity_type === "course_line") {
    const [k, u] = YXP2_BILL[v.billing_mode] || ["units", "课时"];
    return [v.name, v.frequency_text, v.qty?.[k] != null ? v.qty[k] + " " + u : "", v.pricing_source === "manual" ? "非价目表" : ""].filter(Boolean).join(" · ");
  }
  if (c.entity_type === "budget") return v.budget?.amount != null ? "预算 " + yxp2Money(v.budget.amount) + ({ year: " / 年", month: " / 月", total: "（全程）" }[v.budget.period] || "") : "预算待确认";
  return [v.name, v.title, v.role, v.date, v.tier, v.note].filter(Boolean).join(" · ");
}

function yxp2BuildContextQuotes(st) {
  const srcQuotes = st.brief?.context_quotes || st.doc?.context_quotes;
  const raw = Array.isArray(srcQuotes) && srcQuotes.length ? srcQuotes : null;
  if (raw) {
    return raw
      .map((q) =>
        typeof q === "string"
          ? { label: "档案摘句", text: q.trim() }
          : { label: q?.label || q?.source || "档案摘句", text: String(q?.text || q?.quote || "").trim() },
      )
      .filter((q) => q.text);
  }
  const out = [];
  const leadNote = String(st.leadRecord?.note || "").trim();
  if (leadNote) out.push({ label: "线索备注", text: leadNote });
  const stuNote = String(st.student?.note || st.student?.notes || "").trim();
  if (stuNote && stuNote !== leadNote) out.push({ label: "学员备注", text: stuNote });
  return out;
}

function yxp2IngestAiCards(st, res) {
  const list = res?.suggestions || [];
  st.cards = { list, warnings: res?.warnings || [], v: 0, pick: {} };
  for (const sg of list) {
    for (const c of sg.payload?.cards || []) {
      st.cards.pick[sg.id + "|" + c.card_id] = "default_selected" in c ? !!c.default_selected : true;
    }
  }
  if (list.length) st.briefExpanded = false;
}

async function yxp2RunAiJob(st, label, rerender, taskFn) {
  if (st.aiJob) return false;
  const controller = new AbortController();
  const token = Symbol("yxp2AiJob");
  st.aiJob = { token, controller, label: label || "正在生成方案建议…" };
  rerender();
  try {
    await taskFn(controller.signal, token);
    return true;
  } catch (e) {
    if (e?.name === "AbortError" || e?.code === "aborted" || controller.signal.aborted) {
      if (!st.closed) notice("已取消生成");
      return false;
    }
    if (!st.closed && !e?.handledInline) {
      notice(e?.message || "AI 请求失败");
      if (e && typeof e === "object") e.handledInline = true;
    }
    return false;
  } finally {
    if (st.aiJob?.token === token) {
      st.aiJob = null;
      if (!st.closed) rerender();
    }
  }
}

function yxp2Ai(right, st, locked, mark, rerender) {
  const canAi = enabled("ai", "use");
  const busy = Boolean(st.aiJob);
  const head = el("div", null, { class: "yxv-ai-head" });
  const t = el("div");
  t.append(el("strong", "方案助手"), el("small", "艺界星途 AI", { class: "v-muted" }));
  const tier = el("div", null, { class: "yxv-tier", role: "group", "aria-label": "AI 模式" });
  for (const [k, n] of [[false, "快速"], [true, "深度"]]) {
    const b = el("button", n, { type: "button", "aria-pressed": String(!!st.aiDeep === k) });
    b.disabled = busy || !canAi;
    b.addEventListener("click", () => ((st.aiDeep = k), rerender()));
    tier.append(b);
  }
  head.append(
    el("span", "AI", { class: "yxv-ai-logo", "aria-hidden": "true" }),
    t,
    el("span", null, { class: "v-spacer" }),
    ...(canAi && typeof yxAiUsageChip === "function" ? [yxAiUsageChip()] : []),
    tier,
  );
  right.append(head);
  const body = el("div", null, { class: "yxv-ai-body" });
  right.append(body);
  if (!canAi) return body.append(el("p", "当前账号未开启 AI 助手权限", { class: "v-muted" }));
  if (locked) return body.append(el("p", "方案已锁定，助手只能用在可编辑的方案上。", { class: "v-muted" }));

  const hasCards = Boolean(st.cards?.list?.length);
  const quotes = yxp2BuildContextQuotes(st);
  if (quotes.length) {
    const qBox = el("details", null, { class: "yxp2-quotes yxp2-subcard" });
    qBox.open = st.quotesOpen ?? !hasCards;
    qBox.addEventListener("toggle", () => {
      st.quotesOpen = qBox.open;
    });
    const qSum = el("summary", null, { class: "yxp2-quotes-sum" });
    qSum.append(el("span", "将参考的咨询与跟进摘句（" + quotes.length + "）"));
    qBox.append(qSum);
    const qList = el("ul", null, { class: "yxp2-quotes-list" });
    for (const q of quotes) {
      const li = el("li");
      if (q.label) li.append(el("strong", q.label + "："));
      li.append(el("span", q.text.length > 200 ? q.text.slice(0, 200) + "…" : q.text));
      qList.append(li);
    }
    const importBtn = button("带入档案备注", () => {
      const combined = quotes.map((q) => (q.label ? "【" + q.label + "】" + q.text : q.text)).join("\n");
      if (!combined) return;
      if ((st.briefText || "").includes(combined)) return notice("档案备注已在输入框中");
      st.briefText = ((st.briefText || "").trim() ? st.briefText.trim() + "\n" + combined : combined).slice(0, 8000);
      st.briefExpanded = true;
      rerender();
      notice("已带入档案备注", "success");
    });
    importBtn.disabled = busy;
    qBox.append(qList, importBtn);
    body.append(qBox);
  }

  if (busy) {
    const flight = el("div", null, { class: "yxp2-ai-flight yxp2-subcard", role: "status", "aria-live": "polite" });
    flight.append(
      el("span", st.aiJob.label || "正在生成方案建议…"),
      button("取消", () => st.aiJob?.controller?.abort()),
    );
    body.append(flight);
  }

  if (hasCards && !st.briefExpanded) {
    const collapsedBar = el("div", null, { class: "yxp2-brief-collapsed yxp2-subcard" });
    collapsedBar.append(
      el("span", "咨询原话（" + (st.briefText || "").length + " 字）", { class: "v-muted" }),
      button("展开修改", () => {
        st.briefExpanded = true;
        rerender();
      }),
    );
    body.append(collapsedBar);
  } else {
    // 长输入框：顾问用口语描述情况或提修改要求，AI 自己判断是填写还是修改
    const lab = el("label", null, { class: "yxp2-brief" });
    const headRow = el("div", null, { class: "yxp2-group-head" });
    headRow.append(el("small", "说说学员情况，或者想怎么改", { class: "yxv-label" }));
    if (hasCards) {
      headRow.append(
        yxp2ActBtn("收起原话", () => {
          st.briefExpanded = false;
          rerender();
        }),
      );
    }
    lab.append(headRow);
    const ta = el("textarea", null, {
      rows: "9",
      maxlength: "8000",
      placeholder:
        "直接用口语写，比如：\n孩子初二，钢琴 6 级，手型有点塌，视唱一般；家长想走艺考，明年 7 月考 8 级，预算一年 3 万左右，每周能上两次课。\n\n也可以写修改要求：考级推迟一个月，每周加一节视唱练耳。",
    });
    ta.value = st.briefText || "";
    ta.disabled = busy;
    const cnt = el("small", (ta.value.length || 0) + " / 8000", { class: "v-muted yxp2-cnt" });
    ta.addEventListener("input", () => ((st.briefText = ta.value), (cnt.textContent = ta.value.length + " / 8000")));
    lab.append(ta, cnt);
    body.append(lab);
    const row = el("div", null, { class: "yxp2-brief-row" });
    const scope = el("select", null, { "aria-label": "只改哪一块", class: "yxp2-mini" });
    scope.append(el("option", "自动判断要改哪里", { value: "auto" }));
    for (const k of st.doc.module_order) scope.append(el("option", "只改：" + (st.doc.modules[k].title || YXP2_MODS[k]), { value: k }));
    scope.value = st.scope || "auto";
    scope.disabled = busy;
    scope.addEventListener("change", () => (st.scope = scope.value));
    const genBtn = yxAiButton("整理并生成", () => yxp2Brief(st, rerender), "primary");
    if (busy) genBtn.disabled = true;
    row.append(scope, genBtn);
    body.append(row, el("p", "会整理成方案里的文字，并排好阶段和课程。建议逐条采用，不会自动改方案。写的原话会随方案保存，只有员工能看到。", { class: "v-muted yxp2-hint" }));
  }

  if (st.cards) yxp2Cards(body, st, mark, rerender);

  // 底部独立常驻微调与润色栏（不覆盖咨询原话）
  const foot = el("div", null, { class: "yxv-ai-foot" });
  const tweakInput = el("input", null, {
    type: "text",
    class: "yxp2-tweak-input",
    maxlength: "1000",
    placeholder: "一句话微调（如：考级推迟一个月、预算控制在两万内）",
    "aria-label": "一句话微调",
    value: st.tweakText || "",
  });
  tweakInput.disabled = busy;
  const adjustBtn = button("按要求微调", () => yxp2Adjust(st, rerender), "primary");
  adjustBtn.disabled = busy || !(st.tweakText || "").trim();
  const polishBtn = button("润色文字", () => yxp2Polish(st, rerender));
  polishBtn.disabled = busy;
  tweakInput.addEventListener("input", () => {
    st.tweakText = tweakInput.value;
    adjustBtn.disabled = Boolean(st.aiJob) || !tweakInput.value.trim();
  });
  tweakInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && tweakInput.value.trim() && !st.aiJob) {
      e.preventDefault();
      yxp2Adjust(st, rerender).catch((err) => notice(err?.message || "AI 请求失败"));
    }
  });
  const footBtns = el("div", null, { class: "yxv-btnrow yxp2-tweak-btns" });
  footBtns.append(adjustBtn, polishBtn);
  foot.append(tweakInput, footBtns);
  right.append(foot);
}
async function yxp2Brief(st, rerender) {
  if (st.aiJob) return;
  const text = (st.briefText || "").trim();
  if (!text) return notice("先写几句学员情况或修改要求");
  if (st.dirty) await yxp2Save(st, () => {});
  if (st.dirty) return;
  if (text !== (st.brief?.text || "")) {
    try {
      st.brief = (await api("plans/" + encodeURIComponent(st.doc.id) + "/brief", "PUT", { version: st.brief?.version || 0, text })).brief;
    } catch (e) {
      if (e.code !== "version_conflict") throw e;
      st.brief = e.details?.latest || st.brief;
      st.brief = (await api("plans/" + encodeURIComponent(st.doc.id) + "/brief", "PUT", { version: st.brief.version, text })).brief;
    }
  }
  await yxp2RunAiJob(st, "正在生成方案建议…", rerender, async (signal, token) => {
    try {
      const res = await yxAi(
        "plan/brief",
        {
          plan_id: st.doc.id,
          doc_version: 2,
          plan_version: st.doc.version,
          brief_version: st.brief.version,
          scope: st.scope || "auto",
          tier: st.aiDeep ? "deep" : "fast",
        },
        false,
        { signal },
      );
      if (st.closed || signal.aborted || st.aiJob?.token !== token) return;
      yxp2IngestAiCards(st, res);
    } catch (e) {
      if (e?.name === "AbortError" || e?.code === "aborted" || signal.aborted) throw e;
      e.message = "原话已保存。" + e.message;
      throw e;
    }
  });
}
async function yxp2Adjust(st, rerender) {
  if (st.aiJob) return;
  const instruction = (st.tweakText || "").trim();
  if (!instruction) return notice("先填写一句话微调要求");
  if (st.dirty) await yxp2Save(st, () => {});
  if (st.dirty) return;
  await yxp2RunAiJob(st, "正在生成方案建议…", rerender, async (signal, token) => {
    const res = await yxAi(
      "plan/adjust",
      {
        plan_id: st.doc.id,
        doc_version: 2,
        plan_version: st.doc.version,
        brief_version: st.brief?.version || 0,
        instruction,
        scope: st.scope || "auto",
        tier: st.aiDeep ? "deep" : "fast",
      },
      false,
      { signal },
    );
    if (st.closed || signal.aborted || st.aiJob?.token !== token) return;
    st.tweakText = "";
    yxp2IngestAiCards(st, res);
  });
}
async function yxp2Polish(st, rerender) {
  if (st.aiJob) return;
  if (st.dirty) await yxp2Save(st, () => {});
  if (st.dirty) return;
  const instruction = (st.tweakText || "").trim();
  await yxp2RunAiJob(st, "正在生成方案建议…", rerender, async (signal, token) => {
    const res = await yxAi(
      "plan/polish",
      {
        plan_id: st.doc.id,
        doc_version: 2,
        plan_version: st.doc.version,
        brief_version: st.brief?.version || 0,
        ...(instruction ? { instruction } : {}),
        scope: st.scope || "auto",
        tier: st.aiDeep ? "deep" : "fast",
      },
      false,
      { signal },
    );
    if (st.closed || signal.aborted || st.aiJob?.token !== token) return;
    yxp2IngestAiCards(st, res);
  });
}
function yxp2Cards(body, st, mark, rerender) {
  const S = st.cards;
  if (!S.list.length) {
    body.append(el("p", "这次没有生成合适的建议，可以多写一些情况再试。", { class: "v-muted" }));
    const w = yxAiWarnings(S.warnings);
    if (w) body.append(w);
    return;
  }
  if (S.list.length > 1) {
    const tabs = el("div", null, { class: "yxv-seg yxv-seg-full", role: "tablist" });
    S.list.forEach((sg, i) => {
      const b = el("button", "方案 " + "ABC"[i] + (sg.payload?.recommended ? "（推荐）" : ""), { type: "button", role: "tab", "aria-selected": String(S.v === i), "aria-pressed": String(S.v === i) });
      b.addEventListener("click", () => ((S.v = i), rerender()));
      tabs.append(b);
    });
    body.append(tabs);
  }
  const sg = S.list[S.v],
    P = sg.payload || {},
    cards = P.cards || [];
  const key = (c) => sg.id + "|" + c.card_id;
  const byId = Object.fromEntries(cards.map((c) => [c.card_id, c]));
  const set = (c, on) => {
    S.pick[key(c)] = on;
    if (on) for (const d of c.depends_on || []) byId[d] && set(byId[d], true);
    else for (const x of cards) if ((x.depends_on || []).includes(c.card_id) && S.pick[key(x)]) set(x, false);
  };
  if (P.completion && Object.values(P.completion).includes("partial")) body.append(el("p", "这次只生成了一部分，可以补充情况后再试。", { class: "v-muted" }));

  const cardDom = new Map();
  let adoptBtn = null;
  const syncPicksDom = () => {
    for (const c of cards) {
      const on = !!S.pick[key(c)];
      const dom = cardDom.get(c.card_id);
      if (dom) {
        dom.cb.checked = on;
        dom.card.classList.toggle("is-on", on);
      }
    }
    if (adoptBtn) {
      const cnt = cards.filter((c) => S.pick[key(c)]).length;
      const lbl = "采用所选（" + cnt + "）";
      const face = adoptBtn.querySelector(".ui-button-face > span:last-child");
      if (face) face.textContent = lbl;
      else adoptBtn.textContent = lbl;
    }
  };

  // 顶部快捷全选栏与阶段配课落位模式切换
  const quickBar = el("div", null, { class: "yxp2-cards-toolbar" });
  const selBtns = el("div", null, { class: "yxp2-action-cluster" });
  selBtns.append(
    yxp2ActBtn("全选本组", () => {
      for (const c of cards) S.pick[key(c)] = true;
      syncPicksDom();
    }),
    yxp2ActBtn("全不选", () => {
      for (const c of cards) S.pick[key(c)] = false;
      syncPicksDom();
    }),
  );
  quickBar.append(selBtns);
  body.append(quickBar);

  if (cards.some((c) => (c.entity_type === "stage" || c.entity_type === "course_line") && c.op === "add")) {
    const modeBox = el("div", null, { class: "yxp2-struct-mode yxp2-subcard" });
    modeBox.append(el("small", "阶段配课落位", { class: "yxv-label" }));
    const modeSeg = el("div", null, { class: "yxv-seg yxv-seg-full", role: "radiogroup", "aria-label": "阶段配课落位" });
    const modeBtns = [];
    for (const [val, text] of [
      [false, "在现有基础上增补"],
      [true, "覆盖重排现有阶段与课程"],
    ]) {
      const on = Boolean(st.replacePlanStructure) === val;
      const b = el("button", text, {
        type: "button",
        role: "radio",
        "aria-checked": String(on),
        "aria-pressed": String(on),
      });
      b.addEventListener("click", () => {
        st.replacePlanStructure = val;
        for (const [btnVal, btnEl] of modeBtns) {
          const active = btnVal === val;
          btnEl.setAttribute("aria-checked", String(active));
          btnEl.setAttribute("aria-pressed", String(active));
        }
      });
      modeBtns.push([val, b]);
      modeSeg.append(b);
    }
    modeBox.append(modeSeg);
    body.append(modeBox);
  }

  const mods = [...new Set(cards.map((c) => c.module))];
  for (const m of mods) {
    const box = el("div", null, { class: "yxp2-cgroup" });
    box.append(el("h4", st.doc.modules[m]?.title || YXP2_MODS[m] || m));
    for (const c of cards.filter((x) => x.module === m)) {
      const card = el("label", null, { class: "yxp2-cardx" + (S.pick[key(c)] ? " is-on" : "") });
      const cb = el("input", null, { type: "checkbox" });
      cb.checked = !!S.pick[key(c)];
      cb.addEventListener("change", () => {
        set(c, cb.checked);
        syncPicksDom();
      });
      cardDom.set(c.card_id, { card, cb });
      const tx = el("div");
      const afterTitle = typeof c.after === "object" && c.after !== null ? c.after.name || c.after.title : "";
      const beforeTitle = typeof c.before === "object" && c.before !== null ? c.before.name || c.before.title : "";
      const headText = afterTitle || c.label || beforeTitle || "";
      tx.append(el("strong", (c.op === "remove" ? "删除：" : c.op === "add" ? "新增：" : "") + headText));
      if (c.op === "update" && c.before != null) {
        const beforeStr = yxp2CardText(c, c.before).trim();
        if (beforeStr) tx.append(el("p", (beforeStr.length > 160 ? beforeStr.slice(0, 160) + "…" : beforeStr), { class: "yxp2-before" }));
      }
      if (c.op !== "remove") {
        const fullAfter = yxp2CardText(c, c.after);
        if (fullAfter) {
          const afterP = el("p", fullAfter.length > 240 ? fullAfter.slice(0, 240) + "…" : fullAfter, { class: "yxp2-after" });
          tx.append(afterP);
          if (fullAfter.length > 240) {
            let expanded = false;
            const moreBtn = el("button", "展开全文", { type: "button", class: "yxp2-link-btn yxp2-card-more" });
            moreBtn.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              expanded = !expanded;
              afterP.textContent = expanded ? fullAfter : fullAfter.slice(0, 240) + "…";
              moreBtn.textContent = expanded ? "收起" : "展开全文";
            });
            tx.append(moreBtn);
          }
        }
      }
      if (c.evidence?.kind === "quote" && c.evidence.verified && c.evidence.quote) tx.append(el("small", "你写的：“" + c.evidence.quote.slice(0, 60) + "”", { class: "v-muted" }));
      card.append(cb, tx);
      box.append(card);
    }
    body.append(box);
  }
  const initPickedCount = cards.filter((c) => S.pick[key(c)]).length;
  const tot = P.computed?.total;
  if (tot) body.append(el("p", "全部采用后约 " + (tot.amount != null ? yxp2Money(tot.amount) : "已确定 " + yxp2Money(tot.known_amount)) + "，部分采用以保存后的金额为准。", { class: "v-muted" }));
  const w = yxAiWarnings(S.warnings);
  if (w) body.append(w);
  const ops = el("div", null, { class: "yxv-btnrow yxp2-cards-ops" });
  adoptBtn = button(
    "采用所选（" + initPickedCount + "）",
    () => {
      const picked = cards.filter((c) => S.pick[key(c)]);
      if (!picked.length) return notice("先勾选要采用的建议");
      yxp2HistFlush(st);
      if (st.replacePlanStructure && picked.some((c) => (c.entity_type === "stage" || c.entity_type === "course_line") && c.op === "add")) {
        st.doc.modules.path.stages = [];
        st.doc.modules.courses.groups = [];
        st.doc.modules.courses.lines = [];
        st.doc.modules.courses.stage_settings = [];
        if (st.doc.modules.fees) {
          st.doc.modules.fees.due_dates = {};
          for (const x of [...(st.doc.modules.fees.stage_extras || []), ...(st.doc.modules.fees.custom || []), ...(st.doc.modules.fees.fixed || [])]) {
            if (x.stage_key) x.stage_key = null;
          }
        }
      }
      // 依赖顺序：先阶段/分组，再课程
      const order = ["module", "budget", "stage", "stage_node", "timeline_item", "course_group", "course_line", "teacher_group", "teacher", "goal_group", "goal", "photo_page"];
      for (const c of [...picked].sort((a, b) => order.indexOf(a.entity_type) - order.indexOf(b.entity_type))) yxp2ApplyCard(st.doc, c);
      const validStageKeys = new Set((st.doc.modules.path.stages || []).map((s) => s.key));
      const fallbackStageKey = st.doc.modules.path.stages?.[0]?.key || null;
      const groupStages = new Map();
      for (const gp of st.doc.modules.courses.groups || []) {
        if (gp.stage_key && !validStageKeys.has(gp.stage_key)) gp.stage_key = fallbackStageKey;
        if (gp.group_id) groupStages.set(gp.group_id, gp.stage_key || null);
      }
      for (const ln of st.doc.modules.courses.lines || []) {
        if (ln.stage_key && !validStageKeys.has(ln.stage_key)) ln.stage_key = fallbackStageKey;
        if (ln.group_id) {
          if (groupStages.has(ln.group_id)) ln.stage_key = groupStages.get(ln.group_id);
          else ln.group_id = null;
        }
      }
      yxp2HistCommit(st);
      if (P.price_list_rev != null) st.priceRev = P.price_list_rev;
      (st.applied ||= []).push(sg.id);
      // 绑定当前文档版本，撤销或版本变化后自动失效，杜绝 PUT 422 死锁
      (st.appliedCards ||= []).push({
        _baseVer: st.doc.version,
        suggestion_id: sg.id,
        card_ids: picked.map((c) => c.card_id),
        edited_card_ids: picked.map((c) => c.card_id),
      });
      const openSet = yxp2EnsureOpenSet(st);
      const changedMods = [...new Set(picked.map((c) => c.module).filter((m) => m && st.doc.modules?.[m]))];
      for (const m of changedMods) openSet.add(m);
      const firstMod = (st.doc.module_order || []).find((m) => changedMods.includes(m)) || changedMods[0];
      if (firstMod) {
        st.activeMod = firstMod;
        st.tab = "content";
        st._pendingScrollToMod = firstMod;
        st._pendingScrollLeftMod = firstMod;
      }
      st.cards = null;
      st.briefExpanded = false;
      mark({ skipHist: true });
      rerender();
      notice("已填入方案，检查后记得保存", "success");
    },
    "primary",
  );
  ops.append(
    adoptBtn,
    button("都不要", () => ((st.cards = null), rerender())),
  );
  body.append(ops);
}

// ---------- 预览数据（编辑器里，按家长看到的样子）----------
function yxp2PreviewData(st) {
  const d = st.doc;
  return {
    doc_version: 2,
    title: d.title,
    subject: d.subject,
    style: d.style,
    meta: d.meta,
    module_order: d.module_order,
    modules: d.modules,
    computed: d.computed || {},
    student: { display_name: d.modules.basic.student_name || st.student?.name || st.partyName || "" },
    consultant: { name: me?.user?.name || "" },
    brand: {
      name: brand?.display_name,
      logo: st.brandLogo || brand?.logo || brand?.logo_url || null,
      primary_color: brand?.theme_color || brand?.primary_color || null,
      qr_image_id: st.brandQr || null,
      qr_url: st.brandQrUrl || null,
    },
    profile: st.profile || null,
  };
}

// ---------- v2 方案排版：封面 + 按版块顺序的内页，自动分页（A4）----------
const YXD2_LATIN = { assessment: "Assessment", strategy: "Strategy", path: "Learning Path", timeline: "Key Dates", courses: "Course Plan", teachers: "Faculty", fees: "Tuition", goals: "Goals", photos: "Gallery", about: "About Us" };

function yxp2SanitizeInline(raw, maxLen = 200, multiline = false) {
  let s = String(raw ?? "").replace(/[<>]/g, "").replace(/\u00a0/g, " ");
  if (multiline) s = s.replace(/\r\n?/g, "\n");
  else s = s.replace(/[\r\n]+/g, " ");
  const chars = [...s];
  return chars.length > maxLen ? chars.slice(0, maxLen).join("") : s;
}

function yxp2ParseInlineDate(raw) {
  const s = String(raw ?? "").trim();
  if (!s || s === "待定" || s === "—") return { ok: true, value: null };
  const m = /^(20\d{2}|2100)[-./年](0?[1-9]|1[0-2])[-./月](0?[1-9]|[12]\d|3[01])日?$/.exec(s);
  if (!m) return { ok: false, value: null };
  const yyyy = Number(m[1]),
    mm = Number(m[2]),
    dd = Number(m[3]);
  const iso = String(yyyy) + "-" + String(mm).padStart(2, "0") + "-" + String(dd).padStart(2, "0");
  const dt = new Date(iso + "T00:00:00Z");
  if (dt.getUTCFullYear() !== yyyy || dt.getUTCMonth() + 1 !== mm || dt.getUTCDate() !== dd) return { ok: false, value: null };
  return { ok: true, value: iso };
}

function yxp2SerializeRichNode(node) {
  let out = "";
  for (const child of node.childNodes || []) {
    if (child.nodeType === 3) {
      out += child.nodeValue || "";
    } else if (child.nodeType === 1) {
      const tag = child.tagName;
      if (tag === "BR") {
        out += "\n";
      } else if (tag === "B" || tag === "STRONG") {
        const inner = yxp2SerializeRichNode(child).replace(/\*+/g, "");
        out += inner ? "**" + inner + "**" : "";
      } else {
        out += yxp2SerializeRichNode(child);
      }
    }
  }
  return out;
}

function yxd2Rich(text, editSpec) {
  // 方案正文只认 **加粗** 和行首“- ”列表
  const box = el("div", null, { class: "yxd-text" });
  let ul = null;
  const rawLines = String(text || "").split("\n");
  rawLines.forEach((raw, lineIdx) => {
    const line = raw.trimEnd();
    if (!line.trim()) {
      ul = null;
      return;
    }
    const li = /^\s*[-•]\s+(.*)$/.exec(line);
    const fill = (node, t) => {
      for (const part of String(t).split(/(\*\*[^*\n]+\*\*)/g)) {
        if (!part) continue;
        if (/^\*\*[^*]+\*\*$/.test(part)) node.append(el("b", part.slice(2, -2)));
        else node.append(part);
      }
      return node;
    };
    if (li) {
      if (!ul) box.append((ul = el("ul")));
      const liEl = fill(el("li"), li[1]);
      if (editSpec) {
        editSpec.makeEditable(
          liEl,
          () => {
            const cur = String(editSpec.get() || "").split("\n")[lineIdx] || "";
            const m = /^\s*[-•]\s+(.*)$/.exec(cur.trimEnd());
            return m ? m[1] : cur;
          },
          (v) => {
            const arr = String(editSpec.get() || "").split("\n");
            while (arr.length <= lineIdx) arr.push("");
            arr[lineIdx] = "- " + v;
            editSpec.set(yxp2SanitizeInline(arr.join("\n"), editSpec.maxLen, true));
          },
          { maxLen: editSpec.maxLen, multiline: false, richBold: true, modKey: editSpec.modKey, itemId: editSpec.itemId },
        );
      }
      ul.append(liEl);
    } else {
      ul = null;
      const pEl = fill(el("p"), line);
      if (editSpec) {
        editSpec.makeEditable(
          pEl,
          () => String(editSpec.get() || "").split("\n")[lineIdx] || "",
          (v) => {
            const arr = String(editSpec.get() || "").split("\n");
            while (arr.length <= lineIdx) arr.push("");
            arr[lineIdx] = v;
            editSpec.set(yxp2SanitizeInline(arr.join("\n"), editSpec.maxLen, true));
          },
          { maxLen: editSpec.maxLen, multiline: false, richBold: true, modKey: editSpec.modKey, itemId: editSpec.itemId },
        );
      }
      box.append(pEl);
    }
  });
  return box;
}

function yxd2Month(s, e) {
  const f = (m) => (m ? m.replace(/^(\d{4})-0?(\d+)$/, "$1 年 $2 月") : "");
  return s && e ? f(s) + " – " + f(e) : f(s || e);
}

function yxPlanDocument2(rd, manifest, mediaUrl, opts) {
  const isEditable = Boolean(opts?.editable && opts?.rawDoc);
  const isInteractive = Boolean(opts?.editable || opts?.interactive);
  const R = isEditable ? opts.rawDoc : null;
  const RM = R?.modules || null;
  const activeMod = isInteractive ? opts?.activeMod || "" : "";

  let editSeq = 0;
  const editBindings = isEditable ? new Map() : null;
  const makeEditable = (node, getVal, setVal, meta = {}) => {
    if (!isEditable || !node) return node;
    const eid = "e" + ++editSeq;
    node.classList.add("yxd-editable");
    node.setAttribute("contenteditable", "true");
    node.setAttribute("spellcheck", "false");
    node.dataset.editId = eid;
    editBindings.set(eid, {
      getVal,
      setVal,
      maxLen: meta.maxLen || 200,
      multiline: !!meta.multiline,
      richBold: !!meta.richBold,
      modKey: meta.modKey || "",
      itemId: meta.itemId || "",
    });
    return node;
  };
  const makeBadge = (label) => {
    if (!opts?.editable) return null;
    const b = el("span", "✎ 点击定位 · " + label, { class: "yxd-sec-badge", contenteditable: "false" });
    return b;
  };
  const bindMediaTrigger = (node, fn, titleText) => {
    if (!isEditable || !node || !fn) return node;
    node.classList.add("yxd-clickable-media");
    if (titleText) node.setAttribute("title", titleText);
    node.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn();
    });
    return node;
  };

  const tok = manifest?.tokens?.color || {};
  const comp = manifest?.components || {};
  const packId = String(rd.style?.pack_id || manifest?.id || "stp_folio");
  const primary = tok.use_tenant_primary !== false && /^#[0-9a-f]{6}$/i.test(rd.brand?.primary_color || "") ? rd.brand.primary_color : /^#[0-9a-f]{6}$/i.test(tok.primary || "") ? tok.primary : "#6A35B8";
  const rawPaper = /^#[0-9a-f]{6}$/i.test(tok.paper || "") ? tok.paper : "";
  const darkPaper = Boolean(rawPaper && yxdLum(rawPaper) < 0.45);
  const paper = darkPaper ? (packId === "stp_stage" ? "#FAF8FD" : "#FCFBF7") : rawPaper || "#FCFBF7";
  const ink = darkPaper ? (packId === "stp_stage" ? "#231B30" : "#211E29") : /^#[0-9a-f]{6}$/i.test(tok.ink || "") ? tok.ink : "#211A30";
  const muted = darkPaper ? "#6B6475" : /^#[0-9a-f]{6}$/i.test(tok.muted || "") ? tok.muted : "#6B6475";
  const accent = /^#[0-9a-f]{6}$/i.test(tok.accent || "") ? tok.accent : "#C4A460";
  const cover = String(comp["plan.cover"] || "folio").replace(/[^a-z]/g, "");
  const docEl = el("article", null, { class: "yxp-doc yxd yxd2 is-" + cover + " sh-" + String(comp["plan.section_header"] || "numeral").replace(/[^a-z]/g, "") + " sb-" + String(comp["plan.stage_block"] || "band").replace(/[^a-z]/g, "") + " tc-" + String(comp["plan.total_card"] || "solid").replace(/[^a-z]/g, "") + (isInteractive ? " yxd-interactive" : "") });
  docEl.dataset.pack = packId;
  docEl.style.setProperty("--yxp-primary", primary);
  docEl.style.setProperty("--yxd-cover-bg", primary);
  docEl.style.setProperty("--yxd-on-primary", yxdContrast("#ffffff", primary) >= 4.5 ? "#ffffff" : ink);
  for (const [k, v] of [["ink", ink], ["paper", paper], ["accent", accent], ["muted", muted]]) if (/^#[0-9a-f]{6}$/i.test(v || "")) docEl.style.setProperty("--yxp-" + k, v);
  const M = rd.modules,
    C = rd.computed || {},
    sty = rd.style || {},
    B = M.basic || {};
  const en = !!B.english_enabled;
  const img = (id, url) => url || (id && mediaUrl ? mediaUrl(id) : null);
  const who = rd.student?.display_name || B.student_name || "";
  const money = (v) => (v == null ? "—" : yxpMoney(v));
  const pages = [];
  const page = (cls) => {
    const p = el("section", null, { class: "yxp-page yxd-page " + (cls || "") });
    docEl.append(p);
    pages.push(p);
    return p;
  };
  let cv = null;
  // ---- 封面 ----
  if (B.visible !== false && B.cover_visible !== false) {
    cv = page("yxd-cover" + (activeMod === "basic" ? " is-active-sec" : ""));
    cv.dataset.mod = "basic";
    const coverBadge = makeBadge("基本信息");
    if (coverBadge) cv.append(coverBadge);
    const logo = el("div", null, { class: "yxd-logo" + (rd.brand?.logo ? "" : " is-monogram") });
    if (rd.brand?.logo) logo.append(el("img", null, { src: rd.brand.logo, alt: rd.brand?.name || "" }));
    else {
      const initial = Array.from(String(rd.brand?.name || "").trim())[0] || "艺";
      logo.append(el("i", initial, { class: "yxd-logo-mark", "aria-hidden": "true" }));
      if (rd.brand?.name) logo.append(el("span", rd.brand.name));
    }
    const pu = img(sty.cover_image_id, sty.cover_image_url);
    const photo = pu ? el("img", null, { src: pu, alt: "", class: "yxd-photo" }) : null;
    if (!photo) cv.classList.add("is-nophoto");
    if (photo && sty.focal_point) photo.style.setProperty("object-position", Math.round((sty.focal_point.x ?? 0.5) * 100) + "% " + Math.round((sty.focal_point.y ?? 0.5) * 100) + "%");
    const textBox = el("div", null, { class: "yxd-cover-text" });
    const eyebrow = B.cover_eyebrow || (yxdLatinOn(rd) ? YXD_LATIN[rd.subject] || "Learning Plan" : "");
    if (eyebrow) {
      const ebEl = el("p", eyebrow, { class: "yxd-latin" });
      if (isEditable) {
        makeEditable(ebEl, () => RM.basic.cover_eyebrow || eyebrow, (v) => (RM.basic.cover_eyebrow = v), { maxLen: 200, modKey: "basic" });
      }
      textBox.append(ebEl);
    }
    const h1 = el("h1", rd.title || "学习方案");
    if (isEditable) {
      makeEditable(h1, () => R.title || "", (v) => (R.title = v), { maxLen: 200, modKey: "basic" });
    }
    textBox.append(h1);
    const st0 = M.path?.stages || [];
    const monthSpan = yxd2Month(st0[0]?.start_month, st0.at(-1)?.end_month);
    const sub = [B.cover_subtitle, monthSpan].filter(Boolean).join(" · ");
    if (sub) {
      if (isEditable) {
        const subP = el("p", null, { class: "yxd-sub" });
        const subSpan = el("span", B.cover_subtitle || "");
        makeEditable(subSpan, () => RM.basic.cover_subtitle || "", (v) => (RM.basic.cover_subtitle = v), { maxLen: 1000, multiline: true, modKey: "basic" });
        subP.append(subSpan);
        if (monthSpan) subP.append((B.cover_subtitle ? " · " : "") + monthSpan);
        textBox.append(subP);
      } else {
        textBox.append(el("p", sub, { class: "yxd-sub" }));
      }
    }
    textBox.append(el("i", null, { class: "yxd-rule" }));
    const hasStages = st0.length > 0;
    const coverNums = (C.cover_numbers || []).filter((x) => x.value != null && x.value !== "" && (hasStages || Number(x.value) !== 0 || x.unit !== "个月"));
    if ((C.cover_numbers || []).length <= 1 && hasStages) {
      coverNums.push({
        label: "培养阶段",
        value: String(st0.length),
        unit: "个阶段",
        sub: st0.map((s) => s.name).filter(Boolean).join(" · "),
      });
      const totalUnits = C.total?.units ?? C.total?.known_units ?? 0;
      if (totalUnits > 0 && M.courses?.visible !== false) {
        const activeCourses = (M.courses?.lines || []).filter((l) => !l.optional).length;
        coverNums.push({
          label: "规划课时",
          value: String(totalUnits),
          unit: "课时",
          sub: activeCourses ? activeCourses + " 门课程配置" : "",
        });
      }
      const tlItems = M.timeline?.visible !== false ? M.timeline?.items || [] : [];
      if (tlItems.length > 0) {
        const sortedTl = [...tlItems].sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")));
        coverNums.push({
          label: "关键节点",
          value: String(tlItems.length),
          unit: "个里程碑",
          sub: sortedTl[0]?.name || "",
        });
      }
    }
    const nums = el("div", null, { class: "yxd-nums" });
    for (const n of coverNums) {
      const b = el("div");
      b.append(el("small", n.label), el("b", n.value, { class: "yxd-num" }), el("span", n.unit), ...(n.sub ? [el("small", n.sub, { class: "yxd-nsub" })] : []));
      nums.append(b);
    }
    const hasNums = nums.childElementCount > 0;
    const cMetaName = rd.meta?.contact?.name ?? (sty.show_consultant !== false ? rd.consultant?.name : "") ?? "";
    const meta = el("p", [who ? "学员 " + who + (B.grade ? " · " + B.grade : "") : "", B.direction ? B.direction + (en && B.direction_en ? " / " + B.direction_en : "") : "", (rd.meta?.contact?.name || sty.show_consultant) && cMetaName ? "顾问 " + cMetaName : "", String(B.plan_date || "").replaceAll("-", ".")].filter(Boolean).join("　　"), { class: "yxd-meta" });
    const explicitMode = sty.text_mode && sty.text_mode !== "auto" ? sty.text_mode : null;
    const mkUploadBtn = () => {
      if (!isEditable || photo || !opts?.onPickCoverImage) return null;
      const btn = el("button", "＋ 封面配图", { type: "button", class: "yxd-cover-upload", contenteditable: "false" });
      return bindMediaTrigger(btn, opts.onPickCoverImage, "上传或选择封面配图");
    };
    if (cover === "stage") {
      const bg = el("div", null, { class: "yxd-stage-bg" + (isEditable ? " yxd-stage-photo" : "") });
      if (photo) {
        bg.append(photo);
        bindMediaTrigger(bg, opts?.onPickCoverImage, "点击更换封面主图");
      }
      const top = el("div", null, { class: "yxd-cover-top" });
      const upBtn = mkUploadBtn();
      top.append(logo, ...(upBtn ? [upBtn] : []), el("span", yxdLatinOn(rd) ? "Study Plan" : "学习方案", { class: "yxd-kicker" }));
      if (hasNums) textBox.append(nums);
      textBox.append(meta);
      cv.append(bg, top, textBox);
      const set = (m) => (cv.dataset.text = m);
      if (explicitMode) set(explicitMode);
      else if (photo) {
        set("light");
        yxdPhotoMode(photo, { x: 0.05, y: 0.55, w: 0.9, h: 0.4 }, set);
      } else set(yxdContrast("#ffffff", primary) >= 4.5 ? "light" : "dark");
    } else if (cover === "journal") {
      cv.append(el("i", null, { class: "yxd-blob a" }), el("i", null, { class: "yxd-blob b" }));
      const top = el("div", null, { class: "yxd-cover-top" });
      const upBtn = mkUploadBtn();
      top.append(logo, ...(upBtn ? [upBtn] : []));
      const frame = el("figure", null, { class: "yxd-polaroid" + (isEditable ? " yxd-journal-photo" : "") });
      frame.append(photo || el("div", null, { class: "yxd-photo-empty" }), el("figcaption", (String(st0[0]?.start_month || "").slice(0, 4) || "") + " · " + (rd.brand?.name || "")));
      if (photo) bindMediaTrigger(frame, opts?.onPickCoverImage, "点击更换封面主图");
      if (hasNums) textBox.append(nums);
      cv.append(top, frame, textBox, meta);
      if (explicitMode) cv.dataset.text = explicitMode;
    } else {
      const arch = el("div", null, { class: "yxd-arch" });
      arch.append(photo || el("div", null, { class: "yxd-photo-empty" }));
      if (photo) bindMediaTrigger(arch, opts?.onPickCoverImage, "点击更换封面主图");
      const band = el("div", null, { class: "yxd-band" });
      const head = el("div", null, { class: "yxd-band-head" });
      const upBtn = mkUploadBtn();
      if (upBtn) {
        const rightWrap = el("div", null, { class: "yxd-cover-top-actions" });
        rightWrap.append(logo, upBtn);
        head.append(textBox, rightWrap);
      } else {
        head.append(textBox, logo);
      }
      band.append(head);
      if (hasNums) band.append(nums);
      band.append(meta);
      cv.append(arch, band);
      if (explicitMode) cv.dataset.text = explicitMode;
    }
    const rawCorner = manifest?.decor?.corner_image;
    const corner = rawCorner
      ? /^(https?:|\/|data:)/.test(String(rawCorner))
        ? String(rawCorner)
        : manifest?.asset_base
          ? manifest.asset_base + String(rawCorner).replace(/^assets\//, "")
          : null
      : null;
    if (corner) cv.append(el("img", null, { src: corner, alt: "", class: "yxd-corner" }));
  }
  // ---- 内页：先按版块生成“块”，挂到页面上后再按 A4 高度分页 ----
  const blocks = [];
  let n = 0,
    curMod = "";
  const add = (x, opt = {}) => {
    if (curMod && !x.dataset.mod) {
      x.dataset.mod = curMod;
      if (activeMod === curMod) x.classList.add("is-active-sec");
    }
    blocks.push({ x, ...opt });
  };
  const head = (key, title) => {
    const h = el("div", null, { class: "yxd-h" + (isInteractive ? " yxd2-sec" : "") + (activeMod === key ? " is-active-sec" : ""), "data-mod": key });
    h.append(el("span", String(++n).padStart(2, "0"), { class: "yxd-h-num" }));
    const tx = el("div");
    if (yxdLatinOn(rd)) tx.append(el("small", YXD2_LATIN[key] || "", { class: "yxd-latin" }));
    const h2 = el("h2", title);
    if (isEditable && RM?.[key] && "title" in RM[key]) {
      makeEditable(h2, () => RM[key].title || title, (v) => (RM[key].title = v), { maxLen: 80, modKey: key });
    }
    tx.append(h2);
    h.append(tx);
    const badge = makeBadge(YXP2_MODS[key] || title);
    if (badge) h.append(badge);
    add(h, { keep: true });
  };
  const T = (key, def) => M[key]?.title || def;
  const CS = Object.fromEntries((C.stages || []).map((x) => [x.key, x]));
  for (const key of rd.module_order || []) {
    const m = M[key];
    if (!m || m.visible === false || key === "basic") continue;
    curMod = key;
    if (key === "assessment" && (m.text || m.scores?.length || m.tags?.length)) {
      head(key, T(key, "学员测评"));
      if (m.text) {
        const rich = yxd2Rich(
          m.text,
          isEditable
            ? {
                makeEditable,
                get: () => RM.assessment.text || "",
                set: (v) => (RM.assessment.text = v),
                maxLen: 12000,
                modKey: "assessment",
              }
            : null,
        );
        for (const c of [...rich.children]) add(c);
      }
      if (m.scores?.length) {
        const g = el("div", null, { class: "yxd2-scores" });
        m.scores.forEach((s, sIdx) => {
          const scoreItemId = "score:" + sIdx;
          const r = el("div", null, { "data-item-id": scoreItemId });
          const bar = el("i");
          bar.style.setProperty("--v", String(s.value == null ? 0 : Math.max(0, Math.min(1, s.value / (s.max || 5)))));
          const lbl = el("span", s.label);
          if (isEditable && RM.assessment.scores?.[sIdx]) {
            makeEditable(lbl, () => RM.assessment.scores[sIdx]?.label || "", (v) => RM.assessment.scores[sIdx] && (RM.assessment.scores[sIdx].label = v), { maxLen: 50, modKey: "assessment", itemId: scoreItemId });
          }
          r.append(lbl, bar, el("b", s.value == null ? "—" : s.value + " / " + s.max));
          g.append(r);
        });
        add(g);
      }
      if (m.tags?.length) {
        const g = el("p", null, { class: "yxd2-tags" });
        for (const t of m.tags) g.append(el("span", t, { class: "yxd-chip" }));
        add(g);
      }
    } else if (key === "strategy" && m.text) {
      head(key, T(key, "学习 / 申请策略"));
      const rich = yxd2Rich(
        m.text,
        isEditable
          ? {
              makeEditable,
              get: () => RM.strategy.text || "",
              set: (v) => (RM.strategy.text = v),
              maxLen: 12000,
              modKey: "strategy",
            }
          : null,
      );
      for (const c of [...rich.children]) add(c);
    } else if (key === "path" && m.stages?.length) {
      head(key, T(key, "学习路径"));
      m.stages.forEach((s, i) => {
        const stageItemId = "stage:" + s.key;
        const rStage = isEditable ? RM.path.stages.find((x) => x.key === s.key) || RM.path.stages[i] : null;
        const c = CS[s.key] || {};
        const row = el("div", null, { class: "yxd-path-row", "data-item-id": stageItemId });
        const l = el("div", null, { class: "yxd-path-l" });
        const nmStrong = el("strong", s.name || "");
        if (rStage) makeEditable(nmStrong, () => rStage.name || "", (v) => (rStage.name = v), { maxLen: 100, modKey: "path", itemId: stageItemId });
        l.append(el("small", "第" + (YXD_CN[i] || i + 1) + "阶段"), nmStrong);
        const dur = el("p");
        if (c.months) dur.append(el("b", String(c.months), { class: "yxd-num" }), " 个月" + (c.weeks_display ? " · " + c.weeks_display + " 周" : ""));
        l.append(dur);
        const r = el("div", null, { class: "yxd-path-r" + (i === m.stages.length - 1 ? " is-last" : "") });
        const t = el("p", null, { class: "yxd-path-when" });
        t.append(el("strong", yxd2Month(s.start_month, s.end_month)));
        r.append(t);
        if (s.goals?.length) {
          const ul = el("ul");
          s.goals.forEach((x, gi) => {
            const li = el("li", x);
            if (rStage) {
              makeEditable(li, () => rStage.goals?.[gi] || "", (v) => rStage.goals && (rStage.goals[gi] = v), { maxLen: 1000, modKey: "path", itemId: stageItemId });
            }
            ul.append(li);
          });
          r.append(ul);
        }
        if (s.nodes?.length) {
          const p = el("p", null, { class: "yxd2-nodes" });
          s.nodes.forEach((x, ni) => {
            if (isEditable && rStage?.nodes?.[ni]) {
              const chip = el("span", null, { class: "yxd-chip" });
              if (x.date) chip.append(x.date.slice(5).replace("-", ".") + " ");
              const ndNm = el("span", x.name || "");
              makeEditable(ndNm, () => rStage.nodes[ni]?.name || "", (v) => rStage.nodes[ni] && (rStage.nodes[ni].name = v), { maxLen: 200, modKey: "path", itemId: stageItemId });
              chip.append(ndNm);
              p.append(chip);
            } else {
              p.append(el("span", (x.date ? x.date.slice(5).replace("-", ".") + " " : "") + x.name, { class: "yxd-chip" }));
            }
          });
          r.append(p);
        }
        row.append(l, r);
        const wrap = el("div", null, { class: "yxd-path", "data-item-id": stageItemId });
        wrap.append(row);
        add(wrap);
      });
    } else if (key === "timeline" && m.items?.length) {
      head(key, T(key, "关键节点时间线"));
      const items = isInteractive ? m.items : [...m.items].sort((a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999")));
      const t = el("table", null, { class: "yxd-table is-plain yxd2-tl" });
      items.forEach((x, idx) => {
        const origIdx = m.items.indexOf(x);
        const tlItemId = "tl:" + (x.id || (origIdx >= 0 ? origIdx : idx));
        const rItem = isEditable ? RM.timeline.items.find((it) => x.id && it.id === x.id) || RM.timeline.items[origIdx >= 0 ? origIdx : idx] : null;
        const tr = el("tr", null, { "data-item-id": tlItemId });
        const dateTd = el("td", x.date ? x.date.replaceAll("-", ".") : "待定", { class: "yxd2-date" });
        if (rItem) {
          makeEditable(
            dateTd,
            () => (rItem.date ? rItem.date.replaceAll("-", ".") : "待定"),
            (v) => {
              const parsed = yxp2ParseInlineDate(v);
              if (parsed.ok) rItem.date = parsed.value;
            },
            { maxLen: 30, modKey: "timeline", itemId: tlItemId },
          );
        }
        const typeTd = el("td", YXP2_TL[x.type] || "", { class: "yxd2-type" });
        if (rItem) {
          const nameTd = el("td");
          const nmSpan = el("span", x.name || "");
          makeEditable(nmSpan, () => rItem.name || "", (v) => (rItem.name = v), { maxLen: 200, modKey: "timeline", itemId: tlItemId });
          nameTd.append(nmSpan);
          if (x.note) {
            nameTd.append("　");
            const noteSm = el("small", x.note);
            makeEditable(noteSm, () => rItem.note || "", (v) => (rItem.note = v), { maxLen: 2000, modKey: "timeline", itemId: tlItemId });
            nameTd.append(noteSm);
          }
          tr.append(dateTd, typeTd, nameTd);
        } else {
          tr.append(dateTd, typeTd, el("td", x.name + (x.note ? "　" : "")));
          if (x.note) tr.lastChild.append(el("small", x.note));
        }
        t.append(tr);
      });
      add(t);
    } else if (key === "courses" && m.lines?.length) {
      head(key, T(key, "课程计划"));
      const stages = [...(M.path?.stages || []).map((s) => [s.key, s.name]), [null, "其他课程"]];
      for (const [sk, sname] of stages) {
        const set = (m.stage_settings || []).find((x) => x.stage_key === sk);
        const lines = m.lines.filter((l) => (l.stage_key ?? null) === sk);
        if (!lines.length && !set?.pending) continue;
        const c = sk ? CS[sk] || {} : C.unassigned || {};
        const t = el("table", null, { class: "yxd-table yxd2-courses" });
        const stageItemId = sk ? "stage:" + sk : "";
        const band = el("tr", null, { class: "yxd-stage-row", ...(stageItemId ? { "data-item-id": stageItemId } : {}) });
        const td = el("td");
        td.colSpan = 4;
        const bl = el("div");
        const stgStrong = el("strong", sname || "");
        if (isEditable && sk) {
          const rStg = RM.path?.stages?.find((s) => s.key === sk);
          if (rStg) makeEditable(stgStrong, () => rStg.name || "", (v) => (rStg.name = v), { maxLen: 100, modKey: "courses", itemId: stageItemId });
        }
        bl.append(stgStrong, el("span", null, { class: "yxd-sp" }), el("b", set?.pending ? "待定" : (c.units ?? c.known_units ?? 0) + " 课时" + (M.fees?.visible !== false && c.amount != null ? " · " + money(c.amount) : "")));
        td.append(bl);
        band.append(td);
        t.append(band);
        if (set?.pending) {
          const tr = el("tr", null, stageItemId ? { "data-item-id": stageItemId } : {});
          const td2 = el("td", set.pending_note || "这一阶段的课程待定，会根据前一阶段的情况再确定。");
          td2.colSpan = 4;
          if (isEditable) {
            const rSet = RM.courses.stage_settings.find((x) => x.stage_key === sk);
            if (rSet) makeEditable(td2, () => rSet.pending_note || "", (v) => (rSet.pending_note = v), { maxLen: 2000, multiline: true, modKey: "courses", itemId: stageItemId });
          }
          tr.append(td2);
          t.append(tr);
        } else {
          const groups = (m.groups || []).filter((g) => (g.stage_key ?? null) === sk);
          const draw = (ls) => {
            for (const l of ls) {
              const lineItemId = "line:" + l.line_id;
              const rLine = isEditable ? RM.courses.lines.find((x) => x.line_id === l.line_id) : null;
              const [qk, unit] = YXP2_BILL[l.billing_mode] || ["units", "课时"];
              const tr = el("tr", null, { "data-item-id": lineItemId });
              const nm = el("td");
              const nmSpan = el("span", l.name || "");
              if (rLine && l.pricing_source === "manual") {
                makeEditable(nmSpan, () => rLine.name || "", (v) => (rLine.name = v), { maxLen: 200, modKey: "courses", itemId: lineItemId });
              }
              nm.append(nmSpan);
              if (en && l.name_en) nm.append(el("i", l.name_en, { class: "yxd2-en" }));
              if (l.note) {
                const noteSm = el("small", l.note);
                if (rLine) makeEditable(noteSm, () => rLine.note || "", (v) => (rLine.note = v), { maxLen: 2000, modKey: "courses", itemId: lineItemId });
                nm.append(noteSm);
              }
              const unitPrice = l.pricing_source === "manual" ? (l.price_tbd ? "另议" : l.manual_unit_price != null ? money(l.manual_unit_price) + " / " + unit : null) : l.snapshot?.pricing?.amount_cents != null ? money(l.snapshot.pricing.amount_cents / 100) + " / " + unit : null;
              if (sty.show_unit_price && unitPrice) nm.append(el("small", unitPrice));
              else if (l.price_tbd) nm.append(el("small", "价格另议"));
              if (l.optional) nm.append(el("small", "可选"));
              const freqTd = el("td", l.frequency_text || "");
              if (rLine) {
                makeEditable(freqTd, () => rLine.frequency_text || "", (v) => (rLine.frequency_text = v), { maxLen: 500, modKey: "courses", itemId: lineItemId });
              }
              tr.append(nm, freqTd, el("td", l.minutes ? l.minutes + " 分钟" : ""), el("td", (l.qty?.[qk] ?? "") + (unit === "课时" ? "" : " " + unit), { class: "yxd-r" }));
              t.append(tr);
            }
          };
          draw(lines.filter((l) => !l.group_id || !groups.some((g) => g.id === l.group_id)));
          for (const g of groups) {
            const ls = lines.filter((l) => l.group_id === g.id);
            if (!ls.length) continue;
            const gr = el("tr", null, { class: "yxd2-grp" });
            const gt = el("td", g.name || "");
            gt.colSpan = 4;
            if (isEditable) {
              const rGrp = RM.courses.groups.find((x) => x.id === g.id);
              if (rGrp) makeEditable(gt, () => rGrp.name || "", (v) => (rGrp.name = v), { maxLen: 100, modKey: "courses", itemId: stageItemId });
            }
            gr.append(gt);
            t.append(gr);
            draw(ls);
          }
        }
        add(t);
      }
      if (M.fees?.visible !== false && C.total) {
        const tot = el("div", null, { class: "yxd-sum" });
        tot.append(el("strong", "合计"), el("span", (C.total.units ?? C.total.known_units ?? 0) + " 课时"), el("span", null, { class: "yxd-sp" }), el("b", C.total.amount != null ? money(C.total.amount) : money(C.total.known_amount) + (C.total.has_tbd ? " + 另议" : ""), { class: "yxd-num" }));
        add(tot);
      }
    } else if (key === "teachers" && m.groups?.some((g) => g.members.length)) {
      head(key, T(key, "师资"));
      m.groups.forEach((g, gi) => {
        if (!g.members.length) return;
        const rGrp = isEditable ? RM.teachers.groups.find((x) => g.id && x.id === g.id) || RM.teachers.groups[gi] : null;
        if (g.role) {
          const roleEl = el("h3", g.role, { class: "yxd2-role" });
          if (rGrp) makeEditable(roleEl, () => rGrp.role || "", (v) => (rGrp.role = v), { maxLen: 100, modKey: "teachers" });
          add(roleEl, { keep: true });
        }
        g.members.forEach((p, pi) => {
          const tItemId = "teacher:" + (p.id || pi);
          const rMem = rGrp ? rGrp.members.find((x) => p.id && x.id === p.id) || rGrp.members[pi] : null;
          const card = el("div", null, { class: "yxd2-teacher", "data-item-id": tItemId });
          const ph = img(p.photo_image_id, p.photo_url);
          if (ph) card.append(el("img", null, { src: ph, alt: p.name }));
          else card.append(el("div", Array.from(String(p.name || "").trim())[0] || "师", { class: "yxd2-avatar", "aria-hidden": "true" }));
          const tx = el("div");
          const customEditable = Boolean(rMem && !p.teacher_id);
          if (customEditable) {
            const nm = el("strong");
            const nmSpan = el("span", p.name || "");
            makeEditable(nmSpan, () => rMem.name || "", (v) => (rMem.name = v), { maxLen: 100, modKey: "teachers", itemId: tItemId });
            nm.append(nmSpan);
            if (p.proposed) nm.append(el("small", "（拟）"));
            tx.append(nm);
          } else {
            const nm = el("strong", p.name);
            if (p.proposed) nm.append(el("small", "（拟）"));
            tx.append(nm);
          }
          if (p.title) {
            const titleP = el("p", p.title, { class: "yxd2-title" });
            if (customEditable) makeEditable(titleP, () => rMem.title || "", (v) => (rMem.title = v), { maxLen: 200, modKey: "teachers", itemId: tItemId });
            tx.append(titleP);
          }
          if (p.introduction) {
            tx.append(
              yxd2Rich(
                p.introduction,
                customEditable
                  ? {
                      makeEditable,
                      get: () => rMem.introduction || "",
                      set: (v) => (rMem.introduction = v),
                      maxLen: 12000,
                      modKey: "teachers",
                      itemId: tItemId,
                    }
                  : null,
              ),
            );
          }
          card.append(tx);
          add(card);
        });
      });
    } else if (key === "fees") {
      head(key, T(key, "费用与缴费"));
      const coursesVisible = M.courses?.visible !== false && Boolean(M.courses?.lines?.length);
      const hasOtherFees = Boolean(m.other_fees && m.other_fees.length > 0);
      const hasDiscount = Boolean(m.discount?.type && m.discount.type !== "none" && C.discount?.amount);
      if (!coursesVisible || hasOtherFees || hasDiscount) {
        const t = el("table", null, { class: "yxd-table is-plain" });
        const rowf = (a, b, cls, editLabel) => {
          const tr = el("tr", null, { class: cls || "" });
          const tdA = el("td", a);
          if (editLabel) editLabel(tdA);
          tr.append(tdA, el("td", b, { class: "yxd-r" }));
          t.append(tr);
        };
        if (!coursesVisible) {
          for (const s of M.path?.stages || []) {
            const c = CS[s.key];
            if (c) rowf(s.name || "阶段", c.pending ? "待定" : c.amount != null ? money(c.amount) : "已确定 " + money(c.known_amount));
          }
          if (C.unassigned?.known_amount) rowf("其他课程", money(C.unassigned.amount ?? C.unassigned.known_amount));
        } else {
          const stageBuckets = [...(C.stages || []), C.unassigned].filter(Boolean);
          const stageCents = stageBuckets.reduce((sum, x) => sum + Math.round(Number(x.known_amount || 0) * 100), 0);
          const stageAllKnown = stageBuckets.every((x) => !x.pending && (x.amount != null || !x.known_amount));
          rowf("课程费用小计", stageAllKnown ? money(stageCents / 100) : "已确定 " + money(stageCents / 100));
        }
        (m.other_fees || []).forEach((x, fi) => {
          const rFee = isEditable ? RM.fees.other_fees?.[fi] : null;
          rowf(
            x.label || "其他费用",
            x.amount != null ? money(x.amount) : "待定",
            "",
            rFee ? (tdNode) => makeEditable(tdNode, () => rFee.label || "", (v) => (rFee.label = v), { maxLen: 100, modKey: "fees" }) : null,
          );
        });
        if (hasDiscount) rowf("优惠减免" + (m.discount.note ? "（" + m.discount.note + "）" : ""), "− " + money(C.discount.amount));
        if (t.childElementCount > 0) add(t);
      }
      const card = el("div", null, { class: "yxd-total" });
      const done = C.total?.amount != null;
      card.append(el("small", done ? "应付总额" : "已确定费用"), el("b", done ? money(C.total.amount) : money(C.total?.known_amount), { class: "yxd-num" }), el("p", done ? (C.total.units ?? 0) + " 课时" + (C.installments?.length > 1 ? "，分 " + C.installments.length + " 期缴费" : "") : C.total?.has_tbd ? "另有“价格另议”的课程" : "部分课程待定，确定后另行报价"));
      add(card);
      if (done && C.installments?.length) {
        const it = el("table", null, { class: "yxd-table is-plain" });
        const hr = el("tr");
        for (const x of ["缴费", "日期", "金额"]) hr.append(el("th", x));
        it.append(hr);
        for (const x of C.installments) {
          const tr = el("tr");
          tr.append(el("td", x.label || ""), el("td", x.due ? x.due.replaceAll("-", ".") + " 前" : "—"), el("td", money(x.amount), { class: "yxd-r" }));
          it.append(tr);
        }
        add(it);
      }
      if (C.optional_fees?.length) add(el("p", "可选费用（不计入总价）：" + C.optional_fees.map((x) => x.label + (x.price_text ? " " + x.price_text : x.amount != null ? " " + money(x.amount) : "")).join("；"), { class: "yxd-note" }));
      if (m.note) {
        const noteP = el("p", m.note, { class: "yxd-note" });
        if (isEditable) makeEditable(noteP, () => RM.fees.note || "", (v) => (RM.fees.note = v), { maxLen: 3000, multiline: true, modKey: "fees" });
        add(noteP);
      }
    } else if (key === "goals" && m.groups?.some((g) => g.items.length)) {
      head(key, T(key, "目标院校 / 目标"));
      m.groups.forEach((g, gi) => {
        if (!g.items.length) return;
        const goalItemId = "goal:" + (g.id || gi);
        const rGrp = isEditable ? RM.goals.groups.find((x) => g.id && x.id === g.id) || RM.goals.groups[gi] : null;
        const t = el("table", null, { class: "yxd-table is-plain yxd2-goals", "data-item-id": goalItemId });
        if (g.title) {
          const hr = el("tr", null, { class: "yxd2-grp" });
          const td = el("td", g.title);
          td.colSpan = 3;
          if (rGrp) makeEditable(td, () => rGrp.title || "", (v) => (rGrp.title = v), { maxLen: 100, modKey: "goals", itemId: goalItemId });
          hr.append(td);
          t.append(hr);
        }
        g.items.forEach((x, xi) => {
          const rIt = rGrp ? rGrp.items.find((it) => x.id && it.id === x.id) || rGrp.items[xi] : null;
          const tr = el("tr");
          const nm = el("td");
          if (rIt) {
            const nmSpan = el("span", x.name || "");
            makeEditable(nmSpan, () => rIt.name || "", (v) => (rIt.name = v), { maxLen: 200, modKey: "goals", itemId: goalItemId });
            nm.append(nmSpan);
          } else {
            nm.textContent = x.name;
          }
          if (en && x.name_en) nm.append(el("i", x.name_en, { class: "yxd2-en" }));
          const tierTd = el("td", x.tier || "", { class: "yxd2-type" });
          const noteTd = el("td", x.note || "");
          if (rIt) {
            makeEditable(tierTd, () => rIt.tier || "", (v) => (rIt.tier = v), { maxLen: 50, modKey: "goals", itemId: goalItemId });
            makeEditable(noteTd, () => rIt.note || "", (v) => (rIt.note = v), { maxLen: 2000, modKey: "goals", itemId: goalItemId });
          }
          tr.append(nm, tierTd, noteTd);
          t.append(tr);
        });
        add(t);
      });
    } else if (key === "photos" && m.pages?.length) {
      m.pages.forEach((pg, pi) => {
        const list = pg.images?.length ? pg.images : (pg.image_ids || []).map((id) => ({ id }));
        if (!list.length) return;
        const photoItemId = "photo:" + (pg.id || pi);
        const rPg = isEditable ? RM.photos.pages.find((x) => pg.id && x.id === pg.id) || RM.photos.pages[pi] : null;
        const per = pg.layout === "grid_3x3" ? 9 : 6;
        for (let i = 0; i < list.length; i += per) {
          const g = el("div", null, { class: "yxd2-photos is-" + (pg.layout === "grid_3x3" ? "g3" : "g2"), "data-item-id": photoItemId });
          for (const x of list.slice(i, i + per)) {
            const u = img(x.id, x.url);
            if (u) g.append(el("img", null, { src: u, alt: pg.title || "" }));
          }
          const h3 = el("h3", null, { class: "yxd2-role" + (i === 0 && isInteractive ? " yxd2-sec" : ""), "data-item-id": photoItemId });
          if (rPg && i === 0) {
            const titleSpan = el("span", pg.title || "");
            makeEditable(titleSpan, () => rPg.title || "", (v) => (rPg.title = v), { maxLen: 100, modKey: "photos", itemId: photoItemId });
            h3.append(titleSpan);
            const badge = makeBadge("附加照片页");
            if (badge) h3.append(badge);
          } else {
            h3.textContent = pg.title || "";
          }
          add(h3, { keep: true, newPage: i === 0 });
          add(g);
        }
      });
    } else if (key === "about") {
      const text = m.text ?? rd.profile?.introduction ?? rd.profile?.intro ?? "";
      const feats = m.text == null && Array.isArray(rd.profile?.features) ? rd.profile.features.filter(Boolean) : [];
      const imgs = m.images?.length ? m.images : (m.image_ids || []).map((id) => ({ id }));
      if (!text && !feats.length && !imgs.length) continue;
      head(key, T(key, "机构介绍"));
      if (text) {
        const rich = yxd2Rich(
          text,
          isEditable
            ? {
                makeEditable,
                get: () => RM.about.text ?? text,
                set: (v) => (RM.about.text = v),
                maxLen: 12000,
                modKey: "about",
              }
            : null,
        );
        for (const c of [...rich.children]) add(c);
      }
      if (feats.length) {
        const chips = el("div", null, { class: "yxd-chips yxd2-tags" });
        for (const f of feats) chips.append(el("span", f, { class: "yxd-chip" }));
        add(chips);
      }
      if (imgs.length) {
        const g = el("div", null, { class: "yxd2-photos is-g3" });
        for (const x of imgs.slice(0, 6)) {
          const u = img(x.id, x.url);
          if (u) g.append(el("img", null, { src: u, alt: "" }));
        }
        add(g);
      }
    }
  }
  curMod = "";
  // 联系卡片（优先读取本单 doc.meta.contact 覆盖，与服务端 #115 契约一致）
  const mc = rd.meta?.contact || {};
  const rc = rd.consultant || {};
  const rp = rd.profile || {};
  const cName = mc.name ?? (sty.show_consultant !== false ? rc.name : "") ?? "";
  const cPhone = mc.phone ?? rc.phone ?? rp.contact_phone ?? "";
  const cAddr = mc.address ?? rc.address ?? rp.address ?? "";
  const qrUrl = (mc.qr_image_id && mediaUrl ? mediaUrl(mc.qr_image_id) : null) || rc.qr_url || rd.brand?.qr_url || (rd.brand?.qr_image_id && mediaUrl ? mediaUrl(rd.brand.qr_image_id) : null);
  if (blocks.length && (rd.brand?.name || cAddr || cPhone || cName || qrUrl)) {
    const contact = el("div", null, {
      class: "yxd-contact" + (activeMod === "basic" ? " is-active-sec" : ""),
      "data-mod": "basic",
      "data-item-id": "contact:card",
    });
    const tx = el("div");
    if (rd.brand?.name) tx.append(el("strong", rd.brand.name));
    for (const x of [cAddr, rp.class_hours ? "上课时间：" + rp.class_hours : "", [cName ? "咨询顾问：" + cName : "", cPhone].filter(Boolean).join(" · ")]) if (x) tx.append(el("p", x));
    contact.append(tx);
    if (qrUrl) {
      const qr = el("figure", null, { class: "yxd-qr" });
      qr.append(el("img", null, { src: qrUrl, alt: "咨询二维码" }), el("figcaption", "咨询二维码"));
      bindMediaTrigger(qr, opts?.onPickQrImage, "点击更换本单咨询二维码");
      contact.append(qr);
    } else if (isEditable && opts?.onPickQrImage) {
      const qrBtn = el("button", "＋ 咨询二维码", { type: "button", class: "yxd-qr yxd-qr-empty", contenteditable: "false" });
      bindMediaTrigger(qrBtn, opts.onPickQrImage, "上传或选择本单咨询二维码");
      contact.append(qrBtn);
    }
    const cBadge = makeBadge("联系方式");
    if (cBadge) contact.append(cBadge);
    add(contact);
  }

  if (isInteractive) {
    docEl.addEventListener("click", (e) => {
      const tEl = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
      if (!tEl) return;
      if (tEl.closest(".yxd-clickable-media")) return;
      if (tEl.closest('.yxd-editable, [contenteditable="true"]')) return;
      const itemEl = tEl.closest("[data-item-id]");
      const modEl = tEl.closest("[data-mod]");
      const modKey = modEl?.dataset.mod || "";
      if (!modKey) return;
      opts?.onFocusLeft?.(modKey, itemEl?.dataset.itemId || "");
    });
  }

  if (isEditable) {
    const readNodeText = (node, b) =>
      b.richBold ? yxp2SerializeRichNode(node) : b.multiline ? node.innerText ?? node.textContent ?? "" : node.textContent ?? "";
    const applyEditInput = (node, b) => {
      const clean = yxp2SanitizeInline(readNodeText(node, b), b.maxLen, b.multiline);
      b.setVal(clean);
      opts?.onInlineInput?.(b.modKey, b.itemId);
    };
    docEl.addEventListener("drop", (e) => {
      const tEl = e.target?.nodeType === 1 ? e.target : e.target?.parentElement;
      if (tEl?.closest?.('[contenteditable="true"]')) e.preventDefault();
    });
    docEl.addEventListener("focusin", (e) => {
      const node = e.target?.nodeType === 1 ? e.target.closest("[data-edit-id]") : null;
      if (!node) return;
      const b = editBindings.get(node.dataset.editId);
      if (!b) return;
      node._initVal = String(b.getVal() ?? "");
      opts?.onSilentFocus?.(b.modKey, b.itemId);
    });
    docEl.addEventListener("keydown", (e) => {
      const node = e.target?.nodeType === 1 ? e.target.closest("[data-edit-id]") : null;
      if (!node) return;
      const b = editBindings.get(node.dataset.editId);
      if (!b) return;
      if (!b.multiline && e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        node.blur();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        node.blur();
      }
    });
    docEl.addEventListener("paste", (e) => {
      const node = e.target?.nodeType === 1 ? e.target.closest("[data-edit-id]") : null;
      if (!node) return;
      const b = editBindings.get(node.dataset.editId);
      if (!b) return;
      e.preventDefault();
      const raw = e.clipboardData?.getData("text/plain") || "";
      const curLen = [...(node.textContent || "")].length;
      const sel = typeof window !== "undefined" ? window.getSelection?.() : null;
      const selLen = sel && sel.rangeCount && node.contains(sel.anchorNode) ? [...sel.toString()].length : 0;
      const remain = Math.max(0, b.maxLen - (curLen - selLen));
      const pasted = yxp2SanitizeInline(raw, remain, b.multiline);
      if (sel && sel.rangeCount && node.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const tn = document.createTextNode(pasted);
        range.insertNode(tn);
        range.setStartAfter(tn);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        node.textContent = yxp2SanitizeInline((node.textContent || "") + pasted, b.maxLen, b.multiline);
      }
      applyEditInput(node, b);
    });
    docEl.addEventListener("input", (e) => {
      const node = e.target?.nodeType === 1 ? e.target.closest("[data-edit-id]") : null;
      if (!node) return;
      const b = editBindings.get(node.dataset.editId);
      if (!b) return;
      applyEditInput(node, b);
    });
    docEl.addEventListener("focusout", (e) => {
      const node = e.target?.nodeType === 1 ? e.target.closest("[data-edit-id]") : null;
      if (!node) return;
      const b = editBindings.get(node.dataset.editId);
      if (!b) return;
      const changed = String(b.getVal() ?? "") !== (node._initVal ?? "");
      opts?.onInlineCommit?.(b.modKey, b.itemId, changed);
    });
  }

  // 分页：挂到页面后立即完成首轮同步分页，并在字体/图片就绪后幂等重排（预留页边距与 Letter 安全高度）
  const headTitle = who && !String(rd.title || "").startsWith(who) ? who + " · " + (rd.title || "") : rd.title || who || "";
  const paginate = () => {
    if (!docEl.isConnected) return;
    const midEl = docEl.closest(".yxv-mid");
    const prevMid = midEl ? midEl.scrollTop : null;
    for (const old of [...docEl.querySelectorAll(":scope > .yxd-inner")]) old.remove();
    pages.length = cv ? 1 : 0;
    docEl.classList.add("is-paginating");
    try {
      let cur = null,
        body = null;
      const fresh = () => {
        cur = page("yxd-inner");
        const hd = el("div", null, { class: "yxd-phead" });
        hd.append(el("span", headTitle, { class: "yxd-phead-l" }), el("span", rd.brand?.name || ""));
        body = el("div", null, { class: "yxd2-body" });
        const ft = el("div", null, { class: "yxd-pfoot" });
        ft.append(el("span", (rd.brand?.name || "") + " · 学习方案"), el("span", "01 / 01"));
        cur.append(hd, body, ft);
      };
      const over = () => body.scrollHeight > body.clientHeight + 1;
      const splitTallTable = (tbl) => {
        while (over()) {
          const rows = [...tbl.querySelectorAll(":scope > tr, :scope > tbody > tr")];
          if (rows.length <= 1) break;
          const firstRow = rows[0];
          const hasHeader = firstRow.classList.contains("yxd-stage-row") || Boolean(firstRow.querySelector("th"));
          const minKeep = hasHeader ? 2 : 1;
          if (rows.length <= minKeep) break;
          const overflowRows = [];
          while (rows.length > minKeep && over()) {
            const r = rows.pop();
            r.remove();
            overflowRows.unshift(r);
          }
          if (rows.length > minKeep && rows[rows.length - 1].classList.contains("yxd2-grp")) {
            const grp = rows.pop();
            grp.remove();
            overflowRows.unshift(grp);
          }
          if (!overflowRows.length) break;
          const nextTbl = el("table", null, { class: tbl.className });
          if (tbl.dataset.mod) nextTbl.dataset.mod = tbl.dataset.mod;
          if (tbl.dataset.itemId) nextTbl.dataset.itemId = tbl.dataset.itemId;
          if (hasHeader) {
            const cloneHead = firstRow.cloneNode(true);
            for (const ed of cloneHead.querySelectorAll("[data-edit-id], [contenteditable]")) {
              ed.removeAttribute("data-edit-id");
              ed.removeAttribute("contenteditable");
              ed.classList.remove("yxd-editable");
            }
            if (cloneHead.classList.contains("yxd-stage-row")) {
              const stg = cloneHead.querySelector("strong");
              if (stg) stg.textContent = stg.textContent + "（续）";
              cloneHead.querySelector("b")?.remove();
            }
            nextTbl.append(cloneHead);
          }
          for (const r of overflowRows) nextTbl.append(r);
          fresh();
          body.append(nextTbl);
          tbl = nextTbl;
        }
      };
      const runBlocks = blocks.map((b) => ({ ...b, x: b.x.tagName === "TABLE" ? b.x.cloneNode(true) : b.x }));
      for (let i = 0; i < runBlocks.length; i++) {
        const b = runBlocks[i];
        if (!cur || b.newPage) fresh();
        body.append(b.x);
        if (over()) {
          const kids = [...body.children],
            carry = [];
          for (let k = kids.length - 2; k >= 0 && runBlocks.find((z) => z.x === kids[k])?.keep; k--) carry.unshift(kids[k]);
          const atPageTop = carry.length === kids.length - 1;
          if (!atPageTop) {
            b.x.remove();
            for (const c of carry) c.remove();
            fresh();
            body.append(...carry, b.x);
          }
          if (over() && b.x.tagName === "TABLE") splitTallTable(b.x);
        }
      }
      pages.forEach((p, i) => {
        const f = p.querySelector(".yxd-pfoot");
        if (!f) return;
        f.replaceChildren(el("span", (rd.brand?.name || "") + " · 学习方案" + (i === pages.length - 1 ? " · 以签署的合同为准" : "")), el("span", String(i + 1).padStart(2, "0") + " / " + String(pages.length).padStart(2, "0")));
      });
    } finally {
      docEl.classList.remove("is-paginating");
    }
    if (midEl && prevMid != null) midEl.scrollTop = prevMid;
    docEl.dispatchEvent(new Event("yxd-paged"));
  };
  const allImgs = [
    ...(cv ? [...cv.querySelectorAll("img")] : []),
    ...blocks.flatMap((b) => (b.x.tagName === "IMG" ? [b.x] : [...(b.x.querySelectorAll?.("img") || [])])),
  ];
  const runWhenReady = () => {
    paginate();
    const pendingImgs = allImgs.filter((im) => !im.complete);
    const fontsTask = typeof document !== "undefined" && document.fonts?.ready && document.fonts.status !== "loaded" ? document.fonts.ready.catch(() => {}) : null;
    const styleTask =
      typeof document !== "undefined" && document.readyState !== "complete" && !docEl.querySelector(".yxd-inner")?.clientHeight
        ? new Promise((res) => addEventListener("load", res, { once: true }))
        : null;
    if (!pendingImgs.length && !fontsTask && !styleTask) return;
    let tm = 0;
    const tasks = [
      ...(fontsTask ? [fontsTask] : []),
      ...(styleTask ? [styleTask] : []),
      ...pendingImgs.map(
        (im) =>
          new Promise((res) => {
            im.addEventListener("load", res, { once: true });
            im.addEventListener("error", res, { once: true });
          }),
      ),
    ];
    Promise.race([
      Promise.all(tasks),
      new Promise((res) => {
        tm = setTimeout(res, 1200);
      }),
    ]).then(() => {
      clearTimeout(tm);
      if (!docEl.isConnected) return;
      if (typeof document !== "undefined" && document.activeElement && docEl.contains(document.activeElement) && document.activeElement.closest?.('[contenteditable="true"]')) return;
      paginate();
    });
  };
  let tries = 0;
  const wait = () => (docEl.isConnected ? runWhenReady() : ++tries < 200 && requestAnimationFrame(wait));
  queueMicrotask(wait);
  return docEl;
}

// 艺界星途 · 课后反馈（老师手机端）、曲目单、员工审核页补充、家长端反馈与报告（Claude，接口 v0.3.7 §4.5）
// 反馈仍走旧的提交 / 确认流程：老师提交 → 教务确认（或机构开了自动确认）→ 家长才看到。

const YXG_STATUS = { not_submitted: ["待反馈", "warn"], pending: ["待确认", "info"], returned: ["已退回", "bad"], confirmed: ["已反馈", "ok"] };
const YXG_TAG_PRESETS = [
  ["music", "音乐/器乐", ["新曲目完成", "读谱进步", "节奏稳定", "手型放松", "音准提升", "课后需慢练", "状态很好", "布置作业"]],
  ["art", "美术/书画", ["构图饱满", "色彩敏锐", "线条流畅", "造型准确", "笔墨稳健", "观察细致", "想象力丰富", "画面完整"]],
  ["dance", "舞蹈/形体", ["动作舒展", "软开度进步", "节奏卡点准", "核心稳定", "表现力强", "体态挺拔", "连贯度好", "需练基本功"]],
  ["vocal", "声乐/语言主持", ["气息稳定", "咬字清晰", "音色明亮", "台风大方", "情感饱满", "语速得当", "眼神自信", "回家练发声"]],
  ["general", "通用课堂", ["课堂专注", "互动积极", "状态很好", "进步明显", "需要多练", "布置作业"]],
];
const YXG_TAGS = YXG_TAG_PRESETS[0][2];
const YXG_MSG = [["learned", "今天学了"], ["good", "做得好"], ["attention", "要注意"], ["homework", "回家练习"]];

function yxgGuessCat(name, subject) {
  const s = String(subject || "");
  if (s === "art_interest" || s === "art_exam" || s === "calligraphy_art") return "art";
  if (s === "dance_interest") return "dance";
  if (s === "vocal_host") return "vocal";
  const t = String(name || "");
  if (/美术|素描|色彩|速写|水彩|水粉|油画|国画|书画|书法|硬笔|软笔|插画|漫画|创意画|陶艺|手工|写生/.test(t)) return "art";
  if (/舞|芭蕾|形体|拉丁|街舞|爵士|毯功|软开|古典舞|民族舞/.test(t)) return "dance";
  if (/声乐|合唱|唱歌|童声|主持|口才|朗诵|播音|演讲|表演|戏剧/.test(t)) return "vocal";
  if (/钢琴|小提琴|大提琴|古筝|吉他|架子鼓|长笛|萨克斯|单簧管|琵琶|二胡|视唱|练耳|乐理|器乐|音乐/.test(t)) return "music";
  return s.startsWith("music") ? "music" : "music";
}

function yxIsTeacher() {
  return me.user.roles.includes("teacher") && !!me.user.teacher_id;
}
// 页眉日期与同页「今天 N 节课」一样用中文。
function yxgHeroDate(now = new Date()) {
  const fmt = (opt) => new Intl.DateTimeFormat("zh-CN", { ...opt, timeZone: "Asia/Shanghai" }).format(now);
  return fmt({ weekday: "long" }) + " · " + fmt({ month: "long", day: "numeric" });
}
function yxgDate(v) {
  return String(v || "").slice(0, 16).replace("T", " ");
}
// 四段拼成发给家长的一段话；旧的纯文字点评也用这段，旧页面照样能看。
function yxgText(m, name) {
  const parts = YXG_MSG.filter(([k]) => String(m?.[k] || "").trim()).map(([k, t]) => t + "：" + m[k].trim());
  return parts.length ? (name ? name + "家长您好，" : "") + parts.join("；") + "。" : "";
}

// 就地输入：把按钮换成一个输入框，回车或点别处提交。
function yxgAsk(btn, placeholder, done) {
  const box = el("input", null, { type: "text", placeholder, "aria-label": placeholder, maxlength: "40", class: "yxg-ask" });
  let sent = false;
  const finish = async () => {
    if (sent) return;
    sent = true;
    const v = box.value.trim();
    box.replaceWith(btn);
    if (v) await done(v);
  };
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finish().catch((x) => notice(x.message));
    }
    if (e.key === "Escape") {
      box.value = "";
      finish();
    }
  });
  box.addEventListener("blur", () => finish().catch((x) => notice(x.message)));
  btn.replaceWith(box);
  box.focus();
}

function yxgMedia(id) {
  return typeof yxcMedia === "function" ? yxcMedia(id) : base + "api/gallery/" + encodeURIComponent(id) + "/file";
}

function yxgPickGallery(st, onPick) {
  const open = (items) => {
    if (typeof yxcPickImage === "function") return yxcPickImage({ gallery: items }, onPick);
    const { panel, close } = drawer("选择课堂照片");
    if (!items.length) {
      panel.append(el("p", "机构图库暂无可选图片，请直接拍照或本地上传。", { class: "v-muted" }));
      return;
    }
    const grid = el("div", null, { class: "yxc-imgs" });
    for (const g of items) {
      const b = el("button", null, { type: "button", class: "yxc-pick", "aria-label": g.name || "选择照片" });
      b.append(el("img", null, { src: yxgMedia(g.id), alt: g.name || "课堂照片", loading: "lazy" }));
      b.addEventListener("click", async () => {
        await close();
        onPick(g.id);
      });
      grid.append(b);
    }
    panel.append(grid);
  };
  if (st.gallery) return open(st.gallery);
  api("gallery?limit=100")
    .then((r) => {
      st.gallery = r.items || [];
      open(st.gallery);
    })
    .catch((e) => notice(e.message || "读取图库失败"));
}

// ---------- 老师：今天的课（含 48 小时待补交 / 已退回重写窗口） ----------
async function yxFeedbackPage(c) {
  const data = await api("feedback/today");
  c.classList.add("yx-page", "yxg-v3");
  const items = data.items || [];
  const now = new Date();
  const todayIds = new Set(items.map((x) => x.lesson_id));
  let winItems = [];
  if (Array.isArray(data.window_items)) {
    winItems = data.window_items
      .map((w) => ({ ...w, lesson_id: w.lesson_id || w.id }))
      .filter((w) => w.lesson_id && !todayIds.has(w.lesson_id) && (w.status === "returned" || w.status === "not_submitted" || !w.status));
  } else {
    const todayIso = typeof todayBJ === "function" ? todayBJ() : new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
    const fromIso = typeof dateShift === "function" ? dateShift(todayIso, -2) : new Date(now.getTime() - 2 * 86400000).toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
    const rawSched = await (typeof scheduleRows === "function"
      ? scheduleRows(fromIso, todayIso).catch(() => null)
      : api("schedule?from=" + encodeURIComponent(fromIso) + "&to=" + encodeURIComponent(todayIso))
          .then((r) => r.items || [])
          .catch(() => null));
    if (Array.isArray(rawSched)) {
      const tid = me.user?.teacher_id;
      for (const r of rawSched) {
        if (!r?.id || r.source_course_id || r.status === "cancelled" || todayIds.has(r.id)) continue;
        if (tid && r.teacher_id && r.teacher_id !== tid) continue;
        const startMs = Date.parse(r.start_at);
        const endMs = startMs + (Number(r.duration) || 60) * 60000;
        if (!Number.isFinite(startMs) || startMs > now.getTime() || now.getTime() - endMs > 48 * 3600 * 1000) continue;
        const isReturned = r.review_status === "returned";
        const isUnsubmitted = (!r.review_status || r.review_status === "not_submitted") && r.status === "planned";
        if (!isReturned && !isUnsubmitted) continue;
        winItems.push({
          lesson_id: r.id,
          course_name: r.course_name,
          student_names: r.participants_summary?.names || (r.participants_summary?.class_name ? [r.participants_summary.class_name] : []),
          duration: r.duration || 0,
          start_at: r.start_at,
          status: isReturned ? "returned" : "not_submitted",
          can_submit: true,
          can_submit_comments: true,
        });
      }
      winItems.sort((a, b) => String(a.start_at || "").localeCompare(String(b.start_at || "")));
    }
  }
  const hero = el("div", null, { class: "yxg-hero" });
  hero.append(
    el("p", yxgHeroDate(now), { class: "yx-eyebrow" }),
    el("h1", "今天 " + items.length + " 节课"),
    el("p", "下课后 48 小时内提交出勤和反馈", { class: "yxg-hero-sub" }),
  );
  c.replaceChildren(hero);
  const makeLessonCard = (x, showDate) => {
    const future = x.status === "not_submitted" && !x.can_submit && new Date(x.start_at) > now;
    const open = () => yxFeedbackEditor(c, x.lesson_id, () => yxFeedbackPage(c));
    const todo = (x.status === "not_submitted" || !x.status) && !future && (x.can_submit || x.can_submit_comments || showDate);
    const card = el("button", null, { type: "button", class: "yxg-lcard" + (todo || x.status === "returned" ? " is-todo" : "") });
    const who = el("span", null, { class: "yxg-lcard-main" });
    const subParts = [];
    if (showDate && x.start_at) subParts.push(Number(String(x.start_at).slice(5, 7)) + "月" + Number(String(x.start_at).slice(8, 10)) + "日");
    if (x.student_names?.length) subParts.push(x.student_names.join("、"));
    if (x.duration) subParts.push(x.duration + "′");
    who.append(el("strong", x.course_name || "课程"), el("small", subParts.join(" · "), { class: "v-muted" }));
    let right;
    if (x.status === "returned") right = el("span", "已退回 · 重写", { class: "yxg-go is-bad" });
    else if (todo) right = el("span", showDate ? "补写反馈" : "写反馈", { class: "yxg-go" });
    else if (future) right = el("span", "还没上", { class: "v-muted" });
    else {
      const s = YXG_STATUS[x.status] || [x.status, "muted"];
      right = el("span", x.status === "confirmed" ? "已确认" : s[0], { class: "yx-dot is-" + (s[1] === "info" ? "warn" : s[1]) });
    }
    card.append(el("span", String(x.start_at || "").slice(11, 16), { class: "yx-num yxg-time" }), who, right);
    card.addEventListener("click", open);
    return card;
  };
  if (winItems.length) {
    c.append(el("h2", "48 小时内待补交 / 已退回重写 · " + winItems.length, { class: "yxg-h2 is-urgent" }));
    const winList = el("div", null, { class: "yxg-today yxg-window-list" });
    for (const w of winItems) winList.append(makeLessonCard(w, true));
    c.append(winList, el("h2", "今天的课", { class: "yxg-h2" }));
  }
  if (!items.length) {
    c.append(UI.empty({ text: "今天没有你的课。" }));
  } else {
    const list = el("div", null, { class: "yxg-today" });
    for (const x of items) list.append(makeLessonCard(x, false));
    c.append(list);
  }
  const allShown = [...winItems, ...items];
  const pending = allShown.filter((x) => x.status === "pending").length;
  const left = items.filter((x) => x.status === "not_submitted" && (x.can_submit || x.can_submit_comments)).length + winItems.filter((x) => x.status !== "returned").length;
  const returned = allShown.filter((x) => x.status === "returned").length;
  const todos = [
    ...(returned ? [["is-bad", returned + " 条反馈被退回，要重写"]] : []),
    ...(left ? [["is-warn", left + " 节课还没写反馈"]] : []),
    ...(pending ? [["", pending + " 条反馈待教务确认"]] : []),
  ];
  if (todos.length) {
    c.append(el("h2", "待处理", { class: "yxg-h2" }));
    const box = el("div", null, { class: "yxg-todo" });
    for (const [tone, t] of todos) box.append(el("p", t, { class: "yx-dot " + tone }));
    c.append(box);
  }
}

// ---------- 老师：写一节课的反馈 ----------
async function yxFeedbackEditor(c, lessonId, back) {
  const V = globalThis.ChannelV2;
  c.replaceChildren(UI.tableSkeleton());
  const data = await api("lessons/" + encodeURIComponent(lessonId) + "/review");
  const kind = data.can_submit_attendance ? "attendance" : data.can_submit_comments ? "comments" : null;
  const tagMap = new Map(YXG_TAG_PRESETS.map(([k, , list]) => [k, new Set(list)]));
  try {
    const rc = await api("settings/report-classes?limit=200");
    for (const r of rc.items || []) {
      const cat = yxgGuessCat(r.name, r.subject);
      const bucket = tagMap.get(cat) || tagMap.get("music");
      for (const d of r.dimensions || []) for (const t of d.feedback_tags || []) bucket.add(t);
    }
  } catch {}
  const reps = {};
  await Promise.all(
    data.participants.map((p) =>
      api("students/" + encodeURIComponent(p.student_id) + "/repertoire")
        .then((r) => (reps[p.student_id] = r.items || []))
        .catch(() => (reps[p.student_id] = [])),
    ),
  );
  const st = (c.__yxg ||= {});
  if (st.lesson !== lessonId) {
    st.lesson = lessonId;
    st.op = "op_" + yxUuid();
    st.applied = [];
    st.aiDrafts = {};
    st.aiUndo = {};
    st.aiFilled = {};
    st.tagCat = yxgGuessCat(data.lesson?.course_name, "");
  }
  st.tagCat ||= yxgGuessCat(data.lesson?.course_name, "");
  const people = data.participants.map((p) => {
    const old = (data.personal || []).find((x) => x.student_id === p.student_id) || {};
    const draft = data.people.find((x) => x.participant_id === p.id) || {};
    return {
      p,
      attendance: draft.attendance && draft.attendance !== "planned" ? draft.attendance : p.attendance !== "planned" ? p.attendance : "attended",
      tags: new Set(old.tags || []),
      reps: new Set(old.repertoire_ids || []),
      note: old.note || (old.message ? "" : draft.comment || ""),
      message: { learned: "", good: "", attention: "", homework: "", ...(old.message || {}) },
      image_ids: [...(old.image_ids || [])],
      copied: old.copied_count || 0,
    };
  });
  const l = data.lesson;
  const today = null;
  c.classList.add("yx-page", "yxg-v3");
  let dirty = false;
  c.addEventListener("input", () => (dirty = true));
  const s = data.submission;
  const top = el("div", null, { class: "yxg-top" });
  const bk = el("button", "‹", { type: "button", class: "yxg-back", "aria-label": "返回今天的课" });
  bk.addEventListener("click", async () => {
    if (dirty && !(await UI.confirm({ title: "有未提交的修改，确定返回？", consequence: "未提交的出勤或反馈内容会丢失。", danger: true }))) return;
    back();
  });
  const tt = el("div");
  const one = data.participants.length === 1;
  tt.append(el("strong", (one ? data.participants[0].name : l.course_name) + " · 课后反馈"), el("small", Number(yxgDate(l.start_at).slice(5, 7)) + " 月 " + Number(yxgDate(l.start_at).slice(8, 10)) + " 日 " + yxgDate(l.start_at).slice(11, 16) + " · " + (one ? l.course_name : data.participants.length + " 位学员") + " · " + l.duration + "′", { class: "v-muted" }));
  top.append(bk, tt);
  if (s) {
    const t = YXG_STATUS[s.status] || [s.status, "muted"];
    top.append(el("span", s.status === "confirmed" ? "已确认" : t[0], { class: "yxg-badge is-" + t[1] }));
  }
  c.replaceChildren(top);
  void today;
  if (s?.status === "returned" && s.reason) c.append(el("p", "教务退回：" + s.reason, { class: "yxai-warn" }));
  if (!kind) c.append(el("p", data.window?.overdue ? "已超过提交时间（课后 48 小时），需要修改请联系教务。" : "这节课现在不能提交（只有主讲老师、在课程开始到结束后 48 小时内可以提交）。", { class: "v-muted" }));
  const autoConfirm = me.policy?.settings?.feedback_auto_confirm === true;
  const confirmed = s?.status === "confirmed";
  // 小组课：一次写一位学员，上方切换（已写好的打勾，未采用的 AI 草稿跨学员保留）。
  const host = el("div");
  const tabs = el("div", null, { class: "yxc-pills yxg-students" });
  const show = (i) => {
    st.who = i;
    tabs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    host.replaceChildren(
      yxgStudentCard(data, people[i], kind, tagMap, reps[people[i].p.student_id] || [], st, confirmed, () => {
        dirty = true;
        drawTabs();
      }),
    );
  };
  const drawTabs = () => {
    tabs.replaceChildren();
    people.forEach((x, i) => {
      const hasDraft = !yxgText(x.message) && !!st.aiDrafts?.[x.p.student_id];
      const b = button((yxgText(x.message) ? "✓ " : hasDraft ? "✦ " : "") + x.p.name, () => show(i));
      b.classList.add("yxs-tab");
      b.setAttribute("aria-pressed", String(i === (st.who || 0)));
      tabs.append(b);
    });
  };
  if (people.length > 1) {
    drawTabs();
    c.append(tabs);
  }
  c.append(host);
  show(Math.min(st.who || 0, people.length - 1));
  if (!kind) return;
  // 小组课的全班内容
  let pub = null,
    hw = null;
  const pubOld = data.published.find((x) => !x.student_id);
  if (data.participants.length > 1) {
    const g = V.panel("全班内容（可空）");
    pub = yxcArea(pubOld?.text || "", "全班公共内容", () => {}, false, 2);
    hw = yxcArea(pubOld?.homework || "", "全班作业", () => {}, false, 2);
    pub.placeholder = "今天全班一起练了什么";
    hw.placeholder = "全班作业";
    g.append(pub, hw);
    c.append(g);
  }
  const bar = el("div", null, { class: "yxg-submit" });
  bar.append(
    button(autoConfirm ? "提交并发到家长端" : "提交出勤和反馈", async () => {
      // 家长端显示的是四段，所以每位学员至少要有一段（可以点“AI 整理”）。
      for (const x of people) if (!yxgText(x.message)) throw Error(x.p.name + " 的反馈还没写：在四段里写一段，或点“AI 整理”");
      await api("lessons/" + encodeURIComponent(lessonId) + "/review", "POST", {
        operation_id: st.op,
        kind,
        previous_id: s?.id || null,
        previous_version: s?.version,
        comment_fingerprint: data.comment_fingerprint,
        public_text: pub ? pub.value : "",
        homework: hw ? hw.value : "",
        people: people.map((x) => ({ participant_id: x.p.id, student_id: x.p.student_id, attendance: kind === "attendance" ? x.attendance : x.p.attendance, comment: yxgText(x.message) || x.note.trim() })),
        personal: people.map((x) => ({ student_id: x.p.student_id, tags: [...x.tags], repertoire_ids: [...x.reps], note: x.note.trim(), message: x.message, image_ids: x.image_ids })),
        applied_suggestion_ids: st.applied,
      });
      dirty = false;
      st.lesson = null;
      notice(autoConfirm ? "已发到家长端" : "已提交，教务确认后家长就能看到", "success");
      await yxFeedbackEditor(c, lessonId, back);
    }, "primary"),
  );
  bar.append(el("small", autoConfirm ? "本机构开了自动确认：提交即销课并发给家长。" : "教务确认后，家长端才会看到，这时才能复制到微信", { class: "v-muted" }));
  c.append(bar);
}
function yxgStudentCard(data, x, kind, tagMap, reps, st, confirmed, changed) {
  const ro = !kind,
    sid = x.p.student_id;
  st.aiDrafts ||= {};
  st.aiUndo ||= {};
  st.aiFilled ||= {};
  const card = el("section", null, { class: "yxg-card yxg-v3card", "aria-label": x.p.name });
  // 出勤：几个按钮直接点
  if (kind === "attendance") {
    const seg = el("div", null, { class: "yxg-att", role: "radiogroup", "aria-label": x.p.name + " 出勤" });
    for (const [k, t] of Object.entries(me.labels.attendance || {})) {
      if (k === "planned") continue;
      const b = el("button", t, { type: "button", role: "radio", "aria-checked": String(x.attendance === k) });
      b.addEventListener("click", () => {
        x.attendance = k;
        seg.querySelectorAll("button").forEach((y) => y.setAttribute("aria-checked", String(y === b)));
        changed?.();
      });
      seg.append(b);
    }
    card.append(seg);
  }
  const chip = (text, on, toggle) => {
    const b = el("button", text, { type: "button", class: "yxg-chip", "aria-pressed": String(on) });
    b.disabled = ro;
    b.addEventListener("click", () => b.setAttribute("aria-pressed", String(toggle())));
    return b;
  };
  // 今天学了：来自学员曲目 / 作品单（选中的在练曲目支持一键“✓ 标为已完成”）
  const isArt = st.tagCat === "art",
    isDance = st.tagCat === "dance";
  const repLabel = el("small", isArt ? "今天学了 · 来自学员作品单" : isDance ? "今天学了 · 来自剧目与基本功单" : "今天学了 · 来自学员曲目单", { class: "yxg-label" });
  card.append(repLabel);
  const rp = el("div", null, { class: "yxg-chips" });
  let addRepBtn = null;
  const drawReps = () => {
    rp.replaceChildren();
    const live = reps.filter((r) => r.status === "learning" || x.reps.has(r.id));
    for (const r of live) {
      const selected = x.reps.has(r.id);
      const b = el("button", null, { type: "button", class: "yxg-chip", "aria-pressed": String(selected) });
      b.disabled = ro;
      b.append(r.name);
      if (r.status === "done") {
        b.append(el("span", "已完成 ✓", { class: "yxg-rep-badge" }));
      }
      b.addEventListener("click", () => {
        x.reps.has(r.id) ? x.reps.delete(r.id) : x.reps.add(r.id);
        changed?.();
        drawReps();
      });
      if (!ro && r.status === "learning" && selected) {
        const pair = el("span", null, { class: "yxg-rep-pair" });
        const doneBtn = el("button", "✓ 标为已完成", { type: "button", class: "yxg-rep-done" });
        doneBtn.addEventListener("click", async () => {
          const todayIso = typeof todayBJ === "function" ? todayBJ() : new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
          doneBtn.disabled = true;
          try {
            const updated = await api("students/" + encodeURIComponent(sid) + "/repertoire", "PUT", {
              id: r.id,
              version: r.version,
              name: r.name,
              status: "done",
              start_date: r.start_date || todayIso,
              completed_date: todayIso,
            });
            Object.assign(r, updated || { status: "done", completed_date: todayIso, version: (r.version || 1) + 1 });
            r.status = "done";
            notice("已将「" + r.name + "」标为已完成", "success");
            changed?.();
            drawReps();
          } catch (e) {
            doneBtn.disabled = false;
            notice(e.message || "更新曲目状态失败");
          }
        });
        pair.append(b, doneBtn);
        rp.append(pair);
      } else {
        rp.append(b);
      }
    }
    if (!ro) {
      const art = st.tagCat === "art",
        dance = st.tagCat === "dance";
      addRepBtn = el("button", art ? "＋ 新作品" : dance ? "＋ 新剧目" : "＋ 新曲目", { type: "button", class: "yxg-chip is-add" });
      addRepBtn.addEventListener("click", () =>
        yxgAsk(addRepBtn, "曲目、剧目或作品名称", async (name) => {
          const todayIso = typeof todayBJ === "function" ? todayBJ() : new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
          const r = await api("students/" + encodeURIComponent(sid) + "/repertoire", "POST", { name, status: "learning", start_date: todayIso, completed_date: null, image_ids: [] });
          reps.push(r);
          x.reps.add(r.id);
          changed?.();
          drawReps();
        }),
      );
      rp.append(addRepBtn);
    } else if (!live.length) {
      rp.append(el("span", "—", { class: "v-muted" }));
    }
  };
  drawReps();
  card.append(rp);
  // 表现：支持按学科切换常用要点 + 自定义输入
  card.append(el("small", "表现 · 按学科与打分维度选要点", { class: "yxg-label" }));
  const catRow = el("div", null, { class: "yxv-seg yxg-cat-seg", role: "tablist", "aria-label": "学科快捷词分类" });
  const chips = el("div", null, { class: "yxg-chips" });
  const syncRepLabels = () => {
    const art = st.tagCat === "art",
      dance = st.tagCat === "dance";
    repLabel.textContent = art ? "今天学了 · 来自学员作品单" : dance ? "今天学了 · 来自剧目与基本功单" : "今天学了 · 来自学员曲目单";
    if (addRepBtn && addRepBtn.isConnected) addRepBtn.textContent = art ? "＋ 新作品" : dance ? "＋ 新剧目" : "＋ 新曲目";
  };
  const drawCatTabs = () => {
    catRow.replaceChildren();
    for (const [catKey, catLabel] of YXG_TAG_PRESETS) {
      const cb = el("button", catLabel, { type: "button", role: "tab", "aria-selected": String(st.tagCat === catKey), "aria-pressed": String(st.tagCat === catKey) });
      cb.addEventListener("click", () => {
        st.tagCat = catKey;
        syncRepLabels();
        drawCatTabs();
        drawChips();
      });
      catRow.append(cb);
    }
  };
  const drawChips = () => {
    chips.replaceChildren();
    const activeTags = tagMap instanceof Map ? tagMap.get(st.tagCat) || tagMap.get("music") || YXG_TAGS : tagMap;
    for (const t of new Set([...activeTags, ...x.tags])) {
      chips.append(
        chip(t, x.tags.has(t), () => {
          x.tags.has(t) ? x.tags.delete(t) : x.tags.add(t);
          changed?.();
          return x.tags.has(t);
        }),
      );
    }
    if (!ro) {
      const add = el("button", "＋ 自己写", { type: "button", class: "yxg-chip is-add" });
      add.addEventListener("click", () =>
        yxgAsk(add, "写一个要点", (v) => {
          x.tags.add(v.slice(0, 20));
          changed?.();
          drawChips();
        }),
      );
      chips.append(add);
    }
  };
  drawCatTabs();
  drawChips();
  card.append(catRow, chips);
  // 补充一句
  const note = el("input", null, { type: "text", class: "yxg-note", value: x.note, placeholder: "补充：作业、要提醒家长的事（可用键盘语音输入）", "aria-label": "补充一句", maxlength: "300" });
  note.disabled = ro;
  note.addEventListener("input", () => (x.note = note.value));
  card.append(note);
  // 发给家长的话：四段，可直接改；AI 整理的先给建议，点“填入”才写进来，支持跨学员保留与撤销填入
  const out = el("div", null, { class: "yxg-out" });
  const oh = el("div", null, { class: "yxg-out-h" });
  out.append(oh);
  const areas = {};
  for (const [k, t] of YXG_MSG) {
    const row = el("label", null, { class: "yxg-row" });
    row.append(el("span", t));
    areas[k] = yxcArea(x.message[k] || "", t, (v) => {
      x.message[k] = v;
      areas[k].classList.remove("yx-ai-filled");
      st.aiFilled[sid]?.delete?.(k);
      changed?.();
    }, ro, 1);
    if (st.aiFilled[sid]?.has?.(k)) areas[k].classList.add("yx-ai-filled");
    row.append(areas[k]);
    out.append(row);
  }
  const aiOut = el("div");
  const canUseAi = !ro && (enabled("ai", "use") || yxIsTeacher());
  const drawOutHead = () => {
    oh.replaceChildren(el("span", "AI", { class: "yxv-ai-logo yxg-spark", "aria-hidden": "true" }), el("strong", "发给家长的话"));
    if (st.aiFilled[sid]?.size) oh.append(el("span", "AI 整理 · 可直接改", { class: "yxv-tag is-ai" }));
    oh.append(el("span", null, { class: "v-spacer" }));
    if (!ro && st.aiUndo[sid]) {
      oh.append(
        button("↶ 撤销填入", () => {
          const prev = st.aiUndo[sid];
          if (!prev) return;
          for (const [k] of YXG_MSG) {
            x.message[k] = prev.message[k] || "";
            areas[k].value = x.message[k];
            areas[k].classList.remove("yx-ai-filled");
          }
          delete st.aiFilled[sid];
          st.applied = prev.applied;
          delete st.aiUndo[sid];
          drawOutHead();
          changed?.();
        }),
      );
    }
    if (canUseAi) {
      oh.append(
        yxAiButton("AI 整理", async () => {
          if (!x.tags.size && !x.note.trim() && !x.reps.size) throw Error("先点几个要点或补充一句");
          const r = await yxAi("feedback/compose", { lesson_id: data.lesson.id, student_id: sid, tags: [...x.tags], repertoire_ids: [...x.reps], note: x.note.trim() });
          const sg = r.suggestions?.[0] || null;
          if (!sg) {
            delete st.aiDrafts[sid];
            aiOut.replaceChildren();
            const w = yxAiWarnings(r.warnings);
            if (w) aiOut.append(w);
            aiOut.append(el("p", "这次没有可用的建议，换个说法再试。", { class: "v-muted" }));
            return;
          }
          st.aiDrafts[sid] = { sg, warnings: r.warnings };
          renderAiDraft();
          changed?.();
        }),
      );
    }
  };
  const renderAiDraft = () => {
    aiOut.replaceChildren();
    const saved = st.aiDrafts[sid];
    if (!saved?.sg || ro) return;
    const { sg, warnings } = saved;
    const w = yxAiWarnings(warnings);
    if (w) aiOut.append(w);
    const m = sg.payload?.message || {};
    const box = el("div", null, { class: "yxr-sug" });
    box.append(el("p", yxgText(m), { class: "yxc-pre" }), yxAiBasis(sg.basis));
    const acts = el("div", null, { class: "yxv-row" });
    const fill = button("填入", () => {
      st.aiUndo[sid] = { message: { ...x.message }, applied: [...(st.applied || [])] };
      st.aiFilled[sid] = new Set();
      for (const [k] of YXG_MSG) {
        x.message[k] = m[k] || "";
        areas[k].value = x.message[k];
        if (x.message[k]) {
          areas[k].classList.add("yx-ai-filled");
          st.aiFilled[sid].add(k);
        } else {
          areas[k].classList.remove("yx-ai-filled");
        }
      }
      st.applied = [...new Set([...st.applied, sg.id])];
      delete st.aiDrafts[sid];
      aiOut.replaceChildren();
      drawOutHead();
      changed?.();
    }, "primary");
    fill.classList.add("yxai-btn");
    acts.append(
      fill,
      button("不要", () => {
        delete st.aiDrafts[sid];
        aiOut.replaceChildren();
        changed?.();
      }),
    );
    box.append(acts);
    aiOut.append(box);
  };
  drawOutHead();
  renderAiDraft();
  out.append(aiOut);
  card.append(out);

  // 课堂照片：支持拍照/本地上传或从机构图库挑选（最多 6 张，可移除）
  if (!ro || x.image_ids?.length) {
    const photoWrap = el("div", null, { class: "yxg-photo-box" });
    const photoHead = el("div", null, { class: "yxv-row yxg-photo-head" });
    const countLabel = el("small", "课堂照片（" + (x.image_ids?.length || 0) + " / 6）", { class: "yxg-label" });
    photoHead.append(countLabel);
    const photoGrid = el("div", null, { class: "yxc-imgs yxg-photos" });
    const drawPhotos = () => {
      countLabel.textContent = "课堂照片（" + (x.image_ids?.length || 0) + " / 6）";
      photoGrid.replaceChildren();
      (x.image_ids || []).forEach((imgId, idx) => {
        if (ro) {
          photoGrid.append(el("img", null, { src: yxgMedia(imgId), alt: "课堂照片", class: "yxg-photo-ro", loading: "lazy" }));
          return;
        }
        const item = el("button", null, { type: "button", class: "yxc-pick yxg-photo-item", "aria-label": "移除课堂照片" });
        item.append(el("img", null, { src: yxgMedia(imgId), alt: "课堂照片", loading: "lazy" }), el("span", "×", { class: "yxg-photo-del", "aria-hidden": "true" }));
        item.addEventListener("click", () => {
          x.image_ids.splice(idx, 1);
          changed?.();
          drawPhotos();
        });
        photoGrid.append(item);
      });
    };
    drawPhotos();
    photoWrap.append(photoHead);
    if (x.image_ids?.length || !ro) photoWrap.append(photoGrid);
    if (!ro) {
      const photoBar = el("div", null, { class: "yx-upload-bar yxg-photo-bar" });
      photoBar.append(
        button("＋ 拍/选课堂照", () => {
          if ((x.image_ids?.length || 0) >= 6) return notice("每位学员每节课最多附 6 张课堂照片");
          const inp = el("input", null, { type: "file", accept: "image/png,image/jpeg,image/webp", multiple: "", class: "yxc-offscreen" });
          document.body.append(inp);
          inp.addEventListener("cancel", () => inp.remove(), { once: true });
          inp.addEventListener("change", async () => {
            const files = [...(inp.files || [])];
            inp.remove();
            if (!files.length) return;
            const remain = 6 - (x.image_ids?.length || 0);
            for (const f of files.slice(0, remain)) {
              if (f.size > 2 * 1024 * 1024) {
                notice("「" + f.name + "」超过 2MB，已跳过");
                continue;
              }
              try {
                const g = await yxsUpload("gallery", { file: f, tags: JSON.stringify(["课堂反馈", "家长已同意展示"]) });
                (st.gallery ||= []).unshift(g);
                if (!x.image_ids.includes(g.id)) x.image_ids.push(g.id);
              } catch (e) {
                if (e.status === 403 || e.code === "forbidden") {
                  notice("当前账号暂无直接上传图库权限，可从已有图库中选择");
                  yxgPickGallery(st, (id) => {
                    if (x.image_ids.length >= 6) return notice("最多 6 张课堂照片");
                    if (!x.image_ids.includes(id)) x.image_ids.push(id);
                    changed?.();
                    drawPhotos();
                  });
                  break;
                }
                notice(e.message || "图片上传失败");
              }
            }
            if (files.length > remain) notice("已达 6 张上限，多余照片未添加");
            changed?.();
            drawPhotos();
          });
          inp.click();
        }),
        button("从图库选", () => {
          if ((x.image_ids?.length || 0) >= 6) return notice("每位学员每节课最多附 6 张课堂照片");
          yxgPickGallery(st, (id) => {
            if (x.image_ids.length >= 6) return notice("最多 6 张课堂照片");
            if (!x.image_ids.includes(id)) x.image_ids.push(id);
            changed?.();
            drawPhotos();
          });
        }),
      );
      photoWrap.append(photoBar);
    }
    card.append(photoWrap);
  }

  // 复制到微信：只有已确认的版本可以复制，和家长端看到的一致。
  const pubText = data.published.find((p) => p.student_id === sid)?.text;
  if (confirmed && pubText) {
    card.append(
      button("复制到微信" + (x.copied ? "（已复制 " + x.copied + " 次）" : ""), async () => {
        await yxcCopyText(pubText);
        await api("feedback/" + encodeURIComponent(data.submission.id) + "/" + encodeURIComponent(sid) + "/copied", "POST", {}).catch(() => {});
      }),
    );
  }
  return card;
}
function yxReviewPersonal(c, data) {
  if (!data.personal?.length) return;
  const V = globalThis.ChannelV2;
  const box = V.panel("老师填写的课后反馈");
  for (const x of data.personal) {
    const name = data.participants.find((p) => p.student_id === x.student_id)?.name || "";
    box.append(el("h3", name));
    if (x.tags?.length) {
      const t = el("div", null, { class: "yxai-tags" });
      for (const g of x.tags) t.append(V.chip(g, "muted"));
      box.append(t);
    }
    box.append(el("p", yxgText(x.message) || x.note || "（未填写）", { class: "preserve-text" }));
    if (x.image_ids?.length) {
      const g = el("div", null, { class: "yxc-imgs yxg-photos" });
      for (const imgId of x.image_ids) g.append(el("img", null, { src: yxgMedia(imgId), alt: "课堂照片", class: "yxg-photo-ro", loading: "lazy" }));
      box.append(g);
    }
  }
  c.append(box);
}

// ---------- 学员详情：曲目 / 作品单 ----------
async function yxRepertoireTab(body, studentId) {
  const V = globalThis.ChannelV2;
  const data = await api("students/" + encodeURIComponent(studentId) + "/repertoire");
  const again = () => yxRepertoireTab(body, studentId);
  body.replaceChildren();
  const box = V.panel("曲目 / 作品单");
  const can = enabled("growth_reports", "write") || yxIsTeacher();
  if (can) box.append(button("＋ 新增", () => yxRepForm(studentId, null, again), "primary"));
  if (!data.items?.length) box.append(el("p", "还没有记录。老师写课后反馈时也可以直接加新曲目。", { class: "v-muted v-pad" }));
  for (const r of data.items || []) {
    const line = el("button", null, { type: "button", class: "yxp-item" }),
      who = el("span", null, { class: "yxp-item-main" });
    who.append(el("strong", r.name), el("small", (r.start_date || "") + (r.completed_date ? " → " + r.completed_date : ""), { class: "v-muted" }));
    line.append(who, V.chip(r.status === "done" ? "已完成" : "在练", r.status === "done" ? "ok" : "info"));
    if (can) line.addEventListener("click", () => yxRepForm(studentId, r, again));
    box.append(line);
  }
  body.append(box);
}
function yxRepForm(studentId, r, again) {
  const { panel, close } = drawer(r ? "编辑曲目 / 作品" : "新增曲目 / 作品"),
    form = el("form");
  field(form, "名称", "name", "text", r?.name || "");
  yxsSelect(form, "状态", "status", [["learning", "在练"], ["done", "已完成"]], r?.status || "learning");
  field(form, "开始日期", "start_date", "date", r?.start_date || "", false);
  field(form, "完成日期（已完成时必填）", "completed_date", "date", r?.completed_date || "", false);
  submit(form, "保存", async (d) => {
    const doc = { name: d.name.trim(), status: d.status, start_date: d.start_date || null, completed_date: d.completed_date || null };
    if (doc.status === "done" && !doc.completed_date) throw Error("已完成的曲目要填完成日期");
    const path = "students/" + encodeURIComponent(studentId) + "/repertoire";
    await (r ? api(path, "PUT", { id: r.id, version: r.version, ...doc }) : api(path, "POST", { ...doc, image_ids: [] }));
    await close();
    await again();
  });
  panel.append(form);
}

// ---------- 家长端 ----------
async function yxParentFeed(type) {
  const r = await api("parent/children/" + encodeURIComponent(yxState.child) + "/feed?limit=50");
  return (r.items || []).filter((x) => x.type === type);
}
async function yxParentFeedback(content) {
  const items = await yxParentFeed("feedback");
  // 还没有新版反馈时，沿用原来的上课记录页面。
  if (!items.length) return globalThis["ChannelV2" + "Mobile"].studentRecords(content);
  const V = globalThis.ChannelV2;
  content.replaceChildren(el("h1", "课后反馈"));
  // 课后反馈卡片（设计稿 v3）：主色抬头 + 四段，颜色跟机构主色。
  const n = items.length;
  const th = getComputedStyle(document.documentElement).getPropertyValue("--theme").trim();
  const on = /^#[0-9a-f]{6}$/i.test(th) && yxdContrast("#ffffff", th) < 4.5 ? "#211a30" : "#ffffff";
  items.forEach((x, i) => {
    const card = el("article", null, { class: "yxfc" });
    card.style.setProperty("--fc-on", on);
    const hd = el("div", null, { class: "yxfc-head" });
    const l = el("div");
    l.append(el("small", brand?.display_name || ""), el("strong", "课后反馈"), el("span", [x.title, yxgDate(x.at).slice(5, 10).replace("-", " 月 ") + " 日"].filter(Boolean).join(" · ")));
    hd.append(l, el("span", "No." + (n - i), { class: "yxfc-no" }));
    card.append(hd);
    const body = el("div", null, { class: "yxfc-body" });
    if (x.tags?.length) {
      const t = el("div", null, { class: "yxfc-tags" });
      for (const g of x.tags) t.append(el("span", g));
      body.append(t);
    }
    for (const [k, t] of YXG_MSG)
      if (x.message?.[k]) {
        const r = el("div", null, { class: "yxfc-row" });
        r.append(el("b", t), el("p", x.message[k], { class: "preserve-text" }));
        body.append(r);
      }
    if (x.public_comment) {
      const r = el("div", null, { class: "yxfc-row" });
      r.append(el("b", "全班"), el("p", x.public_comment, { class: "preserve-text" }));
      body.append(r);
    }
    if (x.image_urls?.length) {
      const g = el("div", null, { class: "yxfc-imgs" });
      for (const u of x.image_urls) g.append(el("img", null, { src: u, alt: "课堂照片", loading: "lazy" }));
      body.append(g);
    }
    card.append(body);
    content.append(card);
  });
}
async function yxParentReports(content) {
  const items = await yxParentFeed("report");
  const V = globalThis.ChannelV2;
  content.replaceChildren(el("h1", "成长报告"));
  if (!items.length) return content.append(UI.empty({ text: "老师发布阶段报告后，会显示在这里。" }));
  const box = V.panel("已发布的报告");
  for (const x of items) {
    const line = el("button", null, { type: "button", class: "yxp-item" }),
      who = el("span", null, { class: "yxp-item-main" });
    who.append(el("strong", x.title || "成长报告"), el("small", yxgDate(x.at).slice(0, 10), { class: "v-muted" }));
    line.append(who);
    line.addEventListener("click", async () => {
      const r = await api("parent/reports/" + encodeURIComponent(x.id));
      const mediaFn = (id) => base + "api/parent/media/" + encodeURIComponent(id);
      content.replaceChildren(button("‹ 成长报告", () => yxParentReports(content)));
      content.append(yxReportDocument(r.render_data, r.manifest, mediaFn));
      const foot = el("div", null, { class: "yxg-submit" });
      if (typeof yxrExportDocPng === "function") {
        foot.append(button("导出微信长图", () => yxrExportDocPng(r.render_data, r.manifest, mediaFn, (r.render_data?.student?.nickname || "学员") + "-" + (x.title || "成长报告")), "primary"));
      }
      foot.append(
        button("打印 / PDF", () => {
          const title = (r.render_data?.student?.nickname || "学员") + "-" + (x.title || "成长报告");
          if (typeof yxpPrintOrHint === "function") yxpPrintOrHint(typeof yxExportName === "function" ? yxExportName("成长报告", title) : title);
          else print();
        }),
      );
      content.append(foot);
    });
    box.append(line);
  }
  content.append(box);
}

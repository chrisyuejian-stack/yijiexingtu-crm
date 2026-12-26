// 今天页（设计稿 10）：功能优先。左边“接下来要做”是主角——按“现在就做 / 今天内 / 可以晚点”分组，
// 每条写清为什么、给一个主按钮，大部分事在这一页做完（记录回访就地填写）。右边是今日课程、平台推送、系统消息。
// 只读既有接口拼出待办；写入沿用原来的接口。财务账号仍用原来的财务今天页。
(() => {
  "use strict";
  const n = el,
    F = UI.fmt,
    V = () => globalThis.ChannelV2,
    R = () => globalThis.ChannelRebuild,
    Pay = () => globalThis.ChannelV2Pay;
  const chip = (text, tone) => V().chip(text, tone);
  const oldHome = home;
  const go = (hash) => (location.hash = hash);
  const tState = { who: "mine", type: "", later: false, open: null };
  const TYPES = {
    unchecked: ["未销课", "bad"],
    submit: ["老师已提交", "warn"],
    debt: ["欠课时", "bad"],
    followup: ["跟进", "warn"],
    makeup: ["待补课", "warn"],
    renewal: ["续费", "warn"],
    payment: ["收款核对", "info"],
    stage: ["学习阶段", "info"],
    lead: ["线索回访", "info"],
  };
  const SNOOZE = "v-today-snooze";
  const snoozed = () => {
    try {
      const all = JSON.parse(localStorage.getItem(SNOOZE) || "{}"),
        day = todayBJ();
      return new Set(Object.entries(all).filter(([, d]) => d > day).map(([k]) => k));
    } catch {
      return new Set();
    }
  };
  const snooze = (key) => {
    const until = dateShift(todayBJ(), 1);
    try {
      const all = JSON.parse(localStorage.getItem(SNOOZE) || "{}"),
        day = todayBJ();
      for (const [k, d] of Object.entries(all)) if (d <= day) delete all[k];
      all[key] = until;
      localStorage.setItem(SNOOZE, JSON.stringify(all));
    } catch {
      /* 浏览器不让存时，本次刷新前隐藏 */
    }
    // #162/#164：同步写入后端持久化稍后提醒（若当前键属于收件箱格式则静默同步，不阻塞本地隐藏）
    if (typeof api === "function" && /^[a-z_]+:.+/.test(String(key || ""))) {
      api("todo/snooze", "POST", { item_key: String(key), until }).catch(() => {});
    }
  };
  const ago = (iso) => {
    const h = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 3600000));
    return h < 24 ? "已过 " + h + " 小时" : "已过 " + Math.floor(h / 24) + " 天";
  };
  const days = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
  const sinkTo = (fn) => {
    const box = n("div");
    new MutationObserver((_, o) => {
      o.disconnect();
      fn();
    }).observe(box, { childList: true });
    return box;
  };

  async function load() {
    const day = todayBJ();
    // 第二个参数是“发请求的函数”：没有权限时根本不发请求（以前会先发出去再丢弃结果）。
    const may = (ok, run) => (ok ? run().catch(() => null) : Promise.resolve(null));
    // 推荐卡片和跟进任务也在这一批一起发出，不再排在后面等。
    globalThis.__promoRec = enabled("promo") ? api("promo/recommend").catch(() => null) : null;
    const followRequests = enabled("followup")
      ? ["overdue", "today"].map((g) => api("c2/followups?group=" + g + "&owner=&offset=0").then((x) => x.items || []).catch(() => null))
      : null;
    // 系统消息不挡首页：和其他数据同时发出，但页面不等它，回来后再补上通知条和消息卡片。
    const msgs = api("system-messages?offset=0").catch(() => null);
    const [data, colors, unchecked, subs, makeups, due, debt] = await Promise.all([
      api("c2/home"),
      may(enabled("schedule"), () => api("schedule?from=" + day + "&to=" + dateShift(day, 1))),
      may(enabled("schedule") && enabled("attendance", "update"), () => api("c2/unchecked?offset=0")),
      may(enabled("attendance", "confirm"), () => api("submissions?status=pending&from=" + dateShift(day, -60) + "&to=" + dateShift(day, 1) + "&offset=0")),
      may(enabled("attendance", "create"), () => api("c2/makeups?offset=0")),
      may(enabled("tuition"), () => api("finance/receivable-summary")),
      may(enabled("packages"), () => api("c2/renewals?group=debt&offset=0")),
    ]);
    // 跟进任务用待办页同一个接口（带版本号，才能就地保存）。
    if (followRequests) {
      const [late, now] = await Promise.all(followRequests);
      if (late && now) data.tasks = [...late, ...now].filter((t) => t.id && t.version !== undefined);
    }
    const colorOf = new Map((colors?.items || []).map((x) => [x.id, x.category_color]));
    for (const row of data.lessons || []) row.category_color ||= colorOf.get(row.id);
    return { day, data, unchecked, subs, makeups, due, debt, msgs };
  }

  function buildItems(c, ctx, reload) {
    const { day, data } = ctx,
      items = [],
      hide = snoozed();
    const add = (it) => {
      if (!hide.has(it.key)) items.push(it);
    };
    for (const r of ctx.unchecked?.items || [])
      add({
        key: "u:" + r.id,
        type: "unchecked",
        group: "now",
        who: F.time(r.start_at) + " " + (r.course_name || "课程") + " · " + V().person(r),
        why: (r.start_at.slice(0, 10) === day ? "" : F.day(r.start_at) + " · ") + (r.teacher_name || "") + " · " + ago(r.start_at),
        primary: ["销课", () => lessonDetail(c, r)],
      });
    for (const r of ctx.subs?.items || [])
      add({
        key: "s:" + r.submission_id,
        type: "submit",
        group: "now",
        who: F.day(r.start_at) + " " + F.time(r.start_at) + " " + r.course_name + " · " + r.teacher_name + " 提交了出勤",
        why: "确认前不扣课、不计课酬 · 月结前必须处理",
        primary: ["去确认", () => lessonDetail(c, { id: r.lesson_id, start_at: r.start_at, status: r.lesson_status })],
      });
    for (const r of ctx.debt?.items || [])
      add({
        key: "d:" + r.student_id + ":" + (r.course_type_id || r.category_id || ""),
        type: "debt",
        group: "now",
        who: r.student_name + " · " + (r.course_name || "课程") + " 欠 " + F.units(r.debt_units),
        why: "买课时包或用预收余额兑换后自动补扣",
        primary: enabled("tuition", "create") ? ["登记缴费", () => Pay().payForm({ student_id: r.student_id, student_name: r.student_name }, reload)] : ["查看学员", () => R().goStudent(r.student_id, "packages")],
        secondary: enabled("packages", "create")
          ? ["加课时包", () => creditForm(sinkTo(reload), "packages", { student_id: r.student_id, course_type_id: r.course_type_id })]
          : null,
      });
    for (const t of data.tasks || []) {
      if (t.due_date > day) continue;
      const late = t.due_date < day;
      add({
        key: "f:" + t.id,
        type: "followup",
        group: late ? "now" : "today",
        mine: !t.assignee_id || t.assignee_id === me.user.id,
        who: (t.student_name ? t.student_name + " · " : "") + t.title,
        why: (late ? "逾期 " + days(t.due_date, day) + " 天" : "今天到期") + (t.assignee_name ? " · 负责人 " + t.assignee_name : " · 待指派"),
        tone: late ? "bad" : "warn",
        task: t,
        primary: enabled("followup", "update") ? ["记录回访", null] : ["查看", () => go("todo-followup")],
        snooze: enabled("followup", "update")
          ? async () => {
              await followupSave(t, { due_date: dateShift(day, 1) });
              await reload();
            }
          : null,
      });
    }
    // 请假待补课：只放最近 30 天的（更早的在“待办 · 请假待补课”里收起，和那里的角标一致）。
    const cut = dateShift(day, -7),
      oldest = dateShift(day, -30);
    for (const r of (ctx.makeups?.items || []).filter((x) => x.start_at.slice(0, 10) >= oldest))
      add({
        key: "m:" + r.id,
        type: "makeup",
        group: r.start_at.slice(0, 10) >= cut ? "today" : "later",
        who: r.student_name + " · " + F.day(r.start_at) + " " + r.course_name + " 请假",
        why: "原老师 " + (r.teacher_name || "未指定") + " · 补课排好后自动关联",
        primary: [
          "安排补课",
          async () => {
            const l = (await api("data/lessons/" + r.lesson_id)).record;
            await makeupForm(sinkTo(reload), l, l.participants.find((x) => x.id === r.id) || l.participants[0]);
          },
        ],
      });
    // 续费：用首页数据里的完整名单（“接下来要做”的服务器版本最多只给 6 条）。
    for (const a of data.renewals || []) {
      if (!(a.balance <= 0 || a.expiring)) continue;
      const zero = a.balance <= 0;
      add({
        key: "r:" + a.id,
        type: "renewal",
        group: zero ? "today" : "later",
        who: a.student_name + " · " + (a.course_name || "课程") + (zero ? " 课时已用完" : " 课时包快到期"),
        why: zero ? "下节课前先联系家长续费" : "剩 " + F.units(a.balance) + (a.valid_to ? " · 至 " + a.valid_to : ""),
        primary: ["发续费提醒", () => go("todo-renewal")],
        secondary: enabled("packages", "create")
          ? ["加课时包", () => creditForm(sinkTo(reload), "packages", { student_id: a.student_id, course_type_id: a.course_type_id })]
          : null,
      });
    }
    for (const a of data.actions || []) {
      if (a.kind === "stage")
        add({
          key: "g:" + a.id,
          type: "stage",
          group: "today",
          who: a.title.replace(" · 今天", ""),
          why: "需要定下一阶段目标",
          primary: ["更新阶段", () => R().goStudent(a.student_id, "stages")],
        });
      else if (a.kind === "lead")
        add({
          key: "l:" + a.id,
          type: "lead",
          group: "later",
          who: a.title,
          why: "试听线索，今天约好回访",
          primary: ["回访", () => searchLeadDetail(c, a.id)],
        });
    }
    if (ctx.due?.unresolved)
      add({
        key: "p:" + todayBJ(),
        type: "payment",
        group: "today",
        who: ctx.due.unresolved + " 笔缴费或课时包待核对",
        why: "没关联课时包的缴费、没填价格的课时包，处理一条少一条",
        primary: [
          "去处理",
          () => {
            globalThis.ChannelV2Finance?.payTab?.("pending");
            go("finance-income");
          },
        ],
      });
    return items;
  }

  async function followupSave(t, changes) {
    // 没有负责人的旧任务改日期时，服务器要求指定负责人：就记在当前账号名下。
    const reassign = !t.assignee_id && changes.due_date && changes.due_date !== t.due_date;
    return api("tools/followup_tasks/" + t.id, "PATCH", {
      student_id: t.student_id,
      title: t.title,
      due_date: t.due_date,
      assignee_id: reassign ? me.user.id : t.assignee_id,
      done: !!t.done,
      ...changes,
      version: t.version,
    });
  }
  // 记录回访：就地填写，保存后自动打开下一条。
  function followupInline(it, reload, next) {
    const t = it.task,
      box = n("div", null, { class: "v-td-inline" });
    let result = "已联系，有意向",
      nextDays = 3;
    const seg = (items, cur, set) => {
      const g = n("div", null, { class: "v-td-chips", role: "group" });
      for (const [v, label] of items) {
        const b = n("button", label, { type: "button", class: "v-td-chip", "aria-pressed": String(v === cur) });
        b.addEventListener("click", () => {
          set(v);
          for (const x of g.children) x.setAttribute("aria-pressed", String(x === b));
        });
        g.append(b);
      }
      return g;
    };
    const text = n("textarea", null, { rows: "2", maxlength: "6000", placeholder: "沟通了什么（选填）", "aria-label": "沟通内容" });
    const row = n("div", null, { class: "v-td-inline-foot" });
    row.append(
      n("span", "下次跟进", { class: "v-muted" }),
      seg(
        [
          [1, "明天"],
          [3, "3 天后"],
          [7, "下周"],
          [0, "不再跟进"],
        ],
        nextDays,
        (v) => (nextDays = v),
      ),
      n("span", null, { class: "v-spacer" }),
      button("取消", () => {
        tState.open = null;
        box.remove();
      }),
      UI.button("保存，下一条", {
        kind: "primary",
        onClick: async () => {
          const note = result + (text.value.trim() ? "：" + text.value.trim() : "");
          if (t.student_id && enabled("followup", "create")) {
            const now = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
              .format(new Date())
              .replace(" ", "T");
            await api("tools/followup_notes", "POST", { student_id: t.student_id, at: now, content: t.title + " · " + note });
          }
          await followupSave(t, nextDays ? { due_date: dateShift(todayBJ(), nextDays) } : { done: true });
          notice(nextDays ? "已记录，" + (nextDays === 1 ? "明天" : nextDays + " 天后") + "再跟进" : "已记录，这条跟进完成", "success");
          tState.open = next || null;
          await reload();
        },
      }),
    );
    box.append(
      n("p", "记录回访 · " + (t.student_name || t.title), { class: "v-td-inline-title" }),
      seg(
        [
          ["已联系，有意向", "已联系，有意向"],
          ["已联系，暂不考虑", "已联系，暂不考虑"],
          ["没接通", "没接通"],
        ],
        result,
        (v) => (result = v),
      ),
      text,
      row,
    );
    setTimeout(() => text.focus(), 0);
    return box;
  }

  function actionsPanel(c, items, reload) {
    const box = n("section", null, { class: "v-panel v-td-main" });
    const head = n("header", null, { class: "v-panel-head" });
    const anyMine = items.some((x) => x.mine !== undefined);
    const shownByWho = items.filter((x) => tState.who === "all" || x.mine !== false);
    head.append(n("h2", "接下来要做"), n("span", String(shownByWho.length), { class: "v-count" }));
    if (anyMine) {
      const seg = n("div", null, { class: "v-seg v-td-who", role: "group", "aria-label": "范围" });
      for (const [k, label] of [
        ["mine", "我的"],
        ["all", "全部"],
      ]) {
        const b = n("button", label, { type: "button", class: "v-seg-item", "aria-pressed": String(tState.who === k) });
        b.addEventListener("click", () => {
          tState.who = k;
          void reload(true);
        });
        seg.append(b);
      }
      head.append(seg);
    }
    head.append(n("span", null, { class: "v-spacer" }), V().link("全部待办", () => go("todo-unchecked")));
    box.append(head);
    // 类型筛选
    const counts = new Map();
    for (const it of shownByWho) counts.set(it.type, (counts.get(it.type) || 0) + 1);
    if (counts.size > 1) {
      const chips = n("div", null, { class: "v-filter-chips v-td-types", role: "group", "aria-label": "按类型" });
      for (const [k, label, count] of [["", "全部", shownByWho.length], ...[...counts].map(([k, v]) => [k, TYPES[k][0], v])]) {
        const b = n("button", label, { type: "button", class: "v-filter-chip" + (tState.type === k ? " is-on" : ""), "aria-pressed": String(tState.type === k) });
        b.append(n("span", String(count), { class: "v-chip-count" }));
        b.addEventListener("click", () => {
          tState.type = k;
          void reload(true);
        });
        chips.append(b);
      }
      box.append(chips);
    }
    const shown = shownByWho.filter((x) => !tState.type || x.type === tState.type);
    if (!shown.length) {
      box.append(UI.empty({ text: items.length ? "这一类现在没有要做的事。" : "今天没有需要处理的事。" }));
      return box;
    }
    const groups = [
      ["now", "现在就做 · 已经过时间"],
      ["today", "今天内"],
      ["later", "可以晚点"],
    ];
    const followups = shown.filter((x) => x.type === "followup").map((x) => x.key);
    for (const [g, label] of groups) {
      const list = shown.filter((x) => x.group === g);
      if (!list.length) continue;
      const gh = n("div", null, { class: "v-td-group" });
      gh.append(n("span", label + " · " + list.length));
      box.append(gh);
      if (g === "later" && !tState.later && list.length > 0) {
        const more = n("button", "展开 " + list.length + " 条 ▾", { type: "button", class: "v-link-btn" });
        more.addEventListener("click", () => {
          tState.later = true;
          void reload(true);
        });
        gh.append(more);
        continue;
      }
      for (const it of list) {
        const [tlabel, ttone] = TYPES[it.type];
        const line = n("div", null, { class: "v-td-row" });
        const text = n("div", null, { class: "v-td-text" });
        text.append(n("p", it.who, { class: "v-td-who-line" }), n("small", it.why, { class: "v-tone-text-" + (it.tone || (g === "now" ? "bad" : "muted")) }));
        const ops = n("div", null, { class: "v-td-ops" });
        if (it.secondary) ops.append(V().link(it.secondary[0], it.secondary[1]));
        ops.append(
          V().link("明天再说", async () => {
            if (it.snooze) await it.snooze();
            else {
              snooze(it.key);
              await reload(true);
            }
          }),
        );
        const [plabel, pfn] = it.primary;
        ops.append(
          UI.button(plabel, {
            kind: "primary",
            onClick: async () => {
              if (it.type === "followup" && !pfn) {
                tState.open = tState.open === it.key ? null : it.key;
                await reload(true);
                return;
              }
              await pfn();
            },
          }),
        );
        line.append(chip(tlabel, ttone), text, ops);
        box.append(line);
        if (it.type === "followup" && tState.open === it.key) {
          const i = followups.indexOf(it.key);
          box.append(followupInline(it, reload, followups[i + 1]));
        }
      }
    }
    return box;
  }

  function lessonsPanel(c, ctx) {
    const lessons = (ctx.data.lessons || []).slice().sort((a, b) => a.start_at.localeCompare(b.start_at));
    const done = lessons.filter((x) => x.status === "completed").length;
    const box = V().panel("今日课程", [
      n("span", lessons.length + " 节 · 已销 " + done, { class: "v-panel-meta" }),
      n("span", null, { class: "v-spacer" }),
      enabled("schedule") ? V().link("课表", () => go("schedule-week")) : null,
    ]);
    box.classList.add("v-td-lessons");
    let markerPut = false;
    const nowMs = Date.now();
    for (const row of lessons) {
      if (!markerPut && Date.parse(row.start_at) > nowMs) {
        markerPut = true;
        box.append(n("div", "现在 " + F.time(new Date(nowMs).toISOString()), { class: "v-td-now" }));
      }
      const line = n("button", null, { type: "button", class: "v-td-lesson " + V().colorClass(row) + (V().overdue(row) ? " is-late" : "") });
      const whoLabel = V().person(row);
      const coursePart = row.course_name && whoLabel !== row.course_name ? row.course_name : "";
      const summary = [whoLabel, coursePart, row.teacher_name].filter(Boolean).join(" · ");
      line.append(n("time", F.time(row.start_at)), n("span", summary, { class: "v-td-lesson-who" }));
      line.append(
        V().overdue(row)
          ? chip("未销课", "bad")
          : chip(row.status === "completed" ? "已销" : me.labels.lessons[row.status] || "待上课", row.status === "completed" ? "ok" : "muted"),
      );
      line.addEventListener("click", () => lessonDetail(c, row));
      box.append(line);
    }
    if (!markerPut && lessons.length) box.append(n("div", "今天的课都结束了", { class: "v-td-now" }));
    if (!lessons.length) box.append(n("p", "今天没有课。", { class: "v-empty-line" }));
    return box;
  }

  function messagesPanel(ctx, reload) {
    const items = (ctx.msgs?.items || []).filter((m) => !m.is_read).slice(0, 3);
    if (!items.length) return null;
    const box = V().panel("系统消息", [chip(items.length + " 未读", "bad"), n("span", null, { class: "v-spacer" }), V().link("全部", () => go("settings-messages"))]);
    box.classList.add("v-td-msgs");
    for (const m of items) {
      const line = n("div", null, { class: "v-td-msg" });
      line.append(n("span", null, { class: "v-dot v-dot-bad" }), n("strong", m.title));
      box.append(line);
    }
    return box;
  }

  function studioPanel() {
    const entries = [];
    if (enabled("plans")) entries.push(["yx-plans", "课程方案", "定制报价单与家长分享链接"]);
    if (enabled("content")) entries.push(["yx-content", "营销物料", "日常海报 · 邀请函 · 推文"]);
    if (enabled("growth_reports") || (typeof yxIsTeacher === "function" && yxIsTeacher()))
      entries.push(["yx-reports", "成长报告", "阶段档案与家长端报告"]);
    if (!entries.length) return null;
    const box = V().panel("招生与家校工坊");
    box.classList.add("v-td-studios");
    const list = n("div", null, { class: "v-td-studio-list" });
    for (const [hash, label, sub] of entries) {
      const btn = n("button", null, { type: "button", class: "v-td-studio-link" });
      const copy = n("span", null, { class: "v-td-studio-copy" });
      copy.append(n("strong", label), n("small", sub, { class: "v-muted" }));
      btn.append(copy, n("span", "›", { class: "v-muted", "aria-hidden": "true" }));
      btn.addEventListener("click", () => go(hash));
      list.append(btn);
    }
    box.append(list);
    return box;
  }

  // 新手引导 2.0：今天页总览卡（[data-trial-guide]）与全站跨页伴随式教练条（[data-trial-coach]），
  // 全部采用常规文档流，绝不遮挡顶栏、底栏、编辑器顶栏或手机软键盘。
  let refreshTrialGuide = null;
  window.addEventListener?.("focus", () => refreshTrialGuide?.());
  document.addEventListener?.("visibilitychange", () => { if (!document.hidden) refreshTrialGuide?.(); });

  const TRIAL_NAMES = { brand: "确认品牌", enrol: "线索与方案", material: "营销与 AI", done: "完成" };
  const TRIAL_SWATCHES = [
    ["#2b4c7e", "深海蓝", "blue"],
    ["#235e4e", "松石绿", "green"],
    ["#c84b61", "珊瑚红", "coral"],
    ["#6a35b8", "星途紫", "purple"],
  ];

  const trialCoach = (() => {
    const slug = () => base.split("/").filter(Boolean)[0] || "root";
    const keyState = () => "yjxt_onboarding:" + slug();
    const keyBeat = () => "yjxt_onboarding_beat:" + slug();
    const keyCleared = () => "yjxt_trial_cleared:" + slug();
    const store = (s, k, v) => {
      try {
        if (v === undefined) return s.getItem(k);
        if (v === null) s.removeItem(k);
        else s.setItem(k, v);
      } catch {
        // 浏览器禁用存储时静默降级
      }
      return null;
    };

    let state = null;
    let loadingPromise = null;
    let showDoneOnce = false;
    let working = false;
    let activeTarget = null;

    const isSupervisor = () => !!me?.user?.roles?.includes("supervisor");
    const isCleared = () => store(sessionStorage, keyCleared()) === "1";
    const markCleared = () => store(sessionStorage, keyCleared(), "1");
    const clearClearedMark = () => store(sessionStorage, keyCleared(), null);

    const rememberState = (next) => {
      state = next;
      if (next?.is_trial) {
        store(localStorage, keyState(), JSON.stringify({ step: next.step, version: next.version }));
        const savedBeat = readBeatObj();
        if (savedBeat && savedBeat.step !== next.step) setBeat(next.step, 1);
      }
    };

    const readBeatObj = () => {
      try {
        const parsed = JSON.parse(store(localStorage, keyBeat()) || "null");
        if (parsed && typeof parsed.step === "string" && Number.isInteger(parsed.beat)) return parsed;
      } catch {}
      return null;
    };

    const getBeat = (step) => {
      const obj = readBeatObj();
      if (!obj || obj.step !== step) return 1;
      return Math.max(1, obj.beat);
    };

    const setBeat = (step, beat) => {
      store(localStorage, keyBeat(), JSON.stringify({ step, beat }));
    };

    const load = async (force = false) => {
      if (!isSupervisor()) return { is_trial: false };
      if (!force && state) return state;
      if (loadingPromise && !force) return loadingPromise;
      loadingPromise = api("trial/onboarding")
        .then((fresh) => {
          rememberState(fresh);
          return fresh;
        })
        .catch(() => ({ is_trial: false }))
        .finally(() => {
          loadingPromise = null;
        });
      return loadingPromise;
    };

    const clearHighlight = () => {
      if (activeTarget?.classList) activeTarget.classList.remove("v-trial-target");
      activeTarget = null;
      document.querySelectorAll?.(".v-trial-target").forEach((elNode) => elNode.classList.remove("v-trial-target"));
    };

    const highlight = (node) => {
      clearHighlight();
      if (!node || !node.classList) return;
      node.classList.add("v-trial-target");
      activeTarget = node;
      try {
        node.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
      } catch {}
    };

    const syncKeyboard = (extraNode) => {
      const vv = window.visualViewport;
      const kb = !!vv && window.innerHeight - vv.height > 120;
      const nodes = new Set(document.querySelectorAll?.("[data-trial-coach]") || []);
      if (extraNode) nodes.add(extraNode);
      for (const node of nodes) {
        node.classList.toggle("is-keyboard", kb);
        node.hidden = kb;
      }
    };
    window.visualViewport?.addEventListener?.("resize", () => syncKeyboard());

    const launch = (page, id) => {
      globalThis.__yxtTrialOpen = id ? { page, id } : { page };
      go(page);
    };

    const launchStepFirst = (s) => {
      const cur = s || state;
      if (!cur?.is_trial) return;
      const ids = cur.demo_ids || {};
      if (cur.step === "brand") return launch("settings-institution");
      if (cur.step === "enrol") {
        if (typeof ids.leads === "string" && ids.leads) return launch("enrol-leads", ids.leads);
        if (typeof ids.plans === "string" && ids.plans) return launch("yx-plans", ids.plans);
        return go("enrol-leads");
      }
      if (cur.step === "material") {
        if (typeof ids.content_items === "string" && ids.content_items) return launch("yx-content", ids.content_items);
        if (typeof ids.content_poster === "string" && ids.content_poster) return launch("yx-content", ids.content_poster);
        return go("yx-content");
      }
      go("today");
    };

    const consumeOpen = async (page) => {
      const pending = globalThis.__yxtTrialOpen;
      if (!pending || pending.page !== page) return null;
      delete globalThis.__yxtTrialOpen;
      if (!isSupervisor()) return null;
      const cur = await load(false);
      if (!cur?.is_trial) return null;
      if (!pending.id) return { page, id: null, state: cur };
      const allowed = Object.values(cur.demo_ids || {}).filter((x) => typeof x === "string" && x);
      if (!allowed.includes(pending.id)) return null;
      return { page, id: pending.id, state: cur };
    };

    const advanceStep = async (skip, afterTarget) => {
      const cur = await load(false);
      if (!cur?.is_trial) return null;
      const step = cur.step;
      const next = { brand: "enrol", enrol: "material", material: "done" }[step];
      if (!next) return cur;
      const updated = await api("trial/onboarding", "PATCH", {
        version: cur.version,
        step: next,
        steps: { ...(cur.steps || {}), [step]: !skip },
        skipped: skip ? true : !!cur.skipped,
      });
      rememberState(updated);
      if (next === "done") showDoneOnce = true;
      if (typeof afterTarget === "function") afterTarget(updated);
      return updated;
    };

    const reseedDemo = async () => {
      const out = await api("trial/demo", "POST", {});
      clearClearedMark();
      const fresh = await load(true);
      return { ...fresh, ...out };
    };

    const registerCoachNode = (node) => {
      syncKeyboard(node);
      return node;
    };

    const showMissing = (container, page) => {
      if (!container || !isSupervisor()) return;
      container.querySelectorAll?.('[data-trial-coach="missing"]').forEach((x) => x.remove());
      const bar = n("section", null, { class: "v-trial-coach", "data-trial-coach": "missing", role: "status" });
      const copy = n("div", null, { class: "v-trial-coach-copy" });
      copy.append(
        n("strong", "这份示例已经不在了"),
        n("p", "您可继续浏览列表，或点右侧按钮重新准备一套体验示例（不会自动建假账）。"),
      );
      const ops = n("div", null, { class: "v-trial-coach-ops" });
      const btn = button(
        "重新准备示例",
        async () => {
          if (working) return;
          working = true;
          btn.disabled = true;
          try {
            const fresh = await reseedDemo();
            bar.remove();
            notice("示例已重新准备好", "success");
            const ids = fresh.demo_ids || {};
            if (page === "enrol-leads" && ids.leads) launch("enrol-leads", ids.leads);
            else if (page === "yx-plans" && ids.plans) launch("yx-plans", ids.plans);
            else if (page === "yx-content" && ids.content_items) launch("yx-content", ids.content_items);
          } catch (e) {
            notice(e.status === 409 ? "示例正在创建，请重试" : e.message || "暂时无法准备示例");
            btn.disabled = false;
          } finally {
            working = false;
          }
        },
        "primary",
      );
      ops.append(btn, button("回今天页", () => go("today")));
      bar.append(copy, ops);
      container.prepend(registerCoachNode(bar));
    };

    // 1. 机构设置页品牌教练条（#settings-institution）
    const mountBrand = async (container, colorInput, saveBtn) => {
      if (!container || !isSupervisor()) return;
      const cur = await load(false);
      if (!cur?.is_trial || cur.step !== "brand") return;
      container.querySelectorAll?.('[data-trial-coach="brand"]').forEach((x) => x.remove());
      const bar = n("section", null, { class: "v-trial-coach", "data-trial-coach": "brand" });
      let statusText = "";
      const renderBar = () => {
        const beat = getBeat("brand");
        bar.replaceChildren();
        const copy = n("div", null, { class: "v-trial-coach-copy" });
        const head = n("div", null, { class: "v-trial-coach-head" });
        head.append(
          n("span", "引导 1/3 · 确认品牌", { class: "v-trial-coach-pill" }),
          n("strong", beat >= 3 ? "主色已保存生效！" : beat === 2 ? "再点下方高亮的「保存」即可生效" : "点选下方色块或取色器，为机构挑一个代表主色"),
        );
        copy.append(
          head,
          n("p", statusText || (beat >= 3 ? "登录页、课程方案封面和宣传海报已经换上新主色。" : "不用手填色号，点选色块会实时预览。")),
        );
        const ops = n("div", null, { class: "v-trial-coach-ops" });
        if (beat >= 3) {
          const nextBtn = button(
            "下一步，看示例线索",
            async () => {
              if (working) return;
              working = true;
              try {
                const updated = await advanceStep(false);
                clearHighlight();
                launchStepFirst(updated);
              } catch (e) {
                if (e.status === 409) {
                  await load(true);
                  statusText = "另一台设备刚更新了进度，已按最新的显示";
                } else statusText = e.message || "暂时无法推进，请重试";
                renderBar();
              } finally {
                working = false;
              }
            },
            "primary",
          );
          ops.append(nextBtn);
          highlight(nextBtn);
        } else {
          ops.append(
            button("跳过", async () => {
              if (working) return;
              working = true;
              try {
                const updated = await advanceStep(true);
                clearHighlight();
                launchStepFirst(updated);
              } catch (e) {
                statusText = e.message || "暂时无法跳过，请重试";
                renderBar();
              } finally {
                working = false;
              }
            }),
          );
          highlight(beat === 2 ? saveBtn : colorInput);
        }
        bar.append(copy, ops);
      };
      colorInput?.addEventListener?.("input", () => {
        if (getBeat("brand") < 2) {
          setBeat("brand", 2);
          renderBar();
        }
      });
      bar._refresh = renderBar;
      container.prepend(registerCoachNode(bar));
      renderBar();
    };

    // 2. 线索详情抽屉顶部单行教练条（.v-ld）
    const mountLeadDrawer = async (view, row) => {
      if (!view?.body || !row?.id || !isSupervisor()) return;
      const cur = await load(false);
      if (!cur?.is_trial || cur.step !== "enrol") return;
      if (cur.demo_ids?.leads !== row.id) return;
      view.body.querySelectorAll?.('[data-trial-coach="lead"]').forEach((x) => x.remove());
      const bar = n("div", null, { class: "v-trial-coach v-trial-coach-inline", "data-trial-coach": "lead" });
      const moved = row.stage !== "new";
      if (moved && getBeat("enrol") < 2) setBeat("enrol", 2);
      const copy = n("div", null, { class: "v-trial-coach-copy" });
      const head = n("div", null, { class: "v-trial-coach-head" });
      head.append(
        n("span", moved ? "引导 2/3 · 拍 2" : "引导 2/3 · 拍 1", { class: "v-trial-coach-pill" }),
        n("strong", moved ? "阶段已更新！点下方关联课程方案直接进编辑器" : "点下方高亮的「改为跟进中」，体验招生阶段推进"),
      );
      copy.append(head);
      const ops = n("div", null, { class: "v-trial-coach-ops" });
      if (moved && cur.demo_ids?.plans) {
        ops.append(
          button(
            "打开示例方案",
            async () => {
              clearHighlight();
              await view.close();
              launch("yx-plans", cur.demo_ids.plans);
            },
            "primary",
          ),
        );
      }
      bar.append(copy, ops);
      view.body.prepend(registerCoachNode(bar));

      const applySpotlight = () => {
        if (!view.element?.isConnected) return;
        if (!moved) {
          const btn = view.body.querySelector('button[aria-label="改为跟进中"]');
          if (btn) highlight(btn);
        } else {
          const planRow = view.body.querySelector(".yxp-item");
          if (planRow) highlight(planRow);
        }
      };
      applySpotlight();
      if (moved) {
        const obs = new MutationObserver(() => {
          const planRow = view.body.querySelector(".yxp-item");
          if (planRow) {
            obs.disconnect();
            highlight(planRow);
          }
        });
        obs.observe(view.body, { childList: true, subtree: true });
        setTimeout(() => obs.disconnect(), 4000);
      }
    };

    // 3. 方案 / 物料全屏编辑器顶栏下方文档流教练条（紧贴 header.yxv-bar 之后，高 ≤88px）
    const mountEditor = async (main, barEl, opts = {}) => {
      if (!main || !barEl || !isSupervisor()) return;
      const cur = await load(false);
      if (!cur?.is_trial) return;
      const ids = cur.demo_ids || {};
      const isPlanStep = opts.kind === "plan" && cur.step === "enrol" && ids.plans === opts.id;
      const isMatStep =
        opts.kind === "content" &&
        cur.step === "material" &&
        (ids.content_items === opts.id || ids.content_poster === opts.id);
      if (!isPlanStep && !isMatStep) return;

      main.querySelectorAll?.('[data-trial-coach="editor"]').forEach((x) => x.remove());
      const coach = n("section", null, { class: "v-trial-coach v-trial-coach-editor", "data-trial-coach": "editor" });
      let statusText = "";
      const renderCoach = () => {
        coach.replaceChildren();
        const step = cur.step;
        const beat = getBeat(step);
        const copy = n("div", null, { class: "v-trial-coach-copy" });
        const head = n("div", null, { class: "v-trial-coach-head" });
        const ops = n("div", null, { class: "v-trial-coach-ops" });

        if (isPlanStep) {
          const saved = beat >= 4;
          head.append(
            n("span", "引导 2/3 · 成品方案", { class: "v-trial-coach-pill" }),
            n("strong", saved ? "方案已保存！下一步看招生物料" : "改个标题试试，再点右上角「保存」"),
          );
          if (statusText) copy.append(head, n("p", statusText));
          else copy.append(head);
          const nextBtn = button(
            saved ? "下一步，看营销物料" : "下一步",
            async () => {
              if (working) return;
              working = true;
              try {
                await opts.onClose?.();
                if (coach.isConnected) return;
                const updated = await advanceStep(false);
                clearHighlight();
                launchStepFirst(updated);
              } catch (e) {
                if (e.status === 409) {
                  await load(true);
                  statusText = "另一台设备刚更新了进度，已按最新的显示";
                } else statusText = e.message || "暂时无法推进，请重试";
                if (coach.isConnected) renderCoach();
              } finally {
                working = false;
              }
            },
            "primary",
          );
          ops.append(
            nextBtn,
            button("跳过", async () => {
              if (working) return;
              working = true;
              try {
                await opts.onClose?.();
                if (coach.isConnected) return;
                const updated = await advanceStep(true);
                clearHighlight();
                launchStepFirst(updated);
              } catch (e) {
                statusText = e.message || "暂时无法跳过，请重试";
                if (coach.isConnected) renderCoach();
              } finally {
                working = false;
              }
            }),
          );
          if (saved) highlight(nextBtn);
          else if (opts.saveBtn && !opts.saveBtn.disabled) highlight(opts.saveBtn);
        } else {
          const isPoster = ids.content_poster === opts.id;
          const hasPoster = typeof ids.content_poster === "string" && !!ids.content_poster;
          const saved = beat >= 3;
          head.append(
            n("span", isPoster ? "引导 3/3 · 沙龙海报" : "引导 3/3 · 朋友圈文案", { class: "v-trial-coach-pill" }),
            n("strong", saved ? "物料已保存！点「下一步」完成" : isPoster ? "预览海报排版，点「下一步」完成" : "试改标题或 AI 改写，点「保存」继续"),
          );
          if (statusText) copy.append(head, n("p", statusText));
          else copy.append(head);

          if (!isPoster && hasPoster) {
            ops.append(
              button("打开示例海报", async () => {
                setBeat("material", 2);
                clearHighlight();
                globalThis.__yxtTrialOpen = { page: "yx-content", id: ids.content_poster };
                await opts.onClose?.();
                if (coach.isConnected) {
                  delete globalThis.__yxtTrialOpen;
                  return;
                }
                if (location.hash.replace(/^#/, "") !== "yx-content") go("yx-content");
              }),
            );
          } else if (isPoster && ids.content_items) {
            ops.append(
              button("看朋友圈文案", async () => {
                clearHighlight();
                globalThis.__yxtTrialOpen = { page: "yx-content", id: ids.content_items };
                await opts.onClose?.();
                if (coach.isConnected) {
                  delete globalThis.__yxtTrialOpen;
                  return;
                }
                if (location.hash.replace(/^#/, "") !== "yx-content") go("yx-content");
              }),
            );
          }
          const doneBtn = button(
            "下一步",
            async () => {
              if (working) return;
              working = true;
              try {
                await opts.onClose?.();
                if (coach.isConnected) return;
                await advanceStep(false);
                clearHighlight();
                go("today");
              } catch (e) {
                if (e.status === 409) {
                  await load(true);
                  statusText = "另一台设备刚更新了进度，已按最新的显示";
                } else statusText = e.message || "暂时无法完成，请重试";
                if (coach.isConnected) renderCoach();
              } finally {
                working = false;
              }
            },
            "primary",
          );
          ops.append(
            doneBtn,
            button("跳过", async () => {
              if (working) return;
              working = true;
              try {
                await opts.onClose?.();
                if (coach.isConnected) return;
                await advanceStep(true);
                clearHighlight();
                go("today");
              } catch (e) {
                statusText = e.message || "暂时无法跳过，请重试";
                if (coach.isConnected) renderCoach();
              } finally {
                working = false;
              }
            }),
          );
          if (saved) highlight(doneBtn);
          else if (opts.saveBtn && !opts.saveBtn.disabled) highlight(opts.saveBtn);
        }
        coach.append(copy, ops);
      };
      main.addEventListener("input", () => {
        if (coach.isConnected && opts.saveBtn && !opts.saveBtn.disabled) highlight(opts.saveBtn);
      });
      coach._refresh = renderCoach;
      barEl.after(registerCoachNode(coach));
      renderCoach();
    };

    const notify = (event, id) => {
      if (!state?.is_trial) return;
      if (event === "brand-saved" && state.step === "brand") {
        setBeat("brand", 3);
        document.querySelector('[data-trial-coach="brand"]')?._refresh?.();
      } else if (event === "lead-stage" && state.step === "enrol" && state.demo_ids?.leads === id) {
        setBeat("enrol", 2);
        globalThis.__yxtTrialOpen = { page: "enrol-leads", id };
      } else if (event === "plan-saved" && state.step === "enrol" && state.demo_ids?.plans === id) {
        setBeat("enrol", 4);
        document.querySelector('[data-trial-coach="editor"]')?._refresh?.();
      } else if (event === "content-saved" && state.step === "material") {
        if (state.demo_ids?.content_items === id || state.demo_ids?.content_poster === id) {
          setBeat("material", 3);
          document.querySelector('[data-trial-coach="editor"]')?._refresh?.();
        }
      }
    };

    return {
      SWATCHES: TRIAL_SWATCHES,
      load,
      launch,
      launchStepFirst,
      consumeOpen,
      showMissing,
      mountBrand,
      mountLeadDrawer,
      mountEditor,
      notify,
      clearHighlight,
      isCleared,
      markCleared,
      clearClearedMark,
      rememberState,
      consumeShowDone: () => {
        const v = showDoneOnce;
        showDoneOnce = false;
        return v;
      },
      setShowDone: () => {
        showDoneOnce = true;
      },
      getCached: () => {
        try {
          return JSON.parse(store(localStorage, keyState()) || "null");
        } catch {
          return null;
        }
      },
    };
  })();

  globalThis.ChannelTrialCoach = trialCoach;

  async function trialGuide(c) {
    if (!me.user.roles.includes("supervisor")) return;
    const host = n("section", null, { class: "v-trial-guide", "data-trial-guide": "" });
    host.hidden = true;
    c.prepend(host);
    let state,
      working = false,
      showDone = trialCoach.consumeShowDone(),
      feedback = "";
    const cached = trialCoach.getCached();
    if (TRIAL_NAMES[cached?.step]) host.append(n("p", "正在同步体验进度 · " + TRIAL_NAMES[cached.step]));

    const read = async () => {
      const fresh = await api("trial/onboarding");
      if (!host.isConnected) return;
      state = fresh;
      trialCoach.rememberState(fresh);
      if (!state.is_trial) {
        host.remove();
        return;
      }
      render();
    };

    const act = (label, fn, kind = "") =>
      button(
        label,
        async () => {
          if (working) return;
          working = true;
          render();
          try {
            await fn();
          } catch (e) {
            if (e.status === 409) {
              if (e.details?.latest?.is_trial) {
                state = e.details.latest;
                trialCoach.rememberState(state);
              } else await read();
              feedback = "另一台设备刚更新了进度，已按最新的显示";
            } else feedback = e.status === 422 ? "引导进度格式不正确" : e.message || "暂时无法操作，请重试";
          } finally {
            working = false;
            if (host.isConnected) render();
          }
        },
        kind,
      );

    const progress = async (skip) => {
      const step = state.step,
        next = { brand: "enrol", enrol: "material", material: "done" }[step];
      if (!next) return;
      const updated = await api("trial/onboarding", "PATCH", {
        version: state.version,
        step: next,
        steps: { ...state.steps, [step]: !skip },
        skipped: skip ? true : !!state.skipped,
      });
      state = updated;
      trialCoach.rememberState(updated);
      showDone = next === "done";
      feedback = "";
    };

    const deepLinks = (box, list) => {
      for (const [entity, label, page] of list) {
        const id = state.demo_ids?.[entity];
        if (typeof id === "string" && id) box.append(button(label, () => trialCoach.launch(page, id)));
      }
    };

    const finish = (body, ops) => {
      const daysText = state.days_left > 0 ? "当前试用还剩 " + state.days_left + " 天" : "试用今天到期";
      const expireText = state.expires_at ? "（" + state.expires_at + " 到期）" : "";
      body.append(
        n(
          "p",
          daysText + expireText + "。刚刚体验过的示例线索、方案与物料草稿可一键彻底清空；已转正为真实学员或已发布的成果会自动保留。",
          { class: "v-trial-lead-copy" },
        ),
      );
      const clear = act(
        state.has_demo ? "清空示例" : "当前没有可清空的示例",
        async () => {
          if (
            !(await ask(
              "来源仍是示例、没有电话、没有转成学员、方案仍是草稿且没发出去的，会清掉。你改过的文字也会清掉。已转正、改了来源、填了电话、发出或分享过的方案会留下。",
            ))
          )
            return;
          const out = await api("trial/demo/clear", "POST", {});
          trialCoach.markCleared();
          state = { ...state, ...out };
          trialCoach.rememberState(state);
          feedback =
            "未改过的示例已清空。改过的内容会留下来。" +
            (Array.isArray(out.kept) && out.kept.length ? "有 " + out.kept.length + " 项已改过，已保留。" : "");
        },
        state.has_demo ? "primary" : "",
      );
      clear.disabled = working || !state.has_demo;
      if (state.has_demo) clear.classList.add("v-trial-target");
      ops.append(clear);
      if (typeof globalThis.ChannelPwa?.openGuide === "function") {
        const installed = globalThis.ChannelPwa.isStandalone?.(),
          install = button(installed ? "已在桌面中打开" : "安装到桌面", () => globalThis.ChannelPwa.openGuide());
        install.disabled = !!installed;
        if (!installed) install.classList.add("v-trial-btn-gold");
        ops.append(install);
      }
    };

    const jumpDone = async () => {
      const updated = await api("trial/onboarding", "PATCH", {
        version: state.version,
        step: "done",
        steps: { ...(state.steps || {}) },
        skipped: true,
      });
      state = updated;
      trialCoach.rememberState(updated);
      showDone = true;
      feedback = "";
    };

    function render() {
      host.replaceChildren();
      if (!state?.is_trial) return;
      host.hidden = false;
      if (state.step === "done" && state.completed_at && !showDone) {
        host.remove();
        return;
      }
      host.dataset.trialStep = state.step;
      host.setAttribute("aria-busy", String(working));
      const top = n("div", null, { class: "v-trial-guide-top" }),
        progressList = n("ol", null, { class: "v-trial-progress", "aria-label": "体验进度" });
      for (const [step, name] of Object.entries(TRIAL_NAMES)) {
        const done = !!state.steps?.[step];
        const li = n("li", (done ? "✓ " : "") + name);
        if (step === state.step) li.setAttribute("aria-current", "step");
        if (done) li.classList.add("is-done");
        progressList.append(li);
      }
      const topRight = n("div", null, { class: "v-trial-guide-top-right" });
      topRight.append(n("span", state.step === "done" ? "体验已完成" : "3 分钟实操引导", { class: "v-trial-coach-pill" }));
      if (state.step !== "done")
        topRight.append(
          button("继续体验", () => {
            trialCoach.launchStepFirst(state);
          }),
        );
      top.append(progressList, topRight);
      host.append(top);
      if (feedback) host.append(n("p", feedback, { role: "status", class: "v-trial-status-banner" }));
      const body = n("div", null, { class: "v-trial-guide-body" }),
        ops = n("div", null, { class: "v-trial-guide-actions" }),
        ids = state.demo_ids || {},
        student = ["students", "lessons", "plans", "growth_reports"].every((k) => typeof ids[k] === "string" && ids[k]);

      if (state.step === "done") {
        body.append(n("h2", "可以正式开始使用了"));
        finish(body, ops);
      } else if (student) {
        if (state.step === "enrol") {
          body.append(n("h2", "示例学员和示例课已经在"), n("p", "不用新建。打开看一眼即可。"));
          for (const [entity, label, hash] of [
            ["students", "打开示例学员", "students"],
            ["lessons", "打开示例课", "schedule-week"],
          ])
            if (typeof ids[entity] === "string" && ids[entity]) ops.append(button(label, () => go(hash)));
        } else {
          body.append(
            n("h2", "用现成草稿点一次 AI"),
            n("p", "方案助手在课程方案里，成长报告的 AI 起草在成长报告里。都不用先填学员或排课。"),
          );
          for (const [entity, label, hash] of [
            ["plans", "打开方案助手", "yx-plans"],
            ["growth_reports", "打开成长报告", "yx-reports"],
          ])
            if (typeof ids[entity] === "string" && ids[entity]) ops.append(button(label, () => go(hash)));
        }
      } else {
        const orgLabel = brand?.display_name ? "「" + brand.display_name + "」" : "本机构";
        body.append(
          n("h2", "手把手带您走完招生 → 方案 → 营销闭环"),
          n("p", "已为" + orgLabel + "预置完整 4 件套成品示例（0 学员与财务假账）。点击下方卡片直接打开对应页面，页内持续高亮引导每一步：", {
            class: "v-trial-lead-copy",
          }),
        );
        const grid = n("div", null, { class: "v-trial-steps-grid" });
        const mkStepCard = (stepKey, title, tagText, desc, onOpen) => {
          const isDone = !!state.steps?.[stepKey];
          const isCur = state.step === stepKey;
          const card = n("button", null, {
            type: "button",
            class:
              "v-trial-step-card" +
              (isDone ? " is-done" : isCur ? " is-current v-trial-target" : ""),
          });
          const head = n("div", null, { class: "v-trial-step-head" });
          head.append(
            n("span", title),
            n("span", isDone ? "✓ 已完成" : tagText, {
              class: "v-trial-step-cta" + (isDone ? " is-done" : isCur ? " is-current" : ""),
            }),
          );
          card.append(head, n("div", desc, { class: "v-trial-step-desc" }));
          card.addEventListener("click", onOpen);
          return card;
        };
        grid.append(
          mkStepCard(
            "brand",
            "01 · 确认机构品牌主色",
            "去选主色 →",
            "点选可视化大色块，登录页与课程方案封面实时换色",
            () => trialCoach.launch("settings-institution"),
          ),
          mkStepCard(
            "enrol",
            "02 · 线索跟进 → 成品课程方案",
            "打开示例线索 →",
            "直开示例线索抽屉与三阶段明细报价方案，体验阶段推进",
            () => {
              if (typeof ids.leads === "string" && ids.leads) trialCoach.launch("enrol-leads", ids.leads);
              else if (typeof ids.plans === "string" && ids.plans) trialCoach.launch("yx-plans", ids.plans);
              else go("enrol-leads");
            },
          ),
          mkStepCard(
            "material",
            "03 · 朋友圈九宫格 + 沙龙海报",
            "打开示例文案 →",
            "直开 9 张成品图文卡与沙龙海报，体验 AI 改写",
            () => {
              if (typeof ids.content_items === "string" && ids.content_items) trialCoach.launch("yx-content", ids.content_items);
              else if (typeof ids.content_poster === "string" && ids.content_poster) trialCoach.launch("yx-content", ids.content_poster);
              else go("yx-content");
            },
          ),
          mkStepCard(
            "done",
            "04 · 收尾：一键清空 & 装桌面",
            "查看收尾 →",
            "体验改过的草稿仍可一键彻底清净，零脏数据留存",
            async () => {
              if (working) return;
              working = true;
              render();
              try {
                await jumpDone();
              } catch (e) {
                if (e.status === 409) await read();
                else feedback = e.message || "暂时无法切换，请重试";
              } finally {
                working = false;
                if (host.isConnected) render();
              }
            },
          ),
        );
        body.append(grid);

        if (state.step === "brand") {
          ops.append(button("去选主色", () => trialCoach.launch("settings-institution")));
        } else if (state.step === "enrol") {
          deepLinks(ops, [
            ["leads", "打开示例线索", "enrol-leads"],
            ["plans", "打开示例方案", "yx-plans"],
          ]);
        } else if (state.step === "material") {
          deepLinks(ops, [
            ["content_items", "打开示例文案", "yx-content"],
            ["content_poster", "打开示例海报", "yx-content"],
            ["plans", "打开示例方案", "yx-plans"],
          ]);
        }
      }

      if (["enrol", "material"].includes(state.step) && !student && !["leads", "plans", "content_items"].every((k) => typeof ids[k] === "string" && ids[k])) {
        body.append(n("p", trialCoach.isCleared() ? "未改过的示例已清空。改过的内容会留下来。" : "示例还没准备好"));
        if (!trialCoach.isCleared())
          ops.append(
            act("重新准备示例", async () => {
              try {
                await api("trial/demo", "POST", {});
                trialCoach.clearClearedMark();
                await read();
                feedback = "";
              } catch (e) {
                if (e.status === 409) feedback = "示例正在创建，请重试";
                else throw e;
              }
            }),
          );
      }
      if (state.step !== "done") ops.append(act("下一步", () => progress(false), "primary"), act("跳过", () => progress(true)));
      for (const b of ops.querySelectorAll("button")) if (working) b.disabled = true;
      body.append(ops);
      host.append(body);
    }

    try {
      await read();
    } catch {
      host.remove();
    }
    refreshTrialGuide = () => {
      if (host.isConnected && !working) void read().catch(() => {});
    };
  }

  async function todayV(c, quick) {
    const ctx = quick && todayV.ctx ? todayV.ctx : await load();
    todayV.ctx = ctx;
    const reload = async (local) => {
      if (local !== true) todayV.ctx = null;
      await todayV(c, local === true);
    };
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", hour12: false }).format(new Date()));
    vHead?.sub(F.day(ctx.day) + " · " + (hour < 11 ? "早上好" : hour < 18 ? "下午好" : "晚上好") + "，" + (me.user.name || ""));
    vHead?.actions(
      enabled("tuition", "create") ? button("登记缴费", () => Pay().payForm({}, () => reload())) : null,
      enabled("lessons", "create") ? button("＋ 排课", () => lessonForm(c), "primary") : null,
    );
    const inPage = !!c?.closest?.(".v-content");
    const items = buildItems(c, ctx, reload);
    const lessons = ctx.data.lessons || [];
    const noticeSlot = n("div", null, { class: "v-td-notice-slot" });
    const renderQuietPulse = () => {
      const quiet = n("div", null, { class: "v-td-pulse" });
      quiet.append(
        n("span", null, { class: "v-dot v-dot-ok" }),
        n("span", "今日 " + lessons.length + " 节待课 · " + items.length + " 项待办", { class: "v-td-pulse-text" }),
        V().link("消息中心 ›", () => go("settings-messages")),
      );
      noticeSlot.replaceChildren(quiet);
    };
    renderQuietPulse();
    if (vHead?.bar && inPage) vHead.bar(noticeSlot);
    c.replaceChildren();
    c.dataset.page = "home";
    if (!(vHead?.bar && inPage)) c.append(noticeSlot);
    const showMsgs = (list) => {
      ctx.msgs = list;
      showNotice(list);
    };
    const showNotice = (list) => {
      const unread = (list?.items || []).filter((m) => !m.is_read);
      const top = unread[0];
      if (top) {
        const bar = n("div", null, { class: "v-td-notice", role: "status" });
        bar.append(chip("平台通知", "warn"), n("span", null, { class: "v-td-notice-text" }));
        bar.lastChild.append(n("strong", top.title), top.content ? " · " + top.content.slice(0, 60) : "");
        const barOps = n("div", null, { class: "v-td-notice-ops" });
        barOps.append(
          V().link("查看", () => go("settings-messages")),
          button("知道了", async () => {
            await api("system-messages/" + top.id + "/read", "POST", {});
            await reload();
          }),
        );
        if (unread.length > 1) {
          barOps.append(V().link("其余 " + (unread.length - 1) + " 条 →", () => go("settings-messages")));
        }
        bar.append(barOps);
        noticeSlot.replaceChildren(bar);
      } else {
        renderQuietPulse();
      }
    };
    const metrics = n("div", null, { class: "v-td-metrics" });
    if (ctx.data.lessons)
      metrics.append(
        (() => {
          const m = n("button", null, { type: "button", class: "v-td-metric" });
          m.append(n("span", "今日课程", { class: "v-muted" }), n("strong", String(lessons.length) + " 节"), n("small", "已销 " + lessons.filter((x) => x.status === "completed").length + " 节"));
          m.addEventListener("click", () => go("schedule-week"));
          return m;
        })(),
      );
    metrics.append(
      (() => {
        const urgent = items.filter((x) => x.group === "now").length;
        const m = n("button", null, { type: "button", class: "v-td-metric" });
        m.append(
          n("span", "待处理事项", { class: "v-muted" }),
          n("strong", String(items.length) + " 项"),
          n("small", urgent ? "其中 " + urgent + " 项现在就做" : "今日节奏平稳"),
        );
        m.addEventListener("click", () => go("todo-unchecked"));
        return m;
      })(),
    );
    if (ctx.data.tuition_amount !== undefined)
      metrics.append(
        (() => {
          const m = n("button", null, { type: "button", class: "v-td-metric" });
          m.append(
            n("span", "本月已收", { class: "v-muted" }),
            n("strong", F.money(ctx.data.tuition_amount)),
            n("small", "按收款日期统计"),
          );
          m.addEventListener("click", () => go("finance-income"));
          return m;
        })(),
      );
    if (ctx.due)
      metrics.append(
        (() => {
          const m = n("button", null, { type: "button", class: "v-td-metric" });
          m.append(
            n("span", "待收", { class: "v-muted" }),
            n("strong", F.money(ctx.due.amount)),
            n("small", "全部未结清课时包，与月份无关" + (ctx.due.unresolved ? " · 另有 " + ctx.due.unresolved + " 笔待核对" : "")),
          );
          m.addEventListener("click", () => go("finance-income"));
          return m;
        })(),
      );
    if (metrics.children.length) c.append(metrics);
    const grid = n("div", null, { class: "v-td-grid" });
    const side = n("div", null, { class: "v-td-side" });
    if (ctx.data.lessons) side.append(lessonsPanel(c, ctx));
    const studios = studioPanel();
    if (studios) side.append(studios);
    if (enabled("promo") && globalThis.ChannelV2Promo?.recommend) side.append(globalThis.ChannelV2Promo.recommend());
    grid.append(actionsPanel(c, items, reload), side);
    c.append(grid);
    void trialGuide(c);
    if (ctx.msgs && typeof ctx.msgs.then === "function") void ctx.msgs.then(showMsgs);
    else showMsgs(ctx.msgs);
  }

  home = async (c) => {
    const finance = me.user.roles.includes("finance") && !me.user.roles.some((r) => ["supervisor", "academic"].includes(r));
    if (finance) return oldHome(c);
    todayV.ctx = null;
    return todayV(c);
  };
  globalThis.ChannelV2Today = { todayV };
})();

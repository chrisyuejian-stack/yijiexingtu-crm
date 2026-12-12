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

  // The guide belongs to the Today document flow; it never covers app navigation.
  let refreshTrialGuide = null;
  window.addEventListener?.("focus", () => refreshTrialGuide?.());
  document.addEventListener?.("visibilitychange", () => { if (!document.hidden) refreshTrialGuide?.(); });
  async function trialGuide(c) {
    if (!me.user.roles.includes("supervisor")) return;
    const host=n("section",null,{class:"v-trial-guide","data-trial-guide":""});
    host.hidden=true;
    c.prepend(host);
    const slug=base.split("/").filter(Boolean)[0]||"root",key="yjxt_onboarding:"+slug,clearKey="yjxt_trial_cleared:"+slug;
    const names={brand:"确认品牌",enrol:"看示例",material:"试一次 AI",done:"完成"};
    let state,working=false,open=true,showDone=false,feedback="",brandRow;
    const storage=(store,k,value)=>{try{if(value===undefined)return store.getItem(k);store.setItem(k,value);}catch{}return null;};
    const cleared=()=>storage(sessionStorage,clearKey)==="1";
    const remember=()=>storage(localStorage,key,JSON.stringify({step:state.step,version:state.version}));
    try{const cached=JSON.parse(storage(localStorage,key)||"null");if(names[cached?.step])host.append(n("p","正在同步体验进度 · "+names[cached.step]));}catch{}
    const read=async()=>{const fresh=await api("trial/onboarding");if(!host.isConnected)return;state=fresh;if(!state.is_trial){host.remove();return;}remember();render();};
    const act=(label,fn,kind="")=>button(label,async()=>{if(working)return;working=true;render();try{await fn();}catch(e){if(e.status===409){if(e.details?.latest?.is_trial){state=e.details.latest;remember();}else await read();feedback="另一台设备刚更新了进度，已按最新的显示";}else feedback=e.status===422?"引导进度格式不正确":e.message||"暂时无法操作，请重试";}finally{working=false;if(host.isConnected)render();}},kind);
    const progress=async(skip)=>{
      const step=state.step,next={brand:"enrol",enrol:"material",material:"done"}[step];if(!next)return;
      const updated=await api("trial/onboarding","PATCH",{version:state.version,step:next,steps:{...state.steps,[step]:!skip},skipped:skip?true:!!state.skipped});
      state=updated;showDone=next==="done";remember();feedback="";
    };
    const links=(box,list)=>{for(const [entity,label,hash] of list)if(typeof state.demo_ids?.[entity]==="string"&&state.demo_ids[entity])box.append(button(label,()=>go(hash)));};
    const finish=(body,ops)=>{
      body.append(n("p",state.days_left>0?"试用还剩 "+state.days_left+" 天":"试用今天到期"));
      const clear=act(state.has_demo?"清空示例":"当前没有可清空的示例",async()=>{
        if(!await ask("只清空还没改过的示例。你改过名字、点过名或改过草稿的，会留下来。"))return;
        const out=await api("trial/demo/clear","POST",{});storage(sessionStorage,clearKey,"1");state={...state,...out};feedback="未改过的示例已清空。改过的内容会留下来。"+(Array.isArray(out.kept)?"有 "+out.kept.length+" 项已改过，已保留。":"");
      });clear.disabled=working||!state.has_demo;ops.append(clear);
      if(typeof globalThis.ChannelPwa?.openGuide==="function"){
        const installed=globalThis.ChannelPwa.isStandalone?.(),install=button(installed?"已在桌面中打开":"安装到桌面",()=>globalThis.ChannelPwa.openGuide());install.disabled=!!installed;ops.append(install);
      }
    };
    function render(){
      host.replaceChildren();if(!state?.is_trial)return;host.hidden=false;
      if(state.step==="done"&&state.completed_at&&!showDone){host.remove();return;}
      host.dataset.trialStep=state.step;host.setAttribute("aria-busy",String(working));
      const top=n("div",null,{class:"v-trial-guide-top"}),progressList=n("ol",null,{class:"v-trial-progress","aria-label":"体验进度"});
      for(const [step,name] of Object.entries(names)){const li=n("li",name);if(step===state.step)li.setAttribute("aria-current","step");progressList.append(li);}top.append(progressList);
      if(state.step!=="done")top.append(button("继续体验",()=>{open=true;render();host.scrollIntoView({block:"start",behavior:"smooth"});}));
      host.append(top);
      if(feedback)host.append(n("p",feedback,{role:"status"}));if(!open)return;
      const body=n("div",null,{class:"v-trial-guide-body"}),ops=n("div",null,{class:"v-trial-guide-actions"}),ids=state.demo_ids||{},student=["students","lessons","plans","growth_reports"].every(k=>typeof ids[k]==="string"&&ids[k]);
      if(state.step==="brand"){
        body.append(n("h2","先确认这是你的机构"),n("p","名称在注册时已经写好。主色会出现在登录页和课表上，可以现在改，也可以先下一步。"),n("strong",brand.display_name));
        const color=n("input",null,{type:"text",value:brandRow?.primary_color||brand.theme_color||"#2b4c7e","aria-label":"引导主色",maxlength:"7",pattern:"#[0-9a-fA-F]{6}"});
        body.append(color);ops.append(act("保存主色",async()=>{
          if(!/^#[\da-f]{6}$/i.test(color.value)){feedback="请输入 # 加六位十六进制主色";return;}
          const desired=color.value;brandRow=brandRow||await api("settings/brand");
          try{brandRow=await api("settings/brand","PATCH",{version:brandRow.version,primary_color:desired});brand.theme_color=brandRow.primary_color;applyTheme(brandRow.primary_color);feedback="主色已保存";}
          catch(e){if(e.status===409){brandRow=e.details?.latest||await api("settings/brand");feedback="品牌已在另一台设备修改，请确认最新主色后再保存";}else throw e;}
        }),button("在机构设置里看",()=>go("settings-institution")));
      }else if(state.step==="enrol"){
        body.append(n("h2",student?"示例学员和示例课已经在":"示例线索和课程方案已经在"),n("p",student?"不用新建。打开看一眼即可。":"这是一条体验线索，以及挂在这条线索上的草稿方案。不用新建。"));
        links(ops,student?[["students","打开示例学员","students"],["lessons","打开示例课","schedule-week"]]:[["leads","打开示例线索","enrol-leads"],["plans","打开示例方案","yx-plans"]]);
      }else if(state.step==="material"){
        body.append(n("h2",student?"用现成草稿点一次 AI":"看一眼示例文案和方案"),n("p",student?"方案助手在课程方案里，成长报告的 AI 起草在成长报告里。都不用先填学员或排课。":"朋友圈草稿和课程方案草稿已经写好。AI 在各自的编辑页里，这里不重复生成。"));
        links(ops,student?[["plans","打开方案助手","yx-plans"],["growth_reports","打开成长报告","yx-reports"]]:[["content_items","打开示例文案","yx-content"],["plans","打开示例方案","yx-plans"]]);
      }else{body.append(n("h2","可以开始用了"));finish(body,ops);}
      if(["enrol","material"].includes(state.step)&&!student&&!["leads","plans","content_items"].every(k=>typeof ids[k]==="string"&&ids[k])){
        body.append(n("p",cleared()?"未改过的示例已清空。改过的内容会留下来。":"示例还没准备好"));
        if(!cleared())ops.append(act("重新准备示例",async()=>{try{await api("trial/demo","POST",{});await read();feedback="";}catch(e){if(e.status===409)feedback="示例正在创建，请重试";else throw e;}}));
      }
      if(state.step!=="done")ops.append(act("下一步",()=>progress(false),"primary"),act("跳过",()=>progress(true)));
      for(const b of ops.querySelectorAll("button"))if(working)b.disabled=true;
      body.append(ops);host.append(body);
    }
    try{await read();}catch{host.remove();}
    refreshTrialGuide=()=>{if(host.isConnected&&!working)void read().catch(()=>{});};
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

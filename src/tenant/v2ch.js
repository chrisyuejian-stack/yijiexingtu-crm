// 外部渠道管理、渠道留言与独立只读渠道看板（Issue #109）。
// 严格遵守 CSP：全程使用安全 DOM 构造，不使用字符串 HTML 拼接或行内样式属性。
(() => {
  "use strict";
  const n = el,
    V = () => globalThis.ChannelV2,
    P = () => globalThis.ChannelV2People;
  const chip = (text, tone) =>
    V()?.chip ? V().chip(text, tone) : n("span", text, { class: "v-chip v-chip-" + tone });
  const panel = (title, extra) => {
    if (V()?.panel) return V().panel(title, extra);
    const box = n("section", null, { class: "v-panel" }),
      head = n("header", null, { class: "v-panel-head" });
    head.append(n("h2", title));
    if (extra) head.append(...[].concat(extra).filter(Boolean));
    box.append(head);
    return box;
  };
  const isSupervisor = () => !!me?.user?.roles?.includes("supervisor");

  function fmtDateTimeBJ(val) {
    if (!val) return "—";
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
      return val.slice(0, 10) + " " + val.slice(11, 16);
    }
    const ts = typeof val === "number" ? val : Date.parse(val);
    if (!Number.isFinite(ts)) return String(val);
    try {
      const parts = new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date(ts));
      const g = (t) => parts.find((p) => p.type === t)?.value || "";
      return `${g("year")}-${g("month")}-${g("day")} ${g("hour")}:${g("minute")}`;
    } catch {
      return new Date(ts).toISOString().slice(0, 16).replace("T", " ");
    }
  }

  function channelLoginUrl() {
    if (me?.tenant_slug) {
      return location.origin + "/" + me.tenant_slug + "/login";
    }
    return new URL((base || "/") + "login", location.origin).href;
  }

  function maskedPhone(item) {
    if (!item) return "未登记";
    if (item.phone) return item.phone;
    if (item.phone_last4) return "***" + item.phone_last4;
    return "未登记";
  }

  async function copyText(text, okMsg = "已复制到剪贴板") {
    try {
      await navigator.clipboard.writeText(text);
      notice(okMsg, "success");
    } catch {
      notice("无法自动复制，请手动选中文本复制");
    }
  }

  async function loadChannelsSafe() {
    try {
      const res = await api("channels?status=all");
      return Array.isArray(res?.items) ? res.items : [];
    } catch {
      return [];
    }
  }

  // ---------- 一次性凭据展示面板 ----------
  function showChannelCredentials({ channel, phone, temporary_password, isReset = false }) {
    const view = UI.drawer({
      title: isReset ? "密码已重置 · 仅显示一次" : "渠道账号已开通 · 仅显示一次",
      subtitle: channel?.name || "",
    });
    view.element.classList.add("v-ch-cred-drawer");
    const loginUrl = channelLoginUrl();
    const loginPhone = phone || maskedPhone(channel);
    const copyPayload = [
      `【${brand?.display_name || me?.brand?.name || "艺界星途"} · 合作渠道只读看板】`,
      `渠道名称：${channel?.name || ""}`,
      `登录地址：${loginUrl}`,
      `登录手机号：${loginPhone}`,
      `初始密码：${temporary_password}`,
      "说明：首次登录需修改密码；本账号仅用于只读查看贵方推荐线索的跟进进度。",
    ].join("\n");

    const warn = n("p", "请通过可信方式将登录信息发给合作渠道，首次登录必须修改密码。关闭此面板后将无法再次查看本次初始密码。", {
      class: "v-banner v-banner-warn",
    });
    const box = n("div", null, { class: "v-ch-cred-box" });
    const dl = n("dl", null, { class: "v-fu-dl v-ch-cred-dl" });
    const row = (k, valNode) => {
      const dd = n("dd");
      dd.append(valNode);
      dl.append(n("dt", k), dd);
    };
    row("渠道名称", n("strong", channel?.name || "—"));
    row("登录地址", n("code", loginUrl, { class: "v-ch-url" }));
    row("登录手机号", n("span", loginPhone, { class: "v-num" }));
    row("初始密码", n("code", temporary_password || "", { class: "secret v-ch-secret" }));
    box.append(dl);

    const acts = n("div", null, { class: "v-ch-cred-acts" });
    acts.append(
      button("复制登录信息", () => copyText(copyPayload, "登录信息已复制"), "primary"),
      button("仅复制密码", () => copyText(temporary_password || "", "密码已复制")),
    );
    view.body.append(warn, box, acts);
  }

  // ---------- 渠道留言列表与发送（复用于渠道级抽屉 & 线索级区块） ----------
  function buildMessageList(items, emptyText) {
    if (!items || !items.length) {
      return n("p", emptyText || "暂无给渠道的留言。", { class: "v-muted v-ch-msg-empty" });
    }
    const list = n("ol", null, { class: "v-ch-msg-list", "aria-label": "渠道留言记录" });
    for (const msg of items) {
      const li = n("li", null, { class: "v-ch-msg-item" });
      const head = n("div", null, { class: "v-ch-msg-head" });
      head.append(
        n("strong", msg.author_name || "机构顾问"),
        n("time", fmtDateTimeBJ(msg.created_at)),
      );
      li.append(head, n("p", msg.body || "", { class: "v-ch-msg-body preserve-text" }));
      list.append(li);
    }
    return list;
  }

  async function renderLeadChannelMessages(host, { channelId, channelName, leadId, leadName, onSent } = {}) {
    if (!host || !channelId) return;
    host.replaceChildren();
    const heading = n("div", null, { class: "v-ch-lead-msg-head" });
    heading.append(
      n("h4", "给渠道的更新留言（渠道登录后只读可见）"),
      chip("渠道：" + (channelName || "外部渠道"), "ch"),
    );
    const hint = n("p", "此处留言会同步展示在该渠道的只读看板中，请勿填写内部敏感备注或收费金额。", {
      class: "v-muted v-ch-msg-hint",
    });
    const listHost = n("div", null, { class: "v-ch-msg-host" });
    listHost.append(n("p", "正在载入留言…", { class: "v-muted" }));
    const composer = n("div", null, { class: "v-ch-msg-composer" });
    const textarea = n("textarea", null, {
      class: "ui-control",
      rows: "3",
      maxlength: "1000",
      "aria-label": "给渠道的更新留言",
      placeholder: leadName
        ? `向「${channelName || "合作渠道"}」同步 ${leadName} 的最新跟进或试听安排…`
        : "写一条给合作渠道的进度更新…",
    });
    const sendBtn = button("发送渠道留言", async () => {
      const body = textarea.value.trim();
      if (!body) {
        notice("请先填写要发给渠道的留言内容");
        textarea.focus();
        return;
      }
      sendBtn.disabled = true;
      try {
        await api("channels/" + encodeURIComponent(channelId) + "/messages", "POST", {
          body,
          ...(leadId ? { lead_id: leadId } : {}),
        });
        textarea.value = "";
        notice("渠道留言已发送", "success");
        await loadMessages();
        onSent?.();
      } catch (err) {
        notice(err.message || "发送失败");
      } finally {
        sendBtn.disabled = false;
      }
    }, "primary");
    const composerActs = n("div", null, { class: "v-ch-msg-composer-actions" });
    composerActs.append(sendBtn);
    composer.append(textarea, composerActs);
    host.append(heading, hint, listHost, composer);

    const loadMessages = async () => {
      try {
        const qs = leadId ? "?lead_id=" + encodeURIComponent(leadId) : "";
        const data = await api("channels/" + encodeURIComponent(channelId) + "/messages" + qs);
        listHost.replaceChildren(
          buildMessageList(data?.items || [], leadId ? "暂无线索专属留言，发送后渠道可在详情中看到。" : "暂无渠道留言。"),
        );
      } catch (err) {
        listHost.replaceChildren(n("p", err.message || "暂时无法读取渠道留言", { class: "v-muted" }));
      }
    };
    await loadMessages();
  }

  function openChannelMessagesDrawer({ channelId, channelName, leadId, leadName, onSent } = {}) {
    const view = UI.drawer({
      title: leadId ? "给渠道留言 · " + (leadName || "") : "给渠道留言 · " + (channelName || ""),
      subtitle: leadId ? "渠道：" + (channelName || "") : "渠道登录后在看板顶部只读可见",
    });
    view.element.classList.add("v-ch-msg-drawer");
    const host = n("div", null, { class: "v-ch-msg-drawer-host" });
    view.body.append(host);
    void renderLeadChannelMessages(host, { channelId, channelName, leadId, leadName, onSent });
  }

  // ---------- 开通 / 编辑渠道抽屉 ----------
  function openChannelForm(c, existing = null) {
    const isEdit = !!existing?.id;
    const { panel: formHost, close } = drawer(isEdit ? "编辑渠道信息" : "开通渠道账号");
    const f = el("form");
    const nameInput = field(f, "渠道名称", "name", "text", existing?.name || "", true);
    nameInput.maxLength = 60;
    const contactInput = field(f, "联系人", "contact_name", "text", existing?.contact_name || "", false);
    contactInput.maxLength = 40;
    if (!isEdit) {
      const phoneInput = field(f, "登录手机号", "phone", "tel", "", true);
      phoneInput.maxLength = 11;
      phoneInput.placeholder = "请输入 11 位手机号";
      phoneInput.inputMode = "tel";
    }
    textArea(f, "内部备注（仅机构内部可见）", "note", existing?.note || "", 500);

    submit(f, isEdit ? "保存修改" : "开通渠道账号", async (d) => {
      const payload = {
        name: String(d.name || "").trim(),
        contact_name: String(d.contact_name || "").trim(),
        note: String(d.note || "").trim(),
      };
      if (!payload.name) throw Error("请填写渠道名称");
      if (isEdit) {
        await api("channels/" + encodeURIComponent(existing.id), "PATCH", {
          ...payload,
          version: existing.version,
        });
        notice("渠道信息已更新", "success");
        await close();
        await channelsPage(c);
      } else {
        const phone = String(d.phone || "").trim();
        if (!phone) throw Error("请填写登录手机号");
        const res = await api("channels", "POST", { ...payload, phone });
        notice("外部渠道账号已开通", "success");
        await close();
        await channelsPage(c);
        if (res?.temporary_password) {
          showChannelCredentials({
            channel: res.channel || { name: payload.name },
            phone,
            temporary_password: res.temporary_password,
            isReset: false,
          });
        }
      }
    });

    standardForm(
      f,
      {
        groups: [
          ["渠道信息", isEdit ? ["name", "contact_name", "note"] : ["name", "contact_name", "phone", "note"]],
        ],
        wide: ["note"],
      },
      close,
    );
    formHost.append(f);
  }

  // ---------- 渠道管理页（enrol-channels） ----------
  const chState = { status: "all", q: "" };

  async function channelsPage(c) {
    const data = await api("channels?status=all");
    const items = Array.isArray(data?.items) ? data.items : [];
    const activeItems = items.filter((x) => x.status !== "disabled");
    const disabledItems = items.filter((x) => x.status === "disabled");
    const totalLeads = items.reduce((acc, x) => acc + Number(x.lead_count || 0), 0);
    const totalTrials = items.reduce((acc, x) => acc + Number(x.trial_count || 0), 0);
    const totalEnrolled = items.reduce((acc, x) => acc + Number(x.enrolled_count || 0), 0);
    const sup = isSupervisor();

    vHead?.sub("");
    vHead?.bar(
      n("span", `共 ${items.length} 个外部渠道 · 启用中 ${activeItems.length} 个`, {
        class: "v-muted v-bar-hint",
      }),
    );
    vHead?.actions(
      sup ? button("＋ 开通渠道账号", () => openChannelForm(c), "primary") : null,
    );

    c.replaceChildren();
    const K = P()?.kpi || ((label, value, hint, tone = "") => {
      const box = n("div", null, { class: "v-kpi" + (tone ? " v-tone-" + tone : "") });
      box.append(n("span", label, { class: "v-kpi-label" }), n("strong", value, { class: "v-kpi-value" }), n("small", hint || ""));
      return box;
    });
    const kpisWrap = P()?.kpis
      ? P().kpis([
          K("启用渠道", String(activeItems.length), `共 ${items.length} 个 · 已停用 ${disabledItems.length} 个`),
          K("渠道推荐线索", String(totalLeads), `已试听 ${totalTrials} 人`),
          K(
            "已签约",
            String(totalEnrolled),
            totalLeads ? `签约转化率 ${Math.round((totalEnrolled / totalLeads) * 100)}%` : "暂无推荐线索",
            totalEnrolled ? "money" : "",
          ),
          K("当前权限", sup ? "主管管理" : "查看与留言", sup ? "可开通、编辑、重置密码及停用" : "可查看关联线索并发送渠道留言"),
        ])
      : null;
    if (kpisWrap) c.append(kpisWrap);

    const toolbar = n("div", null, { class: "v-lead-filter v-ch-toolbar" });
    const pills = n("div", null, { class: "v-lead-pills", role: "group", "aria-label": "按状态筛选渠道" });
    const searchInput = n("input", null, {
      type: "search",
      class: "ui-control v-lead-search",
      placeholder: "搜索渠道名称、联系人或尾号",
      "aria-label": "搜索渠道",
      value: chState.q,
    });
    toolbar.append(pills, searchInput);
    const listHost = n("div", null, { class: "v-ch-list" });
    c.append(toolbar, listHost);

    const renderPills = () => {
      pills.replaceChildren();
      const opts = [
        ["all", "全部", items.length],
        ["active", "启用中", activeItems.length],
        ["disabled", "已停用", disabledItems.length],
      ];
      for (const [val, label, count] of opts) {
        const on = chState.status === val;
        const b = n("button", null, {
          type: "button",
          class: "v-lead-pill" + (on ? " is-on" : ""),
          "aria-pressed": String(on),
        });
        b.append(n("span", label), n("em", String(count)));
        b.addEventListener("click", () => {
          chState.status = val;
          renderPills();
          renderList();
        });
        pills.append(b);
      }
    };

    const renderList = () => {
      const q = chState.q.trim().toLowerCase();
      const visible = items.filter((ch) => {
        if (chState.status === "active" && ch.status === "disabled") return false;
        if (chState.status === "disabled" && ch.status !== "disabled") return false;
        if (!q) return true;
        return [ch.name, ch.contact_name, ch.phone, ch.phone_last4, ch.note].some((v) =>
          String(v || "").toLowerCase().includes(q),
        );
      });
      listHost.replaceChildren();
      if (!visible.length) {
        listHost.append(
          UI.empty({
            text: items.length
              ? "没有符合条件的合作渠道。"
              : sup
                ? "还没有开通外部合作渠道。点右上角“＋ 开通渠道账号”创建专属只读看板。"
                : "机构暂未开通外部合作渠道。",
          }),
        );
        return;
      }

      for (const ch of visible) {
        const disabled = ch.status === "disabled";
        const cardNode = n("article", null, {
          class: "v-panel v-ch-card" + (disabled ? " is-disabled" : ""),
        });

        const head = n("div", null, { class: "v-ch-card-head" });
        const titleWrap = n("div", null, { class: "v-ch-card-title" });
        titleWrap.append(
          n("strong", ch.name),
          chip(disabled ? "已停用" : "启用中", disabled ? "muted" : "ok"),
        );
        const meta = n("div", null, { class: "v-ch-card-meta" });
        meta.append(
          n("span", "联系人：" + (ch.contact_name || "未填写")),
          n("span", "登录号：" + maskedPhone(ch), { class: "v-num" }),
        );
        head.append(titleWrap, meta);
        cardNode.append(head);

        if (ch.note) {
          cardNode.append(n("p", "内部备注：" + ch.note, { class: "v-ch-note preserve-text" }));
        }

        const stats = n("div", null, { class: "v-ch-stats" });
        const mkStat = (label, val, tone = "") => {
          const box = n("div", null, { class: "v-ch-stat" + (tone ? " is-" + tone : "") });
          box.append(n("strong", String(val || 0)), n("span", label));
          return box;
        };
        stats.append(
          mkStat("推荐线索", ch.lead_count || 0),
          mkStat("已试听", ch.trial_count || 0),
          mkStat("已签约", ch.enrolled_count || 0, ch.enrolled_count ? "ok" : ""),
          mkStat("机构留言", ch.message_count || 0),
        );
        cardNode.append(stats);

        const acts = n("div", null, { class: "v-ch-actions" });
        acts.append(
          button("看关联线索", () => {
            globalThis.__yxtLeadChannelFilter = ch.id;
            globalThis.__yxtDropViewCache?.("enrol-leads");
            if (location.hash === "#enrol-leads") vHead?.navigate?.("enrol-leads");
            else location.hash = "enrol-leads";
          }),
          button("给渠道留言", () => {
            openChannelMessagesDrawer({
              channelId: ch.id,
              channelName: ch.name,
              onSent: () => void channelsPage(c),
            });
          }),
        );

        if (sup) {
          acts.append(
            button("编辑", () => openChannelForm(c, ch)),
            button("重置密码", async () => {
              const ok = await UI.confirm({
                title: `重置渠道「${ch.name}」的登录密码？`,
                consequence: "重置后原密码立即失效并踢出当前登录会话，需将新初始密码发给渠道方。",
                danger: true,
              });
              if (!ok) return;
              const res = await api("channels/" + encodeURIComponent(ch.id) + "/reset-password", "POST", {
                version: ch.version,
              });
              notice("已生成新初始密码", "success");
              await channelsPage(c);
              if (res?.temporary_password) {
                showChannelCredentials({
                  channel: ch,
                  phone: maskedPhone(ch),
                  temporary_password: res.temporary_password,
                  isReset: true,
                });
              }
            }),
          );
          if (!disabled) {
            acts.append(
              button(
                "停用",
                async () => {
                  const ok = await UI.confirm({
                    title: `停用渠道「${ch.name}」？`,
                    consequence: "停用后该渠道账号将立即失效且无法登录，历史推荐线索与留言记录会完整保留。",
                    danger: true,
                  });
                  if (!ok) return;
                  await api("channels/" + encodeURIComponent(ch.id), "PATCH", {
                    version: ch.version,
                    status: "disabled",
                  });
                  notice("已停用渠道账号", "success");
                  await channelsPage(c);
                },
                "danger",
              ),
            );
          } else {
            acts.append(
              button("重新启用", async () => {
                await api("channels/" + encodeURIComponent(ch.id), "PATCH", {
                  version: ch.version,
                  status: "active",
                });
                notice("渠道已重新启用", "success");
                await channelsPage(c);
              }),
            );
          }
        }
        cardNode.append(acts);
        listHost.append(cardNode);
      }
    };

    searchInput.addEventListener("input", () => {
      chState.q = searchInput.value;
      renderList();
    });
    renderPills();
    renderList();
  }

  // ---------- 独立外部渠道只读看板（role === "channel"） ----------
  function openPortalLeadDetail(lead) {
    const isEnrolled = !!(lead.enrolled || lead.stage === "enrolled");
    const statusText = isEnrolled ? (lead.status_label || "已签约") : (lead.status_label || lead.stage_label || "跟进中");
    const view = UI.drawer({
      title: lead.name || "推荐线索",
      subtitle: statusText,
    });
    view.element.classList.add("v-chp-detail-drawer");
    const bodyHost = n("div", null, { class: "v-chp-detail-body" });
    bodyHost.append(n("p", "正在载入跟进详情…", { class: "v-muted" }));
    view.body.append(bodyHost);

    const footerNote = n("p", "本账号为纯只读合作看板，如需补充学员信息请联系机构顾问。", {
      class: "v-chp-readonly-note",
    });
    view.footer.append(footerNote);

    (async () => {
      try {
        const res = await api("channel-portal/leads/" + encodeURIComponent(lead.id));
        const detail = res?.lead || lead;
        const msgs = Array.isArray(res?.messages) ? res.messages : [];
        const enrolled = !!(detail.enrolled || detail.stage === "enrolled");
        const label = enrolled
          ? detail.status_label || "已签约"
          : detail.status_label || detail.stage_label || statusText;

        bodyHost.replaceChildren();
        const dl = n("dl", null, { class: "v-fu-dl v-ld-dl" });
        const pair = (k, val) => {
          const dd = n("dd");
          dd.append(val || n("span", "未填写", { class: "v-muted" }));
          dl.append(n("dt", k), dd);
        };
        pair("当前状态", chip(label, enrolled ? "ok" : detail.stage === "trial" ? "info" : "muted"));
        pair("联系方式", n("span", maskedPhone(detail), { class: "v-num" }));
        pair("意向方向", detail.direction || "意向待补充");
        pair("试听时间", detail.trial_at ? fmtDateTimeBJ(detail.trial_at) : "暂未安排");
        pair("最近更新", detail.updated_at ? fmtDateTimeBJ(detail.updated_at) : "—");
        bodyHost.append(dl);

        const msgSec = n("section", null, { class: "v-ld-sec v-chp-msg-sec" });
        msgSec.append(n("h4", "机构进度留言"));
        msgSec.append(buildMessageList(msgs, "机构暂未针对该学员发送专属留言。"));
        bodyHost.append(msgSec);
      } catch (err) {
        bodyHost.replaceChildren(n("p", err.message || "暂时无法获取线索详情", { class: "v-muted" }));
      }
    })();
  }

  function channelPortalShell() {
    root.replaceChildren();
    const brandName = me?.brand?.name || brand?.display_name || "艺界星途";
    const channelName = me?.channel?.name || me?.user?.name || "外部合作渠道";
    document.title = channelName + " · " + brandName;

    const frame = n("div", null, { class: "personal-frame c3-personal v-personal v-channel-portal" });
    const header = n("header", null, { class: "personal-header v-chp-header" });
    const brandBox = n("div", null, { class: "v-chp-brand" });
    const identity = n("div", null, { class: "v-chp-identity" });
    const titleRow = n("div", null, { class: "v-chp-title-row" });
    titleRow.append(n("strong", channelName), chip("只读合作账号", "info"));
    identity.append(titleRow, n("small", brandName));
    brandBox.append(mark(), identity);

    const headActs = n("div", null, { class: "v-chp-head-acts" });
    headActs.append(
      button("修改密码", () => {
        let dirty = false;
        const view = UI.drawer({ title: "修改密码", isDirty: () => dirty });
        view.element.classList.add("v-chp-pwd-drawer");
        view.body.addEventListener("input", () => (dirty = true));
        view.body.addEventListener("change", () => (dirty = true));
        changePassword(view.body);
        view.body.querySelector("h2")?.remove();
      }),
      button("退出登录", async () => {
        await api("logout", "POST", {});
        location.assign(base + "login");
      }),
    );
    header.append(brandBox, headActs);

    const content = n("section", null, {
      class: "personal-content v-chp-content",
      "aria-busy": "true",
    });
    content.append(n("p", "正在载入合作看板…", { class: "loading" }));
    frame.append(header, content);
    root.append(frame);

    const pState = { filter: "all", q: "" };

    const loadPortal = async () => {
      content.setAttribute("aria-busy", "true");
      try {
        const data = await api("channel-portal");
        const ch = data?.channel || me?.channel || {};
        if (ch.name) {
          const strong = titleRow.querySelector("strong");
          if (strong) strong.textContent = ch.name;
          document.title = ch.name + " · " + brandName;
        }
        const summary = data?.summary || {};
        const leads = Array.isArray(data?.leads) ? data.leads : [];
        const messages = Array.isArray(data?.messages) ? data.messages : [];
        const total = summary.total ?? leads.length;
        const trialCount = summary.trial_count ?? leads.filter((x) => x.stage === "trial" || !!x.trial_at).length;
        const enrolledCount = summary.enrolled_count ?? leads.filter((x) => x.enrolled || x.stage === "enrolled").length;

        content.replaceChildren();

        // 3 KPI 卡片（严格不含任何金额字段）
        const kpiRow = n("div", null, { class: "v-kpis v-chp-kpis" });
        const mkKpi = (label, value, hint, tone = "") => {
          const box = n("div", null, { class: "v-kpi" + (tone ? " v-tone-" + tone : "") });
          box.append(
            n("span", label, { class: "v-kpi-label" }),
            n("strong", String(value), { class: "v-kpi-value" }),
            n("small", hint || ""),
          );
          return box;
        };
        kpiRow.append(
          mkKpi("我推荐的线索", total, "全部历史推荐"),
          mkKpi("已安排试听", trialCount, "含已到店试听"),
          mkKpi("已签约", enrolledCount, total ? `签约转化率 ${Math.round((enrolledCount / total) * 100)}%` : "持续跟进中", enrolledCount ? "money" : ""),
        );
        content.append(kpiRow);

        // 机构最新留言卡片
        const msgCard = panel("机构最新留言", [
          n("span", messages.length ? `共 ${messages.length} 条` : "暂无留言", { class: "v-panel-meta" }),
        ]);
        msgCard.classList.add("v-chp-msgs-card");
        msgCard.append(buildMessageList(messages, "机构暂未发送公告或留言。"));
        content.append(msgCard);

        // 推荐线索跟进进度卡片
        const leadsCard = panel("推荐线索跟进进度", [
          n("span", `共 ${leads.length} 位`, { class: "v-panel-meta" }),
        ]);
        leadsCard.classList.add("v-chp-leads-card");

        const bar = n("div", null, { class: "v-lead-filter v-chp-filter" });
        const pills = n("div", null, { class: "v-lead-pills", role: "group", "aria-label": "按阶段筛选线索" });
        const search = n("input", null, {
          type: "search",
          class: "ui-control v-lead-search",
          placeholder: "搜索学员姓名、方向或尾号",
          "aria-label": "搜索推荐线索",
          value: pState.q,
        });
        bar.append(pills, search);
        const listHost = n("div", null, { class: "v-chp-lead-list" });
        leadsCard.append(bar, listHost);
        content.append(leadsCard);

        const isEnrolledLead = (l) => !!(l.enrolled || l.stage === "enrolled");
        const isTrialLead = (l) => !isEnrolledLead(l) && l.stage === "trial";
        const isFollowingLead = (l) => !isEnrolledLead(l) && !isTrialLead(l) && l.stage !== "lost";

        const renderPills = () => {
          pills.replaceChildren();
          const filters = [
            ["all", "全部", leads.length],
            ["following", "跟进中", leads.filter(isFollowingLead).length],
            ["trial", "已试听", leads.filter(isTrialLead).length],
            ["enrolled", "已签约", leads.filter(isEnrolledLead).length],
          ];
          for (const [val, label, count] of filters) {
            const on = pState.filter === val;
            const b = n("button", null, {
              type: "button",
              class: "v-lead-pill" + (on ? " is-on" : ""),
              "aria-pressed": String(on),
            });
            b.append(n("span", label), n("em", String(count)));
            b.addEventListener("click", () => {
              pState.filter = val;
              renderPills();
              renderLeads();
            });
            pills.append(b);
          }
        };

        const renderLeads = () => {
          const q = pState.q.trim().toLowerCase();
          const shown = leads.filter((l) => {
            if (pState.filter === "enrolled" && !isEnrolledLead(l)) return false;
            if (pState.filter === "trial" && !isTrialLead(l)) return false;
            if (pState.filter === "following" && !isFollowingLead(l)) return false;
            if (!q) return true;
            return [l.name, l.direction, l.phone, l.phone_last4, l.status_label, l.stage_label].some((v) =>
              String(v || "").toLowerCase().includes(q),
            );
          });
          listHost.replaceChildren();
          if (!shown.length) {
            listHost.append(
              UI.empty({
                text: leads.length ? "没有匹配的推荐线索。" : "暂无推荐线索记录，机构录入并关联后将实时同步在此。",
              }),
            );
            return;
          }
          for (const l of shown) {
            const enrolled = isEnrolledLead(l);
            const stageText = enrolled
              ? l.status_label || "已签约"
              : l.status_label || l.stage_label || "跟进中";
            const tone = enrolled ? "ok" : l.stage === "trial" ? "info" : l.stage === "lost" ? "muted" : "warn";

            const item = n("article", null, {
              class: "v-chp-lead-card" + (enrolled ? " is-enrolled" : ""),
              role: "button",
              tabindex: "0",
            });
            const top = n("div", null, { class: "v-chp-lead-top" });
            top.append(n("strong", l.name || "未命名学员"), chip(stageText, tone));

            const meta = n("div", null, { class: "v-chp-lead-meta" });
            meta.append(
              n("span", maskedPhone(l), { class: "v-num" }),
              n("span", l.direction || "意向待补充"),
            );
            if (l.trial_at) {
              meta.append(n("span", "试听：" + fmtDateTimeBJ(l.trial_at)));
            }
            item.append(top, meta);

            const latestBody =
              typeof l.latest_message === "string"
                ? l.latest_message
                : l.latest_message?.body || "";
            if (latestBody || l.message_count > 0) {
              const preview = n("div", null, { class: "v-chp-lead-preview" });
              if (latestBody) preview.append(n("p", "最新留言：" + latestBody, { class: "v-muted" }));
              if (l.message_count > 0) preview.append(chip(l.message_count + " 条留言", "info"));
              item.append(preview);
            }

            const openDetail = () => openPortalLeadDetail(l);
            item.addEventListener("click", openDetail);
            item.addEventListener("keydown", (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openDetail();
              }
            });
            listHost.append(item);
          }
        };

        search.addEventListener("input", () => {
          pState.q = search.value;
          renderLeads();
        });
        renderPills();
        renderLeads();

        content.append(
          n("p", "本账号为纯只读合作看板，仅展示脱敏后的跟进进度。如需补充学员信息请联系机构顾问。", {
            class: "v-chp-footer-note",
          }),
        );
      } catch (err) {
        content.replaceChildren(
          UI.empty({
            text: err.message || "暂时无法加载合作看板",
            action: { label: "重试", onSelect: () => void loadPortal() },
          }),
        );
      } finally {
        content.setAttribute("aria-busy", "false");
      }
    };

    void loadPortal();
  }

  globalThis.channelsPage = channelsPage;
  globalThis.channelPortalShell = channelPortalShell;
  globalThis.ChannelV2Channels = {
    channelsPage,
    channelPortalShell,
    openChannelMessagesDrawer,
    renderLeadChannelMessages,
    loadChannelsSafe,
  };
})();

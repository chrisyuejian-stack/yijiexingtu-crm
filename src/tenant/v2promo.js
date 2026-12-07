// 推广中心改版（机构端）：首页、课程介绍（长图为主）、已开班详情、海报与品牌素材。
// 只读既有推广接口；申请、名单、撤回、上传沿用原表单与原写入路径。
// 后端字段 is_free、format、amount_due、paid、qr_caption 已到位（迁移 0013）；旧数据缺字段时按“有就显示、没有就不显示”处理。
(() => {
  "use strict";
  const n = el,
    F = UI.fmt,
    V = () => globalThis.ChannelV2,
    P = () => globalThis.ChannelV2People;
  const chip = (text, tone) => V().chip(text, tone);
  const link = (text, fn) => V().link(text, fn);
  const DAY = 86400000;
  const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const bj = (ms) => new Date(Number(ms) + 8 * 3600000).toISOString();
  const dayOf = (v) => (typeof v === "number" ? bj(v).slice(0, 10) : String(v).slice(0, 10));
  const hm = (v) => (typeof v === "number" ? bj(v).slice(11, 16) : String(v).slice(11, 16));
  const wd = (d) => WEEK[new Date(d + "T12:00:00Z").getUTCDay()];
  const mdw = (v) => dayOf(v).slice(5) + " " + wd(dayOf(v));
  const endOf = (start, minutes) => {
    const [h, m] = hm(start).split(":").map(Number),
      t = h * 60 + m + Number(minutes || 0);
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  };
  const isFree = (row) => row.is_free === 1 || row.is_free === true || (row.seat_price === 0 && !row.suggested_price);
  const kindLabel = (row) => (row.format === "lecture" ? "讲座" : row.session_count > 1 ? "线上长期课" : "线上课");
  const daysLeft = (deadline) => Math.ceil((Number(deadline) - Date.now()) / DAY);
  const deadlineText = (row) => {
    const left = daysLeft(row.apply_deadline);
    return "申请截止 " + mdw(row.apply_deadline) + (left > 0 ? "，还剩 " + left + " 天" : left === 0 ? "，今天截止" : "，已截止");
  };
  const STRIPES = ["v-pr-s1", "v-pr-s2", "v-pr-s3", "v-pr-s4"];
  const appLabel = (status) => me.labels.promo?.applications?.[status] || "";
  const courseLabel = (status) => me.labels.promo?.courses?.[status] || "";
  const urls = new Set();
  const keep = (u) => (urls.add(u), u);
  const clearUrls = () => {
    for (const u of urls) URL.revokeObjectURL(u);
    urls.clear();
  };
  async function copy(text, done = "已复制，可直接粘贴到家长群") {
    try {
      await navigator.clipboard.writeText(text);
      notice(done, "success");
    } catch {
      notice("当前浏览器不允许自动复制，请长按下方文字手动复制");
    }
  }

  // 图片走全局长期缓存：整个使用过程中同一张图只下载、解码一次（Logo、二维码会被每张海报复用）。
  const load = (id, fallback) => promoCachedImage(id, fallback);
  // 合成好的海报也缓存：底图、Logo、二维码、机构名、二维码旁文字都没变时直接复用，不再重画。
  // 最多 24 张；换了 Logo 或二维码时“钥匙”变了，自然重新合成。
  const composed = new Map();
  const composeKey = (p, ctx) =>
    [
      p.id,
      p.image_key,
      p.width,
      p.height,
      JSON.stringify(p.slots),
      ctx.assets?.logo_key || "",
      ctx.assets?.qr_key || "",
      ctx.assets?.qr_caption || "",
      ctx.brand.display_name,
      (ctx.brand.logo || "").length + ":" + (ctx.brand.logo || "").slice(-24),
      (ctx.brand.consultant_qr || "").length + ":" + (ctx.brand.consultant_qr || "").slice(-24),
    ].join("|");
  function compose(p, ctx) {
    const key = composeKey(p, ctx);
    if (composed.has(key)) return promoCacheTouch(composed, key);
    const pending = drawPoster(p, ctx).catch((e) => {
      composed.delete(key);
      throw e;
    });
    return promoCachePut(composed, 24, key, pending, (x) => x?.url && URL.revokeObjectURL(x.url));
  }
  // ---------- 海报合成：底图 + 机构 Logo + 二维码 + 机构名与二维码旁文字 ----------
  async function drawPoster(p, ctx) {
    const canvas = document.createElement("canvas");
    canvas.width = p.width;
    canvas.height = p.height;
    const g = canvas.getContext("2d");
    const [bg, logo, qr] = await Promise.all([
      load(p.image_key),
      load(ctx.assets?.logo_key, ctx.brand.logo).catch(() => null),
      load(ctx.assets?.qr_key, ctx.brand.consultant_qr).catch(() => null),
    ]);
    g.drawImage(bg, 0, 0, p.width, p.height);
    const s = p.slots;
    if (logo) promoContain(g, logo, s.logo);
    else {
      g.fillStyle = "#6E6282";
      g.fillRect(s.logo.x, s.logo.y, s.logo.width, s.logo.height);
      g.fillStyle = "#fff";
      g.font = "bold " + Math.floor(s.logo.height * 0.55) + "px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(Array.from(ctx.brand.display_name)[0] || "教", s.logo.x + s.logo.width / 2, s.logo.y + s.logo.height / 2);
    }
    if (qr) promoContain(g, qr, s.qr);
    else {
      // 缺二维码：柔和琥珀虚线占位，提醒机构上传
      g.strokeStyle = "#9A6700";
      g.lineWidth = 4;
      g.setLineDash([14, 10]);
      g.strokeRect(s.qr.x + 2, s.qr.y + 2, s.qr.width - 4, s.qr.height - 4);
      g.setLineDash([]);
      g.fillStyle = "#9A6700";
      g.font = Math.floor(s.qr.width / 7) + "px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("待传二维码", s.qr.x + s.qr.width / 2, s.qr.y + s.qr.height / 2);
    }
    const t = s.text;
    g.textAlign = t.align;
    g.textBaseline = "alphabetic";
    g.fillStyle = t.color;
    const x = t.x + (t.align === "center" ? t.width / 2 : t.align === "right" ? t.width : 0);
    g.font = "bold " + t.font_size + "px sans-serif";
    g.fillText(ctx.brand.display_name, x, t.y + t.font_size, t.width);
    g.font = Math.round(t.font_size * 0.8) + "px sans-serif";
    g.fillStyle = "#666666";
    g.fillText(ctx.assets?.qr_caption || "扫码咨询 · 艺界星途国际艺术合作课程", x, t.y + t.font_size * 2.1, t.width);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    return { blob, url: URL.createObjectURL(blob) };
  }
  // 课程详情短期复用：1 分钟内、且期间没有任何保存操作时，再次打开同一课程不重取。
  // 鼠标移到或手指按到卡片上时就提前去取（只读请求），点下去时多半已经到了。
  const details = new Map();
  function detail(id) {
    const hit = details.get(id);
    if (hit && hit.seq === apiWriteSeq && Date.now() - hit.at < 60000) return hit.p;
    const p = api("promo/" + id).catch((e) => {
      details.delete(id);
      throw e;
    });
    details.set(id, { at: Date.now(), seq: apiWriteSeq, p });
    return p;
  }
  let listMemo = null;
  function promoList() {
    if (listMemo && listMemo.seq === apiWriteSeq && Date.now() - listMemo.at < 60000) return listMemo.p;
    const p = api("promo?offset=0").catch((e) => {
      listMemo = null;
      throw e;
    });
    listMemo = { at: Date.now(), seq: apiWriteSeq, p };
    return p;
  }
  function prefetchOn(node, id) {
    const go = () => void detail(id).catch(() => {});
    node.addEventListener("pointerenter", go, { once: true });
    node.addEventListener("touchstart", go, { once: true, passive: true });
    node.addEventListener("focusin", go, { once: true });
  }
  // 打开详情时数据还没回来：超过 120 毫秒才换成占位骨架（很快就到的话不闪）。
  function waitSkeleton(c, title) {
    const timer = setTimeout(() => {
      const crumb = n("div", null, { class: "v-pr-crumb" });
      crumb.append(link("推广中心", () => home(c)), n("span", "›", { class: "v-muted" }), n("h2", title || "正在打开…"));
      const sk = n("div", null, { class: "v-pr-intro v-pr-skel", "aria-busy": "true" });
      sk.append(n("div", null, { class: "v-skel v-skel-long" }), n("div", null, { class: "v-skel v-skel-side" }));
      c.replaceChildren(crumb, sk);
    }, 120);
    return () => clearTimeout(timer);
  }
  const event = (campaignId, posterId, action) => api("promo/" + campaignId + "/posters/" + posterId + "/event", "POST", { action }).catch(() => {});
  // 下载文件名用英文和数字：有的浏览器会把中文文件名改成“download”。
  let saved = 0;
  function save(url, name) {
    const kind = /长图/.test(name) ? "course-intro" : "poster",
      day = todayBJ().replaceAll("-", "");
    const a = n("a", null, { href: url, download: kind + "-" + ++saved + "-" + day + ".png" });
    document.body.append(a);
    a.click();
    a.remove();
  }
  async function share(item, title) {
    const file = new File([item.blob], "poster-" + todayBJ().replaceAll("-", "") + ".png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title });
        return true;
      } catch (e) {
        if (e?.name === "AbortError") return false;
      }
    }
    notice("这个浏览器不能直接分享图片。请点“下载”，或在手机上长按图片保存后发送；微信里打开时只能长按保存。");
    return false;
  }

  // ---------- 校区日常自助海报工坊（6 套主题与模板 + 1080×1920 实时画布合成） ----------
  const POSTER_THEMES = {
    obsidian: {
      key: "obsidian",
      label: "黑金音乐厅",
      bg: ["#18151F", "#241E31", "#120F18"],
      accent: "#E5C17B",
      accentInk: "#1B1524",
      glow: "rgba(229, 193, 123, 0.16)",
      motif: "rgba(229, 193, 123, 0.14)",
      border: "rgba(229, 193, 123, 0.42)",
      pillBg: "rgba(229, 193, 123, 0.16)",
      pillText: "#F2D494",
      title: "#FFFDF9",
      sub: "rgba(246, 238, 224, 0.84)",
      cardBg: "rgba(255, 255, 255, 0.07)",
      cardBorder: "rgba(229, 193, 123, 0.28)",
      cardText: "#F8F4EC",
      infoBg: "rgba(229, 193, 123, 0.09)",
      footerAccent: "#7A591E",
    },
    crimson: {
      key: "crimson",
      label: "喜报红金",
      bg: ["#7C191E", "#962228", "#591014"],
      accent: "#F5D08A",
      accentInk: "#5C1115",
      glow: "rgba(245, 208, 138, 0.20)",
      motif: "rgba(245, 208, 138, 0.16)",
      border: "rgba(245, 208, 138, 0.46)",
      pillBg: "rgba(245, 208, 138, 0.20)",
      pillText: "#FFE3AA",
      title: "#FFFBF4",
      sub: "rgba(255, 238, 214, 0.88)",
      cardBg: "rgba(255, 248, 235, 0.10)",
      cardBorder: "rgba(245, 208, 138, 0.34)",
      cardText: "#FFF8EE",
      infoBg: "rgba(245, 208, 138, 0.12)",
      footerAccent: "#8C1D22",
    },
    coral: {
      key: "coral",
      label: "暖阳珊瑚",
      bg: ["#FFF5EC", "#FDE8D7", "#FFF2E6"],
      accent: "#C8522B",
      accentInk: "#FFFFFF",
      glow: "rgba(200, 82, 43, 0.11)",
      motif: "rgba(200, 82, 43, 0.10)",
      border: "rgba(200, 82, 43, 0.28)",
      pillBg: "rgba(200, 82, 43, 0.12)",
      pillText: "#B8431E",
      title: "#2D1811",
      sub: "#6E4538",
      cardBg: "rgba(255, 255, 255, 0.86)",
      cardBorder: "rgba(200, 82, 43, 0.20)",
      cardText: "#382119",
      infoBg: "rgba(255, 255, 255, 0.72)",
      footerAccent: "#C8522B",
    },
    navy: {
      key: "navy",
      label: "学院藏青",
      bg: ["#162544", "#1F3560", "#101C35"],
      accent: "#F0C674",
      accentInk: "#152340",
      glow: "rgba(240, 198, 116, 0.16)",
      motif: "rgba(240, 198, 116, 0.14)",
      border: "rgba(240, 198, 116, 0.40)",
      pillBg: "rgba(240, 198, 116, 0.16)",
      pillText: "#F7D794",
      title: "#F7FAFF",
      sub: "rgba(226, 236, 252, 0.85)",
      cardBg: "rgba(255, 255, 255, 0.08)",
      cardBorder: "rgba(240, 198, 116, 0.28)",
      cardText: "#F2F6FC",
      infoBg: "rgba(240, 198, 116, 0.10)",
      footerAccent: "#1B335E",
    },
    sage: {
      key: "sage",
      label: "雅致青绿",
      bg: ["#EFF6F2", "#E0EEE7", "#ECF5F0"],
      accent: "#1F5C43",
      accentInk: "#FFFFFF",
      glow: "rgba(31, 92, 67, 0.10)",
      motif: "rgba(31, 92, 67, 0.10)",
      border: "rgba(31, 92, 67, 0.26)",
      pillBg: "rgba(31, 92, 67, 0.12)",
      pillText: "#1A503A",
      title: "#153427",
      sub: "#446757",
      cardBg: "rgba(255, 255, 255, 0.88)",
      cardBorder: "rgba(31, 92, 67, 0.18)",
      cardText: "#1E3E30",
      infoBg: "rgba(255, 255, 255, 0.74)",
      footerAccent: "#1F5C43",
    },
    royal: {
      key: "royal",
      label: "紫金名师",
      bg: ["#271F3A", "#372A52", "#1C152B"],
      accent: "#DFBE7F",
      accentInk: "#231B36",
      glow: "rgba(223, 190, 127, 0.16)",
      motif: "rgba(223, 190, 127, 0.14)",
      border: "rgba(223, 190, 127, 0.40)",
      pillBg: "rgba(223, 190, 127, 0.18)",
      pillText: "#EDD096",
      title: "#FAF7FF",
      sub: "rgba(235, 226, 248, 0.85)",
      cardBg: "rgba(255, 255, 255, 0.08)",
      cardBorder: "rgba(223, 190, 127, 0.28)",
      cardText: "#F6F2FC",
      infoBg: "rgba(223, 190, 127, 0.10)",
      footerAccent: "#463269",
    },
  };

  const SELF_POSTER_TEMPLATES = [
    {
      id: "trial_recruit",
      title: "周末/春季体验课招募",
      category: "日常获客",
      theme: "coral",
      eyebrow: "日常获客 · 限额体验",
      headline: "零基础艺术启蒙体验课",
      sub: "名师 1v1 潜能测评 · 限额招募中",
      bullets: ["45分钟沉浸式互动课堂", "专属艺术潜能测评报告", "到店即赠精美艺术教具礼包"],
      timeText: "每周六 / 周日 09:30 - 18:00（敬请提前预约）",
      addrText: "本校区艺术教室 · 欢迎扫码预约席位",
      qrCaption: "长按识别二维码 · 预约测评与名额",
    },
    {
      id: "exam_pass",
      title: "考级通过 / 赛事获奖喜报",
      category: "口碑喜报",
      theme: "crimson",
      eyebrow: "荣耀喜报 · 实力见证",
      headline: "热烈祝贺我校学员荣创佳绩",
      sub: "专业考级通过率再创新高 · 星光不负热爱",
      bullets: ["英皇/音协/美院考级优秀通过", "名师一对一考前精修指导", "下一期考级冲刺班火热预约"],
      timeText: "本年度考级与展演季 · 荣誉榜单持续更新",
      addrText: "本校区教研中心 · 欢迎预约考级规划测评",
      qrCaption: "长按识别二维码 · 预约考级规划评估",
    },
    {
      id: "recital_invite",
      title: "阶段汇报演出 / 画展邀请函",
      category: "校区活动",
      theme: "obsidian",
      eyebrow: "诚挚邀约 · 舞台高光",
      headline: "星途之夜 · 年度师生音乐会",
      sub: "诚邀各位家长莅临见证孩子的舞台高光时刻",
      bullets: ["剧场级灯光音响舞台呈现", "全程专业摄影摄像记录", "凭邀请函扫码预留嘉宾席位"],
      timeText: "本周日 19:00 签到入场 · 19:30 正式启幕",
      addrText: "校区音乐厅 / 艺术展厅 · 凭预约信息入场",
      qrCaption: "长按识别二维码 · 预留观演嘉宾席位",
    },
    {
      id: "camp_open",
      title: "寒暑假集训营开班招募",
      category: "集训转化",
      theme: "navy",
      eyebrow: "假期集训 · 小班突破",
      headline: "暑期艺术强化集训营火热开营",
      sub: "集中突破基本功与作品表现力 · 小班满额即止",
      bullets: ["每日基本功+曲目/作品精讲", "阶段小测与结营成果展演", "早鸟报名享课时立减福利"],
      timeText: "暑期第一期：7月10日 — 7月24日（小班授课）",
      addrText: "本校区专业琴房 / 画室 · 满额即止",
      qrCaption: "长按识别二维码 · 锁定早鸟立减福利",
    },
    {
      id: "holiday_notice",
      title: "节假日停复课温馨通知",
      category: "教务通知",
      theme: "sage",
      eyebrow: "教务通知 · 课表安排",
      headline: "节假日调休与停复课温馨提示",
      sub: "请各位家长留意课表安排 · 祝假期愉快",
      bullets: ["停课日期：10月1日 — 10月5日", "复课日期：10月6日（按原课表行课）", "如需补课或请假请联系教务老师"],
      timeText: "假期教务值班：每日 09:30 - 17:30 在线答疑",
      addrText: "温馨提示：假期出行请注意安全，祝阖家愉快",
      qrCaption: "长按识别二维码 · 联系教务老师请假调课",
    },
    {
      id: "star_teacher",
      title: "明星教师风采展示卡",
      category: "师资背书",
      theme: "royal",
      eyebrow: "名师风采 · 匠心教学",
      headline: "首席导师面对面 · 师资风采",
      sub: "名校科班出身 · 一线教学经验沉淀",
      bullets: ["国内外专业艺术院校硕士背景", "多位学员斩获省市级展演金奖", "因材施教定制个性化成长路径"],
      timeText: "本周开放 5 个名师 1v1 专业诊断体验名额",
      addrText: "本校区名师工作室 · 敬请提前扫码预约",
      qrCaption: "长按识别二维码 · 预约名师 1v1 试听课",
    },
  ];

  const assetsPage = (c) => brandPage(c);

  function rrect(g, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    g.beginPath();
    if (typeof g.roundRect === "function") g.roundRect(x, y, w, h, rad);
    else {
      g.moveTo(x + rad, y);
      g.arcTo(x + w, y, x + w, y + h, rad);
      g.arcTo(x + w, y + h, x, y + h, rad);
      g.arcTo(x, y + h, x, y, rad);
      g.arcTo(x, y, x + w, y, rad);
      g.closePath();
    }
  }

  function drawCoverPhoto(g, img, x, y, w, h, r) {
    if (!img) return;
    g.save();
    rrect(g, x, y, w, h, r);
    g.clip();
    const iw = img.naturalWidth || img.width || 1,
      ih = img.naturalHeight || img.height || 1,
      sc = Math.max(w / iw, h / ih),
      dw = iw * sc,
      dh = ih * sc;
    g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    g.restore();
  }

  function drawAdjustablePhoto(g, img, x, y, w, h, r, opts = {}) {
    if (!img) return;
    const iw = img.naturalWidth || img.width || 1,
      ih = img.naturalHeight || img.height || 1,
      fit = opts.fit === "contain" ? "contain" : "cover",
      px = Math.max(0, Math.min(100, Number.isFinite(opts.panX) ? opts.panX : 50)) / 100,
      py = Math.max(0, Math.min(100, Number.isFinite(opts.panY) ? opts.panY : 50)) / 100,
      zm = Math.max(1, Math.min(2.2, Number(opts.zoom) || 1));

    g.save();
    rrect(g, x, y, w, h, r);
    g.clip();

    if (fit === "contain") {
      g.fillStyle = opts.cardBg || "rgba(255, 255, 255, 0.12)";
      g.fillRect(x, y, w, h);
      const amb = g.createRadialGradient(x + w * 0.5, y + h * 0.45, 24, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72);
      amb.addColorStop(0, opts.bgGlow || "rgba(255, 255, 255, 0.14)");
      amb.addColorStop(1, "rgba(0, 0, 0, 0.12)");
      g.fillStyle = amb;
      g.fillRect(x, y, w, h);

      if (Math.abs(iw / ih - w / h) > 0.03) {
        g.save();
        g.globalAlpha = 0.22;
        if ("filter" in g) g.filter = "blur(20px)";
        const bgSc = Math.max(w / iw, h / ih) * 1.14,
          bw = iw * bgSc,
          bh = ih * bgSc;
        g.drawImage(img, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh);
        if ("filter" in g) g.filter = "none";
        g.restore();

        g.fillStyle = "rgba(18, 14, 28, 0.18)";
        g.fillRect(x, y, w, h);
      }

      const sc = Math.min(w / iw, h / ih) * zm,
        dw = iw * sc,
        dh = ih * sc,
        dx = dw <= w ? x + (w - dw) / 2 : x - (dw - w) * px,
        dy = dh <= h ? y + (h - dh) / 2 : y - (dh - h) * py;

      g.save();
      g.shadowColor = "rgba(12, 9, 20, 0.26)";
      g.shadowBlur = 24;
      g.shadowOffsetY = 6;
      g.drawImage(img, dx, dy, dw, dh);
      g.restore();

      const vx = Math.max(x, dx),
        vy = Math.max(y, dy),
        vw = Math.min(x + w, dx + dw) - vx,
        vh = Math.min(y + h, dy + dh) - vy;
      if (vw > 0 && vh > 0 && (dw < w - 2 || dh < h - 2)) {
        g.strokeStyle = "rgba(255, 255, 255, 0.42)";
        g.lineWidth = 2;
        g.strokeRect(vx + 1, vy + 1, Math.max(0, vw - 2), Math.max(0, vh - 2));
      }
    } else {
      const baseScale = Math.max(w / iw, h / ih) * zm,
        dw = iw * baseScale,
        dh = ih * baseScale,
        rawSw = Math.min(iw, iw * (w / dw)),
        rawSh = Math.min(ih, ih * (h / dh)),
        sx = Math.max(0, Math.min(iw - rawSw, (iw - rawSw) * px)),
        sy = Math.max(0, Math.min(ih - rawSh, (ih - rawSh) * py)),
        sw = Math.max(0.01, Math.min(rawSw, iw - sx)),
        sh = Math.max(0.01, Math.min(rawSh, ih - sy));
      g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    }

    if (!opts.exportMode) {
      const barH = 38,
        activeResize = opts.dragMode === "resize" || opts.hoverZone === "resize";
      const barGrad = g.createLinearGradient(0, y + h - barH, 0, y + h);
      barGrad.addColorStop(0, "rgba(14, 11, 22, 0)");
      barGrad.addColorStop(1, activeResize ? "rgba(14, 11, 22, 0.58)" : "rgba(14, 11, 22, 0.36)");
      g.fillStyle = barGrad;
      g.fillRect(x, y + h - barH, w, barH);

      const pillW = activeResize ? 88 : 68,
        pillH = 6;
      g.fillStyle = activeResize ? "rgba(255, 255, 255, 0.96)" : "rgba(255, 255, 255, 0.80)";
      rrect(g, x + (w - pillW) / 2, y + h - 14, pillW, pillH, 3);
      g.fill();

      if (opts.showHint) {
        const tipText =
          opts.dragMode === "resize"
            ? "↕ 照片框高度 " + Math.round(h) + " px"
            : opts.dragMode === "pan"
              ? "✥ 拖动画面调整焦点"
              : "↕ 拖动调高度 · 拖图调位置";
        g.font = "bold 22px sans-serif";
        const tw = Math.min(w - 48, g.measureText(tipText).width + 36);
        g.fillStyle = "rgba(16, 13, 26, 0.72)";
        rrect(g, x + (w - tw) / 2, y + h - 54, tw, 34, 17);
        g.fill();
        g.strokeStyle = "rgba(255, 255, 255, 0.24)";
        g.lineWidth = 1.2;
        rrect(g, x + (w - tw) / 2, y + h - 54, tw, 34, 17);
        g.stroke();
        g.fillStyle = "#FFFFFF";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(tipText, x + w / 2, y + h - 37, tw - 20);
      }
    }

    g.restore();
  }

  function readLocalImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type?.startsWith("image/")) return reject(Error("请选择图片文件"));
      if (file.size > 8 * 1024 * 1024) return reject(Error("图片大小请勿超过 8MB"));
      const reader = new FileReader();
      reader.onerror = () => reject(Error("读取图片失败"));
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(Error("图片格式无法解析"));
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function drawSelfServicePoster(canvas, st, opts = {}) {
    const W = 1080,
      H = 1920,
      g = canvas.getContext("2d"),
      th = POSTER_THEMES[st.theme] || POSTER_THEMES.coral;
    g.clearRect(0, 0, W, H);

    // 1. 多段渐变背景 + 柔和光晕 + 几何弧线与五线谱装饰纹
    const bgGrad = g.createLinearGradient(0, 0, W * 0.45, H);
    bgGrad.addColorStop(0, th.bg[0]);
    bgGrad.addColorStop(0.52, th.bg[1]);
    bgGrad.addColorStop(1, th.bg[2]);
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    const glow1 = g.createRadialGradient(920, 210, 20, 920, 210, 520);
    glow1.addColorStop(0, th.glow);
    glow1.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow1;
    g.fillRect(0, 0, W, 820);

    const glow2 = g.createRadialGradient(140, 1460, 20, 140, 1460, 480);
    glow2.addColorStop(0, th.glow);
    glow2.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = glow2;
    g.fillRect(0, 960, W, 960);

    g.save();
    g.strokeStyle = th.motif;
    g.lineWidth = 2;
    for (const rad of [210, 290, 370]) {
      g.beginPath();
      g.arc(980, 150, rad, Math.PI * 0.45, Math.PI * 1.08);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const y0 = 260 + i * 16;
      g.beginPath();
      g.moveTo(640, y0);
      g.bezierCurveTo(780, y0 - 34, 910, y0 + 34, 1042, y0 - 12);
      g.stroke();
    }
    g.restore();

    // 双层精致画框与四角菱形装饰
    g.save();
    g.strokeStyle = th.border;
    g.lineWidth = 3;
    rrect(g, 38, 38, W - 76, H - 76, 32);
    g.stroke();
    g.lineWidth = 1.5;
    rrect(g, 54, 54, W - 108, H - 108, 24);
    g.stroke();
    g.restore();

    // 2. 顶部机构品牌栏
    const orgName = (st.orgName || "").trim() || "艺界星途艺术中心";
    if (st.logoImg) {
      g.save();
      g.fillStyle = "rgba(255, 255, 255, 0.92)";
      rrect(g, 92, 94, 74, 74, 20);
      g.fill();
      promoContain(g, st.logoImg, { x: 100, y: 102, width: 58, height: 58 });
      g.restore();
    } else {
      g.save();
      g.fillStyle = th.accent;
      g.beginPath();
      g.arc(129, 131, 36, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = th.accentInk;
      g.font = "bold 36px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(Array.from(orgName)[0] || "艺", 129, 133);
      g.restore();
    }
    g.fillStyle = th.title;
    g.font = "bold 36px sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(orgName, 184, 131, 780);

    // 3. 顶部胶片标签 + 主标题 + 副标题
    let yCur = 204;
    const tagStr = "✦  " + ((st.eyebrow || "").trim() || "校区精选活动");
    g.font = "bold 26px sans-serif";
    const pillW = Math.min(896, Math.max(230, g.measureText(tagStr).width + 60));
    g.fillStyle = th.pillBg;
    rrect(g, 92, yCur, pillW, 54, 27);
    g.fill();
    g.strokeStyle = th.border;
    g.lineWidth = 1.5;
    rrect(g, 92, yCur, pillW, 54, 27);
    g.stroke();
    g.fillStyle = th.pillText;
    g.textBaseline = "middle";
    g.fillText(tagStr, 122, yCur + 28, pillW - 56);
    yCur += 90;

    const rawTitle = (st.headline || "").trim() || "零基础艺术启蒙体验课";
    let titleSize = 72;
    g.font = "bold " + titleSize + "px sans-serif";
    let titleLines = wrapCanvasText(g, rawTitle, 896);
    if (titleLines.length > 2) {
      titleSize = 60;
      g.font = "bold " + titleSize + "px sans-serif";
      titleLines = wrapCanvasText(g, rawTitle, 896).slice(0, 3);
    }
    g.fillStyle = th.title;
    g.textBaseline = "top";
    const titleStep = Math.round(titleSize * 1.26);
    for (const line of titleLines) {
      g.fillText(line, 92, yCur, 896);
      yCur += titleStep;
    }
    yCur += 14;

    // 装饰金线
    g.fillStyle = th.accent;
    rrect(g, 92, yCur, 96, 6, 3);
    g.fill();
    g.beginPath();
    g.arc(206, yCur + 3, 4, 0, Math.PI * 2);
    g.fill();
    yCur += 28;

    const rawSub = (st.sub || "").trim();
    if (rawSub) {
      g.font = "34px sans-serif";
      g.fillStyle = th.sub;
      const subLines = wrapCanvasText(g, rawSub, 896).slice(0, 2);
      for (const line of subLines) {
        g.fillText(line, 92, yCur, 896);
        yCur += 48;
      }
      yCur += 16;
    } else {
      yCur += 10;
    }

    // 4. 可选中部配图 + 核心亮点圆角卡 + 时间地址信息带
    const footerTop = 1512;
    const timeVal = (st.timeText || "").trim(),
      addrVal = (st.addrText || "").trim();
    const infoRows = [
      timeVal ? ["时间", timeVal] : null,
      addrVal ? ["地点", addrVal] : null,
    ].filter(Boolean);
    const infoH = infoRows.length ? 38 + infoRows.length * 54 : 0;
    const bottomLimit = footerTop - (infoH ? infoH + 22 : 0) - 24;

    const bullets = String(st.bulletsText || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5);

    let usedHeroH = 0;
    if (st.heroImg) {
      const iw = st.heroImg.naturalWidth || st.heroImg.width || 1,
        ih = st.heroImg.naturalHeight || st.heroImg.height || 1,
        minBulletsReserve = bullets.length ? Math.min(260, 86 + bullets.length * 46) : 0,
        maxHeroH = Math.round(
          Math.max(220, Math.min(760, bottomLimit - yCur - (bullets.length ? minBulletsReserve + 22 : 0))),
        ),
        autoHeroH = ih >= iw * 0.85 ? 460 : 320,
        heroH = Math.round(
          Math.max(200, Math.min(maxHeroH, Number(st.heroHeight) > 0 ? Number(st.heroHeight) : autoHeroH)),
        );
      usedHeroH = heroH;
      st._heroRect = { x: 92, y: yCur, w: 896, h: heroH, maxH: maxHeroH, iw, ih };
      drawAdjustablePhoto(g, st.heroImg, 92, yCur, 896, heroH, 24, {
        fit: st.heroFit || "cover",
        panX: st.heroPanX ?? 50,
        panY: st.heroPanY ?? (ih >= iw * 0.85 ? 32 : 50),
        zoom: st.heroZoom || 1,
        bgAccent: th.accent,
        bgGlow: th.glow,
        cardBg: th.cardBg,
        exportMode: !!opts?.exportMode,
        hoverZone: st._heroHover || "",
        dragMode: st._heroDrag || "",
        showHint: !!(st._heroHover || st._heroDrag || (st._heroHintUntil && st._heroHintUntil > Date.now())),
      });
      g.strokeStyle = th.cardBorder;
      g.lineWidth = 2;
      rrect(g, 92, yCur, 896, heroH, 24);
      g.stroke();
      yCur += heroH + 22;
    } else {
      st._heroRect = null;
    }

    if (bullets.length) {
      const availCardH = Math.max(150, bottomLimit - yCur),
        compact = usedHeroH > 380 || availCardH < 290,
        bFont = usedHeroH > 460 || availCardH < 260 ? 27 : st.heroImg || bullets.length >= 4 ? 30 : 34,
        bLineH = Math.round(bFont * (compact ? 1.3 : 1.38)),
        rowGap = compact ? 14 : 20,
        padBot = compact ? 16 : 22;
      g.font = "500 " + bFont + "px sans-serif";
      const wrappedBullets = bullets.map((b) => wrapCanvasText(g, b, 748).slice(0, 2));
      const innerRowsH = wrappedBullets.reduce((sum, lines) => sum + lines.length * bLineH + rowGap, 0);
      const cardH = Math.min(availCardH, Math.max(compact ? 168 : 200, (compact ? 68 : 98) + innerRowsH));
      g.fillStyle = th.cardBg;
      rrect(g, 92, yCur, 896, cardH, 28);
      g.fill();
      g.strokeStyle = th.cardBorder;
      g.lineWidth = 2;
      rrect(g, 92, yCur, 896, cardH, 28);
      g.stroke();

      g.fillStyle = th.accent;
      g.font = compact ? "bold 23px sans-serif" : "bold 24px sans-serif";
      g.textBaseline = "top";
      g.fillText(
        st.tplId === "holiday_notice" ? "✦  通知要点与温馨提醒" : "✦  核心亮点与专属权益",
        132,
        yCur + (compact ? 22 : 32),
        816,
      );

      let by = yCur + (compact ? 64 : 82);
      for (const lines of wrappedBullets) {
        if (by + bLineH > yCur + cardH - padBot) break;
        g.save();
        g.fillStyle = th.accent;
        g.beginPath();
        g.arc(150, by + Math.round(bLineH * 0.48), compact ? 14 : 16, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = th.accentInk;
        g.font = compact ? "bold 18px sans-serif" : "bold 20px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("✓", 150, by + Math.round(bLineH * 0.5));
        g.restore();

        g.fillStyle = th.cardText;
        g.font = "500 " + bFont + "px sans-serif";
        g.textAlign = "left";
        g.textBaseline = "top";
        for (const l of lines) {
          g.fillText(l, 184, by, 760);
          by += bLineH;
        }
        by += rowGap;
      }
      yCur += cardH + 22;
    }

    if (infoRows.length) {
      const infoY = Math.min(Math.max(yCur, footerTop - infoH - 24), footerTop - infoH - 18);
      g.fillStyle = th.infoBg;
      rrect(g, 92, infoY, 896, infoH, 22);
      g.fill();
      g.strokeStyle = th.cardBorder;
      g.lineWidth = 1.5;
      rrect(g, 92, infoY, 896, infoH, 22);
      g.stroke();
      let iy = infoY + 24;
      for (const [k, v] of infoRows) {
        g.fillStyle = th.accent;
        g.font = "bold 26px sans-serif";
        g.textAlign = "left";
        g.textBaseline = "top";
        g.fillText(k, 132, iy);
        g.fillStyle = th.cardText;
        g.font = "28px sans-serif";
        g.fillText(v, 208, iy - 1, 744);
        iy += 52;
      }
    }

    // 5. 底部高对比纯白扫码卡（无论深色/浅色主题均保证微信长按秒识别）
    g.save();
    g.shadowColor = "rgba(16, 12, 24, 0.22)";
    g.shadowBlur = 32;
    g.shadowOffsetY = 10;
    g.fillStyle = "#FFFFFF";
    rrect(g, 92, footerTop, 896, 304, 28);
    g.fill();
    g.restore();

    g.strokeStyle = th.border;
    g.lineWidth = 1.5;
    rrect(g, 92, footerTop, 896, 304, 28);
    g.stroke();

    g.fillStyle = "#1D1826";
    g.font = "bold 36px sans-serif";
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText(orgName, 136, footerTop + 48, 536);

    const qrCap = (st.qrCaption || "").trim() || "长按识别二维码 · 预约测评与名额";
    g.fillStyle = th.footerAccent;
    g.font = "bold 30px sans-serif";
    const capLines = wrapCanvasText(g, qrCap, 536).slice(0, 2);
    let cy = footerTop + 112;
    for (const l of capLines) {
      g.fillText(l, 136, cy, 536);
      cy += 42;
    }

    g.fillStyle = "#7A7288";
    g.font = "24px sans-serif";
    g.fillText("微信长按识别右侧二维码 · 即刻联系老师", 136, footerTop + 226, 536);

    const qx = 708,
      qy = footerTop + 32,
      qw = 240,
      qh = 240;
    if (st.qrImg) {
      g.fillStyle = "#FFFFFF";
      rrect(g, qx, qy, qw, qh, 20);
      g.fill();
      g.strokeStyle = "rgba(30, 26, 38, 0.10)";
      g.lineWidth = 1.5;
      rrect(g, qx, qy, qw, qh, 20);
      g.stroke();
      promoContain(g, st.qrImg, { x: qx + 12, y: qy + 12, width: qw - 24, height: qh - 24 });
    } else {
      g.fillStyle = "#FAF8F4";
      rrect(g, qx, qy, qw, qh, 20);
      g.fill();
      g.save();
      g.strokeStyle = "#B8AD99";
      g.lineWidth = 2.5;
      g.setLineDash([10, 8]);
      rrect(g, qx + 6, qy + 6, qw - 12, qh - 12, 16);
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = "rgba(138, 129, 117, 0.34)";
      g.lineWidth = 3;
      for (const [fx, fy] of [
        [qx + 26, qy + 26],
        [qx + qw - 56, qy + 26],
        [qx + 26, qy + qh - 56],
      ]) {
        rrect(g, fx, fy, 30, 30, 6);
        g.stroke();
      }
      g.fillStyle = "#7D7365";
      g.font = "bold 24px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("上传微信码", qx + qw / 2, qy + qh / 2 - 16);
      g.font = "22px sans-serif";
      g.fillText("即刻显示", qx + qw / 2, qy + qh / 2 + 18);
      g.restore();
    }

    if (!opts?.exportMode && typeof st._syncPhotoCtrl === "function") st._syncPhotoCtrl();
  }

  function openSelfPosterStudio(tpl, data) {
    const defaultOrg = data?.brand?.display_name || me?.tenant?.name || brand?.display_name || "艺界星途艺术中心";
    const st = {
      tplId: tpl.id,
      theme: tpl.theme,
      orgName: defaultOrg,
      eyebrow: tpl.eyebrow,
      headline: tpl.headline,
      sub: tpl.sub,
      bulletsText: tpl.bullets.join("\n"),
      timeText: tpl.timeText,
      addrText: tpl.addrText,
      qrCaption: data?.assets?.qr_caption || tpl.qrCaption,
      logoImg: null,
      qrImg: null,
      qrSource: "none",
      qrFile: null,
      heroImg: null,
      heroHeight: null,
      heroPanX: 50,
      heroPanY: 50,
      heroZoom: 1,
      heroFit: "cover",
      _heroRect: null,
      _heroHover: "",
      _heroDrag: "",
      _heroHintUntil: 0,
      _syncPhotoCtrl: null,
    };

    const resetHeroFraming = (img = st.heroImg) => {
      const iw = img?.naturalWidth || img?.width || 1,
        ih = img?.naturalHeight || img?.height || 1,
        isPortrait = ih >= iw * 0.85;
      st.heroHeight = null;
      st.heroPanX = 50;
      st.heroPanY = isPortrait ? 32 : 50;
      st.heroZoom = 1;
      st.heroFit = "cover";
    };

    const dlg = UI.overlay({ title: "校区自助海报工坊 · " + tpl.title, kind: "modal" });
    dlg.element.classList.add("v-poster-studio-dialog");

    const wrap = n("div", null, { class: "v-studio-split" });
    const left = n("div", null, { class: "v-studio-preview-col" });
    const frame = n("div", null, { class: "v-studio-canvas-frame" });
    const canvas = n("canvas", null, {
      width: "1080",
      height: "1920",
      class: "v-self-poster-canvas",
      "aria-label": tpl.title + " 海报实时预览",
    });
    const previewTip = n("p", "1080 × 1920 高清竖版 · 修改右侧任意文字或二维码实时合成", {
      class: "v-muted v-studio-preview-tip",
    });
    frame.append(canvas);
    left.append(frame, previewTip);

    const right = n("div", null, { class: "v-studio-form-col" });
    let raf = 0;
    const scheduleDraw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => drawSelfServicePoster(canvas, st));
    };

    // 画布直接交互：拖拽配图下边缘调节照片框高度，拖拽照片内部平移人物焦点
    const canvasPoint = (ev) => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return { x: 0, y: 0 };
      return {
        x: ((ev.clientX - box.left) / box.width) * 1080,
        y: ((ev.clientY - box.top) / box.height) * 1920,
      };
    };

    let dragState = null;
    canvas.addEventListener("pointerdown", (ev) => {
      if ((ev.button && ev.button !== 0) || !st.heroImg || !st._heroRect) return;
      const pt = canvasPoint(ev),
        rect = st._heroRect,
        inX = pt.x >= rect.x && pt.x <= rect.x + rect.w,
        nearBottom = inX && Math.abs(pt.y - (rect.y + rect.h)) <= 36,
        inBody = inX && pt.y >= rect.y && pt.y < rect.y + rect.h - 36;
      if (!nearBottom && !inBody) return;

      if (nearBottom) {
        dragState = {
          mode: "resize",
          pointerId: ev.pointerId,
          startY: pt.y,
          startH: rect.h,
          maxH: rect.maxH,
        };
        st._heroDrag = "resize";
        canvas.classList.add("is-resizing-photo");
        canvas.classList.remove("is-panning-photo", "is-hover-pan");
      } else {
        const zm = Math.max(1, Number(st.heroZoom) || 1),
          sc =
            (st.heroFit === "contain"
              ? Math.min(rect.w / rect.iw, rect.h / rect.ih)
              : Math.max(rect.w / rect.iw, rect.h / rect.ih)) * zm;
        dragState = {
          mode: "pan",
          pointerId: ev.pointerId,
          startX: pt.x,
          startY: pt.y,
          startPanX: st.heroPanX ?? 50,
          startPanY: st.heroPanY ?? (rect.ih >= rect.iw * 0.85 ? 32 : 50),
          spanX: Math.max(120, rect.iw * sc - rect.w),
          spanY: Math.max(120, rect.ih * sc - rect.h),
        };
        st._heroDrag = "pan";
        canvas.classList.add("is-panning-photo");
        canvas.classList.remove("is-resizing-photo", "is-hover-resize");
      }
      canvas.setPointerCapture?.(ev.pointerId);
      ev.preventDefault();
      scheduleDraw();
    });

    canvas.addEventListener("pointermove", (ev) => {
      const pt = canvasPoint(ev);
      if (dragState && dragState.pointerId === ev.pointerId) {
        if (dragState.mode === "resize") {
          const limH = st._heroRect?.maxH || dragState.maxH;
          st.heroHeight = Math.round(Math.max(200, Math.min(limH, dragState.startH + (pt.y - dragState.startY))));
        } else {
          st.heroPanX = Math.round(
            Math.max(0, Math.min(100, dragState.startPanX - ((pt.x - dragState.startX) / dragState.spanX) * 100)),
          );
          st.heroPanY = Math.round(
            Math.max(0, Math.min(100, dragState.startPanY - ((pt.y - dragState.startY) / dragState.spanY) * 100)),
          );
        }
        st._syncPhotoCtrl?.();
        scheduleDraw();
        return;
      }
      if (!st.heroImg || !st._heroRect) {
        if (st._heroHover) {
          st._heroHover = "";
          canvas.classList.remove("is-hover-resize", "is-hover-pan");
        }
        return;
      }
      const rect = st._heroRect,
        inX = pt.x >= rect.x && pt.x <= rect.x + rect.w,
        nearBottom = inX && Math.abs(pt.y - (rect.y + rect.h)) <= 36,
        inBody = inX && pt.y >= rect.y && pt.y < rect.y + rect.h - 36,
        nextHover = nearBottom ? "resize" : inBody ? "pan" : "";
      canvas.classList.toggle("is-hover-resize", nextHover === "resize");
      canvas.classList.toggle("is-hover-pan", nextHover === "pan");
      if (st._heroHover !== nextHover) {
        st._heroHover = nextHover;
        scheduleDraw();
      }
    });

    const endPointerDrag = (ev) => {
      if (!dragState || dragState.pointerId !== ev.pointerId) return;
      try {
        canvas.releasePointerCapture?.(ev.pointerId);
      } catch {}
      dragState = null;
      st._heroDrag = "";
      canvas.classList.remove("is-resizing-photo", "is-panning-photo");
      scheduleDraw();
    };
    canvas.addEventListener("pointerup", endPointerDrag);
    canvas.addEventListener("pointercancel", endPointerDrag);
    canvas.addEventListener("pointerleave", () => {
      if (!dragState && st._heroHover) {
        st._heroHover = "";
        canvas.classList.remove("is-hover-resize", "is-hover-pan");
        scheduleDraw();
      }
    });

    // 1. 配色主题切换
    const themeSec = n("div", null, { class: "v-studio-group" });
    themeSec.append(n("span", "配色主题切换", { class: "v-studio-label" }));
    const themeBar = n("div", null, { class: "v-studio-themes", role: "group", "aria-label": "海报配色主题" });
    const themeBtns = new Map();
    for (const th of Object.values(POSTER_THEMES)) {
      const b = n("button", null, {
        type: "button",
        class: "v-studio-theme-pill" + (st.theme === th.key ? " is-on" : ""),
        "aria-pressed": String(st.theme === th.key),
      });
      b.append(n("i", null, { class: "v-theme-dot is-" + th.key, "aria-hidden": "true" }), n("span", th.label));
      b.addEventListener("click", () => {
        st.theme = th.key;
        for (const [k, btn] of themeBtns) {
          btn.classList.toggle("is-on", k === th.key);
          btn.setAttribute("aria-pressed", String(k === th.key));
        }
        scheduleDraw();
      });
      themeBtns.set(th.key, b);
      themeBar.append(b);
    }
    themeSec.append(themeBar);
    right.append(themeSec);

    // 2. 文案自由编辑
    const fOrg = UI.field({ label: "机构名称", value: st.orgName });
    const fEyebrow = UI.field({ label: "顶部标签", value: st.eyebrow });
    const fQrCap = UI.field({ label: "底部扫码引导语", value: st.qrCaption });
    const fHead = UI.field({ label: "主标题", value: st.headline });
    const fSub = UI.field({ label: "副标题", value: st.sub });
    const fBullets = UI.field({
      label: "核心亮点 / 通知要点（每行一条，最多 5 条）",
      type: "textarea",
      value: st.bulletsText,
    });
    fBullets.input.rows = 4;
    const fTime = UI.field({ label: "活动 / 上课时间", value: st.timeText });
    const fAddr = UI.field({ label: "校区地址 / 咨询电话", value: st.addrText });

    const bindField = (ctrl, key) => {
      ctrl.input.addEventListener("input", () => {
        st[key] = ctrl.input.value;
        scheduleDraw();
      });
    };
    bindField(fOrg, "orgName");
    bindField(fEyebrow, "eyebrow");
    bindField(fQrCap, "qrCaption");
    bindField(fHead, "headline");
    bindField(fSub, "sub");
    bindField(fBullets, "bulletsText");
    bindField(fTime, "timeText");
    bindField(fAddr, "addrText");

    const rowTop = n("div", null, { class: "v-studio-row2" });
    rowTop.append(fOrg.element, fEyebrow.element);
    const rowTimeAddr = n("div", null, { class: "v-studio-row2" });
    rowTimeAddr.append(fTime.element, fAddr.element);

    right.append(
      rowTop,
      fHead.element,
      fSub.element,
      fBullets.element,
      rowTimeAddr,
      fQrCap.element,
    );

    // 3. 二维码与配图自由更换（顾问/教务/主管零门槛本地渲染，绝不因权限阻塞）
    const mediaBox = n("div", null, { class: "v-studio-media-box" });
    const mediaHead = n("div", null, { class: "v-studio-media-head" });
    const qrBadge = chip("待传二维码", "warn");
    mediaHead.append(n("strong", "二维码与配图自由更换"), qrBadge);

    const updateQrBadge = () => {
      const next =
        st.qrSource === "custom"
          ? chip("已载入本单二维码", "ok")
          : st.qrSource === "default"
            ? chip("已用机构默认码", "ok")
            : chip("待传二维码", "warn");
      mediaHead.replaceChild(next, mediaHead.lastChild);
    };

    const qrInput = n("input", null, { type: "file", accept: "image/*", class: "v-pr-file", "aria-label": "上传本单二维码" });
    const heroInput = n("input", null, { type: "file", accept: "image/*", class: "v-pr-file", "aria-label": "上传顶部配图" });
    const mediaOps = n("div", null, { class: "v-studio-media-ops" });

    // 配图高度与焦点精修面板（上传配图后展开，与左侧画布拖拽实时双向同步）
    const photoCtrl = n("div", null, { class: "v-studio-photo-ctrl", "aria-label": "配图构图与高度调节" });
    photoCtrl.hidden = true;
    const ctrlTop = n("div", null, { class: "v-studio-photo-ctrl-top" });
    const fitGroup = n("div", null, { class: "v-studio-photo-fits", role: "group", "aria-label": "照片裁切模式" });
    const fitCoverBtn = n("button", "智能铺满", {
      type: "button",
      class: "v-studio-fit-pill is-on",
      "aria-pressed": "true",
    });
    const fitContainBtn = n("button", "完整全图（不裁切）", {
      type: "button",
      class: "v-studio-fit-pill",
      "aria-pressed": "false",
    });
    fitGroup.append(fitCoverBtn, fitContainBtn);
    const resetPhotoBtn = n("button", "重置构图", { type: "button", class: "v-studio-photo-reset" });
    ctrlTop.append(fitGroup, resetPhotoBtn);

    const slidersBox = n("div", null, { class: "v-studio-photo-sliders" });
    const makeSlider = (labelText, attrs, initReadout) => {
      const item = n("label", null, { class: "v-studio-slider-item" });
      const head = n("span", null, { class: "v-studio-slider-head" });
      const val = n("strong", initReadout, { class: "v-studio-slider-val" });
      head.append(n("span", labelText), val);
      const input = n("input", null, { type: "range", class: "v-studio-range", "aria-label": labelText, ...attrs });
      item.append(head, input);
      return { item, input, val };
    };
    const sHeight = makeSlider("照片框高度", { min: "200", max: "700", step: "2", value: "320" }, "320 px");
    const sPan = makeSlider("上下焦点位置", { min: "0", max: "100", step: "1", value: "50" }, "50%");
    const sZoom = makeSlider("画面缩放", { min: "100", max: "200", step: "2", value: "100" }, "100%");
    const sliderRow2 = n("div", null, { class: "v-studio-slider-row2" });
    sliderRow2.append(sPan.item, sZoom.item);
    slidersBox.append(sHeight.item, sliderRow2);
    photoCtrl.append(
      ctrlTop,
      slidersBox,
      n("p", "也可直接在左侧海报预览中拖照片底边调高度、拖画面移人物位置。", { class: "v-muted v-studio-photo-tip" }),
    );

    const syncPhotoCtrl = () => {
      const hasImg = !!st.heroImg;
      photoCtrl.hidden = !hasImg;
      canvas.classList.toggle("has-hero-photo", hasImg);
      previewTip.textContent = hasImg
        ? "1080 × 1920 高清竖版 · 直接拖照片底边调高度、拖画面移焦点"
        : "1080 × 1920 高清竖版 · 修改右侧任意文字或二维码实时合成";
      if (!hasImg) return;

      const isContain = st.heroFit === "contain";
      fitCoverBtn.classList.toggle("is-on", !isContain);
      fitCoverBtn.setAttribute("aria-pressed", String(!isContain));
      fitContainBtn.classList.toggle("is-on", isContain);
      fitContainBtn.setAttribute("aria-pressed", String(isContain));

      const rect = st._heroRect,
        maxH = rect ? Math.max(220, Math.min(700, Math.round(rect.maxH))) : 700,
        curH = rect ? Math.round(rect.h) : Math.round(st.heroHeight || 320);
      sHeight.input.max = String(maxH);
      sHeight.input.value = String(Math.max(200, Math.min(maxH, curH)));
      sHeight.val.textContent = curH + " px";

      const curPanY = Math.round(st.heroPanY ?? 50),
        panLocked = isContain && (st.heroZoom || 1) <= 1.01;
      sPan.input.disabled = panLocked;
      sPan.input.value = String(curPanY);
      sPan.val.textContent = panLocked ? "居中" : curPanY + "%";

      const curZoomPct = Math.round((st.heroZoom || 1) * 100);
      sZoom.input.value = String(curZoomPct);
      sZoom.val.textContent = curZoomPct + "%";
    };
    st._syncPhotoCtrl = syncPhotoCtrl;

    fitCoverBtn.addEventListener("click", () => {
      st.heroFit = "cover";
      syncPhotoCtrl();
      scheduleDraw();
    });
    fitContainBtn.addEventListener("click", () => {
      st.heroFit = "contain";
      syncPhotoCtrl();
      scheduleDraw();
    });
    resetPhotoBtn.addEventListener("click", () => {
      resetHeroFraming(st.heroImg);
      drawSelfServicePoster(canvas, st);
    });
    sHeight.input.addEventListener("input", () => {
      st.heroHeight = Number(sHeight.input.value);
      sHeight.val.textContent = st.heroHeight + " px";
      scheduleDraw();
    });
    sPan.input.addEventListener("input", () => {
      st.heroPanY = Number(sPan.input.value);
      sPan.val.textContent = st.heroPanY + "%";
      scheduleDraw();
    });
    sZoom.input.addEventListener("input", () => {
      st.heroZoom = Number(sZoom.input.value) / 100;
      sZoom.val.textContent = Math.round(st.heroZoom * 100) + "%";
      syncPhotoCtrl();
      scheduleDraw();
    });

    const saveAsDefaultBtn = enabled("promo", "update")
      ? link("同步存为机构默认二维码", async () => {
          if (!st.qrFile) return;
          const uploaded = await promoUpload(st.qrFile);
          const fresh = (await api("promo/assets")).assets;
          await api("promo/assets", "PUT", {
            version: fresh?.version,
            logo_key: fresh?.logo_key || null,
            qr_key: uploaded.id,
          });
          if (data?.assets) data.assets.qr_key = uploaded.id;
          else if (data) data.assets = { qr_key: uploaded.id };
          saveAsDefaultBtn.hidden = true;
          notice("已同步保存为机构默认招生二维码", "success");
        })
      : null;
    if (saveAsDefaultBtn) saveAsDefaultBtn.hidden = true;

    const clearHeroBtn = button("清除配图", () => {
      st.heroImg = null;
      st._heroRect = null;
      st._heroHover = "";
      st._heroDrag = "";
      resetHeroFraming(null);
      heroInput.value = "";
      clearHeroBtn.hidden = true;
      canvas.classList.remove("has-hero-photo", "is-hover-resize", "is-hover-pan", "is-resizing-photo", "is-panning-photo");
      syncPhotoCtrl();
      scheduleDraw();
    });
    clearHeroBtn.hidden = true;

    qrInput.addEventListener("change", async () => {
      const file = qrInput.files?.[0];
      if (!file) return;
      try {
        st.qrImg = await readLocalImageFile(file);
        st.qrFile = file;
        st.qrSource = "custom";
        updateQrBadge();
        if (saveAsDefaultBtn && file.size <= 2097152) saveAsDefaultBtn.hidden = false;
        scheduleDraw();
        notice("本单二维码已实时合成到海报", "success");
      } catch (e) {
        notice(e.message);
      }
    });

    heroInput.addEventListener("change", async () => {
      const file = heroInput.files?.[0];
      if (!file) return;
      try {
        const img = await readLocalImageFile(file);
        st.heroImg = img;
        resetHeroFraming(img);
        st._heroHintUntil = Date.now() + 5000;
        clearHeroBtn.hidden = false;
        drawSelfServicePoster(canvas, st);
        notice("海报配图已添加，可拖拽调节高度与人物位置", "success");
      } catch (e) {
        notice(e.message);
      }
    });

    let brandFallbackP = null;
    const fetchBrandFallback = () => (brandFallbackP ||= api("settings/brand").catch(() => null));

    const applyDefaultQr = async (silent = false) => {
      try {
        let img = await load(data?.assets?.qr_key, data?.brand?.consultant_qr).catch(() => null);
        if (!img) {
          const brandRes = await fetchBrandFallback();
          const qrUrl = brandRes?.qr_url || brandRes?.brand?.qr_url || null;
          if (qrUrl) img = await load(null, qrUrl).catch(() => null);
        }
        if (!img) {
          if (!silent) notice("机构暂未设置默认二维码，请直接点“上传本单二维码”选择您的微信码或活动群码");
          return;
        }
        st.qrImg = img;
        st.qrFile = null;
        st.qrSource = "default";
        if (saveAsDefaultBtn) saveAsDefaultBtn.hidden = true;
        updateQrBadge();
        scheduleDraw();
        if (!silent) notice("已切换为机构默认二维码", "success");
      } catch {
        if (!silent) notice("默认二维码加载失败，可直接上传本地二维码图片");
      }
    };

    mediaOps.append(
      button("上传本单二维码（个人微信/活动群码）", () => qrInput.click(), "primary"),
      button("上传顶部配图 / 学员风采照", () => heroInput.click()),
      clearHeroBtn,
      button("使用机构默认码", () => applyDefaultQr(false)),
    );
    mediaBox.append(
      mediaHead,
      n("p", "顾问可随时换上本人微信码、活动群码或现场照片，直接生成高清海报，不影响其他同事。", { class: "v-muted v-studio-media-hint" }),
      mediaOps,
      photoCtrl,
      ...(saveAsDefaultBtn ? [saveAsDefaultBtn] : []),
      qrInput,
      heroInput,
    );
    right.append(mediaBox);

    wrap.append(left, right);
    dlg.body.append(wrap);

    dlg.footer.append(
      button("恢复模板默认", () => {
        st.theme = tpl.theme;
        st.orgName = defaultOrg;
        st.eyebrow = tpl.eyebrow;
        st.headline = tpl.headline;
        st.sub = tpl.sub;
        st.bulletsText = tpl.bullets.join("\n");
        st.timeText = tpl.timeText;
        st.addrText = tpl.addrText;
        st.qrCaption = data?.assets?.qr_caption || tpl.qrCaption;
        if (st.heroImg) resetHeroFraming(st.heroImg);
        fOrg.input.value = st.orgName;
        fEyebrow.input.value = st.eyebrow;
        fHead.input.value = st.headline;
        fSub.input.value = st.sub;
        fBullets.input.value = st.bulletsText;
        fTime.input.value = st.timeText;
        fAddr.input.value = st.addrText;
        fQrCap.input.value = st.qrCaption;
        for (const [k, btn] of themeBtns) {
          btn.classList.toggle("is-on", k === st.theme);
          btn.setAttribute("aria-pressed", String(k === st.theme));
        }
        scheduleDraw();
      }),
      button("关闭", () => dlg.close()),
      button(
        "下载高清海报 PNG (1080×1920)",
        async () => {
          drawSelfServicePoster(canvas, st, { exportMode: true });
          const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
          const dlUrl = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/png");
          scheduleDraw();
          const a = n("a", null, { href: dlUrl, download: tpl.title + ".png" });
          document.body.append(a);
          a.click();
          a.remove();
          if (blob) setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
          notice("高清海报已生成并开始下载", "success");
        },
        "primary",
      ),
    );

    // 首次绘制并异步加载机构默认 Logo 与二维码（兼容推广素材与机构设置品牌图库双源回退）
    drawSelfServicePoster(canvas, st);
    (async () => {
      let img = await load(data?.assets?.logo_key, data?.brand?.logo).catch(() => null);
      if (!img) {
        const brandRes = await fetchBrandFallback();
        const logoUrl = brandRes?.logo || brandRes?.brand?.logo || null;
        if (logoUrl) img = await load(null, logoUrl).catch(() => null);
      }
      if (img) {
        st.logoImg = img;
        scheduleDraw();
      }
    })();
    void applyDefaultQr(true);
    return dlg;
  }

  function renderStudioCard(tpl, data) {
    const card = n("button", null, {
      type: "button",
      class: "v-poster-tpl-card",
      "aria-label": tpl.title + " · 点此改字出图",
    });
    const mini = n("div", null, { class: "v-poster-mini is-" + tpl.theme });
    const miniTop = n("div", null, { class: "v-poster-mini-top" });
    miniTop.append(
      n("span", tpl.category, { class: "v-poster-mini-pill" }),
      n("span", "9:16", { class: "v-poster-mini-ratio" }),
    );
    const miniBody = n("div", null, { class: "v-poster-mini-body" });
    miniBody.append(
      n("strong", tpl.headline, { class: "v-poster-mini-title" }),
      n("span", tpl.sub, { class: "v-poster-mini-sub" }),
    );
    const miniList = n("div", null, { class: "v-poster-mini-bullets" });
    for (const b of tpl.bullets.slice(0, 2)) {
      const line = n("span", null, { class: "v-poster-mini-bullet" });
      line.append(n("i", "✓", { "aria-hidden": "true" }), n("em", b));
      miniList.append(line);
    }
    const miniFoot = n("div", null, { class: "v-poster-mini-foot" });
    miniFoot.append(
      n("span", "扫码咨询预约", { class: "v-poster-mini-qrtext" }),
      n("span", "码", { class: "v-poster-mini-qrbox", "aria-hidden": "true" }),
    );
    mini.append(miniTop, miniBody, miniList, miniFoot);

    const meta = n("div", null, { class: "v-poster-tpl-meta" });
    meta.append(
      n("strong", tpl.title),
      n("span", "点此改字出图 ›", { class: "v-poster-tpl-cta" }),
    );
    card.append(mini, meta);
    card.addEventListener("click", () => openSelfPosterStudio(tpl, data));
    return card;
  }

  function goContentForCourse(row) {
    globalThis.__yxcPromoDraft = { title: row.title || "", summary: row.summary || row.subtitle || "" };
    location.hash = "yx-content";
  }

  // ---------- 首页 ----------
  const hState = { type: "" };
  async function home(c, type) {
    if (pendingOpen) {
      const id = pendingOpen;
      pendingOpen = null;
      return promoDetailV(c, id);
    }
    if (type !== undefined) hState.type = type;
    clearUrls();
    const token = Symbol("promo");
    c._promoRender = token;
    const data = await promoList();
    const items = data.items;
    if (typeof vHead !== "undefined") {
      vHead?.bar?.();
      vHead?.actions?.(button("海报与品牌素材", () => assetsPage(c, data)));
    }
    c.replaceChildren();
    const ctx = { assets: data.assets, brand: data.brand };
    const hasQr = !!(data.assets?.qr_key || data.brand.consultant_qr),
      hasLogo = !!(data.assets?.logo_key || data.brand.logo),
      brandReady = hasLogo && hasQr,
      unreadCount = data.unread_count || 0,
      courseCount = items.filter((r) => r.type === "course").length;

    // 顶部磨砂概览与品牌就绪条（4 卡）
    const kpis = n("section", null, { class: "v-promo-kpis", "aria-label": "推广中心概览" });
    const addKpi = (label, value, unit, sub, extraCls = "") => {
      const box = n("div", null, { class: "v-promo-kpi" + (extraCls ? " " + extraCls : "") });
      const valRow = n("p", null, { class: "v-promo-kpi-val" });
      valRow.append(n("strong", String(value)));
      if (unit) valRow.append(n("span", unit));
      box.append(n("span", label, { class: "v-promo-kpi-label" }), valRow, n("small", sub));
      kpis.append(box);
      return box;
    };
    addKpi("合作大师课与讲座", courseCount, "门", "总部甄选线上大师课与讲座", "is-accent");
    addKpi("总部合作推广活动", items.length, "项", "大师课 · 集训 · 赛事展演");
    addKpi("待查看新活动", unreadCount, "条", "总部最新推送动态", unreadCount ? "is-unread" : "");

    const brandCard = n("div", null, { class: "v-promo-kpi v-promo-kpi-brand" });
    const brandTop = n("div", null, { class: "v-promo-brand-top" });
    brandTop.append(
      n("span", "机构品牌与二维码", { class: "v-promo-kpi-label" }),
      brandReady ? chip("已就绪", "ok") : chip("待补齐", "warn"),
    );
    const brandSub = n(
      "small",
      brandReady
        ? "Logo 与默认二维码均已就绪，海报自动带出"
        : !hasQr && !hasLogo
          ? "建议上传机构 Logo 与默认微信码"
          : !hasQr
            ? "Logo 已就绪 · 待补充默认招生二维码"
            : "默认码已就绪 · 待补充机构 Logo",
    );
    const brandAct = n("div", null, { class: "v-promo-brand-act" });
    brandAct.append(button("设置品牌与二维码", () => assetsPage(c, data)));
    brandCard.append(brandTop, brandSub, brandAct);
    kpis.append(brandCard);
    c.append(kpis);

    // 校区日常海报与邀请函单卡引流（统一收口至 #yx-content 营销物料工坊）
    const hubCard = n("section", null, { class: "v-panel v-promo-hub-card", "aria-label": "校区日常海报与邀请函工坊" });
    const hubCopy = n("div", null, { class: "v-promo-hub-copy" });
    const hubTitleRow = n("div", null, { class: "v-promo-hub-title" });
    hubTitleRow.append(n("h3", "校区日常海报与邀请函工坊"), chip("统一工作台", "info"));
    hubCopy.append(
      hubTitleRow,
      n("p", "日常招生海报、音乐会邀请函、朋友圈九宫格与小红书多图已统一收口至营销物料工坊", { class: "v-muted" }),
    );
    const hubAct = n("div", null, { class: "v-promo-hub-act" });
    if (typeof enabled !== "function" || enabled("content")) {
      hubAct.append(button("前往营销物料 ›", () => (location.hash = "yx-content"), "primary"));
    }
    hubCard.append(hubCopy, hubAct);
    c.append(hubCard);

    // 核心板块：总部合作大师课与推广活动
    const hqSec = n("section", null, { class: "v-promo-hq-sec" });
    const hqHead = n("div", null, { class: "v-promo-hq-head" });
    const hqTitleWrap = n("div", null, { class: "v-promo-hq-title" });
    hqTitleWrap.append(
      n("h3", "总部合作大师课与推广活动"),
      n("span", "艺界星途每月发布，新内容带“新”标记", { class: "v-muted" }),
    );
    const counts = { course: 0, material: 0, message: 0 };
    for (const r of items) if (counts[r.type] !== undefined) counts[r.type]++;
    const chips = n("div", null, { class: "v-filter-chips", role: "group", "aria-label": "推广内容分类" });
    for (const [k, t] of [
      ["", "全部"],
      ["course", "合作课与讲座"],
      ["material", "招生物料"],
      ["message", "通知"],
    ]) {
      const b = n("button", t, { type: "button", class: "v-filter-chip" + (hState.type === k ? " is-on" : ""), "aria-pressed": String(hState.type === k) });
      if (k) b.append(n("span", String(counts[k]), { class: "v-chip-count" }));
      b.addEventListener("click", () => home(c, k));
      chips.append(b);
    }
    hqHead.append(hqTitleWrap, chips);
    hqSec.append(hqHead);

    const show = (k) => !hState.type || hState.type === k;
    const jobs = [];
    let shownBlocks = 0;
    // 合作课与讲座
    const courses = items.filter((r) => r.type === "course");
    if (show("course") && courses.length) {
      shownBlocks++;
      const sec = n("section", null, { class: "v-pr-sec" });
      sec.append(n("h2", "合作课与讲座"));
      const grid = n("div", null, { class: "v-pr-courses" });
      courses.forEach((r, i) => grid.append(courseCard(c, r, i, jobs)));
      sec.append(grid);
      hqSec.append(sec);
    }
    // 招生物料（每张已合成本机构 Logo 和二维码）
    const posters = items.filter((r) => r.preview && r.type !== "message");
    if (show("material") && posters.length) {
      shownBlocks++;
      const sec = n("section", null, { class: "v-pr-sec" });
      const h = n("div", null, { class: "v-pr-sec-head" });
      const t = n("h2", "招生物料");
      t.append(n("small", "已自动放上本机构 Logo 和二维码"));
      h.append(t, link("管理品牌素材", () => brandPage(c)));
      sec.append(h);
      const grid = n("div", null, { class: "v-pr-posters" });
      for (const r of posters) {
        const card = n("article", null, { class: "v-pr-poster" });
        const frame = n("div", null, { class: "v-pr-poster-img is-loading" });
        const name = n("p", null, { class: "v-pr-poster-name" });
        name.append(r.title);
        if (!r.is_read) name.append(chip("新", "warn"));
        const ops = n("div", null, { class: "v-pr-poster-ops" });
        let item = null;
        const dl = button("下载", async () => {
          if (!item) return;
          save(item.url, r.title + ".png");
          await event(r.id, r.preview.id, "download");
        });
        const sh = button("分享", async () => item && (await share(item, r.title)) && event(r.id, r.preview.id, "save"));
        dl.disabled = sh.disabled = true;
        ops.append(dl, sh);
        card.append(frame, name, ops);
        frame.addEventListener("click", () => promoDetailV(c, r.id, r.title));
        prefetchOn(card, r.id);
        jobs.push(async () => {
          item = await compose(r.preview, ctx);
          if (c._promoRender !== token) return;
          frame.classList.remove("is-loading");
          frame.append(n("img", null, { src: item.url, alt: r.title + " · 已合成本机构 Logo 和二维码", loading: "lazy" }));
          dl.disabled = sh.disabled = false;
        });
        grid.append(card);
      }
      sec.append(grid);
      hqSec.append(sec);
    }
    // 通知
    const msgs = items.filter((r) => r.type === "message");
    if (show("message") && msgs.length) {
      shownBlocks++;
      const sec = n("section", null, { class: "v-pr-sec" });
      sec.append(n("h2", "通知"));
      const list = n("div", null, { class: "v-panel v-pr-msgs" });
      for (const r of msgs) {
        const row = n("button", null, { type: "button", class: "v-pr-msg" + (r.is_read ? "" : " is-new") });
        row.append(n("i"), n("strong", r.title), n("span", r.summary || "", { class: "v-muted" }), n("small", dayOf(r.publish_at).slice(5), { class: "v-muted" }));
        row.addEventListener("click", () => promoDetailV(c, r.id, r.title));
        prefetchOn(row, r.id);
        list.append(row);
      }
      sec.append(list);
      hqSec.append(sec);
    }
    if (!items.length) {
      const emptyBox = n("div", null, { class: "v-promo-hq-empty" });
      emptyBox.append(
        UI.icon("info"),
        n("span", "当前暂无总部新推送的合作活动，校区日常海报与推文可前往「营销物料」制作"),
      );
      hqSec.append(emptyBox);
    } else if (!shownBlocks) {
      const emptyBox = n("div", null, { class: "v-promo-hq-empty" });
      emptyBox.append(UI.icon("info"), n("span", "当前分类下暂无合作内容，可切换“全部”查看其余活动"));
      hqSec.append(emptyBox);
    }
    c.append(hqSec);

    // 逐个加载（最多 3 个并行），避免一次性解码太多大图
    const run = async () => {
      while (jobs.length && c._promoRender === token) {
        const job = jobs.shift();
        try {
          await job();
        } catch {}
      }
    };
    void Promise.all([run(), run(), run()]);
  }
  function courseCard(c, r, i, jobs) {
    const card = n("article", null, { class: "v-pr-course " + STRIPES[i % STRIPES.length] });
    const top = n("div", null, { class: "v-pr-tags" });
    if (isFree(r)) top.append(n("span", "免费", { class: "v-pr-free" }));
    top.append(chip(kindLabel(r), "info"));
    if (!r.is_read) top.append(chip("新", "warn"));
    const st = r.course_status === "recruiting" ? (r.application_status && r.application_status !== "withdrawn" ? [appLabel(r.application_status) || "已申请", "warn"] : ["招募中", "info"]) : [courseLabel(r.course_status) || "已开班", r.course_status === "failed" ? "muted" : "ok"];
    top.append(n("span", null, { class: "v-spacer" }), chip(st[0], st[1]));
    card.append(top, n("h3", r.title));
    const dl = n("dl", null, { class: "v-pr-dl" });
    const row = (k, v, cls) => {
      dl.append(n("dt", k));
      const dd = n("dd", null, cls ? { class: cls } : {});
      dd.append(v);
      dl.append(dd);
    };
    const when = r.first_start ? mdw(r.first_start) + " " + hm(r.first_start) + " · " + r.session_count + " 课次 · 线上" : r.session_count + " 课次 · 线上";
    const opened = ["opened", "running", "ended"].includes(r.course_status);
    const applied = !opened && r.application_status && r.application_status !== "withdrawn";
    const ops = n("div", null, { class: "v-pr-ops" });
    if (opened) {
      row("本机构", "已开班");
      const box = n("div", null, { class: "v-pr-meet" });
      card.append(dl, box);
      jobs.unshift(async () => {
        const d = await detail(r.id);
        const next = d.sessions.filter((s) => !s.cancelled && Date.parse(s.start_at) + s.duration * 60000 > Date.now()).sort((a, b) => a.start_at.localeCompare(b.start_at))[0];
        const idx = next ? d.sessions.filter((s) => !s.cancelled).sort((a, b) => a.start_at.localeCompare(b.start_at)).indexOf(next) + 1 : 0;
        dl.replaceChildren();
        const a = d.application;
        row("本机构", "确认 " + (a?.confirmed_size || 0) + " 席" + dueText(a, d.campaign));
        if (next) row("下次课", n("strong", mdw(next.start_at) + " " + hm(next.start_at)), "");
        if (next) dl.lastChild.append(" · 第 " + idx + " / " + d.sessions.length + " 课次");
        if (next?.meeting_no) {
          box.append(n("span", "腾讯会议 " + next.meeting_no), button("复制给学员", () => copy(classNotice(d.campaign, next, idx))));
        } else box.remove();
      });
      ops.append(button("查看课程安排", () => promoDetailV(c, r.id, r.title), "primary"));
    } else if (applied) {
      row("时间", when);
      row("主讲", r.lecturer);
      row("费用", isFree(r) ? "免费，可邀请本机构学员或家长参加" : seatText(r), isFree(r) ? "v-pr-green" : "");
      card.append(dl, steps(r.application_status));
      ops.append(button("修改人数", () => applyFor(c, r.id)), button("详情", () => promoDetailV(c, r.id, r.title)));
    } else {
      row("上课", when);
      row("主讲", r.lecturer);
      row("费用", isFree(r) ? "免费" : seatText(r), isFree(r) ? "v-pr-green" : "");
      card.append(dl);
      if (r.course_status === "recruiting") card.append(n("p", deadlineText(r), { class: "v-pr-deadline" + (daysLeft(r.apply_deadline) <= 3 ? " is-soon" : "") }));
      if (r.reason) card.append(n("p", r.reason, { class: "v-muted v-pr-reason" }));
      if (r.course_status === "recruiting") ops.append(button("申请名额", () => applyFor(c, r.id), "primary"));
      ops.append(button("详情", () => promoDetailV(c, r.id, r.title)));
    }
    if (typeof enabled === "function" && enabled("content", "write")) {
      ops.append(button("去营销物料写推文 ›", () => goContentForCourse(r)));
    }
    card.append(ops);
    prefetchOn(card, r.id);
    return card;
  }
  const seatText = (r) => (r.seat_price === undefined ? "席位价请联系艺界星途顾问" : F.money(r.seat_price) + " / 席" + (r.suggested_price ? " · 建议收费 " + F.money(r.suggested_price) : ""));
  function dueText(a, row) {
    if (!a || isFree(row)) return "";
    if (a.amount_due !== undefined && a.amount_due !== null) return " · 应付 " + F.money(a.amount_due);
    const price = a.seat_price ?? row.seat_price;
    return price !== undefined && price !== null && a.confirmed_size ? " · 应付 " + F.money(a.confirmed_size * price) : "";
  }
  function steps(status) {
    const s = n("ol", null, { class: "v-pr-steps", "aria-label": "合作进度" });
    const at = { applied: 1, following: 1, confirmed: 2, opened: 3 }[status] || 0;
    ["已申请", "顾问确认席位", "开班"].forEach((t, i) => s.append(n("li", t, { class: i < at ? "is-done" : "" })));
    return s;
  }
  function classNotice(row, s, idx) {
    const d = dayOf(s.start_at);
    return [
      "【" + brand.display_name + "】" + row.title + " 第 " + idx + " 次课",
      "时间：" + Number(d.slice(5, 7)) + " 月 " + Number(d.slice(8)) + " 日（" + wd(d) + "）" + hm(s.start_at) + "–" + endOf(s.start_at, s.duration),
      s.meeting_no ? "腾讯会议号：" + s.meeting_no : "",
      s.meeting_url ? "入会链接：" + s.meeting_url : "",
      "请提前 5 分钟进入会议，使用学员真实姓名。",
    ]
      .filter(Boolean)
      .join("\n");
  }
  async function applyFor(c, id) {
    const data = await detail(id);
    return promoApplication(c, id, data);
  }

  // ---------- 详情（按类型分流） ----------
  async function promoDetailV(c, id, title) {
    clearUrls();
    const stop = waitSkeleton(c, title);
    let data;
    try {
      data = await detail(id);
    } finally {
      stop();
    }
    api("promo/" + id + "/read", "POST", {}).catch(() => {});
    const row = data.campaign;
    vHead?.actions();
    c.replaceChildren();
    const crumb = n("div", null, { class: "v-pr-crumb" });
    crumb.append(link("推广中心", () => home(c)), n("span", "›", { class: "v-muted" }), n("h2", row.title));
    const ctx = { assets: data.assets, brand: data.brand };
    if (row.type === "course") {
      const opened = ["opened", "running", "ended"].includes(row.course_status);
      crumb.append(chip(opened ? courseLabel(row.course_status) || "已开班" : row.course_status === "recruiting" ? (data.application && data.application.status !== "withdrawn" ? appLabel(data.application.status) : "招募中") : courseLabel(row.course_status), opened ? "ok" : "info"));
      c.append(crumb);
      return opened ? courseDetail(c, data, ctx) : courseIntro(c, data, ctx);
    }
    c.append(crumb);
    const grid = n("div", null, { class: "v-pr-intro" });
    const main = n("div", null, { class: "v-pr-longwrap" });
    if (data.posters.length) {
      const item = await compose(data.posters[0], ctx);
      main.append(n("img", null, { src: item.url, alt: row.title, class: "v-pr-long" }));
      const side = V().panel(row.type === "material" ? "招生物料" : "通知");
      side.append(n("p", row.body || row.summary || "", { class: "preserve-text v-pr-body" }));
      const ops = n("div", null, { class: "v-pr-side-ops" });
      ops.append(
        button("下载这张", async () => (save(item.url, row.title + ".png"), event(row.id, data.posters[0].id, "download")), "primary"),
        button("分享", async () => (await share(item, row.title)) && event(row.id, data.posters[0].id, "save")),
        button("海报与品牌素材", () => brandPage(c)),
      );
      side.append(ops);
      grid.append(main, side);
      void event(row.id, data.posters[0].id, "view");
    } else {
      const art = V().panel(dayOf(row.publish_at));
      art.append(n("p", row.body || row.summary || "", { class: "preserve-text v-pr-body" }));
      grid.append(art);
      grid.classList.add("is-single");
    }
    c.append(grid);
  }
  async function longImage(row) {
    if (!row.detail_image_key) return null;
    const img = await load(row.detail_image_key);
    return img?.src || null;
  }
  async function materials(data, ctx) {
    const out = [];
    for (const p of data.posters) out.push({ ...(await compose(p, ctx)), name: data.campaign.title + " · 海报 " + (out.length + 1) + ".png", poster: p });
    return out;
  }
  async function downloadAll(data, ctx) {
    const list = await materials(data, ctx);
    for (const m of list) {
      save(m.url, m.name);
      await event(data.campaign.id, m.poster.id, "download");
      await new Promise((r) => setTimeout(r, 400));
    }
    const src = await longImage(data.campaign);
    if (src) save(src, data.campaign.title + " · 课程介绍长图.png");
    notice("已开始下载 " + (list.length + (src ? 1 : 0)) + " 张图片", "success");
  }
  function materialsLabel(data) {
    return "下载招生物料（海报 " + data.posters.length + " 张" + (data.campaign.detail_image_key ? " · 长图 1 张" : "") + "）";
  }

  // 课程介绍：长图为页面主体
  async function courseIntro(c, data, ctx) {
    const row = data.campaign,
      a = data.application;
    const grid = n("div", null, { class: "v-pr-intro" });
    const main = n("div", null, { class: "v-pr-longwrap" });
    // 长图单独加载：失败时只在长图位置提示并可重试，不影响页面其他部分。
    const showLong = async () => {
      main.replaceChildren(n("div", "长图加载中…", { class: "v-pr-long is-empty" }));
      try {
        const src = await longImage(row);
        main.replaceChildren(src ? n("img", null, { src, alt: row.title + " · 课程介绍长图", class: "v-pr-long" }) : n("div", "艺界星途还没有上传这门课的详情长图。", { class: "v-pr-long is-empty" }));
      } catch {
        const box = n("div", "长图没有加载出来，可能是网络不稳定。", { class: "v-pr-long is-empty" });
        box.append(button("重新加载", showLong));
        main.replaceChildren(box);
      }
    };
    void showLong();
    const side = n("div", null, { class: "v-pr-side" });
    const info = n("section", null, { class: "v-panel v-pr-info" });
    const tags = n("div", null, { class: "v-pr-tags" });
    if (isFree(row)) tags.append(n("span", "免费", { class: "v-pr-free" }));
    tags.append(chip(kindLabel(row), "info"));
    info.append(tags, n("h3", row.title));
    const dl = n("dl", null, { class: "v-pr-dl" });
    const put = (k, v, cls) => {
      dl.append(n("dt", k));
      dl.append(n("dd", v, cls ? { class: cls } : {}));
    };
    if (isFree(row)) put("费用", "免费", "v-pr-green");
    else if (row.seat_price !== undefined) {
      put("席位价", F.money(row.seat_price) + " / 人");
      if (row.suggested_price) put("建议收费", F.money(row.suggested_price) + " / 人，机构自定");
    }
    put("主讲", row.lecturer);
    if (data.sessions.length) {
      const first = data.sessions[0];
      put("上课", wd(dayOf(first.start_at)) + " " + hm(first.start_at) + " · " + data.sessions.length + " 课次 · 每次 " + first.duration + " 分钟");
      put("开课", dayOf(first.start_at));
    }
    put("开班", "全国合计满 " + row.min_size + " 人开班");
    if (row.course_status === "recruiting") put("截止", deadlineText(row).replace("申请截止 ", ""), daysLeft(row.apply_deadline) <= 3 ? "v-pr-red" : "v-pr-red");
    info.append(dl);
    if (a && a.status !== "withdrawn") {
      info.append(steps(a.status), n("p", a.unsure ? "本机构预计人数还不确定" : "本机构预计 " + a.est_size + " 人", { class: "v-muted v-pr-note" }));
    }
    const ops = n("div", null, { class: "v-pr-side-ops is-col" });
    if (row.course_status === "recruiting") {
      if (!a || a.status === "withdrawn") ops.append(button("申请名额", () => promoApplication(c, row.id, data), "primary"));
      else if (["applied", "following"].includes(a.status)) {
        ops.append(button("修改申请", () => promoApplication(c, row.id, data), "primary"));
        ops.append(
          button("撤回申请", async () => {
            if (!(await UI.confirm({ title: "撤回本机构的申请？", consequence: "撤回后可在截止前重新申请。", danger: true }))) return;
            await api("promo/" + row.id + "/withdraw", "POST", { version: a.version });
            await promoDetailV(c, row.id);
          }),
        );
      }
    }
    if (data.posters.length || row.detail_image_key) ops.append(button(materialsLabel(data), () => downloadAll(data, ctx)));
    if (typeof enabled === "function" && enabled("content", "write")) {
      ops.append(button("去营销物料写推文 ›", () => goContentForCourse(row)));
    }
    info.append(ops, n("p", "申请后由艺界星途顾问联系确认人数。人数不确定也可以先申请。", { class: "v-muted v-pr-note" }));
    if (row.reason) info.append(n("p", row.reason, { class: "preserve-text v-pr-note" }));
    const how = V().panel("怎么用这张长图招生");
    const ol = n("ol", null, { class: "v-pr-how" });
    for (const t of ["下载长图，发到家长群或朋友圈", "海报已带本机构二维码，家长扫码直接联系你", "统计好意向人数后，回来点“申请名额”"]) ol.append(n("li", t));
    how.append(ol);
    side.append(info, how);
    grid.append(main, side);
    c.append(grid);
    // 手机：底部固定栏
    if (row.course_status === "recruiting") {
      const bar = n("div", null, { class: "v-pr-mbar" });
      const t = n("div");
      t.append(n("strong", isFree(row) ? "免费" : row.seat_price !== undefined ? F.money(row.seat_price) + " / 席" : row.title), n("small", deadlineText(row)));
      bar.append(t, button("下载物料", () => downloadAll(data, ctx)), !a || a.status === "withdrawn" ? button("申请名额", () => promoApplication(c, row.id, data), "primary") : button("修改申请", () => promoApplication(c, row.id, data), "primary"));
      c.append(bar);
    }
  }

  // 已开班详情：课次表、复制上课通知、合作进度、应付艺界星途
  async function courseDetail(c, data, ctx) {
    const row = data.campaign,
      a = data.application;
    const top = c.querySelector(".v-pr-crumb");
    const actions = n("div", null, { class: "v-pr-crumb-ops" });
    actions.append(
      button("课程介绍长图", async () => {
        const d = UI.drawer({ title: row.title, subtitle: "课程介绍长图" });
        let src = null;
        try {
          src = await longImage(row);
        } catch {
          d.body.append(n("p", "长图没有加载出来，请关闭后再试一次。", { class: "v-muted" }));
          return;
        }
        d.body.append(src ? n("img", null, { src, alt: "课程介绍长图", class: "v-pr-long is-drawer" }) : n("p", "没有长图。", { class: "v-muted" }));
      }),
      ...(typeof enabled === "function" && enabled("content", "write")
        ? [button("去营销物料写推文 ›", () => goContentForCourse(row))]
        : []),
      button("下载招生物料", () => downloadAll(data, ctx), "primary"),
    );
    top.append(actions);
    const grid = n("div", null, { class: "v-pr-detail" });
    const left = n("div", null, { class: "v-pr-col" }),
      right = n("div", null, { class: "v-pr-col" });
    const sessions = [...data.sessions].sort((x, y) => x.start_at.localeCompare(y.start_at));
    const live = sessions.filter((s) => !s.cancelled);
    const intro = n("section", null, { class: "v-panel v-pr-introcard" });
    const l = n("div");
    l.append(n("small", "课程简介", { class: "v-muted" }), n("p", row.body || row.summary || "", { class: "preserve-text" }));
    const dl = n("dl", null, { class: "v-pr-dl" });
    for (const [k, v] of [
      ["主讲", row.lecturer],
      ["形式", "腾讯会议 · 每次 " + (live[0]?.duration || 45) + " 分钟"],
      ["课次", live.length + " 次" + (live.length ? " · " + dayOf(live[0].start_at).slice(5) + " 至 " + dayOf(live.at(-1).start_at).slice(5) : "")],
    ]) {
      dl.append(n("dt", k), n("dd", v));
    }
    intro.append(l, dl);
    left.append(intro);
    // 课程安排
    const sched = V().panel("课程安排");
    sched.querySelector("h2")?.append(n("small", "已自动排进本机构课表，类别为“合作课”，不扣课时、不计课酬"));
    const next = live.find((s) => Date.parse(s.start_at) + s.duration * 60000 > Date.now());
    const t = n("table", null, { class: "v-table" }),
      hr = n("tr");
    for (const [h, cls] of [["课次", ""], ["时间", ""], ["腾讯会议", ""], ["状态", ""], ["", "is-act"]]) hr.append(n("th", h, cls ? { class: cls } : {}));
    const thead = n("thead"),
      tbody = n("tbody");
    thead.append(hr);
    let k = 0;
    for (const s of sessions) {
      const idx = s.cancelled ? null : ++k;
      const past = Date.parse(s.start_at) + s.duration * 60000 <= Date.now();
      const tr = n("tr", null, { class: s === next ? "is-focus" : "" });
      const when = n("td");
      when.append(n("span", mdw(s.start_at) + " " + hm(s.start_at) + "–" + endOf(s.start_at, s.duration), { class: "v-num" }));
      tr.append(n("td", idx ? "第 " + idx + " 次" : "—"), when);
      const m = n("td");
      if (s.meeting_no && !past) {
        m.append(n("span", s.meeting_no, { class: "v-num" }));
        if (s.meeting_url) m.append(n("a", "入会链接", { href: s.meeting_url, target: "_blank", rel: "noopener noreferrer", class: "v-pr-meetlink" }));
      } else m.append(n("span", past ? "—" : "待艺界星途设置", { class: "v-muted" }));
      const st = n("td");
      st.append(s.cancelled ? chip("已取消", "muted") : past ? chip("已结束", "muted") : s === next ? chip("下一次", "info") : chip("待上课", "info"));
      const op = n("td", null, { class: "is-act" });
      if (!s.cancelled && !past) op.append(button("复制上课通知", () => copy(classNotice(row, s, idx)), s === next ? "primary" : ""));
      tr.append(m, st, op);
      tbody.append(tr);
    }
    t.append(thead, tbody);
    const wrap = n("div", null, { class: "v-pr-table" });
    wrap.append(t);
    sched.append(wrap);
    left.append(sched);
    if (next) {
      const pv = V().panel("上课通知预览");
      pv.querySelector("h2")?.append(n("small", "点“复制上课通知”后可直接粘贴到家长群"));
      pv.append(n("pre", classNotice(row, next, live.indexOf(next) + 1), { class: "preserve-text v-pr-noticepre" }));
      left.append(pv);
    }
    // 右栏：合作情况
    const coop = V().panel("本机构合作情况");
    const ol = n("ol", null, { class: "v-pr-progress" });
    for (const [label, done, at] of [
      ["已申请" + (a ? "，预计 " + (a.unsure ? "人数待定" : a.est_size + " 人") : ""), !!a, a?.created_at],
      ["顾问确认 " + (a?.confirmed_size || 0) + " 席", ["confirmed", "opened"].includes(a?.status), null],
      ["已开班", true, null],
    ]) {
      const li = n("li", null, { class: done ? "is-done" : "" });
      li.append(n("i"), n("span", label), n("small", at ? dayOf(at).slice(5) : "", { class: "v-muted" }));
      ol.append(li);
    }
    coop.append(ol);
    if (!isFree(row) && a) {
      const money = n("dl", null, { class: "v-pr-dl is-money" });
      const price = a.seat_price ?? row.seat_price;
      money.append(n("dt", "确认席位"), n("dd", (a.confirmed_size || 0) + " 席"));
      if (price !== undefined && price !== null) money.append(n("dt", "席位价"), n("dd", F.money(price) + " / 席"));
      const due = a.amount_due ?? (price !== undefined && price !== null ? a.confirmed_size * price : null);
      if (due !== null && due !== undefined) money.append(n("dt", "应付艺界星途", { class: "is-strong" }), n("dd", F.money(due), { class: "is-strong" }));
      if (a.paid !== undefined) {
        const dd = n("dd");
        dd.append(a.paid ? chip("艺界星途已确认收款", "ok") : chip("待付款", "warn"));
        money.append(n("dt", "付款状态"), dd);
      }
      coop.append(money, n("p", "付款在系统外完成，这里只显示金额和艺界星途的确认状态，不进入机构财务。", { class: "v-muted v-pr-note" }));
    } else if (isFree(row)) coop.append(n("p", "免费课程，不需要向艺界星途付费。", { class: "v-muted v-pr-note" }));
    right.append(coop);
    // 参加学员
    const roster = await api("promo/" + row.id + "/roster").catch(() => ({ items: [] }));
    const names = await choices("students").catch(() => []);
    const people = V().panel("参加学员 " + roster.items.length + " / " + (a?.confirmed_size || 0), a?.status === "opened" ? button("调整名单", () => promoRoster(c, row.id, data)) : null);
    for (const r of roster.items) {
      const s = names.find((x) => x.id === r.student_id);
      const line = n("div", null, { class: "v-pr-person" });
      line.append(n("span", s?.name || r.student_name || "学员"), n("small", s?.grade || "", { class: "v-muted" }));
      people.append(line);
    }
    if (!roster.items.length) people.append(n("p", "还没有登记学员。", { class: "v-muted v-pr-note" }));
    people.append(n("p", "名单不能超过确认席位。调整只影响还没上的课次。", { class: "v-muted v-pr-note" }));
    right.append(people);
    const who = V().panel("联系人");
    who.append(n("p", "本机构：" + (a?.contact_name || "未指定"), { class: "v-pr-note" }), n("p", "艺界星途顾问：" + (a?.consultant || "确认席位时由艺界星途指定"), { class: "v-pr-note" }));
    right.append(who);
    grid.append(left, right);
    c.append(grid);
  }

  // ---------- 海报与品牌素材 ----------
  async function brandPage(c) {
    clearUrls();
    const data = await api("promo?offset=0");
    const assetsResp = await api("promo/assets");
    const assets = assetsResp.assets;
    const ctx = { assets, brand: data.brand };
    vHead?.actions();
    c.replaceChildren();
    const crumb = n("div", null, { class: "v-pr-crumb" });
    crumb.append(link("推广中心", () => home(c)), n("span", "›", { class: "v-muted" }), n("h2", "海报与品牌素材"));
    c.append(crumb);
    const grid = n("div", null, { class: "v-pr-brand" });
    // 左：品牌素材
    const left = n("section", null, { class: "v-panel v-pr-assets" });
    left.append(n("h3", "本机构品牌素材"), n("p", "上传一次，艺界星途推送的所有海报都会自动放上。", { class: "v-muted v-pr-note" }));
    const hasLogo = !!(assets?.logo_key || data.brand.logo),
      hasQr = !!(assets?.qr_key || data.brand.consultant_qr);
    const saveAssets = async (patch) => {
      const fresh = (await api("promo/assets")).assets;
      await api("promo/assets", "PUT", { version: fresh?.version, logo_key: fresh?.logo_key || null, qr_key: fresh?.qr_key || null, ...patch });
      notice("已保存，海报已更新", "success");
      await brandPage(c);
    };
    const picker = (label, key, okText, hint) => {
      const box = n("div", null, { class: "v-pr-asset" });
      const head = n("div", null, { class: "v-pr-asset-head" });
      const has = key === "logo_key" ? hasLogo : hasQr;
      head.append(n("strong", label), chip(has ? "已上传" : "未上传", has ? "ok" : "bad"));
      const input = n("input", null, { type: "file", accept: "image/png,image/jpeg", class: "v-pr-file", "aria-label": "选择" + label });
      const drop = n("label", null, { class: "v-pr-drop" + (has ? " is-has" : " is-missing") });
      const progress = n("small", "", { class: "v-muted" });
      drop.append(UI.icon("upload"), n("span", has ? okText : "点击或拖入" + label + "图片"), n("small", hint, { class: "v-muted" }), progress, input);
      const go = async (file) => {
        try {
          const img = await promoUpload(file, progress);
          await saveAssets({ [key]: img.id });
        } catch (e) {
          notice(e.message);
        }
      };
      input.addEventListener("change", () => input.files[0] && go(input.files[0]));
      drop.addEventListener("dragover", (e) => (e.preventDefault(), drop.classList.add("is-over")));
      drop.addEventListener("dragleave", () => drop.classList.remove("is-over"));
      drop.addEventListener("drop", (e) => {
        e.preventDefault();
        drop.classList.remove("is-over");
        const f = e.dataTransfer.files[0];
        if (f) void go(f);
      });
      box.append(head, drop);
      if (has && assets?.[key])
        box.append(
          link("改用机构默认" + (key === "logo_key" ? " Logo" : "二维码"), () => saveAssets({ [key]: null })),
        );
      left.append(box);
    };
    picker("机构 Logo", "logo_key", "已上传，点这里更换", "PNG / JPG，不超过 2MB");
    picker("招生二维码", "qr_key", "已上传，点这里更换", "微信或企业微信二维码，正方形，PNG / JPG，不超过 2MB");
    // 二维码旁文字（P6）：最多 12 个字，所有海报共用；还没上传过素材也可以先填。
    {
      const f = UI.field({ label: "二维码旁的文字", value: assets?.qr_caption || "" });
      f.input.maxLength = 12;
      f.input.placeholder = "扫码咨询试听";
      left.append(f.element, n("small", "最多 12 个字，所有海报共用", { class: "v-muted" }), button("保存文字", () => {
          const text = f.input.value.trim();
          if ([...text].length > 12) return notice("二维码旁的文字最多 12 个字");
          return saveAssets({ qr_caption: text });
        }));
    }
    // 右：招生物料
    const right = n("section", null, { class: "v-pr-gallery" });
    const all = data.items.filter((r) => r.preview);
    const head = n("div", null, { class: "v-pr-sec-head" });
    head.append(n("h2", "招生物料 " + all.length + " 张"));
    const big = n("div", null, { class: "v-panel v-pr-big" });
    const thumbs = n("div", null, { class: "v-pr-thumbs" });
    const made = [];
    let current = 0;
    const showBig = (i) => {
      current = i;
      const m = made[i];
      for (const [j, t] of [...thumbs.children].entries()) t.classList.toggle("is-on", j === i);
      big.replaceChildren();
      if (!m) return big.append(n("p", "正在合成…", { class: "v-muted" }));
      const img = n("img", null, { src: m.url, alt: m.row.title, class: "v-pr-bigimg" });
      const ops = n("div", null, { class: "v-pr-side-ops" });
      ops.append(
        button("下载这张", async () => (save(m.url, m.row.title + ".png"), event(m.row.id, m.row.preview.id, "download"))),
        button("分享", async () => (await share(m, m.row.title)) && event(m.row.id, m.row.preview.id, "save")),
        button("已保存", async () => (await event(m.row.id, m.row.preview.id, "save"), notice("已记录保存", "success"))),
      );
      big.append(img, ops, n("p", "“分享”在手机浏览器中调起系统分享，可直接发到微信；在微信里打开时请长按图片保存。", { class: "v-muted v-pr-note" }));
    };
    head.append(
      button(
        "一键下载全部（" + all.length + " 张）",
        async () => {
          for (const m of made.filter(Boolean)) {
            save(m.url, m.row.title + ".png");
            await event(m.row.id, m.row.preview.id, "download");
            await new Promise((r) => setTimeout(r, 400));
          }
        },
        "primary",
      ),
    );
    all.forEach((r, i) => {
      const t = n("button", null, { type: "button", class: "v-pr-thumb" });
      t.append(n("span", null, { class: "v-pr-thumb-img is-loading" }), n("strong", r.title), n("small", r.is_read ? "" : "新", { class: "v-muted" }));
      t.addEventListener("click", () => showBig(i));
      thumbs.append(t);
    });
    right.append(head);
    const body = n("div", null, { class: "v-pr-gallery-body" });
    body.append(big, thumbs);
    right.append(body);
    grid.append(left, right);
    c.append(grid);
    if (!all.length) big.append(n("p", "艺界星途还没有推送招生物料。", { class: "v-muted" }));
    for (const [i, r] of all.entries()) {
      try {
        made[i] = { ...(await compose(r.preview, ctx)), row: r };
        const slot = thumbs.children[i]?.querySelector(".v-pr-thumb-img");
        slot?.classList.remove("is-loading");
        slot?.append(n("img", null, { src: made[i].url, alt: "" }));
        if (i === current) showBig(i);
      } catch {}
    }
  }

  // ---------- 挂到原入口 ----------
  // ---------- 日常页面里的推送（今天页推荐卡、铃铛分组、招生“新 N”） ----------
  let pendingOpen = null;
  // 从今天页或铃铛打开某条推广内容：切到“推广中心”再打开详情，左侧菜单高亮正确。
  function openPromo(id) {
    const content = document.querySelector(".v-content");
    if (globalThis.location?.hash?.slice(1) === "enrol-promo" && content) return promoDetailV(content, id);
    pendingOpen = id;
    globalThis.location.hash = "enrol-promo";
  }
  function thumb(key, cls) {
    const box = n("span", null, { class: "v-pr-thumb" + (cls ? " " + cls : ""), "aria-hidden": "true" });
    if (key)
      load(key)
        .then((img) => img && box.append(n("img", null, { src: img.src, alt: "" })))
        .catch(() => {});
    else box.append(UI.icon("bell")), box.classList.add("is-icon");
    return box;
  }
  const whenShort = (v) => {
    if (v === undefined || v === null || v === "") return "";
    const d = dayOf(v);
    return (d === todayBJ() ? "今天" : d.slice(5)) + " " + hm(v);
  };
  // 今天页右栏的小卡片：一次一条；先占位、拿到内容再显示，不拖慢今天页。
  function recommend() {
    const box = n("section", null, { class: "v-panel v-pr-rec", hidden: "", "aria-label": "艺界星途推荐" });
    (async () => {
      let item;
      try {
        const early = globalThis.__promoRec;
        globalThis.__promoRec = null;
        item = (await (early || api("promo/recommend")))?.item;
      } catch {
        return;
      }
      if (!item) return;
      const body = n("div", null, { class: "v-pr-rec-body" });
      const tags = n("p", null, { class: "v-pr-rec-tags" });
      tags.append(n("span", item.reason === "deadline" ? "艺界星途推荐 · 即将截止申请" : "艺界星途推荐"));
      if (item.type === "course" && isFree(item)) tags.append(n("span", "免费", { class: "v-pr-free" }));
      body.append(tags, n("h3", item.title));
      const meta = [];
      if (item.first_start) meta.push(mdw(item.first_start) + " " + hm(item.first_start));
      if (item.type === "course") meta.push(item.format === "lecture" ? "线上讲座" : "线上");
      if (item.type === "course" && item.course_status === "recruiting" && item.apply_deadline) meta.push(deadlineText(item));
      if (meta.length) body.append(n("p", meta.join(" · "), { class: "v-pr-rec-meta" + (item.reason === "deadline" ? " is-soon" : "") }));
      if (item.summary) body.append(n("p", item.summary, { class: "v-pr-rec-sum" }));
      const ops = n("div", null, { class: "v-pr-rec-ops" });
      ops.append(
        button("看详情", () => openPromo(item.id), "primary"),
        button("不再提示", async () => {
          await api("promo/" + item.id + "/dismiss", "POST", {});
          box.classList.add("is-leaving");
          setTimeout(() => box.remove(), 220);
          notice("这条内容不再在今天页提示，可在“招生 · 推广中心”里随时查看", "success");
        }),
      );
      body.append(ops);
      box.append(thumb(item.cover || item.detail_image_key, "v-pr-thumb--rec"), body);
      box.hidden = false;
    })();
    return box;
  }
  // 左侧“招生”旁的“新 N”：来自艺界星途的未读条数（铃铛接口已按权限裁剪，没有推广权限时为 0）。
  function navBadge(data) {
    const count = (data?.items || []).filter((x) => x.source === "fengqin" && !x.is_read).length;
    for (const item of document.querySelectorAll('.v-nav [data-group="enrol"], .v-tabbar [data-group="enrol"]')) {
      item.querySelector(".v-nav-new")?.remove();
      if (count) (item.querySelector(".ui-button-face") || item).append(n("span", "新 " + count, { class: "v-nav-new" }));
    }
  }
  // 铃铛：分组“来自艺界星途 / 系统”。
  const oldMessages = systemMessages;
  async function messages(c, banner = false, offset = 0) {
    const panel = c?.classList?.contains("c1-message-panel");
    if (banner || !(panel || inPage(c))) return oldMessages(c, banner, offset);
    const data = await api("system-messages?offset=" + offset);
    const badge = document.querySelector(".c1-unread-badge");
    if (badge) {
      badge.textContent = String(data.unread_count || 0);
      badge.hidden = !data.unread_count;
    }
    navBadge(data);
    const items = data.items || [];
    c.replaceChildren();
    if (panel) c.classList.add("v-msgs");
    const head = n("div", null, { class: "v-msgs-head" });
    head.append(n(panel ? "h2" : "h1", "通知"), n("span", null, { class: "v-spacer" }));
    const unread = items.filter((x) => !x.is_read);
    if (unread.length)
      head.append(
        link("全部标为已读", async () => {
          for (const x of unread) await api("system-messages/" + x.id + "/read", "POST", {});
          await messages(c, false, offset);
        }),
      );
    c.append(head);
    const read = async (x) => {
      if (!x.is_read) await api("system-messages/" + x.id + "/read", "POST", {}).catch(() => {});
    };
    const group = (title, rows, render) => {
      if (!rows.length) return;
      const g = n("section", null, { class: "v-msgs-group" });
      g.append(n("h3", title));
      for (const x of rows) g.append(render(x));
      c.append(g);
    };
    group(
      "来自艺界星途",
      items.filter((x) => x.source === "fengqin"),
      (x) => {
        const b = n("button", null, { type: "button", class: "v-msg v-msg--fq" + (x.is_read ? "" : " is-unread") });
        const t = n("span", null, { class: "v-msg-text" });
        t.append(n("strong", x.title), n("small", [x.content, whenShort(x.starts_at)].filter(Boolean).join(" · ")));
        b.append(thumb(x.thumbnail_key), t, n("span", null, { class: "v-msg-dot", "aria-label": x.is_read ? "" : "未读" }));
        b.addEventListener("click", async () => {
          await read(x);
          if (panel) c.hidePopover?.();
          openPromo(x.id);
        });
        return b;
      },
    );
    group(
      "系统",
      items.filter((x) => x.source !== "fengqin"),
      (x) => {
        const b = n("button", null, { type: "button", class: "v-msg" + (x.is_read ? "" : " is-unread") });
        const t = n("span", null, { class: "v-msg-text" });
        t.append(n("strong", x.title));
        if (x.content) t.append(n("small", x.content, { class: "preserve-text" }));
        b.append(t, n("span", whenShort(x.starts_at), { class: "v-msg-time" }), n("span", null, { class: "v-msg-dot", "aria-label": x.is_read ? "" : "未读" }));
        b.addEventListener("click", async () => {
          if (x.is_read) return;
          await read(x);
          await messages(c, false, offset);
        });
        return b;
      },
    );
    if (!items.length) c.append(n("p", "暂无通知", { class: "v-empty-line" }));
    if (!panel) {
      if (offset) c.append(button("上一页", () => messages(c, false, offset - 200)));
      if (items.length >= 200) c.append(button("下一页", () => messages(c, false, offset + 200)));
    }
  }
  systemMessages = messages;
  const inPage = (c) => !!c?.closest?.(".v-content");
  const oldCenter = promoCenter,
    oldDetail = promoDetail;
  promoCenter = (c, type, offset) => (inPage(c) ? home(c, type) : oldCenter(c, type, offset));
  promoDetail = (c, id) => (inPage(c) ? promoDetailV(c, id) : oldDetail(c, id));
  globalThis.promoCenterV = home;
  globalThis.promoDetailV = promoDetailV;
  globalThis.promoOpenFromHomeV = openPromo;
  globalThis.yxPromoDrawAdjustablePhoto = drawAdjustablePhoto;
  globalThis.ChannelV2Promo = {
    home,
    promoCenterV: home,
    promoDetailV,
    promoOpenFromHomeV: openPromo,
    brandPage,
    assetsPage,
    compose,
    classNotice,
    recommend,
    navBadge,
    openPromo,
    openSelfPosterStudio,
    drawAdjustablePhoto,
    SELF_POSTER_TEMPLATES,
  };
})();

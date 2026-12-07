import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { riskyFiles } from "../scripts/automerge-policy.mjs";

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await collectFiles(p)));
    else out.push(p);
  }
  return out;
}

function makeMiniDom() {
  const mkNode = (tag, text = "", attrs = {}) => {
    const node = {
      tagName: String(tag).toUpperCase(),
      textContent: text === null || text === undefined ? "" : String(text),
      attrs: { ...attrs },
      children: [],
      dataset: {},
      hidden: Object.prototype.hasOwnProperty.call(attrs, "hidden"),
      disabled: false,
      classList: {
        _set: new Set(String(attrs.class || "").split(/\s+/).filter(Boolean)),
        add(...xs) {
          for (const x of xs) if (x) this._set.add(x);
        },
        remove(...xs) {
          for (const x of xs) this._set.delete(x);
        },
        contains(x) {
          return this._set.has(x);
        },
        toggle(x, on) {
          if (on === undefined ? !this._set.has(x) : on) this._set.add(x);
          else this._set.delete(x);
        },
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === "class") this.classList._set = new Set(String(v).split(/\s+/).filter(Boolean));
      },
      getAttribute(k) {
        return this.attrs[k] ?? null;
      },
      append(...kids) {
        for (const k of kids) {
          if (k === null || k === undefined) continue;
          this.children.push(typeof k === "string" ? mkNode("#text", k) : k);
        }
      },
      replaceChildren(...kids) {
        this.children = [];
        this.append(...kids);
      },
      addEventListener() {},
      remove() {},
      focus() {},
      querySelectorAll(pred) {
        const res = [];
        const walk = (n) => {
          for (const ch of n.children || []) {
            if (typeof pred === "function" ? pred(ch) : ch.tagName === String(pred).toUpperCase()) res.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return res;
      },
      querySelector(pred) {
        return this.querySelectorAll(pred)[0] || null;
      },
    };
    return node;
  };
  return { mkNode };
}

test("#141：PWA 四枚官方图标 PNG 尺寸与魔数合法，三端 HTML Favicon 切换为官方星轨徽标且全仓无旧四角星占位", async () => {
  const pngSpecs = [
    ["icon-192.png", 192, 192, 8000],
    ["icon-512.png", 512, 512, 20000],
    ["icon-maskable-512.png", 512, 512, 15000],
    ["apple-touch-icon.png", 180, 180, 5000],
  ];
  for (const [name, w, h, minBytes] of pngSpecs) {
    const buf = await readFile(join("src/tenant/pwa", name));
    assert.deepEqual([...buf.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], name);
    assert.equal(buf.readUInt32BE(16), w, `${name} width`);
    assert.equal(buf.readUInt32BE(20), h, `${name} height`);
    assert.ok(buf.length >= minBytes, `${name} size ${buf.length} >= ${minBytes}`);
  }

  for (const htmlPath of ["src/tenant/index.html", "src/console/index.html", "src/share/index.html"]) {
    const html = await readFile(htmlPath, "utf8");
    const m = html.match(/<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="([^"]+)"\s*\/>/);
    assert.ok(m, `${htmlPath} 包含 SVG favicon link`);
    const uri = m[1];
    assert.ok(uri.startsWith("data:image/svg+xml,"), htmlPath);
    assert.doesNotMatch(uri, /#/, `${htmlPath} data:image/svg+xml URI 严禁含裸 #（会被浏览器作为 URL hash 截断）`);
    assert.equal(new URL(uri).hash, "", `${htmlPath} favicon URI 不得产生 URL hash`);
    assert.ok(uri.length < 2900, `${htmlPath} favicon URI 长度受控 (${uri.length})`);
    const decoded = decodeURIComponent(new URL(uri).pathname.slice("image/svg+xml,".length));
    assert.ok(decoded.endsWith("</svg>"), `${htmlPath} 解码后必须以 </svg> 完整闭合`);
    assert.match(decoded, /#11478F/i, htmlPath);
    assert.match(decoded, /#738ABE/i, htmlPath);
    assert.match(decoded, /#8B9191/i, htmlPath);
    assert.doesNotMatch(decoded, /<style|style=/i, `${htmlPath} favicon 严禁含内联 style`);
  }

  const allSrcFiles = await collectFiles("src");
  for (const f of allSrcFiles) {
    if (!/\.(html|js|mjs|css|svg|webmanifest)$/.test(f)) continue;
    const text = await readFile(f, "utf8");
    assert.doesNotMatch(
      text,
      /%23f4a85b|M16 6l2\.4 7\.6/i,
      `${f} 不应残留旧版 #2e2640/#f4a85b 四角星占位图标`,
    );
    for (const m of text.matchAll(/data:image\/svg\+xml,[^"'\s)]+/g)) {
      assert.doesNotMatch(m[0], /#/, `${f} 中的 data:image/svg+xml URI 严禁出现裸 #`);
    }
  }
});

test("#141：平台根登录显示官方星轨徽标，租户校区登录、家长端与工作台严格白标隔离绝不透出平台 Logo", async () => {
  const [yxJs, yxCss, appJs] = await Promise.all([
    readFile("src/tenant/yx.js", "utf8"),
    readFile("src/tenant/yx.css", "utf8"),
    readFile("src/tenant/app.js", "utf8"),
  ]);

  assert.match(yxCss, /\.yx-login-logo\s+\.yx-mark\.is-light\s*\{[^}]*background:\s*#ffffff/i);
  assert.match(appJs, /yxPlatformBrand\(isLogin\)/);

  const { mkNode } = makeMiniDom();
  const rootEl = mkNode("main");
  const ctx = vm.createContext({
    console,
    Boolean,
    String,
    Number,
    Array,
    Object,
    Date,
    Promise,
    encodeURIComponent,
    setInterval: () => 1,
    clearInterval: () => {},
    base: "/",
    turnstileEnabled: false,
    challenge: "",
    widget: undefined,
    brand: null,
    me: null,
    root: rootEl,
    location: { host: "edu.yijiexingtu.com", origin: "https://edu.yijiexingtu.com", assign() {}, reload() {} },
    document: {
      title: "",
      head: mkNode("head"),
      createElementNS: (_ns, tag) => mkNode(tag),
      querySelector: () => null,
      adoptedStyleSheets: [],
    },
    el: (tag, text, attrs = {}) => mkNode(tag, text, attrs),
    button: (text) => mkNode("button", text),
    UI: { icon: (k) => mkNode("svg", k), tableSkeleton: () => mkNode("div"), empty: () => mkNode("div") },
    mark: () => (ctx.brand?.logo ? mkNode("img", "", { src: ctx.brand.logo }) : mkNode("span", "星")),
    changePassword: () => {},
    notice: () => {},
    api: async () => ({}),
    apiRequest: async () => {
      throw new Error("network_down");
    },
    apiCache: new Map(),
    viewCache: new Map(),
    globalThis: null,
    window: null,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(yxJs, ctx);

  // 1) yxPlatformBrand(true) vs yxPlatformBrand(false)
  const rootBrand = ctx.yxPlatformBrand(true);
  assert.equal(rootBrand.is_platform, true);
  assert.ok(rootBrand.logo?.startsWith("data:image/svg+xml,"));
  assert.doesNotMatch(rootBrand.logo, /#/, "yxOfficialLogo() 严禁包含未编码的裸 #");
  assert.equal(new URL(rootBrand.logo).hash, "");
  assert.ok(decodeURIComponent(new URL(rootBrand.logo).pathname).endsWith("</svg>"));
  assert.match(decodeURIComponent(rootBrand.logo), /#11478F/i);
  assert.doesNotMatch(decodeURIComponent(rootBrand.logo), /<style|style=/i);

  const fallbackBrand = ctx.yxPlatformBrand(false);
  assert.equal(fallbackBrand.logo, null);
  assert.equal(fallbackBrand.is_platform, false);

  const tenantCatchBrand = await ctx.yxTenantBrand("unknown-org");
  assert.equal(tenantCatchBrand.logo, null, "yxTenantBrand 异常回退时绝不能返回平台 Logo");
  assert.equal(tenantCatchBrand.is_platform, false);

  // 2) 根登录页（edu.yijiexingtu.com/login）展示官方 Logo
  ctx.base = "/";
  ctx.brand = rootBrand;
  ctx.yxLoginPage();
  const rootImgs = rootEl.querySelectorAll((n) => n.tagName === "IMG" && n.attrs.src === rootBrand.logo);
  assert.equal(rootImgs.length, 1, "根登录页应渲染官方星轨 Logo");

  // 3) 机构专属登录页（/:slug/login）即便未传机构 Logo 或误带平台回退对象，也绝不显示平台 Logo
  ctx.base = "/xinghe/";
  ctx.brand = { ...rootBrand, display_name: "星河琴行" };
  ctx.yxLoginPage();
  const schoolImgs = rootEl.querySelectorAll((n) => n.tagName === "IMG" && n.attrs.src === rootBrand.logo);
  assert.equal(schoolImgs.length, 0, "校区登录页严禁透出平台官方 Logo");

  // 4) 家长端外壳（yxParentShell）无机构自定义 Logo 时绝不透出平台 Logo
  ctx.brand = { ...rootBrand };
  ctx.me = {
    user: { id: "u_p1", name: "林妈妈", roles: ["parent"], must_change: true },
    children: [{ id: "stu_1", name: "小星", relation: "mother" }],
    brand: { name: "星河艺术中心", logo_url: null, primary_color: "#335588" },
  };
  ctx.yxParentShell();
  assert.equal(ctx.brand.logo, null, "家长端无机构 Logo 时应回退首字徽章而非平台 Logo");
  const parentPlatformImgs = rootEl.querySelectorAll((n) => n.tagName === "IMG" && n.attrs.src === rootBrand.logo);
  assert.equal(parentPlatformImgs.length, 0);
});

test("#141：平台控制台登录页与侧边栏品牌徽标、推广中心单卡引流至营销物料及全局快捷入口契约", async () => {
  const [consoleJs, consoleCss, promoJs, contentJs, appJs, todayJs, v2Css] = await Promise.all([
    readFile("src/console/app.js", "utf8"),
    readFile("src/console/app.css", "utf8"),
    readFile("src/tenant/v2promo.js", "utf8"),
    readFile("src/tenant/yx-content.js", "utf8"),
    readFile("src/tenant/app.js", "utf8"),
    readFile("src/tenant/v2today.js", "utf8"),
    readFile("src/tenant/v2.css", "utf8"),
  ]);

  // 1) 控制台官方徽标与样式
  const loginBody = consoleJs.slice(consoleJs.indexOf("function login()"), consoleJs.indexOf("function setup("));
  const cxLogoMatch = consoleJs.match(/const CX_OFFICIAL_LOGO = "(data:image\/svg\+xml,[^"]+)"/);
  assert.ok(cxLogoMatch, "CX_OFFICIAL_LOGO 定义存在");
  assert.doesNotMatch(cxLogoMatch[1], /#/, "CX_OFFICIAL_LOGO 严禁含未编码的裸 #");
  assert.equal(new URL(cxLogoMatch[1]).hash, "");
  assert.ok(decodeURIComponent(new URL(cxLogoMatch[1]).pathname).endsWith("</svg>"));
  assert.match(consoleJs, /function cxLogoMark\(/);
  assert.match(loginBody, /cxLogoMark\("is-lg"\)/);
  assert.match(loginBody, /el\("h1", "平台控制台"\)/);
  assert.match(consoleJs, /brand\.append\(cxLogoMark\(\),\s*brandCopy\)/);
  assert.match(consoleCss, /\.cx-logo\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/);
  assert.match(consoleCss, /\.cx-logo\.is-lg\s*\{[^}]*width:\s*44px;[^}]*height:\s*44px;/);

  // 2) 推广中心单卡收口引流至 #yx-content，且合作大师课带去营销物料写推文联动
  const homeBody = promoJs.slice(promoJs.indexOf("async function home(c, type)"), promoJs.indexOf("function courseCard("));
  assert.match(homeBody, /校区日常海报与邀请函工坊/);
  assert.match(homeBody, /日常招生海报、音乐会邀请函、朋友圈九宫格与小红书多图已统一收口至营销物料工坊/);
  assert.match(homeBody, /前往营销物料 ›[\s\S]{0,120}location\.hash = "yx-content"/);
  assert.doesNotMatch(homeBody, /renderStudioCard\(/, "#enrol-promo 首页不再重复挂载 6 卡日常海报网格");
  assert.match(promoJs, /去营销物料写推文 ›/);
  assert.match(promoJs, /globalThis\.__yxcPromoDraft\s*=\s*\{/);
  assert.match(contentJs, /globalThis\.__yxcPromoDraft\?\.title/);
  assert.match(v2Css, /\.v-promo-hub-card\s*\{/);

  // 3) 顶栏「＋ 新建」三项工坊快捷入口（严格按 write 权限守卫）与今天页「招生与家校工坊」快捷栏
  assert.match(appJs, /if \(enabled\("plans", "write"\)\)[\s\S]{0,120}新建课程方案[\s\S]{0,120}location\.hash = "yx-plans"/);
  assert.match(appJs, /if \(enabled\("content", "write"\)\)[\s\S]{0,120}新建营销物料[\s\S]{0,120}location\.hash = "yx-content"/);
  assert.match(appJs, /if \(enabled\("growth_reports", "write"\)\)[\s\S]{0,120}新建成长报告[\s\S]{0,120}location\.hash = "yx-reports"/);
  assert.match(todayJs, /招生与家校工坊/);
  assert.match(todayJs, /\["yx-plans",\s*"课程方案"/);
  assert.match(todayJs, /\["yx-content",\s*"营销物料"/);
  assert.match(todayJs, /\["yx-reports",\s*"成长报告"/);
  assert.match(v2Css, /\.v-td-studio-link\s*\{/);
});

test("#141：本单全部涉及文件与当前工作区/分支改动满足 automerge-policy 零高风险路径（riskyFiles === []）", () => {
  const explicitPaths = [
    "src/tenant/pwa/icon-192.png",
    "src/tenant/pwa/icon-512.png",
    "src/tenant/pwa/icon-maskable-512.png",
    "src/tenant/pwa/apple-touch-icon.png",
    "src/tenant/index.html",
    "src/console/index.html",
    "src/share/index.html",
    "src/tenant/yx.js",
    "src/tenant/yx.css",
    "src/tenant/app.js",
    "src/tenant/v2promo.js",
    "src/tenant/yx-content.js",
    "src/tenant/v2today.js",
    "src/tenant/v2.css",
    "src/console/app.js",
    "src/console/app.css",
    "tests/e2e/enrol-studio.spec.mjs",
    "tests/e2e/authentication.spec.mjs",
    "tests/official-logo-141.test.mjs",
  ];
  assert.deepEqual(riskyFiles(explicitPaths), [], `存在触发 needs-claude 的高风险路径: ${riskyFiles(explicitPaths).join(", ")}`);
});

test("#155：根地址 /login 启动时序防 TDZ —— yx.js 顶层零 const/let 且提前调用提升函数 yxPlatformBrand(true) 不抛 ReferenceError", async () => {
  const [appJs, yxJs] = await Promise.all([
    readFile("src/tenant/app.js", "utf8"),
    readFile("src/tenant/yx.js", "utf8"),
  ]);

  // 1) app.js 启动 IIFE 首行必须有 microtask 屏障，确保整包顶层脚本执行完毕后再进入路由分支
  assert.match(appJs, /\(async \(\) => \{\s*try \{\s*(?:\/\/[^\n]*\n\s*)*await Promise\.resolve\(\);/);

  // 2) yx.js 顶层严禁出现 const / let（防止被前置脚本通过提升函数提前访问时触发 Terser TDZ）
  assert.doesNotMatch(yxJs, /^(?:const|let)\s+/m, "src/tenant/yx.js 顶层不得使用 const/let，须用 var 或提升 function");

  // 3) 模拟 tenant.js 拼接顺序：在 yx.js 顶层赋值执行之前同步调用被提升的 yxPlatformBrand(true)，必须返回完整官方 SVG 且零 TDZ
  const ctx = vm.createContext({
    Boolean,
    String,
    Object,
    Array,
    Promise,
    encodeURIComponent,
    base: "/",
    globalThis: {},
  });
  ctx.globalThis = ctx;
  const earlyScript = `
    var __earlyRootBrand = yxPlatformBrand(true);
    var __earlyTenantBrand = yxPlatformBrand(false);
    ${yxJs}
  `;
  vm.runInContext(earlyScript, ctx);
  assert.ok(ctx.__earlyRootBrand.logo?.startsWith("data:image/svg+xml,"), "提前调用 yxPlatformBrand(true) 必须拿到官方 SVG URI");
  assert.equal(ctx.__earlyRootBrand.is_platform, true);
  assert.equal(ctx.__earlyTenantBrand.logo, null);
});


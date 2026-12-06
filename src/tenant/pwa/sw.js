// 艺界星途 CRM · Service Worker（多租户安全 PWA 外壳）
// - 带版本号的 /assets/* 走缓存优先（内容变更即换版本号，可安全长期缓存）。
// - 机构页面导航（/:slug/app/、/:slug/login、/app/、/login）走网络优先 + 3.5s 超时回退缓存外壳。
// - /api/*、/console/*、/s/*、/share/*、/p/* 一律不拦截不缓存，绝不缓存任何个人业务数据。
// 构建时 scripts/build.mjs 会替换 VERSION 与 SHELL。
const VERSION = "dev";
const SHELL = /*SHELL*/ [] /*END*/;
const ASSET_CACHE = "yjxt-assets-" + VERSION;
const PAGE_CACHE = "yjxt-pages-" + VERSION;
const NAV_TIMEOUT = 3500;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(ASSET_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) =>
                k.startsWith("yjxt-") && k !== ASSET_CACHE && k !== PAGE_CACHE,
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "CLEAR_PAGES") {
    event.waitUntil(caches.delete(PAGE_CACHE).catch(() => {}));
  }
});

const offlinePage = (retryHref = "/app/") =>
  new Response(
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#1b1528"><title>艺界星途</title><style>' +
      "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f3eff7;color:#1b1528;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif}" +
      "main{text-align:center;padding:32px;background:rgba(255,255,255,.86);border-radius:16px;border:1px solid rgba(75,56,105,.12);max-width:360px}h1{font-size:20px;margin:0 0 8px}p{margin:0 0 24px;color:#6b6280;font-size:15px}" +
      "a{display:inline-block;padding:11px 30px;border-radius:10px;background:#3e2e5c;color:#fff;text-decoration:none;font-size:15px;font-weight:500}" +
      '</style></head><body><main><h1>网络不可用</h1><p>当前处于离线状态，请检查网络后重试</p><a href="' +
      retryHref +
      '">重试</a></main></body></html>',
    {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      },
    },
  );

function shellKey(pathname) {
  if (pathname === "/login") return "/login";
  if (pathname === "/app" || pathname.startsWith("/app/")) return "/app/";
  const m = pathname.match(/^\/([a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9])\/(login|app(?:\/.*)?)$/);
  if (!m) return null;
  return m[2] === "login" ? `/${m[1]}/login` : `/${m[1]}/app/`;
}

async function navigate(event, key) {
  const request = event.request;
  const cache = await caches.open(PAGE_CACHE);
  const network = fetch(request).then((response) => {
    if (
      response.ok &&
      response.status === 200 &&
      response.type === "basic" &&
      !response.redirected
    ) {
      cache.put(key, response.clone()).catch(() => {});
    }
    return response;
  });
  network.catch(() => {});
  const cached = await cache.match(key);
  if (!cached) return network.catch(() => offlinePage(key));
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => resolve(cached), NAV_TIMEOUT);
  });
  try {
    return await Promise.race([network, slow]);
  } catch {
    return cached;
  } finally {
    clearTimeout(timer);
  }
}

async function asset(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function unversionedAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && response.status === 200) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    const hit = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("/api/") ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.startsWith("/console") ||
    url.pathname.startsWith("/s/") ||
    url.pathname.startsWith("/share") ||
    url.pathname.startsWith("/p/")
  ) {
    return;
  }
  if (url.pathname.startsWith("/assets/")) {
    const immutable = url.searchParams.has("v") || /\.(?:png|svg|webmanifest)$/i.test(url.pathname);
    event.respondWith(immutable ? asset(request) : unversionedAsset(request));
    return;
  }
  if (request.mode === "navigate") {
    const key = shellKey(url.pathname);
    if (key) event.respondWith(navigate(event, key));
  }
});

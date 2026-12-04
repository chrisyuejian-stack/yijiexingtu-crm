import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fixture } from "./support.mjs";
import { setup } from "./fixtures-credit.mjs";
import { adminCall } from "./fixtures-admin.mjs";
import { loadAssets } from "../platform/assets.mjs";

test("PWA 清单与 Service Worker 静态安全契约（不缓存 API、清单、控制台或分享页，支持登出清缓存）", async () => {
  const manifest = JSON.parse(
    await readFile("src/tenant/pwa/manifest.webmanifest", "utf8"),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "/");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);
  assert.ok(manifest.icons.some((x) => x.sizes === "192x192"));
  assert.ok(manifest.icons.some((x) => x.sizes === "512x512" && x.purpose === "maskable"));

  const sw = await readFile("src/tenant/pwa/sw.js", "utf8");
  assert.match(sw, /url\.pathname\.includes\("\/api\/"\)/);
  assert.match(sw, /url\.pathname\.endsWith\("\/manifest\.webmanifest"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/console"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/s\/"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/share"\)/);
  assert.match(sw, /CLEAR_PAGES/);
  assert.match(sw, /!response\.redirected/);
});

test("PWA 根路由响应：/manifest.webmanifest、/sw.js（含 Service-Worker-Allowed）与图标", async () => {
  const f = await fixture();
  try {
    const base = "https://" + f.env.TENANT_HOST;
    const mf = await f.request(base + "/manifest.webmanifest");
    assert.equal(mf.status, 200);
    assert.equal(mf.headers.get("cache-control"), "no-cache");
    assert.match(mf.headers.get("content-type"), /^application\/manifest\+json/);
    const parsed = JSON.parse(await mf.text());
    assert.equal(parsed.display, "standalone");
    assert.equal(parsed.start_url, "/app/");

    const sw = await f.request(base + "/sw.js");
    assert.equal(sw.status, 200);
    assert.equal(sw.headers.get("cache-control"), "no-cache");
    assert.equal(sw.headers.get("service-worker-allowed"), "/");
    const swText = await sw.text();
    assert.match(swText, /yjxt-assets-/);
    if (process.env.TEST_BUNDLE === "1") {
      assert.doesNotMatch(swText, /const VERSION = "dev";/);
      assert.match(swText, /\/assets\/tenant\.js\?v=[a-f0-9]{12}/);
      const assets = await loadAssets("dist");
      const assetMf = await assets.fetch(new Request("https://x/manifest.webmanifest"));
      assert.match(assetMf.headers.get("content-type"), /^application\/manifest\+json/);
      const assetIcon = await assets.fetch(new Request("https://x/assets/icon-192.png"));
      assert.equal(assetIcon.headers.get("content-type"), "image/png");
    }

    const icon = await f.request(base + "/assets/icon-192.png");
    assert.equal(icon.status, 200);
    const bytes = new Uint8Array(await icon.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);

    const postSw = await f.request(base + "/sw.js", { method: "POST" });
    assert.equal(postSw.status, 404);
  } finally {
    f.restore?.();
  }
});

test("PWA 多租户隔离：按机构返回独立 start_url/scope/品牌色，应用页开启 manifest-src/worker-src，停用或未知机构 404", async () => {
  const f = await fixture();
  try {
    const a = await setup(f, 1, "alpha-music");
    const b = await setup(f, 2, "beta-art");
    const base = "https://" + f.env.TENANT_HOST;

    const brandRes = await adminCall(
      f,
      "tenants/" + a.t.id + "/brand",
      "PUT",
      {
        display_name: "星途阿尔法音乐中心",
        theme_color: "#4a326f",
        welcome_text: "欢迎",
        logo: null,
        consultant_qr: null,
        login_bg: null,
        version: 1,
      },
    );
    assert.equal(brandRes.status, 200, brandRes.text);

    const slugA = a.t.slug;
    const slugB = b.t.slug;

    const mfA = await f.request(`${base}/${slugA}/manifest.webmanifest`);
    assert.equal(mfA.status, 200);
    assert.equal(mfA.headers.get("cache-control"), "no-cache");
    assert.match(mfA.headers.get("content-type"), /^application\/manifest\+json/);
    const jsonA = JSON.parse(await mfA.text());
    assert.equal(jsonA.name, "星途阿尔法音乐中心");
    assert.equal(jsonA.theme_color, "#4a326f");
    assert.equal(jsonA.start_url, `/${slugA}/app/`);
    assert.equal(jsonA.id, `/${slugA}/app/`);
    assert.equal(jsonA.scope, `/${slugA}/`);

    const headA = await f.request(`${base}/${slugA}/manifest.webmanifest`, { method: "HEAD" });
    assert.equal(headA.status, 200);
    assert.equal(await headA.text(), "");

    const mfB = await f.request(`${base}/${slugB}/manifest.webmanifest`);
    assert.equal(mfB.status, 200);
    const jsonB = JSON.parse(await mfB.text());
    assert.equal(jsonB.start_url, `/${slugB}/app/`);
    assert.equal(jsonB.scope, `/${slugB}/`);
    assert.notEqual(jsonB.name, jsonA.name);

    const appPage = await f.request(`${base}/${slugA}/app/`, {
      headers: { Cookie: "channel_session=" + a.token },
    });
    assert.equal(appPage.status, 200);
    const appCsp = appPage.headers.get("content-security-policy") || "";
    assert.match(appCsp, /manifest-src 'self'/);
    assert.match(appCsp, /worker-src 'self'/);

    const missing = await f.request(base + "/no-such-school/manifest.webmanifest");
    assert.equal(missing.status, 404);

    f.db.raw.prepare("UPDATE tenants SET status='paused' WHERE id=?").run(b.t.id);
    const paused = await f.request(`${base}/${slugB}/manifest.webmanifest`);
    assert.equal(paused.status, 404);
  } finally {
    f.restore?.();
  }
});

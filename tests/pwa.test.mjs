import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fixture } from "./support.mjs";

test("PWA 清单与 Service Worker 静态安全契约（不缓存 API、控制台或分享页）", async () => {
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
  assert.match(sw, /url\.pathname\.startsWith\("\/console"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/s\/"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/share"\)/);
  assert.match(sw, /!response\.redirected/);
});

test("PWA 路由响应：/manifest.webmanifest、/sw.js（含 Service-Worker-Allowed）与图标", async () => {
  const f = await fixture();
  try {
    const base = "https://" + f.env.TENANT_HOST;
    const mf = await f.request(base + "/manifest.webmanifest");
    assert.equal(mf.status, 200);
    assert.equal(mf.headers.get("cache-control"), "no-cache");
    const parsed = JSON.parse(await mf.text());
    assert.equal(parsed.display, "standalone");

    const sw = await f.request(base + "/sw.js");
    assert.equal(sw.status, 200);
    assert.equal(sw.headers.get("cache-control"), "no-cache");
    assert.equal(sw.headers.get("service-worker-allowed"), "/");
    const swText = await sw.text();
    assert.match(swText, /yjxt-assets-/);
    if (process.env.TEST_BUNDLE === "1") {
      assert.doesNotMatch(swText, /const VERSION = "dev";/);
      assert.match(swText, /\/assets\/tenant\.js\?v=[a-f0-9]{12}/);
    }

    const icon = await f.request(base + "/assets/icon-192.png");
    assert.equal(icon.status, 200);
    const bytes = new Uint8Array(await icon.arrayBuffer());
    assert.deepEqual([...bytes.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);

    const postSw = await f.request(base + "/sw.js", { method: "POST" });
    assert.equal(postSw.status, 404);
  } finally {
    await f.cleanup?.();
  }
});

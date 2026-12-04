import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const sw = await readFile(new URL("../src/tenant/pwa/sw.js", import.meta.url), "utf8");
const shellKey = vm.runInNewContext(
  sw.slice(sw.indexOf("function shellKey"), sw.indexOf("async function navigate")) + "\nshellKey;",
);

test("PWA 页面缓存键按机构路径分开，API/清单/控制台/分享不进外壳缓存", () => {
  assert.equal(shellKey("/alpha-music/app/"), "/alpha-music/app/");
  assert.equal(shellKey("/alpha-music/app/finance"), "/alpha-music/app/");
  assert.equal(shellKey("/beta-art/app/"), "/beta-art/app/");
  assert.notEqual(shellKey("/alpha-music/app/"), shellKey("/beta-art/app/"));
  assert.equal(shellKey("/alpha-music/login"), "/alpha-music/login");
  assert.notEqual(shellKey("/login"), shellKey("/alpha-music/login"));
  assert.equal(shellKey("/app/"), "/app/");
  assert.notEqual(shellKey("/app/"), shellKey("/alpha-music/app/"));
  for (const path of [
    "/api/c3/report/earned",
    "/alpha-music/api/c3/report/earned",
    "/alpha-music/manifest.webmanifest",
    "/manifest.webmanifest",
    "/console",
    "/s/token",
    "/share/x",
    "/p/parent",
    "/alpha-music/sw.js",
  ]) assert.equal(shellKey(path), null, path);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(sw, /url\.pathname\.includes\("\/api\/"\)/);
  assert.match(sw, /url\.pathname\.endsWith\("\/manifest\.webmanifest"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/console"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/s\/"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/share"\)/);
  assert.match(sw, /url\.pathname\.startsWith\("\/p\/"\)/);
  assert.match(sw, /CLEAR_PAGES/);
  assert.match(sw, /!response\.redirected/);
});

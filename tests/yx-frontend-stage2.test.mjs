// 阶段 2 前端接入（Claude）：根地址页面路由、me 的机构代号、前端源码安全约束。
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixture } from './support.mjs';
import { schoolFixture } from './fixtures-school.mjs';
import { tenantAssets } from '../scripts/frontend-bundle.mjs';

const PASSWORD = 'PhaseTwoSecure9';
const get = (f, url, cookie) => f.request(url, { headers: cookie ? { Cookie: cookie } : {}, redirect: 'manual' });

test('YXF 根地址：/ 转到 /login；/login 与 /app 给前端外壳（基础路径 /），未知路径仍 404', async () => {
  const f = await fixture();
  try {
    const home = await get(f, 'https://school.test/');
    assert.equal(home.status, 302);
    assert.equal(home.headers.get('location'), '/login');
    for (const path of ['/login', '/app', '/app/', '/app/students']) {
      const page = await get(f, 'https://school.test' + path);
      assert.equal(page.status, 200, path);
      const html = await page.text();
      assert.match(html, /<meta name="tenant-base" content="\/"/, path);
      assert.match(html, /<title>艺界星途<\/title>/, path);
      assert.ok(!html.includes('教务管理系统'), path);
      assert.ok(!html.includes('__BASE__'));
    }
    for (const path of ['/app/unknown-page', '/login/extra', '/console', '/console.html'])
      assert.equal((await get(f, 'https://school.test' + path)).status, 404, path);
    const missing = await get(f, 'https://school.test/no-such-page');
    assert.equal(missing.status, 404);
    const missingHtml = await missing.text();
    assert.match(missingHtml, /页面不存在，或该机构暂不可用/);
    assert.match(missingHtml, /艺界星途/);
    assert.match(missingHtml, /href="\/login"/);
    assert.match(missingHtml, /回到登录/);
  } finally {
    f.restore();
  }
});

test('YXF 根会话的 me 带机构代号，供前端取品牌；机构路径的 me 同样带', async () => {
  const f = await fixture();
  try {
    const s = await schoolFixture(f, 'yxf-me');
    const login = await f.request('https://school.test/api/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://school.test', 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '13911112222', password: PASSWORD, turnstile: 'fixture-valid' }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get('set-cookie').split(';')[0];
    const me = await (await get(f, 'https://school.test/api/me', cookie)).json();
    assert.equal(me.tenant_slug, s.t.slug);
    assert.equal(me.api_base, '/api');
    const brand = await (await get(f, 'https://school.test/api/public/tenant-brand?slug=' + s.t.slug)).json();
    assert.equal(brand.name, s.t.name);
    const path = await (await get(f, 'https://school.test/' + s.t.slug + '/api/me', 'channel_session=' + s.token)).json();
    assert.equal(path.tenant_slug, s.t.slug);
    const schoolMissing = await get(f, 'https://school.test/' + s.t.slug + '/no-such-page');
    const unknownMissing = await get(f, 'https://school.test/unknown-school/login');
    const schoolHtml = await schoolMissing.text();
    assert.equal(schoolMissing.status, 404);
    assert.equal(schoolHtml, await unknownMissing.text());
    assert.match(schoolHtml, /href="\/login"/);
  } finally {
    f.restore();
  }
});

test('YXF 新增前端文件无 HTML 注入汇、内联事件或动态执行，并已进入机构端打包', async () => {
  for (const file of ['src/tenant/yx.js', 'src/tenant/yx-settings.js', 'src/tenant/yx-plans.js', 'src/tenant/yx-plan2.js', 'src/tenant/yx-home.js', 'src/tenant/yx-ai.js', 'src/tenant/yx-content.js', 'src/tenant/yx-growth.js', 'src/tenant/yx-reports.js', 'src/tenant/v2ch.js']) {
    const source = await readFile(file, 'utf8');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new\s+Function\s*\(/.test(source), file);
    assert.ok(!/style\s*=\s*["']/.test(source), file + ' 不写内联 style 属性（CSP 不允许）');
  }
  const assets = await tenantAssets();
  assert.ok(assets.js.includes('function yxLoginPage('));
  assert.ok(assets.js.includes('async function yxSettingsSection('));
  assert.ok(assets.js.includes('async function yxPlanEditor('));
  assert.ok(assets.js.includes('async function yxContentEditor('));
  assert.ok(assets.js.includes('async function yxAi('));
  assert.ok(assets.js.includes('async function yxFeedbackEditor('));
  assert.ok(assets.js.includes('async function yxReportEditor('));
  // 分享页 /s/{token} 复用机构端脚本：启动时先进入 yxSharePage，不请求 me、不进登录页。
  const appSource = await readFile('src/tenant/app.js', 'utf8');
  assert.match(appSource, /if \(\/\^\\\/s\\\/\[\^\/\]\+\$\/\.test\(location\.pathname\) && typeof yxSharePage === "function"\) return yxSharePage\(\);\n    const isLogin/);
  assert.ok(assets.css.includes('.yx-login'));
  const consoleSource = await readFile('src/console/app.js', 'utf8');
  assert.ok(consoleSource.includes('async function yxOpsPanel('));
});


test('G-01：根登录口号为中文，登录页标签用艺界星途或机构名', async () => {
  const html = await readFile('src/tenant/index.html', 'utf8');
  assert.match(html, /<title>艺界星途<\/title>/);
  assert.equal(html.includes('教务管理系统'), false);
  const yx = await readFile('src/tenant/yx.js', 'utf8');
  assert.equal(yx.includes('For music'), false);
  assert.match(yx, /面向音乐与艺术培训机构/);
  assert.match(yx, /yxPageTitle\(isRoot \? "艺界星途" : brand\?\.display_name\)/);
  const start = yx.indexOf('function yxPageTitle(');
  const end = yx.indexOf('\nfunction ', start + 1);
  assert.ok(start >= 0 && end > start);
  const titles = [];
  runInNewContext(yx.slice(start, end) + '\nyxPageTitle("星途琴行");\nyxPageTitle("  ");\nyxPageTitle("");', {
    document: { set title(value) { titles.push(value); } },
  });
  assert.deepEqual(titles, ['星途琴行', '艺界星途', '艺界星途']);
});

test('YXF 旧壳无 yx.js 时 hash 导航仍可渲染；有清理函数时先清理再渲染', async () => {
  const source = await readFile('src/tenant/app.js', 'utf8');
  const start = source.indexOf('globalThis.addEventListener?.("hashchange", () => {');
  assert.ok(start >= 0);
  const end = source.indexOf('\n  });', start);
  assert.ok(end > start);
  const code = source.slice(start, end + '\n  });'.length);
  for (const withCleanup of [false, true]) {
    const calls = []; let handler;
    const context = { globalThis: { location: { hash: '#yx-plans' }, addEventListener(name, fn) { assert.equal(name, 'hashchange'); handler = fn; } }, render(hash) { calls.push(hash); } };
    if (withCleanup) context.yxDisposeEditors = () => calls.push('cleanup');
    runInNewContext(code, context);
    assert.doesNotThrow(() => handler());
    assert.deepEqual(calls, withCleanup ? ['cleanup', 'yx-plans'] : ['yx-plans']);
  }
});

test('YXF 登录页钩子经 Terser 顶层混淆后仍可进入 yxLoginPage，且改密同样通知 SW 清页缓存', async () => {
  const [appSource, yxSource, terserCode] = await Promise.all([
    readFile('src/tenant/app.js', 'utf8'),
    readFile('src/tenant/yx.js', 'utf8'),
    readFile('scripts/vendor/terser-5.44.1.cjs', 'utf8'),
  ]);
  assert.ok(appSource.includes('if (typeof yxLoginPage === "function") return yxLoginPage();'));
  assert.ok(!appSource.includes('if (globalThis.yxLoginPage)'));
  assert.match(appSource, /\(path === "logout" \|\| path === "password"\)/);
  assert.ok(yxSource.includes('globalThis.yxLoginPage = yxLoginPage;'));

  const terserCtx = { console };
  runInNewContext(terserCode, terserCtx);
  const loginHead = appSource.slice(
    appSource.indexOf('async function login() {'),
    appSource.indexOf('  root.replaceChildren();', appSource.indexOf('async function login() {'))
  ) + '  return "legacy";\n}\n';
  const yxStub = 'function yxLoginPage() { return "yx-branded"; }\nglobalThis.yxLoginPage = yxLoginPage;\n';
  const minified = await terserCtx.Terser.minify(loginHead + yxStub + 'globalThis.__testLogin = login;', {
    module: true,
    compress: { passes: 2 },
    mangle: { toplevel: true },
  });
  const runtime = { globalThis: null };
  runtime.globalThis = runtime;
  runInNewContext(minified.code, runtime);
  assert.equal(await runtime.__testLogin(), 'yx-branded');
  assert.equal(typeof runtime.yxLoginPage, 'function');

  const distBundle = await readFile('dist/assets/tenant.js', 'utf8').catch(() => null);
  if (distBundle) {
    assert.ok(distBundle.includes('yxLoginPage'), 'dist/assets/tenant.js 应保留 globalThis.yxLoginPage 导出');
    assert.ok(!distBundle.includes('globalThis.yxLoginPage)return'), '不应残留未赋值的裸 globalThis.yxLoginPage 判断');
  }
});


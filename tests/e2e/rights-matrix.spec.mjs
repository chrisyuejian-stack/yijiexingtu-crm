import {test,expect} from '@playwright/test';
import {createHarness} from './helpers.mjs';
import {exposed} from './finance-helpers.mjs';

test('SCN-010 权限矩阵财务列可横滑操作，关闭方案后财务不再有招生入口',async({browser,request},info)=>{
 const h=await createHarness(browser,request,info,'rights',['supervisor','finance']);
 try{
  const p=await h.go('supervisor');
  await p.goto(`/${h.manifest.slug}/app/#settings-rights`);
  await expect(p.locator('.v-content')).toHaveAttribute('data-route','settings-rights');
  await expect(p.locator('.v-content')).toHaveAttribute('aria-busy','false');
  await expect(p.locator('.v-rg')).toContainText('系统固定');
  const box=p.getByRole('checkbox',{name:'财务 · 课程方案 · 查看',exact:true});await expect(box).toBeChecked();
  await box.scrollIntoViewIfNeeded();await exposed(box,info,'财务列可见且未被遮挡');
  const geometry=await p.locator('.v-rg-table').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth,page:document.documentElement.scrollWidth,viewport:innerWidth}));
  expect(geometry.page).toBeLessThanOrEqual(geometry.viewport+1);
  if(info.project.name==='mobile')expect(geometry.scroll).toBeGreaterThan(geometry.client);
  await box.uncheck();
  await p.getByRole('button',{name:'保存 1 项修改',exact:true}).click();
  const [saved]=await Promise.all([
   p.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/api/rights')&&r.request().method()==='PUT'),
   p.getByRole('dialog').getByRole('button',{name:'确认',exact:true}).click(),
  ]);expect(saved.status()).toBe(200);
  const fp=h.actors.finance.page,account=h.manifest.loginAccounts.finance;
  // Remove the harness-only root-path cookie; real login sets the tenant-path cookie.
  await h.actors.finance.context.clearCookies();
  await fp.goto(`/${h.manifest.slug}/login`);
  await fp.getByLabel('手机号',{exact:true}).fill(account.phone);
  await fp.getByLabel('密码',{exact:true}).fill(account.password);
  const [login]=await Promise.all([
   fp.waitForResponse(r=>/\/api\/(?:auth\/)?login$/.test(new URL(r.url()).pathname)&&r.request().method()==='POST'),
   fp.getByRole('button',{name:'登录',exact:true}).click(),
  ]);expect(login.status()).toBe(200);
  await expect(fp.locator('.v-content')).toHaveAttribute('aria-busy','false');
  await expect(fp.getByRole('button',{name:'招生',exact:true})).toHaveCount(0);
  const me=await fp.evaluate(async path=>(await fetch(path)).json(),`/${h.manifest.slug}/api/me`);expect(me.capabilities.plans.read).toBe(false);
  expect((await h.state()).roleRights).toContainEqual({role:'finance',module:'plans',action:'read',allowed:0});
  await h.shot('finance','取消方案查看后没有招生入口');await h.healthy();
 }finally{await h.close();}
});

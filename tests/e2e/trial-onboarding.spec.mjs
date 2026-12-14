import {test,expect} from '@playwright/test';
import {fixture} from '../support.mjs';
import {ops} from '../fixtures-platform.mjs';
import {createHash} from 'node:crypto';

const ROOT='https://school.test',CONSOLE='https://console.school.test';
const unavailable='暂时无法开通，请核对邀请码或稍后再试';
const widths=[{width:390,height:844},{width:834,height:1194},{width:1194,height:834},{width:1440,height:900}];
async function harness(browser,info){
  const f=await fixture(),contexts=[],calls=[],errors=[];f.env.TURNSTILE_MODE='off';f.env.ACCESS_MODE='off';
  const context=async(extra={})=>{
    const ctx=await browser.newContext({viewport:info.project.use.viewport,hasTouch:true,ignoreHTTPSErrors:true,locale:'zh-CN',timezoneId:'Asia/Shanghai',...extra});contexts.push(ctx);
    await ctx.route('**/*',async route=>{
      const req=route.request(),url=new URL(req.url());if(!['school.test','console.school.test'].includes(url.hostname))return route.abort();
      const headers=await req.allHeaders();headers['cf-connecting-ip']='trial-e2e-'+contexts.indexOf(ctx);
      if(url.pathname.includes('/api/'))calls.push({path:url.pathname,method:req.method(),body:req.postDataJSON(),url:req.url()});
      const res=await f.request(req.url(),{method:req.method(),headers,body:['GET','HEAD'].includes(req.method())?undefined:req.postDataBuffer()});
      if(url.pathname==="/api/trial/redeem")calls.at(-1).response=await res.clone().json();
      await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
    });return ctx;
  };
  const page=async(extra)=>{const ctx=await context(extra),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));return p;};
  const invite=async(data={})=>{const r=await ops(f,'trial-invites','POST',{note:'控制台内部备注，不公开',...data});expect(r.status).toBe(201);return r.body;};
  const close=async()=>{for(const ctx of contexts)await ctx.close();f.restore();expect(errors).toEqual([]);};
  return {f,context,page,invite,calls,close};
}
async function fill(p,phone='13976543210'){
  await p.getByLabel('机构名称',{exact:true}).fill('手机体验机构');await p.getByLabel('你的姓名',{exact:true}).fill('体验主管');
  await p.getByLabel('手机号',{exact:true}).fill(phone);await p.getByLabel('密码',{exact:true}).fill('StageSecure9Z');
}
const guide=p=>p.locator('[data-trial-guide]');
async function hitTabs(p){
  expect(await p.locator('.v-tabbar .v-tab').evaluateAll(tabs=>tabs.filter(t=>t.getBoundingClientRect().width).every(t=>{const r=t.getBoundingClientRect();return t.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}))).toBeTruthy();
}

for(const viewport of widths)test(`SCN-172 ${viewport.width}×${viewport.height} 注册、真实后端四步引导、清空和安装`,async({browser},info)=>{
  const h=await harness(browser,info);try{
    const code=await h.invite(),p=await h.page({viewport});
    if(viewport.width===390)await p.addInitScript(()=>{const v=new EventTarget();v.height=innerHeight;v.offsetTop=0;Object.defineProperty(window,'visualViewport',{value:v});window.__trialViewport=v;});
    await p.goto(ROOT+'/trial?code='+code.code);
    await expect(p.getByText('试用 1 个月',{exact:true})).toBeVisible();await expect(p.getByText(code.note,{exact:true})).toHaveCount(0);await expect(p.locator('[data-pwa-banner]')).toHaveCount(0);
    expect(await p.getByLabel('机构名称',{exact:true}).evaluate(e=>getComputedStyle(e).fontSize)).toBe('16px');
    await p.screenshot({path:info.outputPath(`trial-register-${viewport.width}.png`),fullPage:true});
    if(viewport.width===390){await p.getByLabel('手机号',{exact:true}).focus();await p.evaluate(()=>{window.__trialViewport.height=innerHeight-280;window.__trialViewport.dispatchEvent(new Event('resize'));});await expect.poll(async()=>{const r=await p.getByRole('button',{name:'开通试用',exact:true}).boundingBox();return Math.round(r.y+r.height);}).toBeLessThanOrEqual(viewport.height-280);await p.evaluate(()=>{window.__trialViewport.height=innerHeight;window.__trialViewport.dispatchEvent(new Event('resize'));});}
    await fill(p);const button=p.getByRole('button',{name:'开通试用',exact:true}),box=await button.boundingBox();expect(box.height).toBeGreaterThanOrEqual(44);
    await button.evaluate(b=>{b.click();b.click();});await p.waitForURL(/\/s[a-z0-9]{8}\/app\/$/);const out=h.calls.find(c=>c.path==='/api/trial/redeem').response;expect(p.url()).toBe(ROOT+out.next);
    expect(h.calls.filter(c=>c.path==='/api/trial/redeem')).toHaveLength(1);
    await expect(guide(p)).toHaveAttribute('data-trial-step','brand');expect(await guide(p).evaluate(e=>!!e.closest('.v-content'))).toBeTruthy();expect(await guide(p).evaluate(e=>getComputedStyle(e).position)).not.toBe('fixed');
    if(viewport.width<=760)await hitTabs(p);else{const a=await guide(p).boundingBox(),s=await p.locator('.v-side').boundingBox();expect(a.x).toBeGreaterThanOrEqual(s.x+s.width);expect(a.width).toBeLessThanOrEqual(viewport.width>=1366?720:560);}
    await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e);});
    const banner=p.locator('[data-pwa-banner]');await expect(banner).toBeVisible();expect(await banner.evaluate(e=>getComputedStyle(e).position)).toBe('relative');
    for(const b of await banner.getByRole('button').all()){const r=await b.boundingBox();expect(r.height).toBeGreaterThanOrEqual(44);expect(r.width).toBeGreaterThanOrEqual(44);}
    await banner.getByRole('button',{name:'关闭安装提示',exact:true}).click();if(viewport.width<=760)await hitTabs(p);
    await p.screenshot({path:info.outputPath(`trial-guide-${viewport.width}.png`),fullPage:true});
    await expect(guide(p).getByLabel('引导主色')).toHaveCount(0);
    await guide(p).getByRole('button',{name:'去选主色',exact:true}).click();await expect(p).toHaveURL(/#settings-institution$/);
    await expect(p.locator('[data-trial-coach="brand"]')).toBeVisible();
    await expect(p.getByLabel('主色',{exact:true})).toHaveAttribute('type','color');
    await expect(p.locator('.yxs-brand-swatches button')).toHaveCount(4);
    await p.getByRole('button',{name:/松石绿/}).click();
    await p.locator('form').filter({has:p.getByLabel('主色',{exact:true})}).getByRole('button',{name:'保存',exact:true}).click();
    await expect(p.locator('[data-trial-coach="brand"]').getByText('主色已保存生效！',{exact:true})).toBeVisible();
    await p.goto(ROOT+out.next+'#today');await expect(guide(p)).toHaveAttribute('data-trial-step','brand');
    await guide(p).getByRole('button',{name:'下一步',exact:true}).click();await expect(guide(p)).toHaveAttribute('data-trial-step','enrol');
    await expect(guide(p).getByRole('button',{name:'打开示例学员',exact:true})).toHaveCount(0);
    await guide(p).getByRole('button',{name:'打开示例线索',exact:true}).click();await expect(p).toHaveURL(/#enrol-leads$/);
    await expect(p.locator('.v-ld')).toBeVisible();
    await expect(p.locator('.v-ld').getByText(/示例咨询/).first()).toBeVisible();
    await expect(p.locator('[data-trial-coach="lead"]')).toBeVisible();
    await p.goto(ROOT+out.next+'#today');await expect(guide(p)).toHaveAttribute('data-trial-step','enrol');
    await guide(p).getByRole('button',{name:'继续体验',exact:true}).click();await expect(p).toHaveURL(/#enrol-leads$/);await expect(p.locator('.v-ld')).toBeVisible();
    await p.goto(ROOT+out.next+'#today');await guide(p).getByRole('button',{name:'跳过',exact:true}).click();await expect(guide(p)).toHaveAttribute('data-trial-step','material');
    await expect(guide(p).getByRole('button',{name:'打开示例文案',exact:true})).toBeVisible();
    await guide(p).getByRole('button',{name:'下一步',exact:true}).click();await expect(guide(p)).toHaveAttribute('data-trial-step','done');await expect(guide(p).getByText(/试用还剩 \d+ 天/)).toBeVisible();
    await p.evaluate(()=>{globalThis.__trialInstall=0;globalThis.ChannelPwa.openGuide=()=>globalThis.__trialInstall++;});await guide(p).getByRole('button',{name:'安装到桌面',exact:true}).click();expect(await p.evaluate(()=>globalThis.__trialInstall)).toBe(1);
    await guide(p).getByRole('button',{name:'清空示例',exact:true}).click();await p.getByRole('dialog',{name:'请确认操作',exact:true}).getByRole('button',{name:'确认',exact:true}).click();await expect(guide(p).getByText('未改过的示例已清空。改过的内容会留下来。',{exact:true})).toBeVisible();
    await expect(guide(p).getByRole('button',{name:'当前没有可清空的示例',exact:true})).toBeDisabled();expect(h.calls.filter(c=>c.path.endsWith('/trial/demo')&&c.method==='POST')).toHaveLength(0);
    expect(h.calls.filter(c=>c.path.includes('/api/ai/'))).toHaveLength(0);expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    await p.screenshot({path:info.outputPath(`trial-done-${viewport.width}.png`),fullPage:true});
  }finally{await h.close();}
});

test('SCN-182 跨页教练条串联、全屏编辑器不遮保存、键盘自动收起与删示例安全回退',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const code=await h.invite(),d={code:code.code,org_name:'引导二期机构',name:'体验老板',phone:'13976543219',password:'StageSecure9Z',subject:'music_interest',idem_key:crypto.randomUUID()};
    const res=await h.f.request(ROOT+'/api/trial/redeem',{method:'POST',headers:{Origin:ROOT,'Content-Type':'application/json'},body:JSON.stringify(d)});expect(res.status).toBe(201);
    const out=await res.json(),cookie=res.headers.get('set-cookie').split(';')[0];
    const sessionCookie=c=>({name:'channel_session',value:c.slice(c.indexOf('=')+1),domain:'school.test',path:'/'+out.slug+'/',secure:true,httpOnly:true});
    const p=await h.page({viewport:{width:390,height:844}});
    await p.addInitScript(()=>{const v=new EventTarget();v.height=innerHeight;v.offsetTop=0;Object.defineProperty(window,'visualViewport',{value:v});window.__trialViewport=v;});
    await p.context().addCookies([sessionCookie(cookie)]);
    await p.goto(ROOT+out.next);
    await expect(guide(p)).toHaveAttribute('data-trial-step','brand');
    await expect(guide(p).locator('.v-trial-steps-grid .v-trial-step-card')).toHaveCount(4);
    await guide(p).getByRole('button',{name:'去选主色',exact:true}).click();
    await expect(p.locator('.yxs-brand-preview')).toBeVisible();
    await p.getByRole('button',{name:/深海蓝/}).click();
    await expect(p.locator('.yxs-brand-hex')).toHaveText('#2B4C7E');
    await p.screenshot({path:info.outputPath('trial-brand-390.png')});
    await p.locator('form').filter({has:p.getByLabel('主色',{exact:true})}).getByRole('button',{name:'保存',exact:true}).click();
    await expect(p.locator('[data-trial-coach="brand"]').getByRole('button',{name:'下一步，看示例线索',exact:true})).toBeVisible();
    await p.locator('[data-trial-coach="brand"]').getByRole('button',{name:'下一步，看示例线索',exact:true}).click();
    await expect(p).toHaveURL(/#enrol-leads$/);
    await expect(p.locator('.v-ld')).toBeVisible();
    await expect(p.locator('[data-trial-coach="lead"]')).toContainText('改为跟进中');
    await p.locator('.v-ld').getByRole('button',{name:'改为跟进中',exact:true}).click();
    await expect(p.locator('[data-trial-coach="lead"]')).toContainText('阶段已更新');
    await p.locator('[data-trial-coach="lead"]').getByRole('button',{name:'打开示例方案',exact:true}).click();
    await expect(p).toHaveURL(/#yx-plans$/);
    const planCoach=p.locator('[data-trial-coach="editor"]');
    await expect(p.locator('.yxp-editor')).toBeVisible();
    await expect(planCoach).toBeVisible();
    const checkBarAndSave=async(rootSel)=>{
      const barBox=await p.locator(rootSel+' .yxv-bar').boundingBox();
      const coachBox=await planCoach.boundingBox();
      expect(coachBox.y).toBeGreaterThanOrEqual(barBox.y+barBox.height-2);
      expect(coachBox.height).toBeLessThanOrEqual(88);
      const saveHits=await p.locator(rootSel+' .yxv-bar').getByRole('button',{name:'保存',exact:true}).evaluate(btn=>{
        const r=btn.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return btn===hit||btn.contains(hit);
      });
      expect(saveHits).toBeTruthy();
    };
    await checkBarAndSave('.yxp-editor');
    await p.screenshot({path:info.outputPath('trial-plan-coach-390.png')});
    await p.locator('.yxp-editor input').first().fill('体验学习方案 · 少儿钢琴');
    await p.locator('.yxp-editor .yxv-bar').getByRole('button',{name:'保存',exact:true}).click();
    await expect(planCoach).toContainText('方案已保存');
    await planCoach.getByRole('button',{name:'下一步，看营销物料',exact:true}).click();
    await expect(p).toHaveURL(/#yx-content$/);
    await expect(p.locator('.yxc-editor')).toBeVisible();
    await expect(planCoach).toBeVisible();
    await checkBarAndSave('.yxc-editor');
    await p.evaluate(()=>{window.__trialViewport.height=innerHeight-280;window.__trialViewport.dispatchEvent(new Event('resize'));});
    await expect(planCoach).toHaveClass(/is-keyboard/);
    await expect(planCoach).toBeHidden();
    await p.evaluate(()=>{window.__trialViewport.height=innerHeight;window.__trialViewport.dispatchEvent(new Event('resize'));});
    await expect(planCoach).toBeVisible();
    await p.screenshot({path:info.outputPath('trial-content-coach-390.png')});
    await p.locator('.yxc-editor .yxv-bar').getByRole('button',{name:/返回/}).click();
    await expect(p.locator('.yxc-editor')).toHaveCount(0);
    // Missing demo safe fallback: deleting demo content via API lands on list without auto POST /trial/demo.
    const stateRes=await h.f.request(ROOT+'/'+out.slug+'/api/trial/onboarding',{headers:{Cookie:cookie}});
    const st=await stateRes.json();
    await p.goto(ROOT+out.next+'#today');
    await expect(guide(p)).toHaveAttribute('data-trial-step','material');
    await hitTabs(p);
    const docRes=await h.f.request(ROOT+'/'+out.slug+'/api/content/'+encodeURIComponent(st.demo_ids.content_items),{headers:{Cookie:cookie}});
    const doc=await docRes.json();
    const delRes=await h.f.request(ROOT+'/'+out.slug+'/api/content/'+encodeURIComponent(st.demo_ids.content_items),{method:'DELETE',headers:{Origin:ROOT,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({version:doc.version})});
    expect(delRes.status).toBe(200);
    await guide(p).getByRole('button',{name:'打开示例文案',exact:true}).click();
    await expect(p).toHaveURL(/#yx-content$/);
    await expect(p.locator('[data-trial-coach="missing"]')).toBeVisible();
    await expect(p.locator('[data-trial-coach="missing"]')).toContainText('这份示例已经不在了');
    await expect(p.locator('[data-trial-coach="missing"]').getByRole('button',{name:'重新准备示例',exact:true})).toBeVisible();
    expect(h.calls.filter(c=>c.path.endsWith('/trial/demo')&&c.method==='POST')).toHaveLength(0);
  }finally{await h.close();}
});

test('SCN-172 微信/企业微信三档只有系统浏览器卡，不加载表单、人机验证或安装步骤',async({browser},info)=>{
  const h=await harness(browser,info);try{for(const viewport of widths.slice(0,3))for(const ua of ['MicroMessenger/8.0','WXWork/4.1']){
    const p=await h.page({viewport,userAgent:'Mozilla/5.0 '+ua});await p.goto(ROOT+'/trial?code=ABCD2345');await expect(p.getByRole('heading',{name:'请用系统浏览器打开'})).toBeVisible();await expect(p.locator('form,input[type=password],iframe,[data-pwa-banner],[data-pwa-guide]')).toHaveCount(0);await expect(p.getByText('仍在微信内继续注册',{exact:true})).toHaveCount(0);await expect(p.getByRole('button',{name:'复制注册链接'})).toBeVisible();await p.close();
  }expect(h.calls.filter(c=>c.path.includes('/trial/'))).toHaveLength(0);}finally{await h.close();}
});

test('SCN-172 弱网重试同一钥匙、换手机号换钥匙、统一429与Turnstile trial动作',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const p=await h.page(),code=await h.invite();await p.goto(ROOT+'/trial?code='+code.code);await fill(p);
    const bodies=[];let attempt=0;await p.route('**/api/trial/redeem',async route=>{bodies.push(route.request().postDataJSON());if(++attempt===1)return route.abort('failed');await route.fulfill({status:429,json:{error:unavailable,code:'trial_unavailable'}});});
    const send=p.getByRole('button',{name:'开通试用',exact:true});await send.click();await expect(p.getByText('网络不稳定，请再点一次开通',{exact:true})).toBeVisible();await send.click();await expect(p.getByText(unavailable,{exact:true})).toBeVisible();expect(bodies[0].idem_key).toBe(bodies[1].idem_key);
    await p.getByLabel('手机号',{exact:true}).fill('13976543211');await send.click();await expect.poll(()=>bodies.length).toBe(3);expect(bodies[2].idem_key).not.toBe(bodies[1].idem_key);
    await p.reload();await expect(p.getByText('试用 1 个月',{exact:true})).toBeVisible();await fill(p,'13976543211');await send.click();await expect.poll(()=>bodies.length).toBe(4);expect(bodies[3].idem_key).toBe(bodies[2].idem_key);
    h.f.env.TURNSTILE_MODE='on';const blocked=await h.page();await blocked.goto(ROOT+'/trial?code='+code.code);await expect(blocked.getByText('人机验证暂时不可用，请刷新重试',{exact:true})).toBeVisible();
    // /trial CSP now allows challenges.cloudflare.com when TURNSTILE_MODE=on; verify under real CSP without bypassCSP.
    const t=await h.page();await t.route('https://challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:'window.turnstile={ready:f=>f(),render:(node,o)=>{window.__trialChallenge=o.action;o.callback("test-token");return 1;},reset:()=>{}};'}));
    await t.goto(ROOT+'/trial?code='+code.code);await expect.poll(()=>t.evaluate(()=>window.__trialChallenge)).toBe('trial');await expect(t.locator('form')).toBeVisible();
  }finally{await h.close();}
});

test('SCN-172 跨设备同步、409最新进度、学员稿投影与缺少示例不自动补建',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const code=await h.invite(),d={code:code.code,org_name:'同步机构',name:'主管',phone:'13976543212',password:'StageSecure9Z',subject:'music_interest',idem_key:crypto.randomUUID()};
    const res=await h.f.request(ROOT+'/api/trial/redeem',{method:'POST',headers:{Origin:ROOT,'Content-Type':'application/json'},body:JSON.stringify(d)});expect(res.status).toBe(201);const out=await res.json(),cookie=res.headers.get('set-cookie').split(';')[0];
    // Preserve base64 padding: cookie values may contain '='.
    const sessionCookie=c=>({name:'channel_session',value:c.slice(c.indexOf('=')+1),domain:'school.test',path:'/'+out.slug+'/',secure:true,httpOnly:true});
    const p=await h.page();await p.context().addCookies([sessionCookie(cookie)]);await p.goto(ROOT+out.next);await expect(guide(p)).toHaveAttribute('data-trial-step','brand');
    const login=await h.f.request(ROOT+'/'+out.slug+'/api/login',{method:'POST',headers:{Origin:ROOT,'Content-Type':'application/json'},body:JSON.stringify({phone:d.phone,password:d.password})});expect(login.status).toBe(200);
    const q=await h.page();await q.context().addCookies([sessionCookie(login.headers.get('set-cookie').split(';')[0])]);await q.goto(ROOT+out.next);await expect(guide(q)).toHaveAttribute('data-trial-step','brand');
    await guide(q).getByRole('button',{name:'跳过',exact:true}).click();await expect(guide(q)).toHaveAttribute('data-trial-step','enrol');
    await guide(p).getByRole('button',{name:'下一步',exact:true}).click();await expect(guide(p).getByText('另一台设备刚更新了进度，已按最新的显示',{exact:true})).toBeVisible();await expect(guide(p)).toHaveAttribute('data-trial-step','enrol');
    const get=await h.f.request(ROOT+'/'+out.slug+'/api/trial/onboarding',{headers:{Cookie:cookie}}),state=await get.json();expect(state.skipped).toBe(true);expect(state.steps.brand).toBe(false);
    await q.route('**/api/trial/onboarding',r=>r.fulfill({json:{...state,step:'material',demo_ids:{students:'s',lessons:'l',plans:'p',growth_reports:'g'}}}));await q.reload();await expect(guide(q).getByRole('button',{name:'打开成长报告',exact:true})).toBeVisible();await expect(guide(q).getByRole('button',{name:'打开示例文案',exact:true})).toHaveCount(0);
    await q.route('**/api/trial/onboarding',r=>r.fulfill({json:{...state,step:'enrol',has_demo:false,demo_ids:{}}}));await q.reload();await expect(guide(q).getByRole('button',{name:'重新准备示例',exact:true})).toBeVisible();expect(h.calls.filter(c=>c.path.endsWith('/trial/demo')&&c.method==='POST')).toHaveLength(0);
    await q.evaluate(slug=>sessionStorage.setItem('yjxt_trial_cleared:'+slug,'1'),out.slug);await q.reload();await expect(guide(q).getByText('未改过的示例已清空。改过的内容会留下来。',{exact:true})).toBeVisible();await expect(guide(q).getByRole('button',{name:'重新准备示例',exact:true})).toHaveCount(0);
    let release;const pending=new Promise(resolve=>release=resolve);await q.route('**/api/trial/onboarding',async r=>{await pending;await r.fulfill({json:{is_trial:false}});});await q.reload();await expect(q.locator('.v-content')).toHaveAttribute('aria-busy','false');
    try{await expect(guide(q)).toBeHidden();}finally{release();}await expect(guide(q)).toHaveCount(0);
    await q.route('**/api/trial/onboarding',r=>r.fulfill({status:403,json:{error:'没有权限',code:'forbidden'}}));await q.reload();await expect(q.locator('.v-content')).toHaveAttribute('aria-busy','false');await expect(guide(q)).toHaveCount(0);

  }finally{await h.close();}
});

test('SCN-172 控制台创建/编辑/启停、尾号机构表、离线高清二维码和顾问隔离',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const p=await h.page({viewport:{width:1440,height:900}});await p.context().addCookies([{name:'__Host-channel_console',value:h.f.adminCookie.split('=')[1]+'=',url:CONSOLE,secure:true,httpOnly:true}]);
    await p.goto(CONSOLE+'/');await p.getByRole('button',{name:'邀请码',exact:true}).click();await expect(p.getByText('还没有邀请码',{exact:true})).toBeVisible();await p.getByRole('button',{name:'新建邀请码',exact:true}).click();
    await p.getByLabel('备注（仅控制台显示）',{exact:true}).fill('<img src=x onerror=alert(1)>');await p.getByRole('button',{name:'保存邀请码',exact:true}).click();
    const canvas=p.getByRole('img',{name:'邀请码二维码'});await expect(canvas).toBeVisible();expect(await canvas.evaluate(c=>[c.width,c.height])).toEqual([1024,1024]);
    const create=h.calls.find(c=>c.path==='/api/ops/trial-invites'&&c.method==='POST');expect(create.body.code).toBeUndefined();
    const download=p.waitForEvent('download');await p.getByRole('button',{name:'下载 PNG',exact:true}).click();expect((await download).suggestedFilename()).toMatch(/^邀请码-[A-Z2-9]+\.png$/);

    const dialog=p.getByRole('dialog');await dialog.getByRole('button',{name:'关闭',exact:true}).click();await p.getByRole('button',{name:'编辑',exact:true}).click();await p.getByLabel('试用月数',{exact:true}).fill('2');await p.getByRole('button',{name:'保存邀请码',exact:true}).click();await expect(p.getByText('2 个月 · 0 / 100',{exact:true})).toBeVisible();
    await p.getByRole('button',{name:'停用',exact:true}).click();await expect(p.getByRole('button',{name:'启用',exact:true})).toBeVisible();await p.getByRole('button',{name:'启用',exact:true}).click();
    const row=h.f.db.raw.prepare('SELECT * FROM invite_codes LIMIT 1').get();const reg=await h.f.request(ROOT+'/api/trial/redeem',{method:'POST',headers:{Origin:ROOT,'Content-Type':'application/json'},body:JSON.stringify({code:row.code,org_name:'尾号机构',name:'主管',phone:'13976543213',password:'StageSecure9Z',subject:'art_interest',idem_key:crypto.randomUUID()})});expect(reg.status).toBe(201);
    await p.getByRole('button',{name:'已开通机构',exact:true}).click();await expect(p.getByRole('dialog').getByText('3213',{exact:true})).toBeVisible();await expect(p.getByText('13976543213',{exact:true})).toHaveCount(0);await p.getByRole('dialog').getByRole('button',{name:'关闭',exact:true}).click();
    await p.getByRole('button',{name:'编辑',exact:true}).click();h.f.db.raw.prepare('UPDATE invite_codes SET version=version+1,note=? WHERE id=?').run('另一位管理员修改',row.id);await p.getByRole('button',{name:'保存邀请码',exact:true}).click();await expect(p.getByLabel('备注（仅控制台显示）',{exact:true})).toHaveValue('另一位管理员修改');await p.getByRole('dialog').getByRole('button',{name:'关闭',exact:true}).click();
    await h.invite({code:'ABCD2345'});await p.getByRole('button',{name:'邀请码',exact:true}).click();await p.getByRole('row').filter({hasText:'ABCD2345'}).getByRole('button',{name:'二维码',exact:true}).click();
    const matrix=await canvas.evaluate(c=>{const ctx=c.getContext('2d'),unit=Math.floor(1024/37),origin=Math.floor((1024-unit*37)/2)+4*unit;return Array.from({length:29},(_,y)=>Array.from({length:29},(_,x)=>ctx.getImageData(origin+x*unit+unit/2,origin+y*unit+unit/2,1,1).data[0]===27?1:0).join('')).join('\n');});
    // Independent QR reference: byte mode, M, version 3, mask 0; includes data and ECC modules.
    expect(createHash('sha256').update(matrix).digest('hex')).toBe('454bcbe971127dc47ad39a636e29e9120b9ac362825da45cb0ed3137c549b4b9');
    await p.getByRole('dialog').getByRole('button',{name:'关闭',exact:true}).click();
    h.f.db.raw.prepare("UPDATE platform_admins SET role='consultant'").run();await p.reload();await expect(p.getByRole('button',{name:'推广中心',exact:true}).first()).toBeVisible();await expect(p.getByRole('button',{name:'邀请码',exact:true})).toHaveCount(0);
  }finally{await h.close();}
});

const ROOT_RESET_NOTE='忘记密码？请联系机构主管在“账号与权限”里重置。';
const SCHOOL_RESET_NOTE='第一次登录请使用机构发给你的初始密码，登录后需要修改。忘记密码请联系机构老师。';
async function loginTrial(h,code,org){
  const r=await h.f.request(ROOT+'/api/trial/redeem',{method:'POST',headers:{Origin:ROOT,'Content-Type':'application/json'},body:JSON.stringify({code,org_name:org,name:'登录体验主管',phone:'13987651234',password:'LoginSecure9Q',subject:'music_interest',idem_key:crypto.randomUUID()})});
  expect(r.status).toBe(201);return r.json();
}

test('SCN-177 off 实际根/机构登录保留人工重置说明、无挑战和token，多机构仍须选择',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const one=await loginTrial(h,(await h.invite()).code,'登录回归一号机构');await loginTrial(h,(await h.invite()).code,'登录回归二号机构');
    for(const path of ['/login','/'+one.slug+'/login']){
      const p=await h.page(),challengeRequests=[];p.on('request',r=>{if(r.url().includes('challenges.cloudflare.com'))challengeRequests.push(r.url());});await p.goto(ROOT+path);
      const form=p.locator('.yx-login-form');await expect(form).toBeVisible();
      const note=path==='/login'?ROOT_RESET_NOTE:SCHOOL_RESET_NOTE;await expect(form.getByText(note,{exact:true})).toBeVisible();
      await expect(p.locator('.yx-challenge,.challenge,iframe,script[src*="challenges.cloudflare.com"]')).toHaveCount(0);await expect(form.getByText(/人机验证/)).toHaveCount(0);
      await form.getByLabel('手机号',{exact:true}).fill('13987651234');await form.getByLabel('密码',{exact:true}).fill('WrongLogin8Q');
      const failed=p.waitForResponse(r=>r.url().endsWith('/api/auth/login'));await form.getByRole('button',{name:'登录',exact:true}).click();expect((await failed).status()).toBe(401);
      await expect(form.getByText(note,{exact:true})).toBeVisible();await expect(form.locator('.yx-login-error')).toContainText('手机号或密码不正确');
      await form.getByLabel('密码',{exact:true}).fill('LoginSecure9Q');const accepted=p.waitForResponse(r=>r.url().endsWith('/api/auth/login'));await form.getByRole('button',{name:'登录',exact:true}).click();expect((await accepted).status()).toBe(200);
      if(path==='/login'){
        await expect(p.getByRole('heading',{name:'选择要进入的机构',exact:true})).toBeVisible();await expect(p.locator('.yx-choose-item')).toHaveCount(2);expect(new URL(p.url()).pathname).toBe('/login');
        await p.locator('.yx-choose-item').filter({hasText:'登录回归一号机构'}).click();await p.waitForURL(ROOT+'/app/');
      }else await p.waitForURL(ROOT+'/'+one.slug+'/app/');
      expect(challengeRequests).toEqual([]);await p.close();
    }
    const logins=h.calls.filter(c=>c.method==='POST'&&c.path.endsWith('/auth/login'));expect(logins).toHaveLength(4);for(const c of logins)expect(Object.keys(c.body).sort()).toEqual(['password','phone']);
    const p=await h.page(),code=await h.invite(),challengeRequests=[];p.on('request',r=>{if(r.url().includes('challenges.cloudflare.com'))challengeRequests.push(r.url());});await p.goto(ROOT+'/trial?code='+code.code);
    await fill(p,'13987651235');await expect(p.locator('.challenge,.yx-challenge,iframe,script[src*="challenges.cloudflare.com"]')).toHaveCount(0);await p.getByRole('button',{name:'开通试用',exact:true}).click();await p.waitForURL(/\/s[a-z0-9]{8}\/app\/$/);
    const posted=h.calls.find(c=>c.path==='/api/trial/redeem');expect(posted.body).not.toHaveProperty('turnstile');expect(posted.response.slug).toBe(new URL(p.url()).pathname.split('/')[1]);expect(challengeRequests).toEqual([]);
  }finally{await h.close();}
});

test('SCN-177 on 实际根/机构登录仍等待挑战token，保留人工重置说明与login动作',async({browser},info)=>{
  const h=await harness(browser,info);try{
    const one=await loginTrial(h,(await h.invite()).code,'验证开关回归机构');h.f.env.TURNSTILE_MODE='on';
    for(const path of ['/login','/'+one.slug+'/login']){
      const p=await h.page();await p.route('https://challenges.cloudflare.com/**',r=>r.fulfill({contentType:'text/javascript',body:'window.turnstile={ready:f=>f(),render:(node,o)=>{node.textContent="人机验证组件";window.__loginChallenge=o;return 1;},reset:()=>{}};'}));
      await p.goto(ROOT+path);const form=p.locator('.yx-login-form');await expect(form.getByText(path==='/login'?ROOT_RESET_NOTE:SCHOOL_RESET_NOTE,{exact:true})).toBeVisible();await expect(form.locator('.yx-challenge')).toBeVisible();await expect.poll(()=>p.evaluate(()=>window.__loginChallenge?.action)).toBe('login');
      await form.getByLabel('手机号',{exact:true}).fill('13987651234');await form.getByLabel('密码',{exact:true}).fill('LoginSecure9Q');const before=h.calls.filter(c=>c.method==='POST'&&c.path.endsWith('/auth/login')).length;
      await form.getByRole('button',{name:'登录',exact:true}).click();await expect(form.locator('.yx-login-error')).toHaveText('请先完成人机验证');expect(h.calls.filter(c=>c.method==='POST'&&c.path.endsWith('/auth/login'))).toHaveLength(before);
      await p.evaluate(()=>window.__loginChallenge.callback('fixture-valid'));await form.getByRole('button',{name:'登录',exact:true}).click();await p.waitForURL(path==='/login'?ROOT+'/app/':ROOT+'/'+one.slug+'/app/');
      expect(h.calls.filter(c=>c.method==='POST'&&c.path.endsWith('/auth/login')).at(-1).body.turnstile).toBe('fixture-valid');await p.close();
    }
  }finally{await h.close();}
});

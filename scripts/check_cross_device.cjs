const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {chromium}=require('playwright');
const base='http://127.0.0.1:17991';
const email=`sync-${randomUUID()}@example.invalid`,pass=randomUUID();
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[],responses=[];
let step='start';
try{
 const open=async width=>{
  const p=await browser.newPage({viewport:{width,height:900}});p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message.slice(0,100)));
  p.on('response',r=>{ const path=new URL(r.url()).pathname;if(path.startsWith('/api/')) responses.push([path,r.status()]) });
  await p.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin!==base || (u.pathname==='/api/agent' && r.request().method()!=='GET'))return r.abort();
    return r.continue();
  });
  return p;
 };
 const login=async(p,reg=false)=>{
  step=reg?'register':'login';
  await p.goto(base+'/account/'+(reg?'register':'login')+'/?next=/site/');
  await p.fill('#auth-form [name=email]',email);await p.fill('#auth-form [name=password]',pass);
  if(reg)await p.fill('#auth-form [name=confirm]',pass);
  await p.click('#submit-btn');
  await p.waitForURL(base+'/site/',{timeout:10000});
 };
 const ready=async p=>p.locator('.atlasCloudAlert[data-state="已同步"]').waitFor({state:'attached'});
 const post=async(p,selector)=>{
  const event=p.waitForResponse(r=>r.url()===base+'/api/workspace'&&r.request().method()==='POST');
  await p.locator(selector+':visible').first().click();
  const res=await event;assert.equal(res.status(),200);
  await ready(p);return await res.json();
 };
 const A=await open(1440),B=await open(390);
 await login(A,true);
 step='create place';await ready(A);
 await A.locator('[data-a=editSite]:visible').first().click();
 await A.fill('#sname','跨设备试验厂');await A.fill('#sfacts','仅在本机隔离环境验证');
 const saved=await post(A,'[data-a=setSite]');
 assert.equal(saved.name,'跨设备试验厂');
 step='case';await A.goto(base+'/');await ready(A);
 const one=await post(A,'[data-a=star][data-id=C]');assert.deepEqual(one.saved,['C']);
 step='photo';await A.goto(base+'/cases/columbia-circle/');await ready(A);
 const two=await post(A,'[data-study-actions=C006] [data-study-toggle=saved]');
 assert(two.saved.includes('C')&&two.saved.includes('C006'));
 await login(B);
 step='second device';await ready(B);
 const state=async p=>p.evaluate(async()=>await (await fetch('/api/workspace',{cache:'no-store'})).json());
 const fromB=await state(B);assert.equal(fromB.name,saved.name);assert.equal(fromB.facts,saved.facts);assert.deepEqual(fromB.saved,two.saved);
 await B.goto(base+'/');await ready(B);
 const mobile=B.locator('[data-a=star][data-id=C]:visible').first();
 assert((await mobile.getAttribute('class')).includes('starred'));
 step='remove';const removed=await post(B,'[data-a=star][data-id=C]');assert.deepEqual(removed.saved,['C006']);
 await A.reload();await ready(A);
 const im=A.locator('[data-study-actions=C006] [data-study-toggle=saved]').first();
 assert.equal(await im.getAttribute('aria-pressed'),'true');
 await A.goto(base+'/');await ready(A);
 assert(!(await A.locator('[data-a=star][data-id=C]:visible').first().getAttribute('class')).includes('starred'));
 assert.deepEqual((await state(A)).saved,['C006']);
 assert.deepEqual(errors,[]);
 console.log('PASS independent desktop + mobile sessions: email signup, site, case, C006, resume, remove, refresh');
} catch(e){
 console.error('Failure at',step,e.message.slice(0,320),errors,responses.slice(-10));process.exitCode=1;
} finally{await browser.close()}
})()

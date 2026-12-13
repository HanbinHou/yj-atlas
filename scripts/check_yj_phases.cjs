const {chromium} = require(process.env.YJ_PLAYWRIGHT || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const live = process.argv.includes('--online');
const dir = process.env.YJ_WORK || __dirname;
if (!live) fs.mkdirSync(path.join(dir,'audit1213'),{recursive:true});
const servers = [];
async function serve(folder,prod) {
  if(live) return prod;
  const root=path.resolve(dir,folder,'dist');
  const server=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://localhost');
    let file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){file=path.join(root,'404.html');res.statusCode=404;}
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.xml':'application/xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');
    if(fs.existsSync(file)) fs.createReadStream(file).pipe(res); else res.end();
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));servers.push(server);
  return 'http://127.0.0.1:'+server.address().port;
}
(async()=>{
 const a=await serve('atlas-illustrated-release','https://yjatlas.com');
 const y=await serve('yongji-brand-release','https://yongji.yjatlas.com');
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.addInitScript(()=>{
   window.layoutShifts = 0;
   new PerformanceObserver(list => {
     for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.layoutShifts += entry.value;
   }).observe({type:'layout-shift',buffered:true});
 });
 page.setDefaultTimeout(6500);
 let payload=''; const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{
   const req=route.request(), url=new URL(req.url());
   if(req.method()==='POST'&&url.pathname==='/api/contact'){
     payload=req.postDataBuffer().toString();return route.fulfill({json:{ok:true}});
   }
   if(req.method()!=='GET'||![a,y].includes(url.origin))return route.abort();
   return route.continue();
 });
 const visit=async(url)=>{const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:28000});assert.equal(res.status(),200,url);};
 await visit(a+'/search/?q=旧厂房');
 await page.waitForSelector('#result-count:not(:empty)');
 const data=await page.locator('#search-data').evaluate(e=>JSON.parse(e.textContent));
 const ai=await (await page.request.get(a+'/agent-index.json')).json();
 assert.deepEqual(ai.map(i=>i.url).sort(),data.map(i=>i.url).sort());
 assert.equal(new Set(ai.map(i=>i.url)).size,ai.length);
 console.log('Index parity',ai.length);
 for (const item of ai) {
   if(!live)assert.ok(fs.existsSync(path.join(dir,'atlas-illustrated-release','dist',decodeURIComponent(item.url),'index.html')),item.url);
 }
 for(const q of ['旧厂房','老厂房','仓库','非标商业','厂区只够先改一栋','小公园','滨水','口袋公园','上生新所','曹杨百禧公园']){
   await page.locator('#search-input').fill(q);
   assert.ok(await page.locator('#search-results a').count(),q);
   const first=await page.locator('#search-results a').first().getAttribute('href');
   const expected=q==='上生新所'?'/cases/columbia-circle/':q==='曹杨百禧公园'?'/cases/caoyang-centennial-park/':/公园|滨水/.test(q)?'/topics/public-space/':'/topics/asset-reuse/';
   assert.equal(first,expected,q);
   console.log(q,first);
 }
 await page.locator('#search-input').fill('旧厂房');
 await page.locator('button[data-type=topic]').press('Enter');
 assert.equal(await page.locator('#search-results a').count(),1);
 await page.locator('button[data-type=""]').press('Space');
 assert.ok(await page.locator('#search-results a').count()>=2);
 await page.locator('#search-input').fill('不存在的条目zzzz');
 assert.ok(await page.locator('#search-empty a').first().isVisible());
 assert.equal((await page.request.get(a+'/not-a-real-case-yj-check/')).status(),404);
 if(live)assert.ok((await (await page.request.get(a+'/sitemap.xml')).text()).includes('<sitemapindex'));
 const xml=await (await page.request.get(a+'/sitemap-0.xml')).text();
 assert.ok(xml.includes('/cases/columbia-circle/')&&!/\/(account|search)\//.test(xml));
 for(const [route,expected] of [['/','存量空间咨询'],['/topics/asset-reuse/','资产盘活'],['/topics/public-space/','公共空间'],['/cases/columbia-circle/','上生·新所'],['/cases/caoyang-centennial-park/','曹杨百禧公园']]){
   await visit(a+route);
   const link=await page.locator('a[href*="contact/?from=atlas"]').first().getAttribute('href');
   assert.equal(new URL(link).origin,'https://yongji.yjatlas.com');
   if(route.includes('topics'))assert.ok(!link.includes('&case='));
   if(route.includes('/cases/')){
     const thumb=page.locator('#gallery [data-study-image]').first();await thumb.click();assert.ok(await page.locator('dialog[open]').count());await page.keyboard.press('Escape');
   }
   await visit(link.replace('https://yongji.yjatlas.com',y));
   await page.locator('#contact-atlas-source').waitFor();
   assert.ok((await page.locator('#contact-atlas-source').innerText()).includes(expected),route);
   if(!live){
     await page.fill('[name=name]','本机测试');await page.fill('[name=email]','test@example.com');await page.fill('textarea[name=message]','场地问题');
     payload='';await page.click('#contact-form button[type=submit]');await page.waitForSelector('[data-state=ok]');assert.ok(payload.includes(expected)&&payload.includes('场地问题'));
   }
   console.log('Referral OK',route,expected);
 }
 await visit(y+'/contact/?from=atlas&topic=asset-reuse&case=yantai#contact-form');
 assert.match(await page.locator('#contact-atlas-source').innerText(),/烟台/);
 await visit(y+'/contact/?from=atlas&topic=public-space&case=qianyuan#contact-form');
 assert.match(await page.locator('#contact-atlas-source').innerText(),/乾元/);
 await visit(y+'/contact/');
 assert.ok(await page.locator('#contact-atlas-source').isHidden());
 const sitemap=await (await page.request.get(y+'/sitemap.xml')).text();
 assert.equal((sitemap.match(/<loc>/g)||[]).length,8);
 await visit(y+'/contact/?from=atlas&topic=public-space&case=unknown#message');
 assert.match(await page.locator('#contact-atlas-source').innerText(),/公共空间$/);
 for(const route of ['/','/about/','/architecture/','/space-ai/','/projects/qianyuan/','/projects/yantai/','/projects/xinfengcun/','/projects/shouzhang-park/','/projects/fuxi/','/contact/']){
   const allowed=!['/projects/fuxi/','/contact/'].includes(route);
   await visit(y+route);assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),allowed?'index, follow':'noindex, nofollow',route);
   assert.equal(sitemap.includes('https://yongji.yjatlas.com'+route+'</loc>'),allowed,route);
   if(allowed){
     assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://yongji.yjatlas.com'+route);
     assert.match(await page.locator('meta[property="og:image"]').getAttribute('content'),/^https:\/\/yongji\.yjatlas\.com\//);
     assert.ok((await page.locator('meta[name=description]').getAttribute('content')).length>10);
   }
 }
 if(!live){
   await page.emulateMedia({reducedMotion:'reduce'});
   await visit(y+'/');
   for(const path of ['/architecture/','/space-ai/']){
     const anchor=page.locator('.hero-paths a[href="'+path+'"]');
     await anchor.focus();assert.ok(await anchor.isVisible());
   }
   await page.emulateMedia({reducedMotion:'no-preference'});
 }
 for(const width of [320,390,1440]){
   await page.setViewportSize({width,height:width===1440?960:844});
   for(const [name,url] of Object.entries({atlas:a+'/',cases:a+'/cases/',study:a+'/cases/columbia-circle/',search:a+'/search/?q=旧厂房',studio:y+'/',ai:y+'/space-ai/',design:y+'/architecture/'})){
     await visit(url);
     if(name==='cases'&&width===390){
       await page.waitForLoadState('load');
       await page.waitForTimeout(600);
       console.log('390px cold list, local fonts only',await page.evaluate(()=>({
         shift: window.layoutShifts, imageBytes: performance.getEntriesByType('resource').filter(x=>x.initiatorType==='img').reduce((sum,x)=>sum+x.encodedBodySize,0)
       })));
       const cards=page.locator('img.card-image');
       assert.ok(await cards.count()>=43);
       assert.ok(await cards.evaluateAll(images=>images.every(i=>i.hasAttribute('srcset')&&i.hasAttribute('sizes')&&i.hasAttribute('width')&&i.hasAttribute('height'))));
       await cards.first().scrollIntoViewIfNeeded();
       await cards.first().evaluate(i=>i.decode());
       console.log('390px cover',await cards.first().evaluate(i=>i.currentSrc));
     }
     const sizes=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);assert.ok(sizes[1]<=width+1,name+sizes);
     if(name==='atlas')assert.equal(await page.locator('a[href*="yongji.yjatlas.com/projects/"]').count(),0);
     if(name==='ai')assert.equal(await page.locator('a[href*="haaboo.com"],a[href*="shouzhang.yjatlas.com"]').count(),2);
     if(!live&&width!==320&&['atlas','studio','ai','search','cases'].includes(name))await page.screenshot({path:path.join(dir,'audit1213',name+'-'+width+'.jpg'),quality:78});
   }
   console.log('Layout OK',width);
 }
 assert.deepEqual(errors,[]); console.log('PASS',live?'online':'local');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>servers.forEach(s=>s.close()));

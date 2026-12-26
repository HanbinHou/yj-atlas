// Run with Node 24 + local Wrangler. The SMS provider is stubbed in this test only.
import assert from 'node:assert/strict';
import { randomUUID, randomInt, createHmac, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { onRequestPost, onRequestGet } from '../functions/api/auth/phone.js';
import { createSession, currentUser } from '../functions/_lib/auth.js';
import { onRequest as workspace } from '../functions/api/workspace.js';
import { onRequestGet as me } from '../functions/api/auth/me.js';

const req = createRequire(import.meta.url);
const {Miniflare} = req(req.resolve('miniflare', {
  paths:[import.meta.dirname,...(process.env.APPDATA?[path.join(process.env.APPDATA,'npm/node_modules/wrangler')]:[])],
}));
const mf = new Miniflare({modules:true,script:'export default {fetch(){return new Response("local")}}',
  host:'127.0.0.1',compatibilityDate:'2026-07-25',d1Databases:['DB'],d1Persist:false});
const original = globalThis.fetch;
// In-memory Request objects only. No network connection to the real site.
const origin = 'https://yjatlas.com';
const code = String(randomInt(100000,999999));
const wrong = String((Number(code)+1)%1000000).padStart(6,'0');
const mobile = i=>'1300000'+String(i).padStart(4,'0');
const phone = mobile(1);
const env = {
  PHONE_LOGIN_ENABLED:'1',PHONE_HMAC_SECRET:randomUUID(),
  ALIYUN_ACCESS_KEY_ID:randomUUID(),ALIYUN_ACCESS_KEY_SECRET:randomUUID(),
  ALIYUN_SMS_SIGN_NAME:'测试签名',ALIYUN_SMS_TEMPLATE_CODE:'100001',
};
const issues = [];
let sent=0,checked=0,provider='ok';

async function simulator(url,init) {
  const u = new URL(typeof url==='string'?url:url.url);
  if (u.hostname==='127.0.0.1' || u.hostname==='localhost') return original(url,init);
  try {
    assert.equal(u.origin,'https://dypnsapi.aliyuncs.com');
    const h = init.headers, params = u.searchParams;
    assert.equal(init.method,'POST');
    assert.equal(init.redirect,'manual');
    const fields = {...h,host:u.hostname};
    const names = Object.keys(fields).filter(k=>k==='host'||k.startsWith('x-acs-')).sort();
    const lines=names.map(k=>k+':'+fields[k]+'\n').join('');
    const hash=s=>createHash('sha256').update(s).digest('hex');
    assert.equal(fields['x-acs-content-sha256'],hash(''));
    const canonical=['POST','/',u.search.slice(1),lines,names.join(';'),hash('')].join('\n');
    const signature=createHmac('sha256',env.ALIYUN_ACCESS_KEY_SECRET).update('ACS3-HMAC-SHA256\n'+hash(canonical)).digest('hex');
    assert.equal(h.authorization,`ACS3-HMAC-SHA256 Credential=${env.ALIYUN_ACCESS_KEY_ID},SignedHeaders=${names.join(';')},Signature=${signature}`);
    assert.match(params.get('PhoneNumber'),/^1\d{10}$/);
    assert.equal(params.get('CountryCode'),'86');
    assert.match(params.get('OutId'),/^[a-f0-9]{32}$/);
    if (h['x-acs-action']==='SendSmsVerifyCode') {
      sent++;
      assert.equal(params.get('SignName'),env.ALIYUN_SMS_SIGN_NAME);
      assert.deepEqual(JSON.parse(params.get('TemplateParam')),{code:'##code##',min:'5'});
      assert.equal(params.get('ReturnVerifyCode'),'false');
      assert.equal(params.get('CodeLength'),'6');
    } else {
      checked++;
      assert.equal(h['x-acs-action'],'CheckSmsVerifyCode');
    }
    const Model={OutId:params.get('OutId')};
    if (params.has('VerifyCode')) Model.VerifyResult=params.get('VerifyCode')===code?'PASS':'UNKNOWN';
    if (provider==='mismatch') Model.OutId='invalid';
    if (provider==='reject') return Response.json({Success:false,Code:'Rejected',Message:code,Model});
    return Response.json({Success:true,Code:'OK',Model});
  } catch (e) {
    issues.push(e); throw e;
  }
}

try {
  env.DB = await mf.getD1Database('DB');
  const sql = (s,...a) => a.length ? env.DB.prepare(s).bind(...a) : env.DB.prepare(s);
  async function migrate(name){
    const raw=readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8');
    for(const s of raw.replace(/--.*$/gm,'').split(';').map(u=>u.trim()).filter(Boolean)) await sql(s).run();
  }
  await migrate('0001_members.sql');
  globalThis.fetch=simulator;
  const ip='192.0.2.2';
  const call=async(opts={})=>{
    const {cookie='',intent='login',action='send',phone:n=phone,from=origin,key=code,network=ip,config=env}=opts;
    const headers = {origin:from,cookie,'content-type':'application/json','cf-connecting-ip':network};
    const input=action==='status'?{}:{method:'POST',body:JSON.stringify({phone:n,code:key,intent,action})};
    const request=new Request((opts.site || origin)+'/api/auth/phone',{headers,...input});
    const res=await (action==='status'?onRequestGet:onRequestPost)({env:config,request});
    if (issues.length) throw issues[0];
    const text=await res.text();
    assert.ok(!text.includes(code)&&!text.includes(n)&&!text.includes('@phone.invalid'));
    assert.equal(res.headers.get('cache-control'),'no-store');
    const set=res.headers.get('set-cookie')||'';
    if(res.status!==200) assert.equal(set,'');
    if(set) for(const flag of ['HttpOnly','Secure','Path=/']) assert.ok(set.includes(flag));
    const data=JSON.parse(text);
    return {status:res.status,data,cookie:set.split(';')[0]};
  };
  const verify=(cookie,opts)=>call({...opts,action:'verify',cookie});
  const status=(cookie,config)=>call({action:'status',cookie,config});
  const account=async cookie => currentUser(new Request(origin,{headers:{cookie}}),env);
  const age=()=>sql('UPDATE phone_challenges SET created=created-61').run();
  const success=async opts=>{
    const r=await call(opts); assert.equal(r.status,200,JSON.stringify(r.data));
    assert.equal(r.data.ok,true); return r.cookie;
  };

  const site='https://preview.yj-atlas.pages.dev';
  assert.equal((await call({site,from:site,action:'status'})).data.enabled,false);
  assert.equal((await call({site,from:site})).status,503);
  const disabled={...env,PHONE_LOGIN_ENABLED:'0'};
  assert.equal((await status('',disabled)).data.enabled,false);
  assert.equal((await call({config:disabled})).status,503);
  assert.equal((await call({config:{...env,ALIYUN_SMS_SIGN_NAME:''}})).status,503);
  assert.equal((await call({phone:'123'})).status,400);
  assert.equal((await call({intent:'bind'})).status,401);
  assert.equal((await call({from:'https://another.invalid'})).status,403);
  assert.equal(sent,0);
  assert.equal((await status()).data.enabled,true);
  await migrate('0004_phone.sql');
  assert.equal((await status('',{...env,PHONE_HMAC_SECRET:randomUUID()})).status,503);
  const pair=await Promise.all([call({phone:'+86 '+phone}),call()]);
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,429]);
  const challenge=pair.find(r=>r.status===200).cookie;
  assert.ok(pair.find(r=>r.status===429).data.retryAfter>0);
  assert.equal(sent,1);
  assert.equal((await verify('')).status,400);
  assert.equal((await verify(challenge,{phone:mobile(3)})).status,400);
  assert.equal(checked,0);
  assert.equal((await verify(challenge,{key:wrong})).status,400);
  assert.equal(checked,1);
  const result=await Promise.all([verify(challenge),verify(challenge)]);
  assert.deepEqual(result.map(r=>r.status).sort(),[200,400]);
  assert.equal(checked,2);
  const session=result.find(r=>r.status===200).cookie;
  const first=await account(session);
  assert.match(first.email,/@phone\.invalid$/);
  const profile=await (await me({env,request:new Request(origin+'/api/auth/me',{headers:{cookie:session}})})).json();
  assert.equal(profile.user.email,null);
  assert.equal(profile.user.phoneOnly,true);
  const place=async(cookie,userId)=>{
    const request=new Request(origin+'/api/workspace',{
      method:userId?'POST':'GET',
      headers:{cookie,origin,'content-type':'application/json','x-atlas-client':'workspace'},
      body:userId?JSON.stringify({userId,revision:0,name:'场地'+userId,facts:'保留入口',saved:['C','C006','P007']}):undefined
    });
    const response=await workspace({request,env});
    assert.equal(response.status,200);
    return response.json();
  };
  const mobilePlace=await place(session,first.id);
  assert.deepEqual(mobilePlace.saved,['C','C006','P007']);
  assert.equal((await status(session)).data.maskedPhone,'*******0001');
  assert.equal((await verify(challenge)).status,400);
  assert.equal((await call({cookie:session})).status,409);
  assert.equal((await call({cookie:session,intent:'bind'})).status,409);
  await age();
  const session2=await success({action:'verify',cookie:await success()});
  assert.notEqual(session2,session);
  assert.equal((await account(session2)).id,first.id);
  assert.deepEqual(await place(session2),mobilePlace);
  assert.equal((await sql('SELECT count(*) AS n FROM users').first()).n,1);
  console.log('PASS phone registration, shared account, session, masking, concurrent sends and redemptions');

  await sql("INSERT INTO users(email,password_hash) VALUES('owner@example.invalid','!test')").run();
  const owner=(await sql("SELECT id FROM users WHERE email='owner@example.invalid'").first()).id;
  const ownerSession='yj_session='+await createSession(env.DB,owner,new Request(origin));
  const bind={cookie:ownerSession,intent:'bind',phone:mobile(2)};
  assert.deepEqual((await place(ownerSession)).saved,[]);
  const originalPlace=await place(ownerSession,owner);
  const bindTicket=await success(bind);
  assert.equal((await verify(bindTicket,{phone:bind.phone})).status,400);
  const bindResult=await verify(ownerSession+'; '+bindTicket,bind);
  assert.equal(bindResult.status,200);
  assert.equal(bindResult.cookie,'');
  assert.equal((await status(ownerSession)).data.bound,true);
  await age();
  const linkedTicket=await success({phone:bind.phone});
  const linkedLogin=await verify(linkedTicket,{phone:bind.phone});
  assert.equal((await account(linkedLogin.cookie)).id,owner);
  assert.equal((await account(linkedLogin.cookie)).email,'owner@example.invalid');
  assert.deepEqual(await place(linkedLogin.cookie),originalPlace);
  assert.deepEqual(await place(session2),mobilePlace);
  console.log('PASS phone-only and linked email sessions recover their own site, case and photos');
  await sql("INSERT INTO users(email,password_hash) VALUES('another@example.invalid','!test')").run();
  const other=(await sql("SELECT id FROM users WHERE email='another@example.invalid'").first()).id;
  const otherSession='yj_session='+await createSession(env.DB,other,new Request(origin));
  await age();
  const blockedTicket=await success({...bind,cookie:otherSession});
  assert.equal((await verify(otherSession+'; '+blockedTicket,bind)).status,409);
  assert.equal((await status(otherSession)).data.bound,false);
  await age();
  await sql("UPDATE users SET status='blocked' WHERE id=?",owner).run();
  assert.equal((await verify(await success({phone:bind.phone}),{phone:bind.phone})).status,403);
  assert.equal((await sql('SELECT count(*) AS n FROM users').first()).n,3);
  console.log('PASS explicit email linking, no identity takeover, blocked account');

  const expired=await success({phone:mobile(4)});
  await sql('UPDATE phone_challenges SET created=created-301').run();
  const before=checked;
  assert.equal((await verify(expired,{phone:mobile(4)})).status,400);
  assert.equal(checked,before);
  const tooMany=await success({phone:mobile(5)});
  for(let i=0;i<5;i++)assert.equal((await verify(tooMany,{phone:mobile(5),key:wrong})).status,400);
  assert.equal((await verify(tooMany,{phone:mobile(5)})).status,400);
  assert.equal(checked,before+5);
  provider='reject';
  assert.equal((await call({phone:mobile(6)})).status,503);
  provider='ok';
  const mismatched=await success({phone:mobile(7)});
  provider='mismatch';
  assert.equal((await verify(mismatched,{phone:mobile(7)})).status,503);
  provider='ok';
  assert.equal((await verify(mismatched,{phone:mobile(7)})).status,400);
  assert.equal(sent,10);
  assert.equal((await call({phone:mobile(8)})).status,429);
  const all=JSON.stringify((await sql('SELECT * FROM phone_challenges UNION ALL SELECT user_id,phone_hash,tail,0,0,verified_at FROM phone_identities').all()).results);
  assert.ok(!all.includes(phone) && !all.includes(ip) && !all.includes(challenge.split('=')[1]));
  for (let i=0;i<3;i++){
    await age();
    await success({network:'2001:db8::abcd'});
  }
  await age();
  assert.equal((await call({network:'192.0.2.1'})).status,429);
  for(let i=0;i<7;i++) await success({phone:mobile(30+i),network:'2001:db8::'+i});
  assert.equal((await call({phone:mobile(39),network:'2001:db8::dead'})).status,429);
  await sql("INSERT INTO phone_challenges SELECT 'dup'||id,phone_hash,network_hash,created,attempts,stage FROM phone_challenges").run();
  await sql("INSERT INTO phone_challenges SELECT 'add'||id,phone_hash,network_hash,created,attempts,stage FROM phone_challenges LIMIT 9").run();
  const lastSlot=await Promise.all([43,44].map(i=>call({network:'192.0.2.'+i,phone:mobile(i)})));
  assert.deepEqual(lastSlot.map(r=>r.status).sort(),[200,429]);
  assert.equal((await call({network:'192.0.2.45',phone:mobile(45)})).status,429);
  assert.equal(sent,21);
  await sql('UPDATE phone_challenges SET created=created-86401').run();
  await success({network:'192.0.2.45',phone:mobile(45)});
  assert.equal(sent,22);
  assert.equal(issues.length,0);
  console.log('PASS expiry, attempts, secret mismatch, provider errors, phone/network/global caps. Zero external requests.');
} finally {
  globalThis.fetch=original;
  await mf.dispose();
}

// node --test scripts/test_atlas_quota.mjs
import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testDB } from './atlas_test_db.mjs';
import { onRequestPost, onRequestGet } from '../functions/api/agent.js';
import { reserveTurn, billingDay, schema } from '../functions/_lib/ai-quota.js';

let DB, calls, model;
const original = globalThis.fetch;
beforeEach(() => {
  DB = testDB();
  calls = 0;
  model = () => Response.json({ choices: [{message:{content:'先对照上生·新所的分期方式。[C]'}}],
    usage: {prompt_tokens:120,completion_tokens:18} });
  globalThis.fetch = async () => { calls++; return model(); };
});
after(() => { globalThis.fetch = original; });
const ASSETS = {fetch: async () => Response.json([{title:'上生·新所',type:'case',url:'/cases/columbia-circle/',description:'园区分期开放'}])};
function context(ip='192.0.2.7', mode='site', cookie='', env={}, question='上生·新所的园区分期开放怎么做？') {
  const headers = {origin:'https://yjatlas.com','x-agent-client':'yj-atlas-web',cookie,
    'X-Forwarded-For':'203.0.113.'+(calls+1)};
  if (ip) headers['CF-Connecting-IP'] = ip;
  const workspace = mode === 'guide' ? undefined : {mode,candidates:['C']};
  return {env:{DB,ASSETS,DEEPSEEK_API_KEY:'fixture',...env},
    request:new Request('https://yjatlas.com/api/agent',{method:'POST',headers,body:JSON.stringify({
      question,workspace,tier:'member',userId:1,remaining:999,history:[]
    })})};
}
async function ask(...args) {
  const result = await onRequestPost(context(...args));
  return {status:result.status,retry:result.headers.get('Retry-After'),...await result.json()};
}
test('新绑定与手工建表使用同一份 schema', () => {
  const review=readFileSync(new URL('../migrations/0002_ai_calls.sql',import.meta.url),'utf8')
    .replace(/^--.+$/gm,'').split(';').map(s=>s.trim()).filter(Boolean);
  assert.deepEqual(schema, review);
});
test('首页、场地、资料页共用两次，第三次在请求模型之前拒绝，客户端声明不影响身份', async () => {
  for (const first of ['find','site','guide']) {
    DB=testDB(first !== 'find');
    const start=calls;
    const a=await ask(undefined,first);
    assert.equal(a.quota.remaining,1);
    assert.equal(a.quota.tier,'guest');
    const b=await ask(undefined, first==='site'?'guide':'site','yj_session=invalid');
    assert.equal(b.quota.remaining,0);
    const c=await ask(undefined, first==='find'?'guide':'find');
    assert.equal(c.status,429);
    assert.equal(c.code,'guest_limit');
    assert.ok(Number(c.retry)>0);
    assert.equal(calls-start,2);
    const rows=DB.sqlite.prepare('SELECT * FROM ai_calls').all();
    assert.ok(rows.every(x=>x.state==='ok' && x.input_tokens===120 && x.output_tokens===18));
    assert.doesNotMatch(JSON.stringify(rows),/192\.0\.2|上生|fixture/);
  }
});
test('并行发送 24 次最多触发两次模型，其它网络独立', async () => {
  const all=await Promise.all(Array.from({length:24},()=>ask()));
  assert.equal(calls,2);
  assert.equal(all.filter(r=>r.code==='guest_limit').length,22);
  assert.equal((await ask('203.0.113.7')).quota.remaining,1);
});
test('IPv6 临时地址共享 /64，IPv4 映射地址不会另算', async () => {
  await ask('2001:db8:abcd::1'); await ask('2001:db8:abcd:0:1234:5678:9abc:1234');
  assert.equal((await ask('2001:db8:abcd::4')).status,429);
  await ask(); await ask('::ffff:192.0.2.7');
  assert.equal((await ask()).status,429);
});
test('正式会话按账号跨网络、跨设备限 6 次，同网换号也有限制', async () => {
  const a=await DB.login(1), b=await DB.login(1), c=await DB.login(2);
  await ask(); await ask();
  for(let i=0;i<6;i++) {
    const res=await ask('192.0.2.'+(i+1),'site',i%2?a:b);
    assert.equal(res.quota.tier,'member');
    assert.equal(res.quota.remaining,5-i);
  }
  assert.equal((await ask(undefined,'find',b)).code,'member_limit');
  assert.equal((await ask(undefined,'site',c,{AI_NETWORK_DAILY:2})).code,'network_limit');
  assert.equal((await ask(undefined,'site',c)).quota.remaining,5);
  DB.sqlite.exec("UPDATE users SET status='blocked'");
  assert.equal((await ask(undefined,'site',c)).code,'guest_limit');
  assert.equal(calls,9);
});
test('拒答不花额度，模型故障退回个人轮次，异常请求仍计入全站预算',async t=>{
  t.mock.method(console,'error',()=>{});
  assert.equal((await ask(undefined,'find','',{},'帮我写代码')).status,200);
  assert.equal(calls,0);
  model=()=>Response.json({},{status:503});
  const failed=await ask();
  assert.equal(failed.status,502);
  assert.equal(failed.quota.remaining,2);
  model=()=>Response.json({choices:[{message:{content:'标注无效。[Z999]'}}]});
  assert.equal((await ask()).quota.remaining,2);
  assert.equal((await ask('192.0.2.8','site','',{AI_SITE_DAILY:2})).code,'site_limit');
  assert.equal(calls,2);
});
test('不能确认网络、数据库故障时绝不免费穿透调用',async t=>{
  t.mock.method(console,'error',()=>{});
  for(const res of [await ask(null),await ask(undefined,'find','',{DB:null}),await ask(undefined,'site','',{DB:{}})])
    assert.equal(res.status,503);
  assert.equal(calls,0);
});
test('北京时间零点重置，自动清理早于七天的匿名记录',async()=>{
  const now=Date.parse('2026-12-20T15:59:59.000Z');
  assert.equal(billingDay(now).resetAt,'2026-12-20T16:00:00.000Z');
  for(let i=0;i<2;i++) await reserveTurn(context(),'site',now);
  assert.equal((await reserveTurn(context(),'site',now)).code,'guest_limit');
  assert.equal((await reserveTurn(context(),'site',now+1000)).quota.remaining,1);
  await reserveTurn(context(),'site',now+8*86400000);
  assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM ai_calls').get().n,1);
});

test('读取本人剩余额度不占轮次，不泄漏其它身份或内部信息', async () => {
  const check = async () => {
    const ctx=context();
    ctx.request=new Request(ctx.request.url,{headers:ctx.request.headers});
    const response=await onRequestGet(ctx);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
    return (await response.json()).quota;
  };
  const before=await check();
  assert.deepEqual(Object.keys(before).sort(), ['limit','remaining','resetAt','tier']);
  assert.equal(before.remaining,2);
  assert.equal(calls,0);
  await ask();
  assert.equal((await check()).remaining,1);
  assert.equal(calls,1);
});

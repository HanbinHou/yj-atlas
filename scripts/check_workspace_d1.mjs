import {onRequest as workspaceHandler} from '../functions/api/workspace.js';
import cases from '../src/data/illustrated-cases.json' with {type:'json'};
import {schema} from '../functions/_lib/workspace-db.js';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { onRequestPost as register } from '../functions/api/auth/register.js';
import { onRequestPost as login } from '../functions/api/auth/login.js';
import { onRequestGet as me } from '../functions/api/auth/me.js';
import { onRequest as logout } from '../functions/api/auth/logout.js';

const require = createRequire(import.meta.url);
const { Miniflare } = require(require.resolve('miniflare', {
  paths: [import.meta.dirname, ...(process.env.APPDATA ? [path.join(process.env.APPDATA, 'npm/node_modules/wrangler')] : [])],
}));
assert.equal(schema.trim(),readFileSync(new URL('../migrations/0003_workspace.sql',import.meta.url),'utf8').replace(/\r\n/g,'\n').trim());
const mf = new Miniflare({
  modules: true, script: 'export default { fetch(){ return new Response("local") } }',
  host: '127.0.0.1', compatibilityDate: '2026-07-25', d1Databases: ['DB'], d1Persist: false,
});
const origin = 'https://atlas-test.invalid';
const password = randomUUID();
const email = 'owner@atlas-test.invalid';


try {
  const DB = await mf.getD1Database('DB');
  const query = (sql, ...params) => params.length ? DB.prepare(sql).bind(...params) : DB.prepare(sql);
  // Current migrations contain no triggers or embedded semicolons. D1 prepares one statement at a time.
  async function migrate(url) {
    const sql = readFileSync(url, 'utf8').replace(/--.*$/gm, '');
    for (const statement of sql.split(';').map(s => s.trim()).filter(Boolean)) {
      await query(statement).run();
    }
  }
  async function call(endpoint, status, { data, cookie, from = origin } = {}) {
    const handler = { register, login, me, logout }[endpoint];
    const headers = new Headers({ 'content-type': 'application/json', origin: from });
    if (cookie) headers.set('cookie', cookie);
    // Construct a Request and pass it directly to the handler. Never fetch a URL.
    const request = new Request(origin + '/api/auth/' + endpoint, {
      method: endpoint === 'me' ? 'GET' : 'POST', headers, body: JSON.stringify(data),
    });
    const res = await handler({ request, env: { DB } });
    assert.equal(res.status, status, endpoint + ' HTTP status');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const text = await res.text();
    assert.ok(!text.includes(password) && !/password_hash|token_hash|yj_session/i.test(text), 'No sensitive fields in JSON');
    const set = res.headers.get('set-cookie') ?? '';
    if (status >= 400) assert.ok(!set, 'Failure issued a cookie');
    if (status === 200 && ['register', 'login'].includes(endpoint)) {
      assert.ok(/^yj_session=[^;]+;/.test(set) && ['HttpOnly', 'Secure', 'SameSite=Lax'].every(t => set.includes(t)), 'Cookie flags');
    }
    if (endpoint === 'logout') assert.ok(set.includes('Max-Age=0'), 'Logout must clear cookie');
    return { user: JSON.parse(text).user, cookie: set.split(';')[0] };
  }
  const account = async cookie => (await call('me', 200, { cookie })).user;
  for (const file of ['0001_members.sql', '0002_ai_calls.sql']) {
    await migrate(new URL('../migrations/' + file, import.meta.url));
  }


  const data={email,password};
  const a=await call('register',200,{data});
  const b=await call('login',200,{data});
  const c=await call('register',200,{data:{email:'someone@atlas-test.invalid',password}});
  await call('register',400,{data:{email:'unavailable@phone.invalid',password}});
  const id=(await account(a.cookie)).id;
  assert.equal((await account(b.cookie)).id,id);
  const op=async(cookie,status,body,from=origin)=>{
    const request=new Request(origin+'/api/workspace',{method:body?'POST':'GET',
      headers:{cookie,origin:from,'x-atlas-client':'workspace','content-type':'application/json'},
      body:body?JSON.stringify(body):undefined});
    const res=await workspaceHandler({request,env:{DB}}),payload=await res.json();
    if(!status)return res.status;
    assert.equal(res.status,status,JSON.stringify({error:payload.error,revision:payload.revision,expected:status,actual:res.status}));
    assert.equal(res.headers.get('cache-control'),'no-store');
    return payload;
  };
  await op('',401);
  const empty=await op(a.cookie,200);
  assert.deepEqual(empty.saved,[]);
  const first={userId:id,revision:0,name:'厂房',facts:'保留入口',saved:['C','P007','C-S1','C006','P05']};
  await op(a.cookie,400,{...first,saved:['U1']});
  await op(a.cookie,400,{...first,saved:['C','C']});
  await op(a.cookie,400,{...first,messages:[]});
  await op(a.cookie,403,first,'https://other.invalid');
  await op(c.cookie,403,first);
  const one=await op(a.cookie,200,first);
  assert.equal(one.revision,1);
  assert.deepEqual(one.saved,first.saved);
  assert.deepEqual((await op(c.cookie,200)).saved,[]);
  assert.deepEqual(await op(b.cookie,200),one);
  const stale=await op(b.cookie,409,{...first,name:'旧值',saved:[]});
  assert.equal(stale.name,first.name);
  assert.deepEqual(stale.saved,first.saved);
  const two=await op(b.cookie,200,{...first,revision:1,saved:['A01','P007']});
  assert.deepEqual(two.saved,['A01','P007']);
  const results=await Promise.all([a,b].map((x,i)=>op(x.cookie,0,{...first,revision:2,name:'test'+i})));
  assert.deepEqual(results.sort(),[200,409]);
  const full=cases.flatMap(x=>[x.id,...Object.keys(x.photos),...x.sections.map((s,i)=>x.id+'-S'+(i+1))]);
  const all=await op(a.cookie,200,{...first,revision:3,saved:full});
  assert.equal(all.saved.length,209);
  assert.deepEqual([...all.saved].sort(),[...full].sort());
  await op(b.cookie,200,{...first,revision:4,saved:[]});
  assert.deepEqual((await op(a.cookie,200)).saved,[]);
  await call('logout',200,{cookie:a.cookie});
  await op(a.cookie,401);
  for(let i=0;i<11;i++)await call('login',401,{data:{email,password:randomUUID()}});
  await call('login',429,{data:{email,password:randomUUID()}});
  console.log('PASS: real email endpoints, 209 targets, session switching, CAS conflict, double writers, scoped removal, limits');

}finally{await mf.dispose()}

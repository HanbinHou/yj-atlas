// Test the real Worker Request constructor and fetch, with all egress intercepted.
// The Node D1 simulator stubs global fetch, so it cannot check Workers-specific options.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const req=createRequire(import.meta.url);
const {Miniflare}=req(req.resolve('miniflare',{paths:[import.meta.dirname,
  ...(process.env.APPDATA?[path.join(process.env.APPDATA,'npm/node_modules/wrangler')]:[])]}));
const root=path.resolve(import.meta.dirname,'..');
const date=readFileSync(path.join(root,'wrangler.toml'),'utf8')
  .match(/^compatibility_date\s*=\s*"(\d{4}-\d\d-\d\d)"/m)?.[1];
assert.ok(date);
const entry=`
import {sendCode,checkCode} from './functions/_lib/phone-provider.js';
export default {
  async fetch(request) {
    const env={ALIYUN_ACCESS_KEY_ID:'test',ALIYUN_ACCESS_KEY_SECRET:'only-local-test',
      ALIYUN_SMS_SIGN_NAME:'test',ALIYUN_SMS_TEMPLATE_CODE:'100001'};
    const id='a'.repeat(32);
    try {
      if(new URL(request.url).pathname==='/send') await sendCode(env,'13000000000',id);
      else if(!await checkCode(env,'13000000000',id,'000000')) return new Response('unverified');
      return new Response('ok');
    } catch(e) {return new Response(e.name,{status:502});}
  }
};`;
const attempts=[];
let redirect=false;
const mf=new Miniflare({
  host:'127.0.0.1',compatibilityDate:date,modulesRoot:root,
  modules:[
    {type:'ESModule',path:path.join(root,'sms-test.mjs'),contents:entry},
    ...['phone-provider','auth'].map(name=>({type:'ESModule',path:path.join(root,'functions','_lib',name+'.js')}))
  ],
  async outboundService(req) {
    const url=new URL(req.url);
    attempts.push([url.origin,req.method,req.headers.get('x-acs-action')]);
    if(url.origin!=='https://dypnsapi.aliyuncs.com') return new Response(null,{status:400});
    if(redirect) return Response.redirect('https://do-not-follow.invalid/',307);
    return Response.json({Success:true,Code:'OK',Model:{OutId:url.searchParams.get('OutId'),VerifyResult:'PASS'}});
  }
});
try {
  for(const [route,action] of [['send','SendSmsVerifyCode'],['verify','CheckSmsVerifyCode']]){
    for(redirect of [false,true]){
      attempts.length=0;
      const r=await mf.dispatchFetch('https://offline.invalid/'+route);
      const result=await r.text();
      assert.equal(r.status,redirect?502:200,route+' '+date+' result='+result+' outbound='+attempts.length);
      assert.deepEqual(attempts,[['https://dypnsapi.aliyuncs.com','POST',action]]);
    }
  }
  console.log('PASS workerd '+date+': send + verify reach local mock, redirects rejected, zero external requests.');
} finally {await mf.dispose();}

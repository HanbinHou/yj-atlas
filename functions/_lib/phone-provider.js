// Alibaba Cloud PNVS, RPC 2017-05-25, ACS3-HMAC-SHA256.
// https://help.aliyun.com/zh/sdk/product-overview/v3-request-structure-and-signature
// https://help.aliyun.com/zh/pnvs/developer-reference/api-dypnsapi-2017-05-25-checksmsverifycode
import { sha256hex } from './auth.js';

const encoder = new TextEncoder();
const host = 'dypnsapi.aliyuncs.com';
const algorithm = 'ACS3-HMAC-SHA256';

function configured(env) {
  const fields = ['ALIYUN_ACCESS_KEY_ID','ALIYUN_ACCESS_KEY_SECRET','ALIYUN_SMS_SIGN_NAME','ALIYUN_SMS_TEMPLATE_CODE'];
  return !!env.DB && env.PHONE_LOGIN_ENABLED === '1' &&
    typeof env.PHONE_HMAC_SECRET === 'string' && env.PHONE_HMAC_SECRET.trim().length >= 32 &&
    fields.every(k => typeof env[k] === 'string' && env[k].trim() !== '');
}

async function mac(key, input) {
  const secret = await crypto.subtle.importKey('raw', encoder.encode(key),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', secret, encoder.encode(input)));
  return Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
}

function encode(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

// The official PNVS client uses POST with RPC query parameters. Never log the request,
// upstream errors or response. No retries or redirects to another origin.
async function rpc(env, action, fields) {
  const query = Object.keys(fields).sort().map(key => `${encode(key)}=${encode(fields[key])}`).join('&');
  const digest = await sha256hex('');
  const headers = {
    host,
    'x-acs-action': action,
    'x-acs-content-sha256': digest,
    'x-acs-date': new Date().toISOString().slice(0,19) + 'Z',
    'x-acs-signature-nonce': crypto.randomUUID(),
    'x-acs-version':'2017-05-25',
  };
  const keys = Object.keys(headers).sort();
  const names = keys.join(';');
  const lines = keys.map(k => k + ':' + headers[k] + '\n').join('');
  const canonical = ['POST','/',query,lines,names,digest].join('\n');
  const signature = await mac(env.ALIYUN_ACCESS_KEY_SECRET, algorithm + '\n' + await sha256hex(canonical));
  headers.authorization = `${algorithm} Credential=${env.ALIYUN_ACCESS_KEY_ID},SignedHeaders=${names},Signature=${signature}`;
  headers.accept = 'application/json';
  delete headers.host; // fetch supplies the canonical host from the fixed HTTPS URL.
  // On our Workers compatibility date redirect:'error' throws before sending.
  // Never follow a redirect with a signed request, phone number or OTP.
  const response = await fetch(`https://${host}/?${query}`, {
    headers, method:'POST', redirect:'manual', signal:AbortSignal.timeout(9000),
  });
  if (response.status >= 300 && response.status < 400) throw Error('SMS provider redirect rejected');
  if (!response.ok) throw Error('SMS provider unavailable');
  const result = await response.json();
  if (result?.Success !== true || result?.Code !== 'OK' ||
      (result.Model?.OutId && result.Model.OutId !== fields.OutId)) throw Error('SMS provider rejected request');
  return result.Model;
}

async function sendCode(env, phone, outId) {
  await rpc(env,'SendSmsVerifyCode',{
    CountryCode:'86', PhoneNumber:phone, OutId: outId,
    SignName:env.ALIYUN_SMS_SIGN_NAME, TemplateCode:env.ALIYUN_SMS_TEMPLATE_CODE,
    TemplateParam:JSON.stringify({code:'##code##',min:'5'}),
    CodeLength:6, CodeType:1, ValidTime:300, DuplicatePolicy:1, Interval:60,
    ReturnVerifyCode:false, AutoRetry:0,
  });
}

async function checkCode(env, phone, outId, code) {
  const model = await rpc(env,'CheckSmsVerifyCode',{
    CountryCode:'86', PhoneNumber:phone, OutId: outId, VerifyCode:code,
  });
  return model?.VerifyResult === 'PASS';
}

export { configured, mac, sendCode, checkCode };

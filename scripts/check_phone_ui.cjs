// Run after build with Playwright and Edge. Static files and mocked API only.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { existsSync } = require('node:fs');
const base = 'https://atlas-test.invalid';
const dist = path.resolve(__dirname, '../dist');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const width of [360, 1440]) {
      const p = await browser.newPage({ viewport: {width, height:850}, serviceWorkers:'block' });
      p.setDefaultTimeout(6000);
      const errors = [], calls = [];
      let user = null, bound = false;
      p.on('pageerror', e => errors.push(e.message));
      await p.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin !== base) return route.abort();
        const name = url.pathname;
        const json = data => route.fulfill({json:data});
        if (name === '/api/auth/me') return json({user});
        if (name === '/api/auth/login') {
          user = {id:1,email:'member@example.invalid'};
          return json({ok:true});
        }
        if (name === '/api/auth/phone') {
          if (req.method() === 'GET') return json({enabled:true, signedIn:!!user, bound, maskedPhone:bound?'*******0001':null});
          const {action,intent} = req.postDataJSON();
          calls.push(intent + '-' + action);
          if (action === 'send') return json({ok:true,retryAfter:60});
          if (intent==='login') user = {id:2,email:null,phoneOnly:true};
          bound = true;
          return json({ok:true});
        }
        if (name.startsWith('/api/')) return json({});
        const filename = path.resolve(dist, '.'+name+(name.endsWith('/')?'index.html':''));
        if (!filename.startsWith(dist+path.sep) || !existsSync(filename)) return route.fulfill({status:404});
        return route.fulfill({path:filename});
      });
      const submitPhone = async () => {
        await p.fill('#phone-form [name=phone]', '+86 130 0000 0001');
        await p.click('#send-code');
        await p.getByText(/恒创联众/).waitFor();
        assert.ok(await p.isDisabled('#send-code'));
        await p.fill('#phone-code','12345');
        assert.ok(await p.isDisabled('#verify-code'));
        await p.fill('#phone-code','123456');
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await p.click('#verify-code');
      };
      await p.goto(base+'/account/login/?method=phone');
      await p.click('.phone-help a');
      await p.fill('#auth-form [name=email]','member@example.invalid');
      await p.fill('#auth-form [name=password]','only-local-test');
      await p.click('#submit-btn');
      await p.waitForURL(base+'/account/#phone-bind');
      await submitPhone();
      await p.getByText(/绑定成功/).waitFor();
      assert.equal(await p.textContent('#p-email'),'member@example.invalid');
      user = null; bound = false;
      await p.goto(base+'/account/register/?next=/account/');
      await p.click('#phone-tab');
      await submitPhone();
      await p.waitForURL(base+'/account/');
      await p.getByText('手机用户',{exact:true}).first().waitFor();
      assert.deepEqual(calls,['bind-send','bind-verify','login-send','login-verify']);
      assert.deepEqual(errors,[]);
      await p.close();
      console.log('PASS isolated email-to-bind and phone signup UI at '+width+'px');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});

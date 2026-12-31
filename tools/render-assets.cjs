// Regenerates assets/og.png, app icons and favicon.svg from tools/brand.html + js/icons.js.
// Run: node tools/render-assets.cjs   (needs Playwright + Chromium; set CHROME_PATH / PLAYWRIGHT_PATH if not default)
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'assets');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--no-zygote', '--disable-gpu'], env: { ...process.env, HOME: '/tmp', XDG_CONFIG_HOME: '/tmp' } });
  const p = await b.newPage({ viewport: { width: 1300, height: 1300 } });
  const BASE = 'https://brand.local/';
  await p.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.abort(); const f = path.join(ROOT, u.slice(BASE.length).split('?')[0]); r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); });
  await p.goto(BASE + 'tools/brand.html'); await p.waitForTimeout(400);
  await p.locator('#og').screenshot({ path: path.join(OUT, 'og.png') });
  const icon = p.locator('#appicon');
  for (const s of [512, 192, 180]) {
    await p.evaluate(s => { const e = document.getElementById('appicon'); e.style.width = e.style.height = s + 'px'; e.innerHTML = NPCME_LOGO(Math.round(s * 0.82)); }, s);
    await icon.screenshot({ path: path.join(OUT, s === 180 ? 'apple-touch-icon.png' : 'icon-' + s + '.png') });
  }
  const svg = await p.evaluate(() => NPCME_LOGO(64).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true"', ''));
  fs.writeFileSync(path.join(OUT, 'favicon.svg'), svg);
  await b.close(); console.log('assets rendered');
})();

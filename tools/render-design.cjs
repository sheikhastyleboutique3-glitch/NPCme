// Renders assets/design/design-*.jpg from tools/design-sheets.html. Run: node tools/render-design.cjs
// Needs Playwright; set PLAYWRIGHT_PATH / CHROME_PATH if not installed in the default place.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const ROOT = path.join(__dirname, '..'), BASE = 'https://design.local/';
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--no-zygote', '--disable-gpu'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 1200 } });
  await p.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(BASE)) return r.continue(); const f = path.join(ROOT, u.slice(BASE.length).split('?')[0]); r.fulfill({ body: fs.readFileSync(f), contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); });
  await p.goto(BASE + 'tools/design-sheets.html'); await p.waitForTimeout(2500);
  for (const [id, name] of [['characters', 'design-characters'], ['brand', 'design-brand'], ['cardsheet', 'design-cards']]) await p.locator('#' + id).screenshot({ path: path.join(ROOT, 'assets/design', name + '.jpg'), type: 'jpeg', quality: 84 });
  await b.close(); console.log('design sheets rendered');
})();

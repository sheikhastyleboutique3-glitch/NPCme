// Posts the Daily Glitch reminder and newly approved projects to Telegram. Run daily by .github/workflows/telegram.yml.
// Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID. Reads only public data with the publishable key.
import fs from 'node:fs';
const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
if (!token || !chat) { console.log('Telegram secrets not set, nothing to do.'); process.exit(0); }
const cfg = fs.readFileSync(new URL('../js/config.js', import.meta.url), 'utf8');
const pick = k => (cfg.match(new RegExp(k + ':\\s*"([^"]*)"')) || [])[1] || '';
const SITE = 'https://npcme.onrender.com', url = pick('SUPABASE_URL'), key = pick('SUPABASE_ANON_KEY');
let projects = [];
try {
  const r = await fetch(`${url}/rest/v1/rpc/new_projects`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ hours: 24 }) });
  if (r.ok) projects = await r.json(); else console.log('Could not read new projects:', r.status);
} catch (e) { console.log('Could not read new projects'); }
let text = `👁 A new Daily Glitch is ready. Can you break it?\n${SITE}/awaken.html`;
if (projects.length) text += '\n\nNew projects looking for people:\n' + projects.slice(0, 8).map(p => `• ${String(p.title).replace(/\s+/g, ' ')}\n${SITE}/projects.html#p=${Number(p.id)}`).join('\n');
const send = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }) });
// never print the request URL: it contains the bot token
if (!send.ok) { console.log('Telegram refused the message:', send.status); process.exit(1); }
console.log('Posted.');

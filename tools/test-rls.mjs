// Tests supabase/setup.sql on an in-process Postgres (PGlite) with a stub of Supabase's auth schema.
// Run: npm i @electric-sql/pglite && node tools/test-rls.mjs     (or set PGLITE_PATH to its dist/index.js)
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_PATH || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`);
await db.exec(fs.readFileSync(new URL('../supabase/setup.sql', import.meta.url), 'utf8'));

const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', M = '00000000-0000-0000-0000-0000000000ad';
for (const [id, e] of [[A, 'a@x.test'], [B, 'b@x.test'], [M, 'admin@x.test']]) await db.query('insert into auth.users values ($1,$2)', [id, e]);
await db.query('insert into admins values ($1)', [M]);

let pass = 0, fail = 0;
async function as(who) { await db.exec('reset role'); await db.query(`select set_config('test.uid', $1, false)`, [who || '']); await db.exec('set role ' + (who ? 'authenticated' : 'anon')); }
async function rows(sql) { return (await db.query(sql)).rows; }
async function check(name, who, sql, want) {
  await as(who); let got;
  try { const r = await db.query(sql); got = want === 'error' ? 'no error' : typeof want === 'number' ? (r.affectedRows || r.rows.length) : String(Object.values(r.rows[0] || {})[0]); }
  catch (e) { got = 'error'; if (want !== 'error') got += ': ' + e.message; }
  if (got === want) pass++; else { fail++; console.log('FAIL', name, '| wanted', want, '| got', got); }
}

await check('profile auto-created', A, 'select count(*)::text from profiles', '3');
await check('visitor cannot post', null, `insert into projects (title,cat,summary) values ('Hack','idea','visitor posting here')`, 'error');
await check('member posts', A, `insert into projects (owner,title,cat,summary,status,donate_url) values ('${A}','Robot art','project','A gallery of robot art','approved','https://evil.test')`, 1);
await check('self-approval ignored', A, 'select status from projects', 'pending');
await check('self donate link ignored', A, 'select (donate_url is null)::text from projects', 'true');
await db.exec('reset role'); const P = (await rows('select id from projects'))[0].id;
await check('cannot post as someone else', B, `insert into projects (owner,title,cat,summary) values ('${A}','Fake post','idea','posting as another member') returning (owner = '${B}')::text`, 'true');
await as(B); await db.query(`delete from projects where owner='${B}'`);
await check('pending hidden from others', B, 'select * from projects', 0);
await check('pending hidden from visitors', null, 'select * from projects', 0);
await check('cannot follow hidden project', B, `insert into follows (project_id) values (${P})`, 'error');
await check('admin sees pending', M, 'select * from projects', 1);
await check('member cannot approve', B, `update projects set status='approved' where id=${P}`, 0);
await check('admin approves', M, `update projects set status='approved' where id=${P}`, 1);
await check('visitor reads approved', null, 'select * from projects', 1);
await check('owner got approval notice', A, `select kind from notifications`, 'approved');
await check('follow', B, `insert into follows (project_id) values (${P})`, 1);
await check('follower count public', null, 'select followers(p)::text from projects p', '1');
await check('follow list private', A, 'select * from follows', 0);
await check('owner told of follower', A, `select count(*)::text from notifications where kind='follow'`, '1');
await check('non-owner cannot post update', B, `insert into updates (project_id,body) values (${P},'not mine')`, 'error');
await check('owner posts update', A, `insert into updates (project_id,body) values (${P},'First sketch is done')`, 1);
await check('follower notified', B, `select count(*)::text from notifications where kind='update'`, '1');
await check('cannot read others notifications', M, 'select * from notifications', 0);
await check('comment', B, `insert into comments (project_id,body) values (${P},'I love it')`, 1);
await check('cannot forge comment author', B, `insert into comments (project_id,author,body) values (${P},'${A}','forged')`, 'error');
await check('wallet address refused', B, `insert into comments (project_id,body) values (${P},'send to 0x52908400098527886E0F7030069857D2E4169EE7')`, 'error');
await check('recovery phrase refused', B, `insert into comments (project_id,body) values (${P},'seed phrase: apple banana')`, 'error');
await check('non-owner cannot add milestone', B, `insert into milestones (project_id,title) values (${P},'x')`, 'error');
await check('owner milestone', A, `insert into milestones (project_id,title) values (${P},'Launch gallery')`, 1);
await check('non-owner cannot tick it', B, 'update milestones set done=true', 0);
await check('offer help', B, `insert into offers (project_id,skill) values (${P},'design')`, 1);
await check('one offer each', B, `insert into offers (project_id,skill) values (${P},'code')`, 'error');
await check('member cannot hide comments', A, 'update comments set hidden=true', 0);
await check('report', A, `insert into reports (kind,target,reason) values ('comments',(select max(id) from comments),'spam')`, 1);
await check('reports private', B, 'select * from reports', 0);
await check('admin hides comment', M, 'update comments set hidden=true', 1);
await check('hidden comment gone for visitors', null, 'select * from comments', 0);
await check('editing approved text needs new review', A, `update projects set summary='Completely different text now' where id=${P} returning status`, 'pending');
await check('admin re-approves', M, `update projects set status='approved', donate_url='https://gofundme.com/x' where id=${P}`, 1);
await check('admin hides', M, `update projects set status='hidden' where id=${P}`, 1);
await check('owner cannot unhide by editing', A, `update projects set summary='Trying to get it back online' where id=${P} returning status`, 'hidden');
await check('wall post forced pending', B, `insert into wall (cat,body,status) values ('idea','Sticker pack','approved') returning status`, 'pending');
await check('pending wall hidden', null, 'select * from wall', 0);
await check('own cloud save', A, `insert into saves (data) values ('{"npcme_cards":"{}"}')`, 1);
await check('cannot read another save', B, 'select * from saves', 0);
await check('admin cannot read saves', M, 'select * from saves', 0);
await check('cannot write score for another', B, `insert into scores (user_id,game,score) values ('${A}','duel',5)`, 'error');
await check('own score', B, `insert into scores (game,score) values ('duel',5)`, 1);
await check('member cannot make admin', B, `insert into admins values ('${B}')`, 'error');
await check('member cannot ban', B, `insert into banned values ('${A}')`, 'error');
for (let i = 0; i < 4; i++) await check('posting within limit ' + i, A, `insert into projects (title,cat,summary) values ('P${i}x','idea','rate limit test post')`, 1);
await check('sixth post in an hour refused', A, `insert into projects (title,cat,summary,created_at) values ('P9x','idea','rate limit test post', now() - interval '2 days')`, 'error');
await check('admin bans', M, `insert into banned values ('${B}')`, 1);
await check('banned cannot comment', B, `insert into comments (project_id,body) values (${P},'still here')`, 'error');
await check('banned cannot follow', B, `insert into follows (project_id) values (${P})`, 'error');
await check('visitor cannot delete accounts', null, 'select delete_my_account()', 'error');
await check('delete own account', A, 'select delete_my_account()', 1);
await db.exec('reset role');
const left = (await rows(`select (select count(*) from projects)::int p, (select count(*) from saves)::int s, (select count(*) from profiles)::int u`))[0];
if (left.p === 0 && left.s === 0 && left.u === 2) pass++; else { fail++; console.log('FAIL account data removed', left); }
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

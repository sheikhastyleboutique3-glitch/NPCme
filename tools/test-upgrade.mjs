// Tests supabase/upgrade-1.sql on PGlite (after setup.sql). Run like tools/test-rls.mjs.
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_PATH || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;`);
for (const f of ['setup.sql', 'upgrade-1.sql', 'upgrade-2.sql']) await db.exec(fs.readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8'));
const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', M = '00000000-0000-0000-0000-0000000000ad';
for (const id of [A, B, M]) await db.query('insert into auth.users values ($1,$2)', [id, id + '@x.test']);
await db.query('insert into admins values ($1)', [M]);
let pass = 0, fail = 0;
async function as(who) { await db.exec('reset role'); await db.query(`select set_config('test.uid', $1, false)`, [who || '']); await db.exec('set role ' + (who ? 'authenticated' : 'anon')); }
async function run(who, sql) { await as(who); return (await db.query(sql)).rows; }
async function ok(name, who, sql, test) {
  try { const r = await run(who, sql); const v = Object.values(r[0] || {})[0]; if (!test || test(v, r)) pass++; else { fail++; console.log('FAIL', name, JSON.stringify(v)); } }
  catch (e) { fail++; console.log('FAIL', name, e.message); }
}
async function no(name, who, sql, msg) {
  try { await run(who, sql); fail++; console.log('FAIL', name, '(was allowed)'); }
  catch (e) { if (!msg || e.message.includes(msg)) pass++; else { fail++; console.log('FAIL', name, e.message); } }
}
// direct table access is closed to the browser
for (const t of ['pixels', 'pixel_log', 'challenges', 'entries', 'story_lines', 'applications', 'project_images']) await ok('no direct read ' + t, B, `select * from ${t}`, (v, r) => r.length === 0);
await no('no direct pixel write', B, `insert into pixels values (1,1,1,'${B}')`);
await no('no direct challenge write', B, `insert into challenges (title,ends) values ('abc', now())`);

await no('visitor cannot paint', null, 'select place_pixel(1,1,1)', 'signin');
await ok('paint', A, 'select place_pixel(0,0,3)', v => v === 9);
await no('outside canvas', A, 'select place_pixel(64,0,1)');
await no('bad colour', A, 'select place_pixel(1,1,12)');
for (let i = 1; i < 10; i++) await run(A, `select place_pixel(${i},0,1)`);
await no('eleventh pixel refused', A, 'select place_pixel(20,0,1)', 'rate');
await ok('canvas shows left', A, 'select canvas()', v => v.left === 0 && v.pixels.length === 10);
await ok('visitor sees canvas', null, 'select canvas()', v => v.left === null && v.pixels.length === 10);
await ok('history', null, 'select canvas_history()', v => v.length === 10);
await no('member cannot wipe', B, `select wipe_painter('x')`, 'denied');
const hA = (await (async () => { await db.exec('reset role'); return db.query(`select handle from profiles where id='${A}'`); })()).rows[0].handle;
await ok('admin wipes painter', M, `select wipe_painter('${hA}')`);
await ok('wiped', null, 'select canvas()', v => v.pixels.length === 0);

await no('member cannot open a challenge', A, `select new_challenge('Hack','x',7)`, 'denied');
await ok('admin opens', M, `select new_challenge('Draw the awakening','one idea',7)`);
const cid = (await run(null, 'select arena()'))[0].arena[0].id;
await ok('enter', A, `select enter_challenge(${cid},'A waking robot')`);
await no('one entry each', A, `select enter_challenge(${cid},'again please')`, 'once');
await ok('pending hidden', B, 'select arena()', v => v[0].entries.length === 0);
const eid = (await run(M, 'select mod_queue()'))[0].mod_queue.entries[0].id;
await no('no vote before approval', B, `select vote_entry(${eid})`, 'notfound');
await no('member cannot approve', B, `select moderate_extra('entry',${eid},true)`, 'denied');
await ok('approve', M, `select moderate_extra('entry',${eid},true)`);
await no('no self vote', A, `select vote_entry(${eid})`, 'own');
await ok('vote', B, `select vote_entry(${eid})`);
await ok('vote again moves, not adds', B, `select vote_entry(${eid})`);
await ok('one vote', null, 'select arena()', v => v[0].entries[0].votes === 1);
await db.exec('reset role'); await db.exec(`update challenges set ends = now() - interval '1 minute'`);
await no('closed to entries', B, `select enter_challenge(${cid},'too late now')`, 'closed');
await no('closed to votes', M, `select vote_entry(${eid})`, 'closed');
await ok('winner counted', null, `select public_profile('${hA}')`, v => v.wins === 1);

await ok('line', A, `select add_line('The child opened one eye.')`);
await no('one line a day', A, `select add_line('and another one')`, 'once');
await ok('second line', B, `select add_line('Nothing happened at all.')`);
const lines = (await run(null, 'select story()'))[0].story.today;
await no('no self vote on line', A, `select vote_line(${lines[0].id})`, 'own');
await ok('vote line', M, `select vote_line(${lines[1].id})`);
await no('secrets refused', M, `select add_line('seed phrase: apple')`, 'secret');
await ok('nothing chosen today', null, 'select story()', v => v.story.length === 0);
await db.exec('reset role'); await db.exec('update story_lines set day = current_date - 1');
await ok('winner joins story', null, 'select story()', v => v.story.length === 1 && v.story[0].body.startsWith('Nothing'));
await ok('flag', A, `select flag('line',${lines[1].id})`);
await ok('flag listed', M, 'select mod_queue()', v => v.flags.length === 1);
await ok('admin removes line', M, `select moderate_extra('line',${lines[1].id},false)`);
await ok('removed', null, 'select story()', v => v.story.every(l => !l.body.startsWith('Nothing')));

await run(A, `insert into projects (title,cat,summary) values ('Robot wall','project','A wall of robot art')`);
const pid = (await run(M, 'select id from projects'))[0].id;
await no('hidden project extras closed', B, `select project_extras(${pid})`, 'notfound');
await ok('new projects empty', null, 'select new_projects(24)', v => v.length === 0);
await run(M, `update projects set status='approved' where id=${pid}`);
await ok('new projects lists it', null, 'select new_projects(24)', v => v.length === 1);
await ok('owner cannot fake approval time', A, `update projects set approved_at = now() + interval '9 days' where id=${pid} returning (approved_at <= now())`, v => v === true);
await no('non-owner cannot add role', B, `select add_role(${pid},'Artist')`, 'denied');
await ok('add role', A, `select add_role(${pid},'Artist')`);
const rid = (await run(B, `select project_extras(${pid})`))[0].project_extras.roles[0].id;
await no('owner cannot join own role', A, `select join_role(${rid},'me')`, 'own');
await ok('apply', B, `select join_role(${rid},'I draw')`);
await no('apply once', B, `select join_role(${rid},'again')`, 'once');
await ok('others do not see applicants', M, `select project_extras(${pid})`, v => v.roles[0].waiting.length === 0);
const ap = (await run(A, `select project_extras(${pid})`))[0].project_extras.roles[0].waiting[0].id;
await no('applicant cannot accept self', B, `select decide_join(${ap},true)`, 'denied');
await ok('owner accepts', A, `select decide_join(${ap},true)`);
await ok('crew public', null, `select project_extras(${pid})`, v => v.roles[0].crew.length === 1);
await ok('told of acceptance', B, `select count(*)::int from notifications where kind='accepted'`, v => v === 1);
const img = 'data:image/jpeg;base64,/9j/AAAA';
await no('non-owner cannot set picture', B, `select set_image(${pid},'${img}')`, 'denied');
await no('only jpeg data', A, `select set_image(${pid},'javascript:alert(1)')`);
await no('no markup in picture', A, `select set_image(${pid},'data:image/jpeg;base64,"><script>')`);
await ok('set picture', A, `select set_image(${pid},'${img}')`);
await ok('pending picture hidden', B, `select project_extras(${pid})`, v => v.image === null);
await ok('approve picture', M, `select moderate_extra('image',${pid},true)`);
await ok('picture public', null, `select project_extras(${pid})`, v => v.image.status === 'approved');
await ok('replacing needs review', A, `select set_image(${pid},'${img}AA')`);
await ok('hidden again', null, `select project_extras(${pid})`, v => v.image === null);

await ok('new challenge for pictures', M, `select new_challenge('Mascots','draw one',7)`);
const c2 = Number((await run(null, 'select arena()'))[0].arena[0].id);
await no('visitor cannot enter with picture', null, `select enter_with_image(${c2},'my mascot','${img}')`, 'signin');
await no('bad picture refused', B, `select enter_with_image(${c2},'my mascot','data:text/html;base64,AAAA')`);
await ok('failed picture leaves no entry', M, 'select mod_queue()', v => v.entries.length === 0);
await ok('enter with picture', B, `select enter_with_image(${c2},'my mascot','${img}')`);
const e2 = (await run(M, 'select mod_queue()'))[0].mod_queue.entries[0].id;
await ok('pending picture private', null, `select entry_image(${e2})`, v => v === null);
await ok('author sees own', B, `select entry_image(${e2})`, v => v === img);
await ok('admin sees it', M, 'select entries_with_image()', v => v.length === 1);
await ok('approve with picture', M, `select moderate_extra('entry',${e2},true)`);
await ok('picture now public', null, `select entry_image(${e2})`, v => v === img);
await ok('meter', null, 'select together_stats()', v => v.members === 3 && v.projects === 1);
await ok('crowd', null, 'select crowd()', v => v.length === 3);
await ok('delete account', A, 'select delete_my_account()');
await ok('cascade', null, 'select together_stats()', v => v.members === 2 && v.projects === 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);

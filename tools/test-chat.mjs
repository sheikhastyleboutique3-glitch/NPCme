// Tests supabase/upgrade-3.sql (chat) on PGlite with stubs for Supabase auth and storage. Run like tools/test-rls.mjs.
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_PATH || '@electric-sql/pglite');
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;`);
await db.exec(`create schema storage; create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id bigint generated always as identity primary key, bucket_id text, name text, created_at timestamptz not null default now());
  alter table storage.objects enable row level security; grant usage on schema storage to anon, authenticated; grant all on storage.objects to anon, authenticated;`);
for (const f of ['setup.sql', 'upgrade-1.sql', 'upgrade-2.sql', 'upgrade-3.sql', 'upgrade-4.sql']) await db.exec(fs.readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8'));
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
for (const t of ['rooms','room_members','messages','reactions','blocks']) await ok('no direct read ' + t, A, `select * from ${t}`, (v, r) => r.length === 0);
await no('no direct message write', A, `insert into messages (room_id,author,body) values (1,'${A}','x')`);
await no('visitor has no chat', null, 'select chat_rooms()', 'signin');
const rooms = async who => (await run(who, 'select chat_rooms()'))[0].chat_rooms;
const lobby = (await rooms(A)).mine[0].id; await rooms(B); await rooms(M);
await ok('send', A, `select send_message(${lobby},'hello lobby',null,null,null)`);
await no('empty refused', A, `select send_message(${lobby},'  ',null,null,null)`, 'invalid');
await no('secret refused', A, `select send_message(${lobby},'private key: abc',null,null,null)`, 'secret');
await ok('unread counted', B, 'select chat_rooms()', v => v.mine[0].unread === 1);
const poll = async (who, r, v = 0) => (await run(who, `select chat_poll(${r},${v})`))[0].chat_poll;
let P = await poll(B, lobby);
await ok('read clears unread', B, 'select chat_rooms()', v => v.mine[0].unread === 0);
await ok('unchanged returns null', B, `select chat_poll(${lobby},${P.ver})`, v => v === null);
const mid = P.messages[0].id;
await ok('react', B, `select react(${mid},'love')`);
await ok('reaction shows', A, `select chat_poll(${lobby},0)`, v => v.messages[0].reactions[0].n === 1);
await ok('react again removes', B, `select react(${mid},'love')`);
await ok('removed', A, `select chat_poll(${lobby},0)`, v => v.messages[0].reactions.length === 0);
await no('unknown emoji', B, `select react(${mid},'<b>')`);
await no('cannot delete others', B, `select delete_message(${mid})`, 'denied');
await ok('report', B, `select report_message(${mid})`);
await ok('admin sees report', M, 'select chat_reports()', v => v.length === 1);
await no('member cannot see reports', B, 'select chat_reports()', 'denied');
await ok('author deletes', A, `select delete_message(${mid})`);
await ok('deleted is blank', B, `select chat_poll(${lobby},0)`, v => v.messages[0].deleted === true && v.messages[0].body === '');
await no('cannot leave lobby', B, `select leave_room(${lobby})`, 'invalid');

const gid = Number((await run(A, `select create_group('Secret builders',false)`))[0].create_group);
await no('outsider cannot read', B, `select chat_poll(${gid},0)`, 'denied');
await no('outsider cannot send', B, `select send_message(${gid},'hi',null,null,null)`, 'denied');
await no('cannot join private without code', B, `select join_open(${gid})`, 'denied');
await no('admin is not a silent member', M, `select chat_poll(${gid},0)`, 'denied');
await ok('private not listed', B, 'select chat_rooms()', v => v.open.length === 0);
const G = await poll(A, gid);
await no('wrong code', B, `select join_code('nope')`, 'notfound');
await ok('join by code', B, `select join_code('${G.code}')`);
await ok('member reads', B, `select chat_poll(${gid},0)`, v => v.members.length === 2 && v.owner === false);

const path = `${gid}/${B}/a.png`;
await ok('upload own file', B, `insert into storage.objects (bucket_id,name) values ('chat','${path}')`);
await no('upload as another', B, `insert into storage.objects (bucket_id,name) values ('chat','${gid}/${A}/b.png')`);
await no('outsider upload', M, `insert into storage.objects (bucket_id,name) values ('chat','${gid}/${M}/c.png')`);
await no('traversal name', B, `insert into storage.objects (bucket_id,name) values ('chat','${gid}/${B}/../x')`);
await ok('member reads file', A, 'select * from storage.objects', (v, r) => r.length === 1);
await ok('outsider cannot read file', M, 'select * from storage.objects', (v, r) => r.length === 0);
await no('message with foreign path', A, `select send_message(${gid},'','${path}','image/png','a.png')`, 'invalid');
await ok('send file', B, `select send_message(${gid},'','${path}','image/png','a.png')`);
const fm = (await poll(A, gid)).messages.find(m => m.path).id;
await ok('report file', A, `select report_message(${fm})`);
await ok('admin can open reported file', M, 'select * from storage.objects', (v, r) => r.length === 1);
await ok('admin removes message', M, `select delete_message(${fm})`, v => v === path);

await ok('block', A, `select block_member((select handle_of('${B}')),true)`);
await run(B, `select send_message(${gid},'still talking',null,null,null)`);
await ok('blocked flagged for blocker only', A, `select chat_poll(${gid},0)`, v => v.messages.at(-1).blocked === true);
const hB = (await poll(A, gid)).messages.at(-1).handle;
const oldCode = G.code;
await no('member cannot kick', B, `select kick(${gid},'x')`, 'denied');
await ok('owner kicks', A, `select kick(${gid},'${hB}')`);
await no('kicked cannot read', B, `select chat_poll(${gid},0)`, 'denied');
await no('old invite dead', B, `select join_code('${oldCode}')`, 'notfound');
await ok('kicked cannot see files of the room', B, 'select * from storage.objects', (v, r) => r.length === 1); // only their own upload

const og = Number((await run(B, `select create_group('Open meme club',true)`))[0].create_group);
await ok('open listed', A, 'select chat_rooms()', v => v.open.length === 1);
await ok('join open', A, `select join_open(${og})`);
for (let i = 0; i < 20; i++) await run(M, `select send_message(${lobby},'n${i}',null,null,null)`);
await no('flood refused', M, `select send_message(${lobby},'one more',null,null,null)`, 'rate');

await run(A, `insert into projects (title,cat,summary) values ('Robot wall','project','A wall of robot art')`);
const pid = (await run(M, 'select id from projects'))[0].id;
await no('no room for hidden project', B, `select project_room(${pid})`, 'notfound');
await run(M, `update projects set status='approved' where id=${pid}`);
const pr = Number((await run(B, `select project_room(${pid})`))[0].project_room);
await ok('same room for all', A, `select project_room(${pid})`, v => Number(v) === pr);
await run(M, `update projects set status='hidden' where id=${pid}`);
await no('hidden project closes room', B, `select chat_poll(${pr},0)`, 'denied');
await run(M, `insert into banned select id from profiles where id='${B}'`);
await no('banned out', B, 'select chat_rooms()', 'banned');
await no('banned cannot upload', B, `insert into storage.objects (bucket_id,name) values ('chat','${og}/${B}/z.png')`);
await run(M, 'delete from banned');
await ok('inbox counts', A, 'select inbox()', v => typeof Number(v.chat) === 'number' && v.steps.chat === true && v.steps.pixel === false && v.steps.name === false);
await ok('visitor has no inbox', null, 'select inbox()', v => v === null);
await no('cannot pose as admin', B, `update profiles set handle='NPCme_Admin' where id='${B}'`, 'not allowed');
await ok('normal rename', B, `update profiles set handle='bob_builds' where id='${B}' returning handle`, v => v === 'bob_builds');
await ok('name step done', B, 'select inbox()', v => v.steps.name === true);
await ok('admin may use reserved name', M, `update profiles set handle='npcme_admin' where id='${M}' returning handle`, v => v === 'npcme_admin');
for (let i = 0; i < 45; i++) { try { await run(M, `insert into storage.objects (bucket_id,name) values ('chat','${lobby}/${M}/q${i}.png')`); } catch (e) {} }
await db.exec('reset role');
const n = Number((await db.query(`select count(*) n from storage.objects where name like '%/${M}/q%'`)).rows[0].n);
if (n === 40) pass++; else { fail++; console.log('FAIL upload quota', n); }
await ok('delete account', A, 'select delete_my_account()');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);

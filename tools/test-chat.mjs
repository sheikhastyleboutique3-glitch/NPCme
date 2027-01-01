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
for (const f of ['setup.sql', 'upgrade-1.sql', 'upgrade-2.sql', 'upgrade-3.sql', 'upgrade-4.sql', 'upgrade-5.sql', 'upgrade-6.sql', 'upgrade-7.sql', 'upgrade-8.sql']) await db.exec(fs.readFileSync(new URL('../supabase/' + f, import.meta.url), 'utf8'));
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
const C = '00000000-0000-0000-0000-00000000000c', D = '00000000-0000-0000-0000-00000000000d';
await db.exec('reset role');
for (const [id, h] of [[C, 'cara'], [D, 'dan']]) { await db.query('insert into auth.users values ($1,$2)', [id, h + '@x.test']); await db.query('update profiles set handle=$1 where id=$2', [h, id]); }
await ok('badges', C, `select set_badges(array['designer','music','music'])`);
await ok('badges deduped', null, `select member('cara')`, v => v.badges.length === 2);
await no('unknown badge', C, `select set_badges(array['admin'])`);
await no('too many badges', C, `select set_badges(array['designer','developer','coder','donor','supporter','music','artist'])`);
await ok('search by badge', D, `select people('','music')`, v => v.length === 1 && v[0].handle === 'cara');
await no('visitor cannot befriend', null, `select friend_ask('cara')`, 'signin');
await no('not yourself', C, `select friend_ask('cara')`, 'own');
await no('no chat before friends', C, `select direct_room('dan')`, 'denied');
await ok('ask', C, `select friend_ask('dan')`);
await no('ask once', C, `select friend_ask('dan')`, 'once');
await no('asker cannot accept', C, `select friend_answer('dan',true)`, 'notfound');
await ok('state asked', D, `select member('cara')`, v => v.state === 'asked');
await ok('accept', D, `select friend_answer('cara',true)`);
await ok('friends both ways', C, 'select my_friends()', v => v.length === 1 && v[0].state === 'friend');
await ok('outsider sees no link', M, `select member('cara')`, v => v.state === null);
await no('no direct table read of friends', M, 'insert into friends values (' + "'" + M + "','" + C + "',true)", '');
const dm = Number((await run(C, `select direct_room('dan')`))[0].direct_room);
await ok('same room both sides', D, `select direct_room('cara')`, v => Number(v) === dm);
await ok('dm send', C, `select send_message(${dm},'hi friend',null,null,null)`);
await no('outsider cannot read dm', M, `select chat_poll(${dm},0)`, 'denied');
await ok('block', D, `select block_member('cara',true)`);
await ok('block ends friendship', D, 'select my_friends()', v => v.length === 0);
await no('blocked cannot message', C, `select send_message(${dm},'hello?',null,null,null)`, 'denied');
await no('blocked cannot ask again', C, `select friend_ask('dan')`, 'notfound');
await ok('blocked not in search', C, `select people('dan','')`, v => v.length === 0);
// duo arena, stars, gifts
const E = '00000000-0000-0000-0000-00000000000e', F = '00000000-0000-0000-0000-00000000000f';
await db.exec('reset role');
for (const [id, h] of [[E, 'eve'], [F, 'finn']]) { await db.query('insert into auth.users values ($1,$2)', [id, h + '@x.test']); await db.query('update profiles set handle=$1 where id=$2', [h, id]); }
await ok('starter card', E, 'select bag()', v => v.items.dormant === 1 && v.claimed === false);
await run(F, 'select bag()');
for (const t of ['inventory', 'matches', 'transfers', 'kudos']) await ok('closed table ' + t, E, `select * from ${t}`, (v, r) => r.length === 0);
await no('cannot mint items', E, `insert into inventory values ('${E}','child',1)`);
await no('cannot call give_item', E, `select give_item('${E}','child',1)`, 'permission');
await ok('daily claim', E, 'select daily_claim()', v => v.length === 3);
await no('once a day', E, 'select daily_claim()', 'once');
await no('no gift to stranger', E, `select send_item('finn','dormant',null)`, 'denied');
await no('no duel with stranger', E, `select duel_invite('finn','versus','dormant')`, 'denied');
await run(E, `select friend_ask('finn')`); await run(F, `select friend_answer('eve',true)`);
await db.exec('reset role'); await db.exec(`delete from inventory where user_id in ('${E}','${F}'); insert into inventory values ('${E}','dormant',1),('${E}','loop',2),('${F}','glitch',2),('${F}','dormant',1),('${E}','p:heal',1)`);
await no('cannot send only copy', E, `select send_item('finn','dormant',null)`, 'noitem');
await no('cannot send what you lack', E, `select send_item('finn','signal',null)`, 'noitem');
await no('mythic cannot move', E, `select send_item('finn','child',null)`, 'invalid');
await ok('gift spare card', E, `select send_item('finn','loop',null)`);
await ok('received', F, 'select bag()', v => v.items.loop === 1);
await ok('gift power', E, `select send_item('finn','p:heal',null)`);
await no('nothing left', E, `select send_item('finn','p:heal',null)`, 'noitem');
await db.exec('reset role'); await db.exec(`update inventory set qty=2 where user_id='${E}' and item='loop'; insert into inventory values ('${E}','loop',2) on conflict (user_id,item) do update set qty=2`);
await ok('offer trade', E, `select send_item('finn','loop','glitch')`);
const tid = (await run(F, 'select bag()'))[0].bag.offers[0].id;
await no('sender cannot accept', E, `select answer_trade(${tid},true)`, 'notfound');
await ok('accept trade', F, `select answer_trade(${tid},true)`);
await ok('swapped', E, 'select bag()', v => v.items.glitch === 1 && v.items.loop === 1);
await no('cannot accept twice', F, `select answer_trade(${tid},true)`, 'notfound');

await no('cannot use unowned card', E, `select duel_invite('finn','versus','architect')`, 'noitem');
const play = async mode => {
  const id = Number((await run(E, `select duel_invite('finn','${mode}','loop')`))[0].duel_invite);
  await no(mode + ' cannot act before accept', E, `select duel_act(${id},'guard',null)`, 'notfound');
  await ok(mode + ' accept', F, `select duel_answer(${id},true,'glitch')`);
  await no(mode + ' not your turn', F, `select duel_act(${id},'guard',null)`, 'turn');
  await no(mode + ' outsider', M, `select duel_view(${id},0)`, 'notfound');
  await no(mode + ' no energy', E, `select duel_act(${id},'move2',null)`, 'energy');
  await no(mode + ' power not owned', E, `select duel_act(${id},'power','boost')`, 'noitem');
  let n = 0, view;
  for (;;) {
    view = (await run(E, `select duel_view(${id},0)`))[0].duel_view;
    if (view.status !== 'active' || n++ > 200) break;
    const who = view.turn ? E : F, me = view.state[view.turn ? 'p1' : 'p2'];
    try { await run(who, `select duel_act(${id},'${me.en >= 3 ? 'move2' : me.en >= 1 ? 'move1' : 'guard'}',null)`); } catch (e) { console.log('FAIL turn', mode, e.message); fail++; break; }
  }
  if (view.status === 'done') pass++; else { fail++; console.log('FAIL', mode, 'never ended', JSON.stringify(view.state)); }
  await ok(mode + ' unchanged view null', E, `select duel_view(${id},${view.ver})`, v => v === null);
  await no(mode + ' no moves after end', E, `select duel_act(${id},'guard',null)`, 'notfound');
  return view;
};
await play('versus'); const team = await play('team');
if (['teamwin', 'teamloss'].includes(team.result)) pass++; else { fail++; console.log('FAIL team result', team.result); }
await ok('listed', E, 'select duel_list()', v => v.length === 2);
await ok('level', null, `select level('eve')`, v => v.points > 0 && v.next > v.points && v.stars >= 0);
await ok('give star', F, `select give_star('eve')`);
await no('one per person per day', F, `select give_star('eve')`, 'once');
await no('not yourself', F, `select give_star('finn')`, 'own');
await ok('star counted', null, `select level('eve')`, v => v.kudos === 1);
// open city
await no('visitor cannot enter', null, 'select city_join()', 'signin');
await ok('join', E, 'select city_join()', v => v.voice.length === 32);
await ok('tick alone', E, 'select city_tick(0,0,0,0,0)', v => v.online === 1 && v.players.length === 0);
await ok('second player sees first', F, 'select city_tick(3,0,4,1,0)', v => v.online === 2 && v.players.length === 1 && v.players[0][0] === 'eve');
await ok('bigger city edge', F, 'select city_tick(130,0,-130,1,0)', v => v.online === 2);
await no('out of bounds', F, 'select city_tick(9999,0,0,0,0)', 'invalid');
await no('not a number', F, "select city_tick('NaN',0,0,0,0)", 'invalid');
for (const t of ['city_players','city_chat','city_meta','city_finds']) await ok('closed ' + t, E, `select * from ${t}`, (v, r) => r.length === 0);
await ok('say', E, "select city_say('hello city')");
await ok('heard', F, 'select city_tick(3,0,4,1,0)', v => v.chat.at(-1)[2] === 'hello city');
await no('secrets refused in city', E, "select city_say('seed phrase: x y')", 'secret');
await ok('emote', E, "select city_emote('love')");
await ok('emote seen', F, 'select city_tick(3,0,4,1,0)', v => v.players[0][5] === 'love');
await no('bad emote', E, "select city_emote('<b>')", 'invalid');
await ok('find', E, "select city_find('place',12)"); await ok('find twice ok', E, "select city_find('place',12)");
await no('bad find', E, "select city_find('lesson',7)", 'invalid');
await ok('shared total', F, 'select city_tick(3,0,4,1,0)', v => v.awake === 1);
await ok('report', F, "select city_report('eve')");
await ok('admin sees line', M, 'select city_reports()', v => v.length === 1);
await no('member cannot moderate', F, 'select city_moderate(1,true)', 'denied');
await ok('block hides', F, "select block_member('eve',true)");
await ok('hidden both ways', E, 'select city_tick(0,0,0,0,0)', v => v.players.length === 0);
await ok('blocked chat hidden', F, 'select city_tick(3,0,4,1,0)', v => v.chat.length === 0 && v.players.length === 0);
for (let i = 0; i < 14; i++) await run(E, `select city_say('n${i}')`);
await no('city flood refused', E, "select city_say('x')", 'rate');
await ok('leave', E, 'select city_leave()');
await ok('delete account', A, 'select delete_my_account()');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);

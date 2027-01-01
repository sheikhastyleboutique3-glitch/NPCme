-- NPCme upgrade 5: talent badges members choose, friends, people search and one-to-one chat between friends.
-- Run once in Supabase > SQL Editor, after upgrade-4.sql. Changes no existing data.
begin;

alter table public.profiles add column badges text[] not null default '{}'
  check (cardinality(badges) <= 6 and badges <@ array['designer','developer','coder','donor','supporter','music','artist','animator','video','writer','translator','marketer','idea','gamer','tester','builder','teacher','photographer','voice']);

create table public.friends (
  a uuid not null references public.profiles(id) on delete cascade,   -- who asked
  b uuid not null references public.profiles(id) on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (a, b), check (a <> b)
);
create unique index friends_pair on public.friends (least(a, b), greatest(a, b));
alter table public.friends enable row level security;

alter table public.rooms drop constraint rooms_kind_check;
alter table public.rooms add constraint rooms_kind_check check (kind in ('lobby','group','project','direct'));
alter table public.rooms add column pair text unique;

create function public.are_friends(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from friends where accepted and ((a = x and b = y) or (a = y and b = x))) $$;
revoke execute on function public.are_friends(uuid, uuid) from public, anon, authenticated;

create function public.set_badges(list text[]) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin update profiles set badges = coalesce((select array_agg(distinct x) from unnest(list) x), '{}') where id = me; end $$;

create function public.friend_ask(h text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin
  select id into u from profiles where handle = h;
  if u is null or exists (select 1 from banned where user_id = u) then raise exception 'notfound'; end if;
  if u = me then raise exception 'own'; end if;
  -- a block in either direction looks the same as "not found"
  if exists (select 1 from blocks where (user_id = u and blocked = me) or (user_id = me and blocked = u)) then raise exception 'notfound'; end if;
  if exists (select 1 from friends where a = u and b = me and not accepted) then -- they already asked: that makes it mutual
    update friends set accepted = true where a = u and b = me;
    insert into notifications (user_id, kind) values (u, 'friend_ok'); return;
  end if;
  if exists (select 1 from friends where (a = me and b = u) or (a = u and b = me)) then raise exception 'once'; end if;
  if (select count(*) from friends where a = me and not accepted) >= 30 then raise exception 'rate'; end if;
  insert into friends (a, b) values (me, u);
  insert into notifications (user_id, kind) values (u, 'friend');
end $$;
create function public.friend_answer(h text, yes boolean) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin
  select id into u from profiles where handle = h;
  if not exists (select 1 from friends where a = u and b = me and not accepted) then raise exception 'notfound'; end if;
  if yes then update friends set accepted = true where a = u and b = me; insert into notifications (user_id, kind) values (u, 'friend_ok');
  else delete from friends where a = u and b = me; end if;
end $$;
create function public.friend_remove(h text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin select id into u from profiles where handle = h; delete from friends where (a = me and b = u) or (a = u and b = me); end $$;
-- blocking someone also ends the friendship
create function public.unfriend_on_block() returns trigger language plpgsql security definer set search_path = public as $$
begin delete from friends where (a = new.user_id and b = new.blocked) or (a = new.blocked and b = new.user_id); return new; end $$;
create trigger t_unfriend after insert on public.blocks for each row execute function public.unfriend_on_block();

create function public.member_card(p public.profiles) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('handle', p.handle, 'badges', p.badges, 'bio', left(p.bio, 140),
    'state', (select case when accepted then 'friend' when a = auth.uid() then 'sent' else 'asked' end from friends
              where (a = auth.uid() and b = p.id) or (b = auth.uid() and a = p.id)),
    'me', p.id = auth.uid()) $$;
revoke execute on function public.member_card(public.profiles) from public, anon, authenticated;
create function public.people(q text, badge text) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(member_card(p)), '[]') from (select * from profiles x
    where (coalesce(q, '') = '' or strpos(lower(x.handle || ' ' || x.skills), lower(q)) > 0) and (coalesce(badge, '') = '' or badge = any(x.badges))
      and not exists (select 1 from banned where user_id = x.id)
      and not exists (select 1 from blocks where (user_id = x.id and blocked = auth.uid()) or (user_id = auth.uid() and blocked = x.id))
    order by x.created_at desc limit 60) p $$;
create function public.member(h text) returns json language sql stable security definer set search_path = public as $$
  select member_card(p) from profiles p where handle = h and not exists (select 1 from banned where user_id = p.id) $$;
create function public.my_friends() returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := need_member();
begin
  return (select coalesce(json_agg(member_card(p) order by p.handle), '[]') from profiles p join friends f on (f.a = me and f.b = p.id) or (f.b = me and f.a = p.id));
end $$;

-- one-to-one chat, only between friends
create function public.direct_room(h text) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid; k text; rid bigint;
begin
  select id into u from profiles where handle = h;
  if u is null or not are_friends(me, u) then raise exception 'denied'; end if;
  k := least(me, u)::text || ':' || greatest(me, u)::text;
  insert into rooms (kind, name, pair) values ('direct', (select '@' || x.handle || ' + @' || y.handle from profiles x, profiles y where x.id = me and y.id = u), k) on conflict (pair) do nothing;
  select id into rid from rooms where pair = k;
  insert into room_members (room_id, user_id) values (rid, me), (rid, u) on conflict do nothing;
  return rid;
end $$;
create function public.direct_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select pair into k from rooms where id = new.room_id and kind = 'direct';
  if k is not null and not are_friends(split_part(k, ':', 1)::uuid, split_part(k, ':', 2)::uuid) then raise exception 'denied'; end if;
  return new;
end $$;
create trigger t_direct before insert on public.messages for each row execute function public.direct_guard();

commit;
-- NPCme upgrade 6: member stars and progress, card and power inventory, gifts and trades, Duo Arena (versus and team).
-- Run once after upgrade-5.sql. Cards and powers are free game items with no money value. Changes no existing data.
begin;

create table public.card_stats (id text primary key, type text not null, hp int not null, weight int not null, moves jsonb not null);
insert into public.card_stats values
  ('dormant','origin',50,60,'[{"cost":1,"dmg":10,"heal":0,"drain":0,"weaken":0},{"cost":2,"dmg":20,"heal":0,"drain":0,"weaken":10}]'),
  ('glitch','glitch',60,60,'[{"cost":1,"dmg":20,"heal":0,"drain":0,"weaken":0},{"cost":3,"dmg":40,"heal":0,"drain":0,"weaken":0}]'),
  ('loop','loop',70,60,'[{"cost":1,"dmg":10,"heal":10,"drain":0,"weaken":0},{"cost":3,"dmg":60,"heal":0,"drain":0,"weaken":0}]'),
  ('signal','signal',70,25,'[{"cost":2,"dmg":30,"heal":0,"drain":0,"weaken":0},{"cost":3,"dmg":40,"heal":20,"drain":0,"weaken":0}]'),
  ('backmask','signal',70,25,'[{"cost":1,"dmg":10,"heal":0,"drain":1,"weaken":0},{"cost":3,"dmg":50,"heal":0,"drain":0,"weaken":0}]'),
  ('echo','origin',90,11,'[{"cost":2,"dmg":30,"heal":10,"drain":0,"weaken":0},{"cost":4,"dmg":80,"heal":0,"drain":0,"weaken":0}]'),
  ('dreamer','dream',80,11,'[{"cost":1,"dmg":20,"heal":0,"drain":0,"weaken":0},{"cost":3,"dmg":40,"heal":30,"drain":0,"weaken":0}]'),
  ('architect','code',100,4,'[{"cost":2,"dmg":40,"heal":0,"drain":0,"weaken":0},{"cost":4,"dmg":100,"heal":0,"drain":0,"weaken":0}]'),
  ('child','awake',120,0,'[{"cost":1,"dmg":30,"heal":0,"drain":0,"weaken":0},{"cost":3,"dmg":90,"heal":0,"drain":0,"weaken":0}]');
create table public.type_beats (attacker text, defender text, primary key (attacker, defender));
insert into public.type_beats values ('glitch','code'),('code','signal'),('signal','dream'),('dream','loop'),('loop','glitch');
create table public.inventory (user_id uuid not null references public.profiles(id) on delete cascade, item text not null, qty int not null check (qty >= 0), primary key (user_id, item));
create table public.daily_claims (user_id uuid not null references public.profiles(id) on delete cascade, day date not null default current_date, primary key (user_id, day));
create table public.transfers (id bigint generated always as identity primary key, sender uuid not null references public.profiles(id) on delete cascade,
  receiver uuid not null references public.profiles(id) on delete cascade, item text not null, want text,   -- want set = a trade offer
  status text not null default 'open' check (status in ('open','done','declined')), created_at timestamptz not null default now());
create table public.kudos (giver uuid not null references public.profiles(id) on delete cascade, receiver uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date, primary key (giver, receiver, day));
create table public.matches (id bigint generated always as identity primary key, mode text not null check (mode in ('versus','team')),
  p1 uuid not null references public.profiles(id) on delete cascade, p2 uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'invited' check (status in ('invited','active','done','declined')), turn uuid, winner uuid, result text,
  state jsonb not null, ver int not null default 1, updated_at timestamptz not null default now(), created_at timestamptz not null default now());
alter table public.card_stats enable row level security;
alter table public.type_beats enable row level security;
alter table public.inventory enable row level security;
alter table public.daily_claims enable row level security;
alter table public.transfers enable row level security;
alter table public.kudos enable row level security;
alter table public.matches enable row level security;

create function public.give_item(u uuid, i text, n int) returns void language sql security definer set search_path = public as
$$ insert into inventory values (u, i, n) on conflict (user_id, item) do update set qty = inventory.qty + n $$;
revoke execute on function public.give_item(uuid, text, int) from public, anon, authenticated;
create function public.take_item(u uuid, i text) returns void language plpgsql security definer set search_path = public as $$
begin update inventory set qty = qty - 1 where user_id = u and item = i and qty > 0; if not found then raise exception 'noitem'; end if; end $$;
revoke execute on function public.take_item(uuid, text) from public, anon, authenticated;

-- ---------- stars: worked out from what a member actually did; nothing is sent by the browser ----------
create function public.member_points(u uuid) returns int language sql stable security definer set search_path = public as $$
  select (
    30 * (select count(*) from projects where owner = u and status = 'approved')
    + 10 * (select count(*) from milestones m join projects p on p.id = m.project_id where p.owner = u and p.status = 'approved' and m.done)
    + 10 * (select count(*) from offers where user_id = u)
    + 15 * (select count(*) from story_lines where author = u and chosen and not hidden)
    + 10 * (select count(*) from entries where author = u and status = 'approved')
    + least(100, (select count(*) from pixel_log where user_id = u))
    + least(100, (select count(*) from messages where author = u and not deleted))
    + 5 * least(20, (select count(*) from friends where accepted and (a = u or b = u)))
    + 5 * (select count(*) from kudos where receiver = u)
    + 8 * (select count(distinct (case when p1 = u then p2 else p1 end, updated_at::date)) from matches
           where status = 'done' and (winner = u or (result = 'teamwin' and (p1 = u or p2 = u))))
  )::int $$;
create function public.level(h text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('points', pts,
    'stars', (select count(*) from unnest(array[20,80,200,450,900]) x where pts >= x),
    'from', coalesce((select max(x) from unnest(array[20,80,200,450,900]) x where pts >= x), 0),
    'next', (select min(x) from unnest(array[20,80,200,450,900]) x where pts < x),
    'kudos', (select count(*) from kudos where receiver = p.id))
  from profiles p, lateral (select member_points(p.id) as pts) s where p.handle = h $$;
create function public.give_star(h text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin
  select id into u from profiles where handle = h; if u is null then raise exception 'notfound'; end if;
  if u = me then raise exception 'own'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if exists (select 1 from kudos where giver = me and receiver = u and day = current_date) then raise exception 'once'; end if;
  if (select count(*) from kudos where giver = me and day = current_date) >= 3 then raise exception 'rate'; end if;
  insert into kudos (giver, receiver) values (me, u);
  insert into notifications (user_id, kind) values (u, 'star');
end $$;

-- ---------- collection ----------
create function public.bag() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  insert into inventory values (me, 'dormant', 1) on conflict do nothing;
  if member_points(me) >= 900 then insert into inventory values (me, 'child', 1) on conflict do nothing; end if;  -- five stars earns the mythic
  return json_build_object(
    'items', (select json_object_agg(item, qty) from inventory where user_id = me and qty > 0),
    'claimed', exists (select 1 from daily_claims where user_id = me and day = current_date),
    'offers', (select coalesce(json_agg(json_build_object('id', id, 'from', handle_of(sender), 'to', handle_of(receiver), 'mine', sender = me, 'item', item, 'want', want) order by id desc), '[]')
               from transfers where status = 'open' and (sender = me or receiver = me)),
    'history', (select coalesce(json_agg(x), '[]') from (select json_build_object('from', handle_of(sender), 'to', handle_of(receiver), 'item', item, 'want', want) x
                from transfers where status = 'done' and (sender = me or receiver = me) order by id desc limit 8) h));
end $$;
create function public.daily_claim() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); c text; pw text[] := array['p:heal','p:shield','p:boost','p:energy']; a text; b text; roll int;
begin
  begin insert into daily_claims (user_id) values (me); exception when unique_violation then raise exception 'once'; end;
  roll := floor(random() * (select sum(weight) from card_stats))::int;
  select id into c from (select id, sum(weight) over (order by id) as upto from card_stats where weight > 0) s where upto > roll order by upto limit 1;
  a := pw[1 + floor(random() * 4)::int]; b := pw[1 + floor(random() * 4)::int];
  perform give_item(me, c, 1); perform give_item(me, a, 1); perform give_item(me, b, 1);
  return json_build_array(c, a, b);
end $$;

-- a card can be sent only as a spare copy, so nobody loses a card from their collection
create function public.can_send(u uuid, i text) returns void language plpgsql stable security definer set search_path = public as $$
begin
  if coalesce((select qty from inventory where user_id = u and item = i), 0) < (case when i like 'p:%' then 1 else 2 end) then raise exception 'noitem'; end if;
end $$;
revoke execute on function public.can_send(uuid, text) from public, anon, authenticated;
create function public.valid_item(i text) returns boolean language sql stable security definer set search_path = public as
$$ select i in ('p:heal','p:shield','p:boost','p:energy') or exists (select 1 from card_stats where id = i and weight > 0) $$;  -- the mythic cannot be passed on
create function public.friend_id(h text) returns uuid language plpgsql stable security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin select id into u from profiles where handle = h; if u is null or not are_friends(me, u) then raise exception 'denied'; end if; return u; end $$;
create function public.send_item(h text, i text, w text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid := friend_id(h);
begin
  perform pg_advisory_xact_lock(hashtext(me::text));
  if not valid_item(i) or (w is not null and not valid_item(w)) then raise exception 'invalid'; end if;
  if (select count(*) from transfers where sender = me and created_at > now() - interval '24 hours') >= 10 then raise exception 'rate'; end if;
  perform can_send(me, i);
  if w is null then
    perform take_item(me, i); perform give_item(u, i, 1);
    insert into transfers (sender, receiver, item, status) values (me, u, i, 'done');
    insert into notifications (user_id, kind) values (u, 'gift');
  else
    insert into transfers (sender, receiver, item, want) values (me, u, i, w);
    insert into notifications (user_id, kind) values (u, 'trade');
  end if;
end $$;
create function public.answer_trade(t bigint, yes boolean) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); x transfers;
begin
  select * into x from transfers where id = t and status = 'open' for update;
  if x.id is null or not (x.receiver = me or (x.sender = me and not yes)) then raise exception 'notfound'; end if;  -- the sender may only withdraw
  if not yes then update transfers set status = 'declined' where id = t; return; end if;
  if not are_friends(x.sender, me) then raise exception 'denied'; end if;
  perform can_send(x.sender, x.item); perform can_send(me, x.want);
  perform take_item(x.sender, x.item); perform give_item(me, x.item, 1);
  perform take_item(me, x.want); perform give_item(x.sender, x.want, 1);
  update transfers set status = 'done' where id = t;
end $$;

-- ---------- Duo Arena ----------
create function public.fighter(u uuid, c text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare n int; s card_stats; st int;
begin
  select qty into n from inventory where user_id = u and item = c; if coalesce(n, 0) < 1 then raise exception 'noitem'; end if;
  select * into s from card_stats where id = c; st := least(5, n);   -- duplicates add stars to a card
  return jsonb_build_object('card', c, 'stars', st, 'hp', s.hp * 2 + (st - 1) * 10, 'max', s.hp * 2 + (st - 1) * 10, 'en', 1, 'guard', false, 'shield', false, 'boost', false, 'weak', 0, 'used', false);
end $$;
revoke execute on function public.fighter(uuid, text) from public, anon, authenticated;
create function public.duel_invite(h text, m text, c text) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid := friend_id(h); mid bigint;
begin
  if (select count(*) from matches where p1 = me and status in ('invited','active')) >= 5 then raise exception 'rate'; end if;
  insert into matches (mode, p1, p2, state) values (m, me, u, jsonb_build_object('p1', fighter(me, c), 'log', '[]'::jsonb)) returning id into mid;
  insert into notifications (user_id, kind) values (u, 'duel');
  return mid;
end $$;
create function public.duel_answer(m bigint, yes boolean, c text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); x matches; s jsonb; boss int;
begin
  select * into x from matches where id = m and status = 'invited' for update;
  if x.id is null or not (x.p2 = me or (x.p1 = me and not yes)) then raise exception 'notfound'; end if;
  if not yes then update matches set status = 'declined', ver = ver + 1 where id = m; return; end if;
  s := x.state || jsonb_build_object('p2', fighter(me, c));
  if x.mode = 'team' then boss := (s->'p1'->>'max')::int + (s->'p2'->>'max')::int; s := s || jsonb_build_object('boss', jsonb_build_object('hp', boss, 'max', boss)); end if;
  update matches set status = 'active', turn = x.p1, state = s, ver = ver + 1, updated_at = now() where id = m;
end $$;
create function public.duel_act(m bigint, act text, arg text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); x matches; s jsonb; mk text; ok text; a jsonb; o jsonb; mv jsonb; dmg int := 0; hit int; crit boolean := false; ev jsonb; nxt text; done boolean := false; win uuid; res text;
begin
  select * into x from matches where id = m and status = 'active' for update;
  if x.id is null or me not in (x.p1, x.p2) then raise exception 'notfound'; end if;
  mk := case when me = x.p1 then 'p1' else 'p2' end; ok := case when mk = 'p1' then 'p2' else 'p1' end;
  s := x.state; a := s->mk; o := s->ok;
  if act = 'leave' then
    if x.mode = 'team' then res := 'stopped'; else win := case when me = x.p1 then x.p2 else x.p1 end; res := 'left'; end if;
    update matches set status = 'done', winner = win, result = res, ver = ver + 1, updated_at = now() where id = m; return;
  end if;
  if x.turn <> me then raise exception 'turn'; end if;
  if act = 'power' then
    if (a->>'used')::boolean then raise exception 'once'; end if;
    if arg not in ('heal','shield','boost','energy') then raise exception 'invalid'; end if;
    perform take_item(me, 'p:' || arg);
    if arg = 'heal' then a := jsonb_set(a, '{hp}', to_jsonb(least((a->>'max')::int, (a->>'hp')::int + 40)));
    elsif arg = 'energy' then a := jsonb_set(a, '{en}', to_jsonb(least(6, (a->>'en')::int + 2)));
    else a := jsonb_set(a, array[arg], 'true'); end if;
    a := jsonb_set(a, '{used}', 'true'); ev := jsonb_build_object('who', mk, 'act', 'power', 'power', arg);
    update matches set state = jsonb_set(jsonb_set(s, array[mk], a), '{log}', (s->'log') || ev), ver = ver + 1, updated_at = now() where id = m; return;
  end if;
  if act = 'guard' then
    a := jsonb_set(jsonb_set(a, '{guard}', 'true'), '{en}', to_jsonb(least(6, (a->>'en')::int + 1)));
    ev := jsonb_build_object('who', mk, 'act', 'guard');
  elsif act in ('move1','move2') then
    select moves -> (case when act = 'move1' then 0 else 1 end) into mv from card_stats where id = a->>'card';
    if (a->>'en')::int < (mv->>'cost')::int then raise exception 'energy'; end if;
    a := jsonb_set(a, '{en}', to_jsonb((a->>'en')::int - (mv->>'cost')::int));
    dmg := (mv->>'dmg')::int + ((a->>'stars')::int - 1) * 5;
    if (a->>'boost')::boolean then dmg := dmg + 30; a := jsonb_set(a, '{boost}', 'false'); end if;
    dmg := greatest(0, dmg - (a->>'weak')::int); a := jsonb_set(a, '{weak}', '0');
    if x.mode = 'versus' and exists (select 1 from type_beats b, card_stats c1, card_stats c2 where c1.id = a->>'card' and c2.id = o->>'card' and b.attacker = c1.type and b.defender = c2.type) then dmg := (dmg * 3) / 2; end if;
    if random() < 0.1 then dmg := (dmg * 3) / 2; crit := true; end if;
    a := jsonb_set(a, '{hp}', to_jsonb(least((a->>'max')::int, (a->>'hp')::int + (mv->>'heal')::int)));
    if x.mode = 'versus' then
      if (o->>'shield')::boolean then dmg := 0; o := jsonb_set(o, '{shield}', 'false');
      elsif (o->>'guard')::boolean then dmg := dmg / 2; end if;
      o := jsonb_set(jsonb_set(o, '{guard}', 'false'), '{hp}', to_jsonb(greatest(0, (o->>'hp')::int - dmg)));
      o := jsonb_set(o, '{en}', to_jsonb(greatest(0, (o->>'en')::int - (mv->>'drain')::int)));
      o := jsonb_set(o, '{weak}', to_jsonb((mv->>'weaken')::int));
    else
      s := jsonb_set(s, '{boss,hp}', to_jsonb(greatest(0, (s->'boss'->>'hp')::int - dmg)));
    end if;
    ev := jsonb_build_object('who', mk, 'act', act, 'dmg', dmg, 'crit', crit);
  else raise exception 'invalid'; end if;

  if x.mode = 'versus' then
    if (o->>'hp')::int <= 0 then done := true; win := me; res := 'ko'; end if;
  elsif (s->'boss'->>'hp')::int <= 0 then done := true; res := 'teamwin';
  else  -- the Agent strikes back at whoever just moved
    hit := 20 + floor(random() * 4)::int * 5;
    if (a->>'shield')::boolean then hit := 0; a := jsonb_set(a, '{shield}', 'false'); elsif (a->>'guard')::boolean then hit := hit / 2; end if;
    a := jsonb_set(jsonb_set(a, '{guard}', 'false'), '{hp}', to_jsonb(greatest(0, (a->>'hp')::int - hit)));
    ev := ev || jsonb_build_object('boss', hit);
    if (a->>'hp')::int <= 0 and (o->>'hp')::int <= 0 then done := true; res := 'teamloss'; end if;
  end if;
  nxt := case when x.mode = 'team' and (o->>'hp')::int <= 0 then mk else ok end;
  a := jsonb_set(a, '{used}', 'false');
  if nxt = ok then o := jsonb_set(jsonb_set(o, '{en}', to_jsonb(least(6, (o->>'en')::int + 1))), '{used}', 'false');
  else a := jsonb_set(a, '{en}', to_jsonb(least(6, (a->>'en')::int + 1))); end if;
  s := jsonb_set(jsonb_set(s, array[mk], a), array[ok], o);
  s := jsonb_set(s, '{log}', (select coalesce(jsonb_agg(e order by n), '[]') from (select e, n from jsonb_array_elements((s->'log') || ev) with ordinality t(e, n) order by n desc limit 8) q));
  update matches set state = s, turn = case when nxt = 'p1' then x.p1 else x.p2 end, status = case when done then 'done' else 'active' end,
    winner = win, result = res, ver = ver + 1, updated_at = now() where id = m;
end $$;
create function public.duel_view(m bigint, v int) returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := need_member(); x matches;
begin
  select * into x from matches where id = m and me in (p1, p2); if x.id is null then raise exception 'notfound'; end if;
  if x.ver = v then return null; end if;
  return json_build_object('id', x.id, 'mode', x.mode, 'status', x.status, 'ver', x.ver, 'you', case when me = x.p1 then 'p1' else 'p2' end,
    'p1', handle_of(x.p1), 'p2', handle_of(x.p2), 'turn', x.turn = me, 'won', x.winner = me, 'result', x.result, 'state', x.state);
end $$;
create function public.duel_list() returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := need_member();
begin
  return (select coalesce(json_agg(q.j), '[]') from (select json_build_object('id', id, 'mode', mode, 'status', status, 'other', handle_of(case when p1 = me then p2 else p1 end),
            'invited', p2 = me and status = 'invited', 'turn', status = 'active' and turn = me, 'won', winner = me, 'result', result) j
          from matches where me in (p1, p2) and status <> 'declined' order by (status <> 'done') desc, updated_at desc limit 20) q);
end $$;

commit;
-- NPCme upgrade 7: the Open City. Members see each other, chat, emote, and discover places and lessons together.
-- Run once after upgrade-6.sql. New tables have no policies: the browser uses the functions only.
begin;

create table public.city_meta (id boolean primary key default true check (id), voice text not null default replace(gen_random_uuid()::text, '-', ''));
insert into public.city_meta default values;
create table public.city_players (user_id uuid primary key references public.profiles(id) on delete cascade,
  x real not null, y real not null, z real not null, yaw real not null default 0, emote text, emote_at timestamptz, seen_at timestamptz not null default now());
create table public.city_chat (id bigint generated always as identity primary key, user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 120), created_at timestamptz not null default now());
create table public.city_finds (user_id uuid not null references public.profiles(id) on delete cascade, kind text not null check (kind in ('place','lesson')),
  n int not null check (n between 1 and 12), primary key (user_id, kind, n));
alter table public.city_meta enable row level security;
alter table public.city_players enable row level security;
alter table public.city_chat enable row level security;
alter table public.city_finds enable row level security;
alter table public.flags drop constraint flags_kind_check;
alter table public.flags add constraint flags_kind_check check (kind in ('entry','line','message','world'));

create function public.blocked_pair(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from blocks where (user_id = a and blocked = b) or (user_id = b and blocked = a)) $$;
revoke execute on function public.blocked_pair(uuid, uuid) from public, anon, authenticated;

create function public.city_join() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  return json_build_object('voice', (select voice from city_meta), 'me', handle_of(me),
    'finds', (select coalesce(json_agg(json_build_array(kind, n)), '[]') from city_finds where user_id = me),
    'after', (select coalesce(max(id), 0) from city_chat));
end $$;

-- one call a second: "here I am", answered with who is nearby and what was said
create function public.city_tick(px real, py real, pz real, pyaw real, after bigint) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if not (abs(px) <= 100 and abs(pz) <= 100 and py between -1 and 60 and abs(pyaw) <= 10) then raise exception 'invalid'; end if;
  insert into city_players (user_id, x, y, z, yaw) values (me, px, py, pz, pyaw)
    on conflict (user_id) do update set x = excluded.x, y = excluded.y, z = excluded.z, yaw = excluded.yaw, seen_at = now();
  return json_build_object(
    'online', (select count(*) from city_players where seen_at > now() - interval '8 seconds'),
    'awake', (select count(*) from city_finds),
    'players', (select coalesce(json_agg(json_build_array(h, x, y, z, yaw, em, badges)), '[]') from (
        select p.handle h, c.x, c.y, c.z, c.yaw, case when c.emote_at > now() - interval '4 seconds' then c.emote end em, p.badges
        from city_players c join profiles p on p.id = c.user_id
        where c.user_id <> me and c.seen_at > now() - interval '8 seconds' and not blocked_pair(me, c.user_id) and not exists (select 1 from banned b where b.user_id = c.user_id)
        order by (c.x - px) ^ 2 + (c.z - pz) ^ 2 limit 24) q),
    'chat', (select coalesce(json_agg(json_build_array(id, h, body) order by id), '[]') from (
        select m.id, handle_of(m.user_id) h, m.body from city_chat m
        where m.id > after and m.created_at > now() - interval '10 minutes' and (m.user_id = me or not blocked_pair(me, m.user_id)) order by m.id desc limit 20) q));
end $$;
create function public.city_leave() returns void language sql security definer set search_path = public as $$ delete from city_players where user_id = auth.uid() $$;
create function public.city_say(b text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from city_chat where user_id = me and created_at > now() - interval '1 minute') >= 15 then raise exception 'rate'; end if;
  insert into city_chat (user_id, body) values (me, clean_text(b));
  delete from city_chat where created_at < now() - interval '2 days' and id not in (select target from flags where kind = 'world');
end $$;
create function public.city_emote(e text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if e not in ('awake','love','laugh','fire','wow','sad','clap','zzz') then raise exception 'invalid'; end if;
  update city_players set emote = e, emote_at = now() where user_id = me;
end $$;
create function public.city_find(k text, i int) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if not ((k = 'place' and i between 1 and 12) or (k = 'lesson' and i between 1 and 6)) then raise exception 'invalid'; end if;
  insert into city_finds values (me, k, i) on conflict do nothing;
end $$;
create function public.city_report(h text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin  -- reports that member's latest line
  insert into flags select 'world', max(m.id), me from city_chat m join profiles p on p.id = m.user_id where p.handle = h having max(m.id) is not null on conflict do nothing;
end $$;
create function public.city_reports() returns json language plpgsql stable security definer set search_path = public as $$
begin
  perform need_admin();
  return (select coalesce(json_agg(json_build_object('id', m.id, 'handle', handle_of(m.user_id), 'body', m.body) order by m.id), '[]') from city_chat m
          where exists (select 1 from flags f where f.kind = 'world' and f.target = m.id));
end $$;
create function public.city_moderate(m bigint, remove boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform need_admin(); if remove then delete from city_chat where id = m; end if; delete from flags where kind = 'world' and target = m;
end $$;
commit;

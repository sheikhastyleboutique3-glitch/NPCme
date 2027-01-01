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
-- NPCme upgrade 8: the bigger city. Run once after upgrade-7.sql. Changes no existing data.
create or replace function public.city_tick(px real, py real, pz real, pyaw real, after bigint) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if not (abs(px) <= 160 and abs(pz) <= 160 and py between -1 and 60 and abs(pyaw) <= 10) then raise exception 'invalid'; end if;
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

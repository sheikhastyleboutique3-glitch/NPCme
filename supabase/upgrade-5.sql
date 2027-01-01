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

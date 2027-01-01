-- NPCme upgrade 3: members' chat. Lobby, private and open groups, project rooms, reactions, attachments, blocking.
-- Run once in Supabase > SQL Editor, after upgrade-2.sql. Tables have no policies: the browser uses the functions only.
begin;

create table public.rooms (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('lobby','group','project')),
  name text not null check (char_length(name) between 2 and 90),
  project_id bigint unique references public.projects(id) on delete cascade,
  owner uuid references public.profiles(id) on delete cascade,
  open boolean not null default false,
  code text not null default replace(gen_random_uuid()::text, '-', ''),      -- invite code
  call_id text not null default replace(gen_random_uuid()::text, '-', ''),   -- unguessable call room, members only
  ver bigint not null default 1
);
insert into public.rooms (kind, name, open) values ('lobby', 'The Lobby', true);
create table public.room_members (
  room_id bigint not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read bigint not null default 0,
  seen_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create table public.messages (
  id bigint generated always as identity primary key,
  room_id bigint not null references public.rooms(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  file_path text, file_type text, file_name text check (char_length(file_name) <= 120),
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.messages (room_id, id desc);
create index on public.messages (author, created_at);
create table public.reactions (
  message_id bigint not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('awake','love','laugh','fire','wow','sad','clap','zzz')),
  primary key (message_id, user_id, emoji)
);
create table public.blocks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  primary key (user_id, blocked)
);
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;
alter table public.blocks enable row level security;
alter table public.flags drop constraint flags_kind_check;
alter table public.flags add constraint flags_kind_check check (kind in ('entry','line','message'));

create function public.in_room(r bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from room_members where room_id = r and user_id = auth.uid()) and can_write()
     and not exists (select 1 from rooms x where x.id = r and x.kind = 'project' and not can_see(x.project_id)) $$;
create function public.need_room(r bigint) returns uuid language plpgsql stable security definer set search_path = public as $$
declare me uuid := need_member();
begin if not in_room(r) then raise exception 'denied'; end if; return me; end $$;
create function public.bump(r bigint) returns void language sql security definer set search_path = public as $$ update rooms set ver = ver + 1 where id = r $$;
revoke execute on function public.bump(bigint) from public, anon, authenticated;

create function public.chat_rooms() returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  insert into room_members (room_id, user_id) select id, me from rooms where kind = 'lobby' on conflict do nothing;
  return json_build_object(
    'mine', (select coalesce(json_agg(json_build_object('id', r.id, 'kind', r.kind, 'name', r.name, 'owner', r.owner = me,
              'unread', (select count(*) from messages m where m.room_id = r.id and m.id > rm.last_read and m.author <> me and not m.deleted))
              order by (r.kind = 'lobby') desc, (select coalesce(max(id), 0) from messages m where m.room_id = r.id) desc, r.id desc), '[]')
             from room_members rm join rooms r on r.id = rm.room_id where rm.user_id = me and (r.kind <> 'project' or can_see(r.project_id))),
    'open', (select coalesce(json_agg(json_build_object('id', r.id, 'name', r.name, 'members', (select count(*) from room_members x where x.room_id = r.id)) order by r.id desc), '[]')
             from (select * from rooms where kind = 'group' and open and id not in (select room_id from room_members where user_id = me) order by id desc limit 30) r));
end $$;
create function public.create_group(n text, is_open boolean) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); rid bigint;
begin
  if (select count(*) from rooms where owner = me and kind = 'group') >= 5 then raise exception 'rate'; end if;
  insert into rooms (kind, name, owner, open) values ('group', clean_text(n), me, is_open) returning id into rid;
  insert into room_members (room_id, user_id) values (rid, me);
  return rid;
end $$;
create function public.join_open(r bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if not exists (select 1 from rooms where id = r and open) then raise exception 'denied'; end if;
  insert into room_members (room_id, user_id) values (r, me) on conflict do nothing; perform bump(r);
end $$;
create function public.join_code(c text) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); rid bigint;
begin
  select id into rid from rooms where code = c and kind = 'group'; if rid is null then raise exception 'notfound'; end if;
  insert into room_members (room_id, user_id) values (rid, me) on conflict do nothing; perform bump(rid);
  return rid;
end $$;
create function public.project_room(p bigint) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); rid bigint;
begin
  if not can_see(p) then raise exception 'notfound'; end if;
  insert into rooms (kind, name, project_id, owner) select 'project', left(title, 90), id, owner from projects where id = p and char_length(title) >= 2 on conflict (project_id) do nothing;
  select id into rid from rooms where project_id = p;
  insert into room_members (room_id, user_id) values (rid, me) on conflict do nothing;
  return rid;
end $$;
create function public.leave_room(r bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_room(r);
begin
  if exists (select 1 from rooms where id = r and kind = 'lobby') then raise exception 'invalid'; end if;
  if exists (select 1 from rooms where id = r and kind = 'group' and owner = me) then delete from rooms where id = r; -- the owner leaving closes the group
  else delete from room_members where room_id = r and user_id = me; perform bump(r); end if;
end $$;
create function public.kick(r bigint, h text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_room(r); u uuid;
begin
  if not exists (select 1 from rooms where id = r and kind <> 'lobby' and (owner = me or is_admin())) then raise exception 'denied'; end if;
  select id into u from profiles where handle = h; if u is null or u = me then raise exception 'notfound'; end if;
  delete from room_members where room_id = r and user_id = u;
  update rooms set code = replace(gen_random_uuid()::text, '-', ''), call_id = replace(gen_random_uuid()::text, '-', ''), ver = ver + 1 where id = r; -- old invite and call links stop working
end $$;

-- returns null while nothing changed, otherwise the latest 60 messages
create function public.chat_poll(r bigint, v bigint) returns json language plpgsql security definer set search_path = public as $$
declare me uuid := need_room(r); ro rooms; top bigint;
begin
  select * into ro from rooms where id = r;
  update room_members set seen_at = now() where room_id = r and user_id = me and seen_at < now() - interval '20 seconds';
  if ro.ver = v then return null; end if;
  select coalesce(max(id), 0) into top from messages where room_id = r;
  update room_members set last_read = top where room_id = r and user_id = me;
  return json_build_object('ver', ro.ver, 'name', ro.name, 'kind', ro.kind, 'project', ro.project_id, 'call', ro.call_id,
    'code', case when ro.kind = 'group' then ro.code end, 'owner', ro.owner = me or is_admin(),
    'members', (select coalesce(json_agg(json_build_object('handle', handle_of(user_id), 'online', seen_at > now() - interval '90 seconds') order by seen_at desc), '[]')
                from (select * from room_members where room_id = r order by seen_at desc limit 60) x),
    'messages', (select coalesce(json_agg(json_build_object('id', m.id, 'handle', handle_of(m.author), 'mine', m.author = me, 'at', m.created_at, 'deleted', m.deleted,
                   'body', case when m.deleted then '' else m.body end, 'path', case when m.deleted then null else m.file_path end, 'type', m.file_type, 'file', case when m.deleted then null else m.file_name end,
                   'blocked', exists (select 1 from blocks b where b.user_id = me and b.blocked = m.author),
                   'reactions', (select coalesce(json_agg(json_build_object('e', emoji, 'n', n, 'me', mine)), '[]') from (select emoji, count(*) n, bool_or(user_id = me) mine from reactions where message_id = m.id group by emoji order by emoji) q)) order by m.id), '[]')
                 from (select * from messages where room_id = r order by id desc limit 60) m));
end $$;
create function public.send_message(r bigint, b text, path text, ftype text, fname text) returns bigint language plpgsql security definer set search_path = public as $$
declare me uuid := need_room(r); mid bigint; t text := clean_text(coalesce(b, ''));
begin
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from messages where author = me and created_at > now() - interval '1 minute') >= 20 then raise exception 'rate'; end if;
  if path is null then
    if t = '' then raise exception 'invalid'; end if;
    ftype := null; fname := null;
  else
    if path !~ ('^' || r || '/' || me || '/[A-Za-z0-9._-]{1,60}$') then raise exception 'invalid'; end if;
    if (select count(*) from messages where author = me and file_path is not null and created_at > now() - interval '24 hours') >= 30 then raise exception 'rate'; end if;
  end if;
  insert into messages (room_id, author, body, file_path, file_type, file_name) values (r, me, t, path, left(ftype, 80), left(fname, 120)) returning id into mid;
  perform bump(r);
  return mid;
end $$;
create function public.delete_message(m bigint) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); x messages; p text;
begin
  select * into x from messages where id = m;
  if x.id is null or not (is_admin() or (in_room(x.room_id) and (x.author = me or exists (select 1 from rooms where id = x.room_id and owner = me)))) then raise exception 'denied'; end if;
  p := x.file_path;
  update messages set deleted = true, body = '', file_path = null where id = m;
  delete from flags where kind = 'message' and target = m;
  perform bump(x.room_id);
  return p;
end $$;
create function public.react(m bigint, e text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid; rid bigint;
begin
  select room_id into rid from messages where id = m and not deleted; if rid is null then raise exception 'notfound'; end if;
  me := need_room(rid);
  delete from reactions where message_id = m and user_id = me and emoji = e;
  if not found then insert into reactions values (m, me, e); end if;
  perform bump(rid);
end $$;
create function public.block_member(h text, blocking boolean) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); u uuid;
begin
  select id into u from profiles where handle = h; if u is null or u = me then raise exception 'notfound'; end if;
  if blocking then insert into blocks values (me, u) on conflict do nothing; else delete from blocks where user_id = me and blocked = u; end if;
  update rooms set ver = ver + 1 where id in (select room_id from room_members where user_id = me);
end $$;
create function public.report_message(m bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid; rid bigint;
begin
  select room_id into rid from messages where id = m; if rid is null then raise exception 'notfound'; end if;
  me := need_room(rid);
  insert into flags values ('message', m, me) on conflict do nothing;
end $$;
-- the admin sees only messages that a member reported
create function public.chat_reports() returns json language plpgsql stable security definer set search_path = public as $$
begin
  perform need_admin();
  return (select coalesce(json_agg(json_build_object('id', m.id, 'handle', handle_of(m.author), 'body', m.body, 'path', m.file_path, 'file', m.file_name) order by m.id), '[]')
          from messages m where not m.deleted and exists (select 1 from flags f where f.kind = 'message' and f.target = m.id));
end $$;
create function public.dismiss_report(m bigint) returns void language plpgsql security definer set search_path = public as $$
begin perform need_admin(); delete from flags where kind = 'message' and target = m; end $$;

-- a member's own attachments, so they can be removed before the account is deleted
create function public.my_files() returns json language sql stable security definer set search_path = public as
$$ select coalesce(json_agg(file_path), '[]') from messages where author = auth.uid() and file_path is not null $$;

-- ---------- private file storage for attachments ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('chat', 'chat', false, 10485760,
  array['image/jpeg','image/png','image/gif','image/webp','audio/webm','audio/ogg','audio/mp4','audio/mpeg','video/mp4','video/webm','video/quicktime','application/pdf','text/plain']);
-- path is <room>/<member>/<file>
create function public.chat_file_ok(name text, writing boolean) returns boolean language sql stable security definer set search_path = public as $$
  select case when name ~ '^[0-9]{1,15}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,60}$' then
    (in_room(split_part(name, '/', 1)::bigint) and (not writing or split_part(name, '/', 2) = auth.uid()::text))
    or (not writing and is_admin() and exists (select 1 from messages m join flags f on f.kind = 'message' and f.target = m.id where m.file_path = name))
  else false end $$;
create policy chat_upload on storage.objects for insert to authenticated with check (bucket_id = 'chat' and public.chat_file_ok(name, true));
create policy chat_read on storage.objects for select to authenticated using (bucket_id = 'chat' and (public.chat_file_ok(name, false) or split_part(name, '/', 2) = auth.uid()::text));
create policy chat_remove on storage.objects for delete to authenticated using (bucket_id = 'chat' and (split_part(name, '/', 2) = auth.uid()::text or public.is_admin()));

commit;

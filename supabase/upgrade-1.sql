-- NPCme upgrade 1: paste into Supabase > SQL Editor > Run, once, AFTER setup.sql.
-- Living Crowd, Together Canvas, Weekly Challenge, Project crews, Endless Story, profiles, meter, project pictures.
-- New tables have row level security with NO policies: the browser can only use them through the functions below.
begin;

alter table public.projects add column approved_at timestamptz;
update public.projects set approved_at = now() where status = 'approved';

create table public.pixels (x int not null check (x between 0 and 63), y int not null check (y between 0 and 35), color int not null check (color between 0 and 11),
  user_id uuid not null references public.profiles(id) on delete cascade, primary key (x, y));
create table public.pixel_log (id bigint generated always as identity primary key, x int not null, y int not null, color int not null,
  user_id uuid not null references public.profiles(id) on delete cascade, created_at timestamptz not null default now());
create table public.challenges (id bigint generated always as identity primary key, title text not null check (char_length(title) between 3 and 90),
  brief text not null default '' check (char_length(brief) <= 500), ends timestamptz not null, created_at timestamptz not null default now());
create table public.entries (id bigint generated always as identity primary key, challenge_id bigint not null references public.challenges(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade, body text not null check (char_length(body) between 3 and 600),
  status text not null default 'pending' check (status in ('pending','approved','hidden')), unique (challenge_id, author));
create table public.entry_votes (challenge_id bigint not null references public.challenges(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  entry_id bigint not null references public.entries(id) on delete cascade, primary key (challenge_id, user_id));
create table public.story_lines (id bigint generated always as identity primary key, author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 3 and 200), day date not null default current_date,
  chosen boolean not null default false, hidden boolean not null default false, unique (author, day));
create table public.story_votes (line_id bigint not null references public.story_lines(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null, primary key (user_id, day));
create table public.roles (id bigint generated always as identity primary key, project_id bigint not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 40));
create table public.applications (id bigint generated always as identity primary key, role_id bigint not null references public.roles(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade, note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending','accepted','declined')), unique (role_id, user_id));
create table public.project_images (project_id bigint primary key references public.projects(id) on delete cascade,
  data text not null check (char_length(data) <= 200000 and data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$'),
  status text not null default 'pending' check (status in ('pending','approved')));
create table public.flags (kind text not null check (kind in ('entry','line')), target bigint not null,
  reporter uuid not null references public.profiles(id) on delete cascade, primary key (kind, target, reporter));

alter table public.pixels enable row level security;
alter table public.pixel_log enable row level security;
alter table public.challenges enable row level security;
alter table public.entries enable row level security;
alter table public.entry_votes enable row level security;
alter table public.story_lines enable row level security;
alter table public.story_votes enable row level security;
alter table public.roles enable row level security;
alter table public.applications enable row level security;
alter table public.project_images enable row level security;
alter table public.flags enable row level security;

-- remember when a project was first shown (members cannot set this themselves)
create function public.stamp_approved() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.approved_at := case when new.status = 'approved' then now() end;
  else new.approved_at := case when new.status = 'approved' then coalesce(old.approved_at, now()) else old.approved_at end; end if;
  return new;
end $$;
create trigger t_stamp before insert or update on public.projects for each row execute function public.stamp_approved();

create function public.need_member() returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  if not can_write() then raise exception 'banned'; end if;
  return auth.uid();
end $$;
create function public.need_admin() returns void language plpgsql stable security definer set search_path = public as $$
begin if not is_admin() then raise exception 'denied'; end if; end $$;
create function public.clean_text(t text) returns text language plpgsql immutable as $$
begin
  if t ~* '(0x[a-f0-9]{40}|bc1[a-z0-9]{25,}|(seed phrase|recovery phrase|private key|mnemonic)\s*[:=])' then raise exception 'secret'; end if;
  return btrim(t);
end $$;
create function public.handle_of(u uuid) returns text language sql stable security definer set search_path = public as $$ select handle from profiles where id = u $$;

-- ---------- Together Meter, Living Crowd, public profiles ----------
create function public.together_stats() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'members', (select count(*) from profiles),
    'projects', (select count(*) from projects where status = 'approved'),
    'milestones', (select count(*) from milestones m join projects p on p.id = m.project_id where m.done and p.status = 'approved'),
    'offers', (select count(*) from offers o join projects p on p.id = o.project_id where p.status = 'approved'),
    'pixels', (select count(*) from pixel_log),
    'lines', (select count(*) from story_lines where chosen and not hidden)) $$;
create function public.crowd() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(handle order by created_at, handle), '[]') from (select handle, created_at from profiles p
    where not exists (select 1 from banned b where b.user_id = p.id) order by created_at limit 400) s $$;
create function public.public_profile(h text) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('handle', p.handle, 'bio', p.bio, 'skills', p.skills, 'joined', p.created_at,
    'projects', (select coalesce(json_agg(json_build_object('id', j.id, 'title', j.title) order by j.id desc), '[]') from projects j where j.owner = p.id and j.status = 'approved'),
    'followers', (select count(*) from follows f join projects j on j.id = f.project_id where j.owner = p.id and j.status = 'approved'),
    'milestones', (select count(*) from milestones m join projects j on j.id = m.project_id where j.owner = p.id and j.status = 'approved' and m.done),
    'helped', (select count(*) from offers where user_id = p.id),
    'pixels', (select count(*) from pixel_log where user_id = p.id),
    'lines', (select count(*) from story_lines where author = p.id and chosen and not hidden),
    'wins', (select count(*) from challenges c where c.ends < now() and p.id = (select e.author from entries e where e.challenge_id = c.id and e.status = 'approved'
              order by (select count(*) from entry_votes v where v.entry_id = e.id) desc, e.id limit 1)))
  from profiles p where p.handle = h and not exists (select 1 from banned b where b.user_id = p.id) $$;

-- ---------- Together Canvas: 10 pixels per member per 24 hours ----------
create function public.canvas() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'pixels', (select coalesce(json_agg(json_build_array(x, y, color, handle_of(user_id))), '[]') from pixels),
    'left', case when auth.uid() is null then null else greatest(0, 10 - (select count(*) from pixel_log where user_id = auth.uid() and created_at > now() - interval '24 hours')) end) $$;
create function public.canvas_history() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_array(x, y, color) order by id), '[]') from (select * from pixel_log order by id desc limit 5000) s $$;
create function public.place_pixel(px int, py int, pc int) returns int language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); n int;
begin
  perform pg_advisory_xact_lock(hashtext(me::text));  -- parallel requests cannot beat the limit
  select count(*) into n from pixel_log where user_id = me and created_at > now() - interval '24 hours';
  if n >= 10 then raise exception 'rate'; end if;
  insert into pixels values (px, py, pc, me) on conflict (x, y) do update set color = excluded.color, user_id = excluded.user_id;
  insert into pixel_log (x, y, color, user_id) values (px, py, pc, me);
  return 9 - n;
end $$;
create function public.wipe_painter(h text) returns void language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  perform need_admin(); select id into u from profiles where handle = h; if u is null then raise exception 'notfound'; end if;
  delete from pixels where user_id = u; delete from pixel_log where user_id = u;
end $$;

-- ---------- Weekly Challenge ----------
create function public.arena() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', c.id, 'title', c.title, 'brief', c.brief, 'ends', c.ends, 'open', c.ends > now(),
    'my_vote', (select entry_id from entry_votes v where v.challenge_id = c.id and v.user_id = auth.uid()),
    'entries', (select coalesce(json_agg(json_build_object('id', e.id, 'handle', handle_of(e.author), 'body', e.body, 'status', e.status, 'mine', e.author = auth.uid(),
                  'votes', (select count(*) from entry_votes v where v.entry_id = e.id))
                  order by (select count(*) from entry_votes v where v.entry_id = e.id) desc, e.id), '[]')
                from entries e where e.challenge_id = c.id and (e.status = 'approved' or e.author = auth.uid()))) order by c.id desc), '[]')
  from (select * from challenges order by id desc limit 6) c $$;
create function public.new_challenge(t text, b text, days int) returns void language plpgsql security definer set search_path = public as $$
begin
  perform need_admin(); if days not between 1 and 30 then raise exception 'invalid'; end if;
  insert into challenges (title, brief, ends) values (clean_text(t), clean_text(b), now() + make_interval(days => days));
end $$;
create function public.enter_challenge(c bigint, b text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if not exists (select 1 from challenges where id = c and ends > now()) then raise exception 'closed'; end if;
  if exists (select 1 from entries where challenge_id = c and author = me) then raise exception 'once'; end if;
  insert into entries (challenge_id, author, body) values (c, me, clean_text(b));
end $$;
create function public.vote_entry(e bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); r entries;
begin
  select * into r from entries where id = e and status = 'approved'; if r.id is null then raise exception 'notfound'; end if;
  if r.author = me then raise exception 'own'; end if;
  if not exists (select 1 from challenges where id = r.challenge_id and ends > now()) then raise exception 'closed'; end if;
  insert into entry_votes values (r.challenge_id, me, e) on conflict (challenge_id, user_id) do update set entry_id = excluded.entry_id;
end $$;

-- ---------- Endless Story: one line a day per member, one vote a day; yesterday's winner joins the story ----------
create function public.close_story() returns void language sql security definer set search_path = public as $$
  update story_lines set chosen = true where id in (
    select distinct on (day) id from story_lines l where not hidden and day < current_date
      and not exists (select 1 from story_lines x where x.day = l.day and x.chosen)
    order by day, (select count(*) from story_votes v where v.line_id = l.id) desc, id) $$;
create function public.story() returns json language plpgsql security definer set search_path = public as $$
begin
  perform close_story();
  return json_build_object(
    'story', (select coalesce(json_agg(json_build_object('body', body, 'handle', handle_of(author)) order by day), '[]') from story_lines where chosen and not hidden),
    'today', (select coalesce(json_agg(json_build_object('id', id, 'body', body, 'handle', handle_of(author), 'mine', author = auth.uid(),
                'votes', (select count(*) from story_votes v where v.line_id = l.id)) order by id), '[]') from story_lines l where day = current_date and not hidden),
    'my_vote', (select line_id from story_votes where user_id = auth.uid() and day = current_date));
end $$;
create function public.add_line(b text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin
  if exists (select 1 from story_lines where author = me and day = current_date) then raise exception 'once'; end if;
  insert into story_lines (author, body) values (me, clean_text(b));
end $$;
create function public.vote_line(l bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); r story_lines;
begin
  select * into r from story_lines where id = l and not hidden and day = current_date; if r.id is null then raise exception 'closed'; end if;
  if r.author = me then raise exception 'own'; end if;
  insert into story_votes values (l, me, r.day) on conflict (user_id, day) do update set line_id = excluded.line_id;
end $$;

-- ---------- Project crews and pictures ----------
create function public.project_extras(p bigint) returns json language plpgsql stable security definer set search_path = public as $$
declare own boolean := is_owner(p);
begin
  if not can_see(p) then raise exception 'notfound'; end if;
  return json_build_object(
    'image', (select json_build_object('data', data, 'status', status) from project_images where project_id = p and (status = 'approved' or own or is_admin())),
    'roles', (select coalesce(json_agg(json_build_object('id', r.id, 'title', r.title,
        'crew', (select coalesce(json_agg(handle_of(a.user_id) order by a.id), '[]') from applications a where a.role_id = r.id and a.status = 'accepted'),
        'mine', (select status from applications a where a.role_id = r.id and a.user_id = auth.uid()),
        'waiting', case when own then (select coalesce(json_agg(json_build_object('id', a.id, 'handle', handle_of(a.user_id), 'note', a.note) order by a.id), '[]')
                    from applications a where a.role_id = r.id and a.status = 'pending') else '[]'::json end) order by r.id), '[]') from roles r where r.project_id = p));
end $$;
create function public.add_role(p bigint, t text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform need_member(); if not is_owner(p) then raise exception 'denied'; end if;
  if (select count(*) from roles where project_id = p) >= 8 then raise exception 'rate'; end if;
  insert into roles (project_id, title) values (p, clean_text(t));
end $$;
create function public.remove_role(r bigint) returns void language plpgsql security definer set search_path = public as $$
begin perform need_member(); delete from roles where id = r and (is_owner(project_id) or is_admin()); end $$;
create function public.join_role(r bigint, n text) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member(); ro roles; ow uuid;
begin
  select * into ro from roles where id = r; if ro.id is null or not can_see(ro.project_id) then raise exception 'notfound'; end if;
  select owner into ow from projects where id = ro.project_id; if ow = me then raise exception 'own'; end if;
  if exists (select 1 from applications where role_id = r and user_id = me) then raise exception 'once'; end if;
  if (select count(*) from applications where user_id = me and status = 'pending') >= 20 then raise exception 'rate'; end if;
  insert into applications (role_id, user_id, note) values (r, me, clean_text(n));
  insert into notifications (user_id, project_id, kind) values (ow, ro.project_id, 'apply');
end $$;
create function public.decide_join(a bigint, yes boolean) returns void language plpgsql security definer set search_path = public as $$
declare ap applications; pid bigint;
begin
  perform need_member(); select * into ap from applications where id = a; select project_id into pid from roles where id = ap.role_id;
  if pid is null or not is_owner(pid) then raise exception 'denied'; end if;
  update applications set status = case when yes then 'accepted' else 'declined' end where id = a;
  if yes then insert into notifications (user_id, project_id, kind) values (ap.user_id, pid, 'accepted'); end if;
end $$;
create function public.set_image(p bigint, d text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform need_member(); if not is_owner(p) then raise exception 'denied'; end if;
  if d = '' then delete from project_images where project_id = p;
  else insert into project_images (project_id, data) values (p, d) on conflict (project_id) do update set data = excluded.data, status = 'pending'; end if;
end $$;

-- ---------- reports and moderation for the new things ----------
create function public.flag(k text, t bigint) returns void language plpgsql security definer set search_path = public as $$
declare me uuid := need_member();
begin insert into flags values (k, t, me) on conflict do nothing; end $$;
create function public.mod_queue() returns json language plpgsql stable security definer set search_path = public as $$
begin
  perform need_admin();
  return json_build_object(
    'entries', (select coalesce(json_agg(json_build_object('id', id, 'handle', handle_of(author), 'body', body) order by id), '[]') from entries where status = 'pending'),
    'images', (select coalesce(json_agg(json_build_object('id', i.project_id, 'title', j.title, 'data', i.data) order by i.project_id), '[]') from project_images i join projects j on j.id = i.project_id where i.status = 'pending'),
    'flags', (select coalesce(json_agg(json_build_object('kind', f.kind, 'id', f.target, 'body',
                coalesce((select body from entries where f.kind = 'entry' and id = f.target), (select body from story_lines where f.kind = 'line' and id = f.target), ''))), '[]')
              from (select distinct kind, target from flags) f));
end $$;
create function public.moderate_extra(k text, t bigint, yes boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform need_admin();
  if k = 'entry' then update entries set status = case when yes then 'approved' else 'hidden' end where id = t;
  elsif k = 'line' then if not yes then update story_lines set hidden = true where id = t; end if;
  elsif k = 'image' then if yes then update project_images set status = 'approved' where project_id = t; else delete from project_images where project_id = t; end if;
  else raise exception 'invalid'; end if;
  delete from flags where kind = k and target = t;
end $$;

-- public list used by the Telegram announcer
create function public.new_projects(hours int) returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'title', title) order by id), '[]') from projects
  where status = 'approved' and approved_at > now() - make_interval(hours => least(greatest(hours, 1), 48)) $$;

commit;

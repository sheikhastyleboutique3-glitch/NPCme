-- NPCme database: paste this whole file into Supabase > SQL Editor > Run. Run it once, on a new project.
-- Every table has row level security. The browser only ever uses the public "anon" key.

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[A-Za-z0-9_]{3,24}$'),
  bio text not null default '' check (char_length(bio) <= 300),
  skills text not null default '' check (char_length(skills) <= 200),
  created_at timestamptz not null default now()
);
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.banned (user_id uuid primary key references public.profiles(id) on delete cascade);
create table public.projects (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 90),
  cat text not null check (cat in ('idea','project','talent','help','charity')),
  summary text not null check (char_length(summary) between 10 and 1500),
  need text not null default '' check (char_length(need) <= 500),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  donate_url text check (donate_url ~ '^https://' and char_length(donate_url) <= 300),
  created_at timestamptz not null default now()
);
create table public.follows (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  project_id bigint not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);
create table public.updates (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.comments (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.milestones (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.offers (
  id bigint generated always as identity primary key,
  project_id bigint not null references public.projects(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  skill text not null check (char_length(skill) between 1 and 40),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);
create table public.wall (
  id bigint generated always as identity primary key,
  author uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  cat text not null check (cat in ('idea','design','dev','donation','raid')),
  body text not null check (char_length(body) between 1 and 280),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at timestamptz not null default now()
);
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id bigint references public.projects(id) on delete cascade,
  kind text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.reports (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('projects','updates','comments','wall')),
  target bigint not null,
  reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (kind, target, reporter)
);
create table public.saves (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 300000),
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);
create table public.scores (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  game text not null check (game ~ '^[A-Za-z0-9_-]{1,30}$'),
  score integer not null check (score between 0 and 1000000),
  primary key (user_id, game)
);

-- ---------- helpers ----------
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;
create function public.can_write() returns boolean language sql stable security definer set search_path = public as
$$ select auth.uid() is not null and not exists (select 1 from banned where user_id = auth.uid()) $$;
create function public.can_see(p bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from projects where id = p and (status = 'approved' or owner = auth.uid() or is_admin())) $$;
create function public.is_owner(p bigint) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from projects where id = p and owner = auth.uid()) $$;
create function public.followers(p public.projects) returns bigint language sql stable security definer set search_path = public as
$$ select count(*) from follows where project_id = p.id $$;

-- every new account gets a profile with a random handle (the email is never copied here)
create function public.new_profile() returns trigger language plpgsql security definer set search_path = public as
$$ begin insert into profiles (id, handle) values (new.id, 'npc_' || substr(md5(new.id::text), 1, 12)); return new; end $$;
create trigger on_auth_user after insert on auth.users for each row execute function public.new_profile();

-- members cannot approve themselves, set donate links, or change approved text without a new review
create function public.guard_projects() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is null or is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.owner := auth.uid(); new.status := 'pending'; new.donate_url := null;
  else
    new.owner := old.owner; new.created_at := old.created_at; new.status := old.status; new.donate_url := old.donate_url;
    if (new.title, new.cat, new.summary, new.need) is distinct from (old.title, old.cat, old.summary, old.need) then
      new.donate_url := null;
      if old.status <> 'hidden' then new.status := 'pending'; end if;
    end if;
  end if;
  return new;
end $$;
create trigger t_guard before insert or update on public.projects for each row execute function public.guard_projects();
create function public.guard_wall() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() then new.author := auth.uid(); new.status := 'pending'; end if;
  return new;
end $$;
create trigger t_guard before insert on public.wall for each row execute function public.guard_wall();

-- refuse wallet addresses, private keys and recovery phrases in anything public
create function public.no_secrets() returns trigger language plpgsql as $$
begin
  if (to_jsonb(new) - 'donate_url' - 'author' - 'owner' - 'user_id' - 'id')::text
     ~* '(0x[a-f0-9]{40}|bc1[a-z0-9]{25,}|(seed phrase|recovery phrase|private key|mnemonic)\s*[:=])' then
    raise exception 'Wallet addresses, private keys and recovery phrases are not allowed';
  end if;
  return new;
end $$;

-- rate limits; created_at is set by the server so it cannot be back-dated to dodge them
create function public.rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  new.created_at := now();
  if auth.uid() is null then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 hour''', tg_table_name, tg_argv[0]) into n using auth.uid();
  if n >= tg_argv[1]::int then raise exception 'Too many posts. Try again in an hour'; end if;
  return new;
end $$;
create trigger t_rate before insert on public.projects for each row execute function public.rate_limit('owner', '5');
create trigger t_rate before insert on public.updates  for each row execute function public.rate_limit('author', '10');
create trigger t_rate before insert on public.comments for each row execute function public.rate_limit('author', '30');
create trigger t_rate before insert on public.wall     for each row execute function public.rate_limit('author', '5');
create trigger t_rate before insert on public.offers   for each row execute function public.rate_limit('user_id', '20');
create trigger t_rate before insert on public.reports  for each row execute function public.rate_limit('reporter', '20');
create trigger t_secrets before insert or update on public.projects   for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.updates    for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.comments   for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.milestones for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.offers     for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.wall       for each row execute function public.no_secrets();
create trigger t_secrets before insert or update on public.profiles   for each row execute function public.no_secrets();

-- notifications are written only by these triggers
create function public.notify() returns trigger language plpgsql security definer set search_path = public as $$
declare pr projects;
begin
  if tg_table_name = 'projects' then
    if new.status is distinct from old.status then
      insert into notifications (user_id, project_id, kind) values (new.owner, new.id, new.status);
    end if;
    return new;
  end if;
  select * into pr from projects where id = new.project_id;
  if tg_table_name = 'updates' then
    if pr.status = 'approved' then
      insert into notifications (user_id, project_id, kind) select user_id, pr.id, 'update' from follows where project_id = pr.id and user_id <> new.author;
    end if;
  elsif tg_table_name = 'comments' then
    if new.author <> pr.owner then insert into notifications (user_id, project_id, kind) values (pr.owner, pr.id, 'comment'); end if;
  elsif new.user_id <> pr.owner then
    insert into notifications (user_id, project_id, kind) values (pr.owner, pr.id, case tg_table_name when 'offers' then 'offer' else 'follow' end);
  end if;
  return new;
end $$;
create trigger t_notify after update on public.projects for each row execute function public.notify();
create trigger t_notify after insert on public.updates  for each row execute function public.notify();
create trigger t_notify after insert on public.comments for each row execute function public.notify();
create trigger t_notify after insert on public.offers   for each row execute function public.notify();
create trigger t_notify after insert on public.follows  for each row execute function public.notify();

-- a member can remove their account and everything attached to it
create function public.delete_my_account() returns void language sql security definer set search_path = public as
$$ delete from auth.users where id = auth.uid() $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.admins enable row level security;        -- no policies: only the SQL editor can make admins
alter table public.banned enable row level security;
alter table public.projects enable row level security;
alter table public.follows enable row level security;
alter table public.updates enable row level security;
alter table public.comments enable row level security;
alter table public.milestones enable row level security;
alter table public.offers enable row level security;
alter table public.wall enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.saves enable row level security;
alter table public.scores enable row level security;

create policy read on public.profiles for select using (true);
create policy edit on public.profiles for update using (id = auth.uid() and can_write()) with check (id = auth.uid());
create policy admin on public.banned for all using (is_admin()) with check (is_admin());

create policy read on public.projects for select using (status = 'approved' or owner = auth.uid() or is_admin());
create policy add on public.projects for insert with check (can_write() and (owner = auth.uid() or is_admin()));
create policy edit on public.projects for update using ((owner = auth.uid() and can_write()) or is_admin()) with check (owner = auth.uid() or is_admin());
create policy del on public.projects for delete using (owner = auth.uid() or is_admin());

create policy own on public.follows for select using (user_id = auth.uid());
create policy add on public.follows for insert with check (user_id = auth.uid() and can_write() and can_see(project_id));
create policy del on public.follows for delete using (user_id = auth.uid());

create policy read on public.updates for select using (can_see(project_id) and (not hidden or author = auth.uid() or is_admin()));
create policy add on public.updates for insert with check (can_write() and author = auth.uid() and is_owner(project_id) and not hidden);
create policy mod on public.updates for update using (is_admin()) with check (is_admin());
create policy del on public.updates for delete using (author = auth.uid() or is_admin());

create policy read on public.comments for select using (can_see(project_id) and (not hidden or author = auth.uid() or is_admin()));
create policy add on public.comments for insert with check (can_write() and author = auth.uid() and can_see(project_id) and not hidden);
create policy mod on public.comments for update using (is_admin()) with check (is_admin());
create policy del on public.comments for delete using (author = auth.uid() or is_admin());

create policy read on public.milestones for select using (can_see(project_id));
create policy add on public.milestones for insert with check (can_write() and is_owner(project_id));
create policy edit on public.milestones for update using (can_write() and is_owner(project_id)) with check (is_owner(project_id));
create policy del on public.milestones for delete using (is_owner(project_id) or is_admin());

create policy read on public.offers for select using (can_see(project_id));
create policy add on public.offers for insert with check (can_write() and user_id = auth.uid() and can_see(project_id));
create policy del on public.offers for delete using (user_id = auth.uid() or is_owner(project_id) or is_admin());

create policy read on public.wall for select using (status = 'approved' or author = auth.uid() or is_admin());
create policy add on public.wall for insert with check (can_write() and (author = auth.uid() or is_admin()));
create policy mod on public.wall for update using (is_admin()) with check (is_admin());
create policy del on public.wall for delete using (author = auth.uid() or is_admin());

create policy own on public.notifications for select using (user_id = auth.uid());
create policy mark on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy add on public.reports for insert with check (can_write() and reporter = auth.uid());
create policy admin_read on public.reports for select using (is_admin());
create policy admin_del on public.reports for delete using (is_admin());

create policy own on public.saves for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy read on public.scores for select using (true);
create policy add on public.scores for insert with check (user_id = auth.uid() and can_write());
create policy edit on public.scores for update using (user_id = auth.uid() and can_write()) with check (user_id = auth.uid());

-- ---------- AFTER you have signed in on the site once, make yourself the admin: ----------
-- insert into public.admins select id from auth.users where email = 'you@example.com';

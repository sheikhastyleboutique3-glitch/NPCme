-- NPCme upgrade 4: upload limit, reserved names, notification badge and first-steps guide.
-- Run once in Supabase > SQL Editor, after upgrade-3.sql. Changes no existing data.
begin;

-- nobody can fill the storage: 40 uploads per member per 24 hours
create function public.uploads_today() returns bigint language sql stable security definer set search_path = public as
$$ select count(*) from storage.objects where bucket_id = 'chat' and split_part(name, '/', 2) = auth.uid()::text and created_at > now() - interval '24 hours' $$;
create policy chat_quota on storage.objects as restrictive for insert to authenticated with check (bucket_id <> 'chat' or public.uploads_today() < 40);

-- members cannot pose as the team
create function public.reserved_handle() returns trigger language plpgsql set search_path = public as $$
begin
  if new.handle is distinct from old.handle and auth.uid() is not null and not is_admin()
     and lower(new.handle) ~ '(admin|moderator|npcme|official|support|staff)' then raise exception 'That name is not allowed'; end if;
  new.created_at := old.created_at;
  return new;
end $$;
create trigger t_reserved before update on public.profiles for each row execute function public.reserved_handle();

-- one small call for the badge in the header and the first-steps list in My Panel
create function public.inbox() returns json language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else json_build_object(
    'chat', (select count(*) from room_members rm join rooms r on r.id = rm.room_id join messages m on m.room_id = rm.room_id and m.id > rm.last_read
             where rm.user_id = auth.uid() and m.author <> auth.uid() and not m.deleted and (r.kind <> 'project' or can_see(r.project_id))
               and not exists (select 1 from blocks b where b.user_id = auth.uid() and b.blocked = m.author)),
    'notes', (select count(*) from notifications where user_id = auth.uid() and not read),
    'steps', json_build_object(
      'name', exists (select 1 from profiles where id = auth.uid() and handle !~ '^npc_[0-9a-f]{12}$'),
      'chat', exists (select 1 from messages where author = auth.uid()),
      'pixel', exists (select 1 from pixel_log where user_id = auth.uid()),
      'story', exists (select 1 from story_lines where author = auth.uid()),
      'challenge', exists (select 1 from entries where author = auth.uid()),
      'project', exists (select 1 from projects where owner = auth.uid()) or exists (select 1 from follows where user_id = auth.uid()))) end $$;
commit;

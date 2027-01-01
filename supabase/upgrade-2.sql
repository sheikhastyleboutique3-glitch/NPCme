-- NPCme upgrade 2: pictures on challenge entries. Run once in Supabase > SQL Editor, after upgrade-1.sql.
begin;
alter table public.entries add column image text check (char_length(image) <= 200000 and image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$');

-- text and picture are saved together, so the moderator always reviews both at once
create function public.enter_with_image(c bigint, b text, d text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform enter_challenge(c, b);
  update entries set image = d where challenge_id = c and author = auth.uid();
end $$;
-- pictures are fetched one at a time; unapproved ones only for their author and the admin
create function public.entry_image(e bigint) returns text language sql stable security definer set search_path = public as $$
  select image from entries where id = e and (status = 'approved' or author = auth.uid() or is_admin()) $$;
create function public.entries_with_image() returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(id), '[]') from entries where image is not null and (status = 'approved' or author = auth.uid() or is_admin()) $$;
commit;

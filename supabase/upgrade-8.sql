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

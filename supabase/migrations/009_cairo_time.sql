-- 009: the app day now follows Cairo time (it starts at 6 am), so Claude's export window does too.
-- Same function as 007_claude_api.sql with the time zone changed from America/Toronto to Africa/Cairo.

create or replace function public.claude_export(p_key text, p_days int default 35) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  uid uuid := public.claude_user(p_key);
  since date;
  quran jsonb := '[]';
begin
  if uid is null then raise exception 'invalid key' using errcode = '28000'; end if;
  since := (now() at time zone 'Africa/Cairo')::date - greatest(p_days, 1);
  if to_regclass('public.quran_events') is not null then
    execute 'select coalesce(jsonb_agg(q order by q.at), ''[]''::jsonb) from public.quran_events q where q.user_id = $1'
      into quran using uid;
  end if;
  return jsonb_build_object(
    'since', since,
    'app_state', (select to_jsonb(a) from public.app_state a where a.user_id = uid),
    'targets', (select coalesce(jsonb_agg(t order by t.exercise_key), '[]') from public.exercise_targets t where t.user_id = uid),
    'workouts', (select coalesce(jsonb_agg(w order by w.started_at), '[]') from public.workouts w where w.user_id = uid and w.local_date >= since),
    'sets', (select coalesce(jsonb_agg(s order by w.started_at, s.position), '[]')
             from public.workout_sets s join public.workouts w on w.id = s.workout_id
             where s.user_id = uid and w.local_date >= since),
    'logs', (select coalesce(jsonb_agg(l order by l.logged_at), '[]') from public.logs l
             where l.user_id = uid and l.type <> 'photo' and l.local_date >= since),
    'focus', (select coalesce(jsonb_agg(f order by f.started_at), '[]') from public.focus_blocks f where f.user_id = uid and f.local_date >= since),
    'quran', quran,
    'reviews', (select coalesce(jsonb_agg(r order by r.week_start), '[]') from public.weekly_reviews r where r.user_id = uid)
  );
end $$;

revoke all on function public.claude_export(text, int) from public;
grant execute on function public.claude_export(text, int) to anon, authenticated;

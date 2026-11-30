-- Admin schedule: see each Hall's day with how many Seats are booked, and edit or delete a Showtime, but only one
-- that has no Confirmed Bookings (so no Customer is ever surprised).

/*
  Errors (SQLSTATE, read by the website):
    BK001 not an Admin          BK002 start in the past       BK003 overlaps another Showtime in the Hall
    BK005 unknown Hall          BK030 no such Showtime        BK031 the Showtime has Confirmed Bookings
*/

-- One Bangkok day of Showtimes across all Halls, with the number of Seats in Confirmed Bookings.
create function public.admin_schedule(p_from timestamptz, p_to timestamptz)
returns table (
  showtime_id integer, hall_id smallint, hall_name text, starts_at timestamptz, ends_at timestamptz,
  movie_id integer, title text, poster_path text, booked_seats integer, confirmed_bookings integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only Admins can see the schedule.' using errcode = 'BK001';
  end if;

  return query
  select st.id, h.id, h.name, st.starts_at, st.ends_at, m.id, m.title, m.poster_path,
         (select count(*) from public.booking_seats bs where bs.showtime_id = st.id and bs.active)::integer,
         (select count(*) from public.bookings b where b.showtime_id = st.id and b.status = 'confirmed')::integer
  from public.showtimes st
  join public.halls h on h.id = st.hall_id
  join public.movies m on m.id = st.movie_id
  where st.starts_at >= p_from and st.starts_at < p_to
  order by h.id, st.starts_at;
end;
$$;

-- Move a Showtime to another Hall or time. Its end is recomputed from the Movie's runtime plus cleaning.
create function public.update_showtime(p_showtime_id integer, p_hall_id smallint, p_starts_at timestamptz)
returns public.showtimes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_show     public.showtimes;
  v_runtime  integer;
  v_ends_at  timestamptz;
  v_conflict record;
begin
  if not public.is_admin() then
    raise exception 'Only Admins can change Showtimes.' using errcode = 'BK001';
  end if;

  select * into v_show from public.showtimes where id = p_showtime_id for update;
  if not found then
    raise exception 'No such Showtime.' using errcode = 'BK030';
  end if;

  if exists (select 1 from public.bookings where showtime_id = p_showtime_id and status = 'confirmed') then
    raise exception 'This Showtime has Confirmed Bookings.' using errcode = 'BK031';
  end if;

  if not exists (select 1 from public.halls where id = p_hall_id) then
    raise exception 'There is no Hall %.', p_hall_id using errcode = 'BK005';
  end if;

  if p_starts_at <= now() then
    raise exception 'A Showtime must start in the future.' using errcode = 'BK002';
  end if;

  select runtime into v_runtime from public.movies where id = v_show.movie_id;
  v_ends_at := p_starts_at + make_interval(mins => v_runtime) + public.cleaning_buffer();

  select s.starts_at, s.ends_at, m.title into v_conflict
  from public.showtimes s join public.movies m on m.id = s.movie_id
  where s.hall_id = p_hall_id and s.id <> p_showtime_id
    and tstzrange(s.starts_at, s.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  order by s.starts_at
  limit 1;
  if found then
    raise exception 'Overlaps another Showtime in this Hall.'
      using errcode = 'BK003',
            detail = json_build_object('title', v_conflict.title, 'starts_at', v_conflict.starts_at, 'ends_at', v_conflict.ends_at)::text;
  end if;

  begin
    update public.showtimes set hall_id = p_hall_id, starts_at = p_starts_at, ends_at = v_ends_at
    where id = p_showtime_id
    returning * into v_show;
  exception when exclusion_violation then
    raise exception 'Overlaps another Showtime in this Hall.' using errcode = 'BK003';
  end;

  return v_show;
end;
$$;

-- Delete a Showtime with no Confirmed Bookings. Cancelled Bookings on it go with it.
create function public.delete_showtime(p_showtime_id integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only Admins can delete Showtimes.' using errcode = 'BK001';
  end if;

  perform 1 from public.showtimes where id = p_showtime_id for update;
  if not found then
    raise exception 'No such Showtime.' using errcode = 'BK030';
  end if;

  if exists (select 1 from public.bookings where showtime_id = p_showtime_id and status = 'confirmed') then
    raise exception 'This Showtime has Confirmed Bookings.' using errcode = 'BK031';
  end if;

  delete from public.bookings where showtime_id = p_showtime_id;  -- only Cancelled ones remain; their seats cascade
  delete from public.showtimes where id = p_showtime_id;
end;
$$;

revoke execute on function public.admin_schedule, public.update_showtime, public.delete_showtime from public, anon;
grant execute on function public.admin_schedule, public.update_showtime, public.delete_showtime to authenticated;

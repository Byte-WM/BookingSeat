-- ============================================================================================================
-- Demo data for every table: paste the whole file into Supabase SQL Editor (cloud project) and click Run.
-- Safe to run again: each part skips what is already there.
--
--   auth.users / profiles  not created here: sign up on the site (an account per person); every sign-up gets a
--                          profiles row as a Customer. To make yourself Admin, see the last line of this file.
--   halls, seats           part 1: 3 Halls, 296 Seats (aisles, Premium back rows)
--   movies, showtimes      part 2: 8 films now playing in Thailand, 4 showtimes a day per Hall for 7 days
--   bookings, booking_seats part 3: demo Bookings for up to 3 Customers who have signed up (one Cancelled)
--
-- Order matters: sign up 1 to 3 Customer accounts on the site first if you want part 3 to make Bookings.
-- ============================================================================================================

-- 1. Halls and Seats --------------------------------------------------------------------------------------------

-- ---------------------------------------------------------------- Halls and their Seats
-- Three Halls of different sizes. Aisles are gaps in grid_col; the back rows are Premium.
insert into public.halls (name, normal_price, premium_price)
overriding system value
values ('Hall 1', 220, 320), ('Hall 2', 200, 300), ('Hall 3', 240, 350)
on conflict (name) do nothing;

-- seats(hall, rows, seats per row, aisle positions (an aisle comes after these seat numbers), premium rows)
with layout(hall_name, row_count, per_row, aisles_after, premium_rows) as (
  values
    ('Hall 1', 10, 14, array[4, 10], array['I', 'J']),
    ('Hall 2',  8, 12, array[6],     array['G', 'H']),
    ('Hall 3',  6, 10, array[5],     array['F'])
),
grid as (
  select h.id as hall_id,
         chr(64 + r) as row_label,
         n as number,
         r as grid_row,
         n + (select count(*) from unnest(l.aisles_after) a where a < n) as grid_col,
         case when chr(64 + r) = any (l.premium_rows) then 'premium' else 'normal' end::public.seat_type as seat_type
  from layout l
  join public.halls h on h.name = l.hall_name
  cross join generate_series(1, l.row_count) r
  cross join generate_series(1, l.per_row) n
)
insert into public.seats (hall_id, row_label, number, seat_type, grid_row, grid_col)
select hall_id, row_label, number, seat_type, grid_row, grid_col from grid
on conflict (hall_id, row_label, number) do nothing;


-- 2. Movies and Showtimes -------------------------------------------------------------------------------------
with films (ord, id, title, poster_path, runtime, release_date) as (
  values
    (0, 1300968, 'The Hunger Games: Sunrise on the Reaping', '/5ffVOGY3x3Sn3jovzvycJeizpks.jpg', 159, date '2026-11-18'),
    (1, 1538497, 'Hexed',                                     '/yykeYKbDBM9eUMJUucaaDo2mi1p.jpg', 103, date '2026-11-25'),
    (2, 1400940, 'Clayface',                                  '/9l1NuFjel2j89hiuiJbsxfblqjy.jpg', 109, date '2026-10-19'),
    (3,  656908, 'Ramayana: Rise of a Legend',                '/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg', 193, date '2026-11-05'),
    (4, 1281331, 'The Social Reckoning',                      '/vWbEuI3LuFOGYZIxESLAmwFwtvr.jpg', 113, date '2026-10-07'),
    (5, 1400336, 'Focker In-Law',                             '/iHJhSfqFpDMOyeMc6h6BOeHxse2.jpg', 105, date '2026-11-21'),
    (6, 1381071, 'Godzilla Minus Zero',                       '/hSmIJluOJmTWvJs4d7kHRxjc8s8.jpg', 135, date '2026-11-03'),
    (7, 1185344, 'The Beast',                                 '/ocg5JfJP19fodcv5uQUApkmZMdI.jpg',  99, date '2026-10-08')
),
new_movies as (
  insert into public.movies (id, title, poster_path, runtime, release_date)
  select id, title, poster_path, runtime, release_date from films
  on conflict (id) do nothing
  returning id
),
slots (s, t) as (values (0, time '11:00'), (1, time '14:45'), (2, time '18:30'), (3, time '22:15')),
halls_in_order as (select id, (row_number() over (order by id) - 1)::int as h from public.halls),
plan as (
  select h.id as hall_id, f.id as movie_id, starts_at,
         starts_at + make_interval(mins => f.runtime) + interval '15 minutes' as ends_at
  from generate_series(0, 6) as d
  cross join halls_in_order h
  cross join slots sl
  join films f on f.ord = (d + h.h * 2 + sl.s) % 8
  cross join lateral (
    select (((now() at time zone 'Asia/Bangkok')::date + d) + sl.t) at time zone 'Asia/Bangkok' as starts_at
  ) t
)
insert into public.showtimes (movie_id, hall_id, starts_at, ends_at)
select p.movie_id, p.hall_id, p.starts_at, p.ends_at
from plan p
where p.starts_at > now()
  and not exists (
    select 1 from public.showtimes s
    where s.hall_id = p.hall_id
      and tstzrange(s.starts_at, s.ends_at, '[)') && tstzrange(p.starts_at, p.ends_at, '[)')
  );

-- 3. Bookings and booking_seats: demo Bookings for the Customers who have signed up (up to 3 of them).
--    Each gets 3 upcoming Bookings of 2 to 4 Seats; the last Booking of the first Customer is then Cancelled,
--    so its Seats are free again. Skips anything already booked, so it is safe to run again.
do $$
declare
  c        record;
  st       record;
  v_id     integer;
  v_n      integer := 0;
  v_first  uuid;
  v_made   integer := 0;
begin
  for c in select id from public.profiles where role = 'customer' order by created_at limit 3 loop
    v_first := coalesce(v_first, c.id);
    for st in
      select s.id, s.hall_id from public.showtimes s
      where s.starts_at > now() + interval '2 hours'
      order by s.starts_at
      offset v_n * 7 limit 3
    loop
      continue when exists (select 1 from public.bookings where customer_id = c.id and showtime_id = st.id);

      insert into public.bookings (code, customer_id, showtime_id, total_price)
      values (public.new_booking_code(), c.id, st.id, 0)
      returning id into v_id;

      insert into public.booking_seats (booking_id, showtime_id, seat_id, seat_type, price)
      select v_id, st.id, se.id, se.seat_type,
             case se.seat_type when 'premium' then h.premium_price else h.normal_price end
      from public.seats se
      join public.halls h on h.id = se.hall_id
      where se.hall_id = st.hall_id
        and not exists (select 1 from public.booking_seats bs where bs.showtime_id = st.id and bs.seat_id = se.id and bs.active)
      order by se.grid_row desc, abs(se.grid_col - 8), se.grid_col
      limit 2 + (v_n + v_made) % 3;

      update public.bookings
      set total_price = (select coalesce(sum(price), 0) from public.booking_seats where booking_id = v_id)
      where id = v_id;
      v_made := v_made + 1;
    end loop;
    v_n := v_n + 1;
  end loop;

  if v_first is null then
    raise notice 'No Customers yet: sign up on the site first, then run this part again.';
    return;
  end if;

  -- One Cancelled Booking, so "Your bookings" shows that state too.
  select max(id) into v_id from public.bookings where customer_id = v_first and status = 'confirmed';
  if v_id is not null and not exists (select 1 from public.bookings where customer_id = v_first and status = 'cancelled') then
    update public.bookings set status = 'cancelled', cancelled_at = now() where id = v_id;
    update public.booking_seats set active = false where booking_id = v_id;
  end if;

  raise notice 'Made % Bookings.', v_made;
end $$;

-- Make yourself Admin (after signing up on the site): remove the two dashes and put your email in.
-- update public.profiles set role = 'admin' where email = 'you@your-email';

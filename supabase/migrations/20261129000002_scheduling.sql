-- Scheduling: Halls with their Seats, a local snapshot of TMDB Movies, and Showtimes that never overlap in a Hall.

create extension if not exists btree_gist with schema extensions;

create type public.seat_type as enum ('normal', 'premium');

-- A screening room with a fixed Seat layout and one price per Seat Type (whole baht).
create table public.halls (
  id            smallint primary key generated always as identity,
  name          text not null unique,
  normal_price  integer not null check (normal_price > 0),
  premium_price integer not null check (premium_price > 0)
);

-- A fixed physical Seat. grid_row / grid_col place it on the seat map, leaving gaps for aisles.
create table public.seats (
  id        integer primary key generated always as identity,
  hall_id   smallint not null references public.halls (id) on delete cascade,
  row_label text not null check (row_label ~ '^[A-Z]$'),
  number    smallint not null check (number > 0),
  seat_type public.seat_type not null default 'normal',
  grid_row  smallint not null,
  grid_col  smallint not null,
  unique (hall_id, row_label, number),
  unique (hall_id, grid_row, grid_col)
);

-- The Movie details we keep from TMDB, taken when a Movie is first scheduled. Never edited here.
create table public.movies (
  id           integer primary key,          -- the TMDB movie id
  title        text not null,
  poster_path  text,
  runtime      smallint not null check (runtime > 0),
  release_date date,
  created_at   timestamptz not null default now()
);

-- One screening of a Movie in a Hall. ends_at = starts_at + runtime + 15 minutes' cleaning, set on write.
create table public.showtimes (
  id         integer primary key generated always as identity,
  movie_id   integer not null references public.movies (id),
  hall_id    smallint not null references public.halls (id),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Half-open ranges: a Showtime may start exactly when the previous one (with its cleaning) ends.
  constraint showtimes_no_overlap exclude using gist (
    hall_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
);

create index showtimes_starts_at_idx on public.showtimes (starts_at);

-- Everyone may read the schedule; nobody writes it directly. Admins write through the functions below.
alter table public.halls enable row level security;
alter table public.seats enable row level security;
alter table public.movies enable row level security;
alter table public.showtimes enable row level security;

create policy "halls: read" on public.halls for select to anon, authenticated using (true);
create policy "seats: read" on public.seats for select to anon, authenticated using (true);
create policy "movies: read" on public.movies for select to anon, authenticated using (true);
create policy "showtimes: read" on public.showtimes for select to anon, authenticated using (true);

-- The cleaning time added after every Showtime.
create function public.cleaning_buffer()
returns interval language sql immutable as $$ select interval '15 minutes' $$;

/*
  create_showtime: an Admin schedules a Movie in a Hall.
  The Movie's details come from TMDB via the website (the database cannot call TMDB); they are stored the first
  time the Movie is scheduled and reused after that. p_runtime is required only for a Movie not yet stored.

  Errors (SQLSTATE, read by the website):
    BK001 not an Admin        BK002 start in the past     BK003 overlaps another Showtime in the Hall
    BK004 runtime missing     BK005 unknown Hall
*/
create function public.create_showtime(
  p_movie_id     integer,
  p_hall_id      smallint,
  p_starts_at    timestamptz,
  p_title        text default null,
  p_poster_path  text default null,
  p_runtime      integer default null,
  p_release_date date default null
)
returns public.showtimes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_runtime  integer;
  v_ends_at  timestamptz;
  v_conflict record;
  v_result   public.showtimes;
begin
  if not public.is_admin() then
    raise exception 'Only Admins can schedule Showtimes.' using errcode = 'BK001';
  end if;

  if not exists (select 1 from public.halls where id = p_hall_id) then
    raise exception 'There is no Hall %.', p_hall_id using errcode = 'BK005';
  end if;

  if p_starts_at <= now() then
    raise exception 'A Showtime must start in the future.' using errcode = 'BK002';
  end if;

  select runtime into v_runtime from public.movies where id = p_movie_id;
  if v_runtime is null then
    if p_runtime is null or p_runtime <= 0 or p_title is null then
      raise exception 'This Movie needs a runtime in minutes.' using errcode = 'BK004';
    end if;
    insert into public.movies (id, title, poster_path, runtime, release_date)
    values (p_movie_id, p_title, p_poster_path, p_runtime, p_release_date);
    v_runtime := p_runtime;
  end if;

  v_ends_at := p_starts_at + make_interval(mins => v_runtime) + public.cleaning_buffer();

  -- Name the clashing Showtime for the Admin; the exclusion constraint stays the final guard.
  select s.starts_at, s.ends_at, m.title into v_conflict
  from public.showtimes s join public.movies m on m.id = s.movie_id
  where s.hall_id = p_hall_id
    and tstzrange(s.starts_at, s.ends_at, '[)') && tstzrange(p_starts_at, v_ends_at, '[)')
  order by s.starts_at
  limit 1;

  if found then
    raise exception 'Overlaps another Showtime in this Hall.'
      using errcode = 'BK003',
            detail = json_build_object('title', v_conflict.title, 'starts_at', v_conflict.starts_at, 'ends_at', v_conflict.ends_at)::text;
  end if;

  begin
    insert into public.showtimes (movie_id, hall_id, starts_at, ends_at)
    values (p_movie_id, p_hall_id, p_starts_at, v_ends_at)
    returning * into v_result;
  exception when exclusion_violation then
    raise exception 'Overlaps another Showtime in this Hall.' using errcode = 'BK003';
  end;

  return v_result;
end;
$$;

revoke execute on function public.create_showtime from public, anon;
grant execute on function public.create_showtime to authenticated;

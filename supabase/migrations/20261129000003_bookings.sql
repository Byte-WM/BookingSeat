-- Bookings: a Customer's claim on 1 to 8 Seats for one Showtime. The first Customer to Confirm a Seat gets it;
-- the partial unique index on booking_seats is what makes that true, whatever the website does.

create type public.booking_status as enum ('confirmed', 'cancelled');

create table public.bookings (
  id           integer primary key generated always as identity,
  code         text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  customer_id  uuid not null references auth.users (id) on delete cascade,
  showtime_id  integer not null references public.showtimes (id),
  status       public.booking_status not null default 'confirmed',
  total_price  integer not null check (total_price >= 0),
  created_at   timestamptz not null default now(),
  cancelled_at timestamptz
);

create index bookings_customer_idx on public.bookings (customer_id, created_at desc);
create index bookings_showtime_idx on public.bookings (showtime_id);

-- One row per Seat in a Booking, with the price paid. active goes false when the Booking is Cancelled, so the
-- Seat is Available again while the Booking keeps its history.
create table public.booking_seats (
  booking_id  integer not null references public.bookings (id) on delete cascade,
  showtime_id integer not null references public.showtimes (id),
  seat_id     integer not null references public.seats (id),
  seat_type   public.seat_type not null,
  price       integer not null check (price >= 0),
  active      boolean not null default true,
  primary key (booking_id, seat_id)
);

-- The guard: at most one active claim on a Seat per Showtime.
create unique index booking_seats_one_active_claim on public.booking_seats (showtime_id, seat_id) where active;

alter table public.bookings enable row level security;
alter table public.booking_seats enable row level security;

-- A Customer reads only their own Bookings. Nobody writes them directly: only through the functions below.
create policy "bookings: read own" on public.bookings for select to authenticated
  using (customer_id = (select auth.uid()));
create policy "booking_seats: read own" on public.booking_seats for select to authenticated
  using (exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = (select auth.uid())));

-- Admins see how many Seats each Showtime has sold (ticket 07); Customers learn availability from seat_map only.

/* ------------------------------------------------------------------ availability */

-- The seat map of one Showtime: every Seat of its Hall, its price, and whether it is taken. Never says by whom.
create function public.seat_map(p_showtime_id integer)
returns table (
  seat_id integer, row_label text, number smallint, seat_type public.seat_type,
  grid_row smallint, grid_col smallint, price integer, taken boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.row_label, s.number, s.seat_type, s.grid_row, s.grid_col,
         case s.seat_type when 'premium' then h.premium_price else h.normal_price end,
         exists (select 1 from public.booking_seats bs where bs.showtime_id = st.id and bs.seat_id = s.id and bs.active)
  from public.showtimes st
  join public.halls h on h.id = st.hall_id
  join public.seats s on s.hall_id = h.id
  where st.id = p_showtime_id
  order by s.grid_row, s.grid_col;
$$;

-- How full each of the given Showtimes is, for "Sold out" on the Movie page.
create function public.showtime_availability(p_showtime_ids integer[])
returns table (showtime_id integer, capacity integer, taken integer)
language sql
stable
security definer
set search_path = ''
as $$
  select st.id,
         (select count(*) from public.seats s where s.hall_id = st.hall_id)::integer,
         (select count(*) from public.booking_seats bs where bs.showtime_id = st.id and bs.active)::integer
  from public.showtimes st
  where st.id = any (p_showtime_ids);
$$;

grant execute on function public.seat_map(integer) to anon, authenticated;
grant execute on function public.showtime_availability(integer[]) to anon, authenticated;

/* ------------------------------------------------------------------ confirm */

-- A short Booking Code from letters and digits that can't be mistaken for each other (no 0/O, 1/I/L, 2/Z, 5/S, 8/B).
create function public.new_booking_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ACDEFGHJKMNPQRTUVWXY34679';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.bookings where code = v_code);
  end loop;
  return v_code;
end;
$$;

/*
  confirm_booking: the signed-in Customer claims Seats for a Showtime, all or nothing.

  Errors (SQLSTATE, read by the website):
    BK010 not signed in              BK011 not 1 to 8 Seats
    BK012 a Seat is not in this Showtime's Hall, or listed twice
    BK013 the Showtime doesn't exist or has started
    BK014 Seats already taken; detail is a JSON list of their labels, e.g. ["F7","F8"]

  Pressing Confirm twice: a repeat of the caller's own Booking (same Showtime, same Seats, within two minutes)
  returns that Booking instead of failing.
*/
create function public.confirm_booking(p_showtime_id integer, p_seat_ids integer[])
returns table (booking_id integer, code text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_user     uuid := auth.uid();
  v_hall     smallint;
  v_starts   timestamptz;
  v_count    integer := coalesce(array_length(p_seat_ids, 1), 0);
  v_distinct integer;
  v_valid    integer;
  v_booking  public.bookings;
  v_taken    jsonb;
begin
  if v_user is null then
    raise exception 'Sign in to book seats.' using errcode = 'BK010';
  end if;

  if v_count < 1 or v_count > 8 then
    raise exception 'A Booking holds 1 to 8 Seats.' using errcode = 'BK011';
  end if;

  select hall_id, starts_at into v_hall, v_starts from public.showtimes where id = p_showtime_id;
  if v_hall is null or v_starts <= now() then
    raise exception 'This Showtime has started or does not exist.' using errcode = 'BK013';
  end if;

  select count(distinct x) into v_distinct from unnest(p_seat_ids) x;
  select count(*) into v_valid from public.seats where id = any (p_seat_ids) and hall_id = v_hall;
  if v_distinct <> v_count or v_valid <> v_count then
    raise exception 'Every Seat must be in this Showtime''s Hall, once.' using errcode = 'BK012';
  end if;

  -- A double press: the same Customer, Showtime and Seats a moment ago.
  select b.* into v_booking
  from public.bookings b
  where b.customer_id = v_user and b.showtime_id = p_showtime_id and b.status = 'confirmed'
    and b.created_at > now() - interval '2 minutes'
    and (select array_agg(bs.seat_id order by bs.seat_id) from public.booking_seats bs where bs.booking_id = b.id)
        = (select array_agg(x order by x) from unnest(p_seat_ids) x)
  limit 1;
  if found then
    return query select v_booking.id, v_booking.code;
    return;
  end if;

  begin
    insert into public.bookings (code, customer_id, showtime_id, total_price)
    values (public.new_booking_code(), v_user, p_showtime_id, 0)
    returning * into v_booking;

    insert into public.booking_seats (booking_id, showtime_id, seat_id, seat_type, price)
    select v_booking.id, p_showtime_id, s.id, s.seat_type,
           case s.seat_type when 'premium' then h.premium_price else h.normal_price end
    from public.seats s join public.halls h on h.id = s.hall_id
    where s.id = any (p_seat_ids);

    update public.bookings
    set total_price = (select sum(price) from public.booking_seats where booking_id = v_booking.id)
    where id = v_booking.id;
  exception when unique_violation then
    -- Someone else confirmed first. Name the Seats that are gone; nothing of this Booking is kept.
    select jsonb_agg(s.row_label || s.number order by s.grid_row, s.grid_col) into v_taken
    from public.seats s
    where s.id = any (p_seat_ids)
      and exists (select 1 from public.booking_seats bs where bs.showtime_id = p_showtime_id and bs.seat_id = s.id and bs.active);
    raise exception 'Some of these Seats were just taken.' using errcode = 'BK014', detail = coalesce(v_taken, '[]'::jsonb)::text;
  end;

  return query select v_booking.id, v_booking.code;
end;
$$;

revoke execute on function public.confirm_booking from public, anon;
grant execute on function public.confirm_booking to authenticated;
revoke execute on function public.new_booking_code from public, anon, authenticated;

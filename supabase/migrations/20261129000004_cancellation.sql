-- Cancellation: a Customer withdraws their own Confirmed Booking, up to one hour before the Showtime starts.
-- Its Seats become Available again at once; the Booking keeps its history as Cancelled.

/*
  Errors (SQLSTATE, read by the website):
    BK020 no such Booking for this Customer (another Customer's Booking reads the same: nothing is revealed)
    BK021 already Cancelled
    BK022 within one hour of the Showtime (or after it started): Cancellation has closed
*/
create function public.cancel_booking(p_code text)
returns table (booking_id integer, code text, status public.booking_status)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_booking public.bookings;
  v_starts  timestamptz;
begin
  select b.* into v_booking
  from public.bookings b
  where b.code = upper(p_code) and b.customer_id = auth.uid()
  for update;

  if not found then
    raise exception 'No such Booking.' using errcode = 'BK020';
  end if;

  if v_booking.status = 'cancelled' then
    raise exception 'This Booking is already Cancelled.' using errcode = 'BK021';
  end if;

  select starts_at into v_starts from public.showtimes where id = v_booking.showtime_id;
  if now() >= v_starts - interval '1 hour' then
    raise exception 'Cancellation closes one hour before the Showtime.' using errcode = 'BK022';
  end if;

  update public.bookings set status = 'cancelled', cancelled_at = now() where id = v_booking.id;
  update public.booking_seats set active = false where booking_id = v_booking.id;

  return query select v_booking.id, v_booking.code, 'cancelled'::public.booking_status;
end;
$$;

revoke execute on function public.cancel_booking from public, anon;
grant execute on function public.cancel_booking to authenticated;

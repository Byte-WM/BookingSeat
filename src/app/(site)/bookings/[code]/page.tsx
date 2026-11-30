import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { bookingByCode, qrSvg } from "@/lib/bookings";
import { SITE } from "@/lib/site";
import { formatDay, formatTime, hasPassed, todayInBangkok } from "@/lib/time";
import { CANCEL_CLOSES_MINUTES_BEFORE } from "@/lib/booking-rules";
import { CancelBooking } from "./cancel-booking";

export const metadata: Metadata = { title: "Your booking", description: "Your Booking Code and seats." };

const baht = (n: number) => `฿${n.toLocaleString("en-US")}`;

// One Booking: the confirmation right after Confirm (?new=1), and the page to show at the door (ticket 05 adds the
// list and Cancel). The QR code comes first, so on a phone it fills the first screen.
export default function BookingPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string; cancelled?: string }> }) {
  return (
    <section className="section--auto" aria-labelledby="booking-h">
      <div className="wrap">
        <Suspense fallback={<p className="muted">Loading your booking</p>}>
          <Body params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function Body({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string; cancelled?: string }> }) {
  const code = (await params).code.toUpperCase();
  const isNew = (await searchParams).new === "1";
  if (!(await getViewer())) redirect(`/sign-in?next=${encodeURIComponent(`/bookings/${code}`)}`);
  if (!/^[A-Z0-9]{6}$/.test(code)) notFound();

  const booking = await bookingByCode(code);
  if (!booking) notFound();
  const svg = await qrSvg(booking.code);
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: SITE.timeZone, weekday: "long", day: "numeric", month: "long" }).format(new Date(booking.showtime.startsAt));
  const cancelled = booking.status === "cancelled";
  const justCancelled = (await searchParams).cancelled === "1" && cancelled;

  // Cancellation closes one hour before the Showtime (the database checks this again).
  const closes = new Date(new Date(booking.showtime.startsAt).getTime() - CANCEL_CLOSES_MINUTES_BEFORE * 60_000).toISOString();
  const started = hasPassed(booking.showtime.startsAt);
  const canCancel = !cancelled && !hasPassed(closes);
  const closesAt = todayInBangkok(new Date(closes)) === todayInBangkok() ? `${formatTime(closes)} today` : `${formatTime(closes)} on ${formatDay(closes)}`;
  const seatList = booking.seats.map((s) => s.label).join(", ");

  return (
    <>
      {justCancelled && <p className="toast is-shown" role="status">Booking cancelled. Your seats are free again.</p>}
      <div className="head-row">
        <h1 id="booking-h" className="t-h2">{isNew && !cancelled ? "Your seats are booked" : booking.movie.title}</h1>
        <p>{cancelled ? <span className="text-error">Cancelled</span> : started ? "Confirmed. This showtime has started." : "Confirmed. Show the code at the door."}</p>
      </div>
      <div className="ticket">
        <div className="ticket__stub">
          <div className={`qr${cancelled ? " qr--void" : ""}`} role="img" aria-label={`QR code for Booking Code ${booking.code}${cancelled ? ", cancelled" : ""}`} dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="ticket__code" aria-label={`Booking Code ${booking.code.split("").join(" ")}`}>{booking.code}</p>
        </div>
        <div className="ticket__details stack-5">
          <ul className="rows rows--total">
            <li><span className="rows__name">Film</span><span className="rows__value">{booking.movie.title}</span></li>
            <li><span className="rows__name">Hall</span><span className="rows__value">{booking.showtime.hall}</span></li>
            <li><span className="rows__name">Date and time</span><span className="rows__value">{when}, {formatTime(booking.showtime.startsAt)}</span></li>
            <li><span className="rows__name">Seats</span><span className="rows__value">{seatList}</span></li>
            <li><span className="rows__name">Total</span><span className="rows__value">{baht(booking.totalPrice)}</span></li>
          </ul>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/bookings">See my bookings</Link>
            <Link className="btn btn--secondary" href="/">Back to films</Link>
          </div>
          {canCancel ? (
            <CancelBooking code={booking.code} summary={`${booking.movie.title}, ${booking.showtime.hall}, ${when} at ${formatTime(booking.showtime.startsAt)}. Seats ${seatList}.`} closesAt={closesAt} />
          ) : !cancelled && !started ? (
            <p className="muted">Cancelling closed one hour before the showtime.</p>
          ) : null}
        </div>
      </div>
    </>
  );
}

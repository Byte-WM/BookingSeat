import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { myBookings, type BookingDetail } from "@/lib/bookings";
import { imageUrl } from "@/lib/tmdb";
import { formatDay, formatTime, hasPassed } from "@/lib/time";

export const metadata: Metadata = { title: "Your bookings", description: "Your upcoming and past bookings." };

const baht = (n: number) => `฿${n.toLocaleString("en-US")}`;

// My Bookings (ticket 05): upcoming first, soonest at the top, then past ones, newest first. No tabs: two sections.
export default function BookingsPage() {
  return (
    <section className="section--auto" aria-labelledby="bookings-h">
      <div className="wrap">
        <h1 id="bookings-h" className="t-h1 bookings-title">Your bookings</h1>
        <Suspense fallback={<p className="muted">Loading your bookings</p>}>
          <Lists />
        </Suspense>
      </div>
    </section>
  );
}

async function Lists() {
  if (!(await getViewer())) redirect("/sign-in?next=%2Fbookings");
  const all = await myBookings();

  const upcoming = all
    .filter((b) => !hasPassed(b.showtime.startsAt))
    .sort((a, b) => a.showtime.startsAt.localeCompare(b.showtime.startsAt));
  const past = all
    .filter((b) => hasPassed(b.showtime.startsAt))
    .sort((a, b) => b.showtime.startsAt.localeCompare(a.showtime.startsAt));

  return (
    <div className="stack-7">
      <div className="stack-5">
        <h2 id="upcoming-h">Upcoming</h2>
        {upcoming.length ? (
          <BookingRows bookings={upcoming} labelledBy="upcoming-h" />
        ) : (
          <div className="stack-4">
            <p>No upcoming bookings.</p>
            <div className="btn-row"><Link className="btn btn--primary" href="/#now-showing">Book tickets</Link></div>
          </div>
        )}
      </div>
      <div className="stack-5">
        <h2 id="past-h">Past</h2>
        {past.length ? <BookingRows bookings={past} labelledBy="past-h" /> : <p className="muted">No past bookings.</p>}
      </div>
    </div>
  );
}

function BookingRows({ bookings, labelledBy }: { bookings: BookingDetail[]; labelledBy: string }) {
  return (
    <ul className="booking-rows" aria-labelledby={labelledBy}>
      {bookings.map((b) => {
        const poster = imageUrl(b.movie.posterPath, "w185");
        const cancelled = b.status === "cancelled";
        return (
          <li key={b.id}>
            <Link className={`booking-row${cancelled ? " is-cancelled" : ""}`} href={`/bookings/${b.code}`}>
              <span className="m-zoom booking-row__poster">
                {poster ? <Image suppressHydrationWarning src={poster} alt="" width={64} height={96} sizes="64px" /> : <span className="poster-fallback poster-fallback--sm" aria-hidden="true" />}
              </span>
              <span className="booking-row__main">
                <span className="booking-row__title">{b.movie.title}</span>
                <span className="muted">
                  {b.showtime.hall} · {formatDay(b.showtime.startsAt)}, {formatTime(b.showtime.startsAt)} · {b.seats.map((s) => s.label).join(", ")}
                </span>
              </span>
              <span className="booking-row__side">
                <span className="booking-row__code">{b.code}</span>
                <span className={cancelled ? "text-error" : undefined}>{cancelled ? "Cancelled" : "Confirmed"} · {baht(b.totalPrice)}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

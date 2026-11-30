import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { hallSummaries } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/tmdb";
import { bangkokToIso, formatTime, todayInBangkok } from "@/lib/time";
import { DeleteShowtime } from "./delete-showtime";

export const metadata: Metadata = { title: "Schedule", description: "Each Hall's showtimes for a day, with how many seats are booked." };

type Row = {
  showtime_id: number; hall_id: number; hall_name: string; starts_at: string; ends_at: string;
  movie_id: number; title: string; poster_path: string | null; booked_seats: number; confirmed_bookings: number;
};

// The Admin schedule (ticket 07): one column per Hall for the chosen day.
export default function AdminPage({ searchParams }: { searchParams: Promise<{ date?: string; deleted?: string }> }) {
  return (
    <section className="section--auto" aria-labelledby="schedule-h">
      <div className="wrap">
        <div className="section-head--split schedule-head">
          <h1 id="schedule-h" className="t-h1">Schedule</h1>
          <Link className="btn btn--primary" href="/admin/showtimes/new">Create showtime</Link>
        </div>
        <Suspense fallback={<p className="muted">Loading the schedule</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

function nextDays() {
  const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "Asia/Bangkok" });
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() + i * 86_400_000);
    return { date: todayInBangkok(d), label: i === 0 ? "Today" : fmt.format(d) };
  });
}

async function Body({ searchParams }: { searchParams: Promise<{ date?: string; deleted?: string }> }) {
  await requireAdmin("/admin");
  const search = await searchParams;
  const days = nextDays();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(search.date ?? "") ? search.date! : days[0].date;
  const dayLabel = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

  const from = bangkokToIso(date, "00:00");
  const to = new Date(new Date(from).getTime() + 86_400_000).toISOString();
  const supabase = await createClient();
  const [{ data, error }, halls] = await Promise.all([supabase.rpc("admin_schedule", { p_from: from, p_to: to }), hallSummaries()]);
  if (error) throw new Error(`Could not read the schedule: ${error.message}`);
  const rows = (data ?? []) as Row[];

  return (
    <div className="stack-6">
      {search.deleted === "1" && <p className="toast is-shown" role="status">Showtime deleted.</p>}
      <div className="schedule-days">
        <nav aria-label="Days" className="date-row">
          {days.map((d) => (
            <Link key={d.date} href={`/admin?date=${d.date}`} className={`btn ${d.date === date ? "btn--primary" : "btn--secondary"}`} aria-current={d.date === date ? "date" : undefined}>
              {d.label}
            </Link>
          ))}
        </nav>
        <form method="get" className="schedule-pick">
          <label htmlFor="pick-date">Another date</label>
          <input id="pick-date" name="date" type="date" defaultValue={date} />
          <button className="btn btn--secondary" type="submit">Show day</button>
        </form>
      </div>

      <h2 className="t-h3">{dayLabel}</h2>
      {rows.length === 0 ? (
        <div className="stack-4">
          <p>Nothing scheduled on {dayLabel}.</p>
          <div className="btn-row"><Link className="btn btn--primary" href="/admin/showtimes/new">Create showtime</Link></div>
        </div>
      ) : (
        <div className="schedule-halls">
          {halls.map((h) => {
            const list = rows.filter((r) => r.hall_id === h.id);
            return (
              <div key={h.id} className="schedule-hall">
                <h3 className="t-card">{h.name} <span className="muted">· {h.seats} seats</span></h3>
                {list.length === 0 ? (
                  <p className="muted">Nothing scheduled.</p>
                ) : (
                  <ul className="schedule-rows">
                    {list.map((r) => {
                      const poster = imageUrl(r.poster_path, "w92");
                      const time = `${formatTime(r.starts_at)} to ${formatTime(r.ends_at)}`;
                      const locked = r.confirmed_bookings > 0;
                      return (
                        <li key={r.showtime_id} className="schedule-row">
                          <span className="schedule-row__poster">
                            {poster ? <Image suppressHydrationWarning src={poster} alt="" width={40} height={60} sizes="40px" /> : <span className="poster-fallback poster-fallback--xs" aria-hidden="true" />}
                          </span>
                          <span className="schedule-row__main">
                            <span className="schedule-row__time">{time}</span>
                            <span className="schedule-row__title">{r.title}</span>
                            <span className="muted">{r.booked_seats} booked</span>
                          </span>
                          <span className="schedule-row__actions">
                            {locked ? (
                              <span className="muted">Has bookings, can’t change</span>
                            ) : (
                              <>
                                <Link className="link row-action" href={`/admin/showtimes/${r.showtime_id}/edit`} aria-label={`Edit ${r.title}, ${time}`}>Edit</Link>
                                <DeleteShowtime showtimeId={r.showtime_id} date={date} summary={`${r.title}, ${h.name}, ${dayLabel}, ${time}.`} />
                              </>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

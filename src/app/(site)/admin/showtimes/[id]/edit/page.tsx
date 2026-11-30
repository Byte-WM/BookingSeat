import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { hallSummaries, showtimeInfo } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";
import { imageUrl } from "@/lib/tmdb";
import { formatTime, todayInBangkok } from "@/lib/time";
import { ShowtimeForm } from "../../new/showtime-form";

export const metadata: Metadata = { title: "Edit showtime", description: "Move a showtime to another Hall or time." };

// Edit a Showtime (ticket 07): the create form, pre-filled, as a page (no form in a modal).
export default function EditShowtimePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <section className="section--auto" aria-labelledby="edit-h">
      <div className="wrap">
        <div className="section-head--split schedule-head">
          <h1 id="edit-h" className="t-h1">Edit showtime</h1>
          <Link className="link" href="/admin">Back to schedule</Link>
        </div>
        <Suspense fallback={<p className="muted">Loading the showtime</p>}>
          <Body params={params} />
        </Suspense>
      </div>
    </section>
  );
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  await requireAdmin(`/admin/showtimes/${id}/edit`);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [info, halls] = await Promise.all([showtimeInfo(id), hallSummaries()]);
  if (!info) notFound();

  // Admins see how many Confirmed Bookings it has through the schedule function (Customers' rows stay private).
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_schedule", {
    p_from: new Date(new Date(info.startsAt).getTime() - 1000).toISOString(),
    p_to: new Date(new Date(info.startsAt).getTime() + 1000).toISOString(),
  });
  const row = ((data ?? []) as { showtime_id: number; confirmed_bookings: number }[]).find((r) => r.showtime_id === id);
  const date = todayInBangkok(new Date(info.startsAt));

  if (row && row.confirmed_bookings > 0) {
    return (
      <div className="notice measure stack-4">
        <h2 className="t-h3">This showtime has bookings</h2>
        <p>Customers have booked {info.movie.title} at {formatTime(info.startsAt)}, so it can’t move. <Link className="link" href={`/admin?date=${date}`}>Back to that day</Link></p>
      </div>
    );
  }

  return (
    <div className="schedule-panel edit-panel">
      <ShowtimeForm
        movie={{ id: info.movie.id, title: info.movie.title, posterUrl: imageUrl(info.movie.posterPath, "w185"), runtime: info.movie.runtime }}
        halls={halls}
        today={todayInBangkok()}
        edit={{ showtimeId: id, hall: String(info.hall.id), date, time: formatTime(info.startsAt) }}
      />
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { seatMap, showtimeInfo } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import { formatTime, hasPassed } from "@/lib/time";
import { SeatPicker } from "./seat-picker";

export const metadata: Metadata = { title: "Choose seats", description: "Pick your exact seats for this showtime." };

type Search = { seats?: string; taken?: string };

// The seat map page (ticket 04). Anyone can look and choose; signing in is asked for at checkout.
export default function ShowtimePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  return (
    <section className="section--auto" aria-labelledby="showtime-h">
      <div className="wrap">
        <Suspense fallback={<p className="muted">Loading seats</p>}>
          <Body params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function Body({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [info, seats, search] = await Promise.all([showtimeInfo(id), seatMap(id), searchParams]);
  if (!info || !seats.length) notFound();

  const started = hasPassed(info.startsAt);
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: SITE.timeZone, weekday: "long", day: "numeric", month: "long" }).format(new Date(info.startsAt));
  const prices = {
    normal: seats.find((s) => s.type === "normal")?.price ?? 0,
    premium: seats.find((s) => s.type === "premium")?.price ?? 0,
  };
  const initial = (search.seats ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const justTaken = (search.taken ?? "").split(",").filter((s) => /^[A-Z]\d{1,2}$/.test(s));
  const free = seats.filter((s) => !s.taken).length;

  return (
    <>
      <div className="head-row">
        <h1 id="showtime-h" className="t-h2">{info.movie.title}</h1>
        <p>
          {info.hall.name}, {when}, {formatTime(info.startsAt)}.{" "}
          <Link className="link" href={`/movies/${info.movie.id}#showtimes`}>Change time</Link>
        </p>
      </div>
      {started ? (
        <p className="t-lead">This showtime has started, so it can’t be booked. <Link className="link" href={`/movies/${info.movie.id}#showtimes`}>Pick another time</Link></p>
      ) : free === 0 ? (
        <p className="t-lead">This showtime is sold out. <Link className="link" href={`/movies/${info.movie.id}#showtimes`}>Pick another time</Link></p>
      ) : (
        <SeatPicker key={`${search.seats}-${search.taken}`} showtimeId={id} seats={seats} initialSelected={initial} justTaken={justTaken} prices={prices} />
      )}
    </>
  );
}

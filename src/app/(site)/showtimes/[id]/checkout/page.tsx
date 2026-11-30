import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { seatMap, showtimeInfo } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import { formatTime } from "@/lib/time";
import { MAX_SEATS } from "@/lib/booking-rules";
import { ConfirmForm } from "./confirm-form";

export const metadata: Metadata = { title: "Check your booking", description: "Check your seats and confirm." };

const baht = (n: number) => `฿${n.toLocaleString("en-US")}`;

// The summary before Confirm (ticket 04). Signing in is asked for here, then the Customer comes straight back.
export default function CheckoutPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ seats?: string }> }) {
  return (
    <section className="section--auto" aria-labelledby="checkout-h">
      <div className="wrap">
        <div className="checkout">
          <h1 id="checkout-h" className="t-h1">Check your booking</h1>
          <Suspense fallback={<p className="muted">Loading your seats</p>}>
            <Body params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

async function Body({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ seats?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const wanted = [...new Set(((await searchParams).seats ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  const here = `/showtimes/${id}/checkout?seats=${wanted.join(",")}`;

  if (!(await getViewer())) redirect(`/sign-in?next=${encodeURIComponent(here)}`);
  if (wanted.length < 1 || wanted.length > MAX_SEATS) redirect(`/showtimes/${id}`);

  const [info, seats] = await Promise.all([showtimeInfo(id), seatMap(id)]);
  if (!info) notFound();

  const chosen = seats.filter((s) => wanted.includes(s.id));
  if (chosen.length !== wanted.length) redirect(`/showtimes/${id}`);
  // Taken while the Customer was signing in or looking: back to the map with those named.
  const gone = chosen.filter((s) => s.taken);
  if (gone.length) redirect(`/showtimes/${id}?seats=${chosen.filter((s) => !s.taken).map((s) => s.id).join(",")}&taken=${gone.map((s) => s.label).join(",")}`);

  const total = chosen.reduce((n, s) => n + s.price, 0);
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: SITE.timeZone, weekday: "long", day: "numeric", month: "long" }).format(new Date(info.startsAt));

  return (
    <>
      <ul className="rows rows--total">
        <li><span className="rows__name">Film</span><span className="rows__value">{info.movie.title}</span></li>
        <li><span className="rows__name">Hall</span><span className="rows__value">{info.hall.name}</span></li>
        <li><span className="rows__name">Date and time</span><span className="rows__value">{when}, {formatTime(info.startsAt)}</span></li>
        {chosen.map((s) => (
          <li key={s.id}>
            <span className="rows__name">Seat {s.label}, {s.type === "premium" ? "Premium" : "Normal"}</span>
            <span className="rows__value">{baht(s.price)}</span>
          </li>
        ))}
        <li><span className="rows__name">Total</span><span className="rows__value">{baht(total)}</span></li>
      </ul>
      <ConfirmForm showtimeId={id} seatIds={chosen.map((s) => s.id)} total={baht(total)} />
      <p><Link className="link" href={`/showtimes/${id}?seats=${chosen.map((s) => s.id).join(",")}`}>Change seats</Link></p>
    </>
  );
}

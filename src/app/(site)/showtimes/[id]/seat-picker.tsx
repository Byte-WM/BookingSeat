"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MapSeat } from "@/lib/schedule";

import { MAX_SEATS } from "@/lib/booking-rules";

type Props = {
  showtimeId: number;
  seats: MapSeat[];
  initialSelected: number[];
  /** Seats someone else just booked (after a failed Confirm): they pulse once and a message names them. */
  justTaken: string[];
  prices: { normal: number; premium: number };
};

const baht = (n: number) => `฿${n.toLocaleString("en-US")}`;

// The seat map (docs/ui-design.md, section 8): the screen line, the Hall's grid with row letters at both ends,
// the key, and the selection bar with the total and Continue.
export function SeatPicker({ showtimeId, seats, initialSelected, justTaken, prices }: Props) {
  const available = useMemo(() => new Set(seats.filter((s) => !s.taken).map((s) => s.id)), [seats]);
  const [selected, setSelected] = useState<number[]>(() => initialSelected.filter((id) => available.has(id)).slice(0, MAX_SEATS));
  const [message, setMessage] = useState(justTaken.length ? takenMessage(justTaken) : "");

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const byId = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);
  const chosen = selected.map((id) => byId.get(id)!).sort((a, b) => a.gridRow - b.gridRow || a.gridCol - b.gridCol);
  const total = chosen.reduce((n, s) => n + s.price, 0);

  const rows = [...new Set(seats.map((s) => s.gridRow))].sort((a, b) => a - b);
  const cols = Math.max(...seats.map((s) => s.gridCol));
  const rowLabel = (r: number) => seats.find((s) => s.gridRow === r)!.row;

  function toggle(seat: MapSeat) {
    if (seat.taken) return;
    setSelected((cur) => {
      if (cur.includes(seat.id)) return cur.filter((id) => id !== seat.id);
      if (cur.length >= MAX_SEATS) {
        setMessage(`Up to ${MAX_SEATS} seats per booking.`);
        return cur;
      }
      return [...cur, seat.id];
    });
  }

  const checkoutHref = `/showtimes/${showtimeId}/checkout?seats=${chosen.map((s) => s.id).join(",")}`;

  return (
    <div className="seat-map">
      <div className="seat-map__frame">
        <div className="seat-map__inner" style={{ "--cols": cols } as React.CSSProperties}>
          <div className="seat-map__screen" aria-hidden="true">
            <span className="seat-map__curve" />
            <span className="t-label">Screen</span>
          </div>
          <div className="seat-map__grid" role="group" aria-label="Seats, the screen at the front">
            {rows.map((r) => (
              <div key={r} className="seat-map__row" style={{ gridRow: r }}>
                <span className="seat-map__letter" aria-hidden="true">{rowLabel(r)}</span>
                {seats
                  .filter((s) => s.gridRow === r)
                  .map((s) => {
                    const isSelected = selected.includes(s.id);
                    const pulse = justTaken.includes(s.label);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={`seat seat--${s.type}${isSelected ? " is-selected" : ""}${pulse ? " is-pulse" : ""}`}
                        style={{ gridColumn: s.gridCol + 1 }}
                        disabled={s.taken}
                        aria-pressed={s.taken ? undefined : isSelected}
                        aria-label={`Row ${s.row}, seat ${s.number}, ${s.type === "premium" ? "Premium" : "Normal"}, ${s.price} baht, ${s.taken ? "taken" : isSelected ? "selected" : "available"}`}
                        onClick={() => toggle(s)}
                      >
                        <span aria-hidden="true">{s.taken ? "×" : isSelected ? s.number : ""}</span>
                      </button>
                    );
                  })}
                <span className="seat-map__letter seat-map__letter--end" aria-hidden="true" style={{ gridColumn: cols + 2 }}>{rowLabel(r)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ul className="seat-key" aria-label="Key">
        <li><span className="seat seat--normal" aria-hidden="true" /> Available, {baht(prices.normal)}</li>
        <li><span className="seat seat--premium" aria-hidden="true" /> Premium, {baht(prices.premium)}</li>
        <li><span className="seat seat--normal is-selected" aria-hidden="true" /> Selected</li>
        <li><span className="seat seat--normal is-taken" aria-hidden="true">×</span> Taken</li>
      </ul>

      <div className="selection-bar">
        <div className="selection-bar__what">
          <span className="selection-bar__seats">{chosen.length ? chosen.map((s) => s.label).join(", ") : "No seats chosen yet"}</span>
          <span className="selection-bar__total">{baht(total)}</span>
        </div>
        {chosen.length ? (
          <Link className="btn btn--primary" href={checkoutHref}>Continue</Link>
        ) : (
          <button className="btn btn--primary" type="button" disabled>Continue</button>
        )}
      </div>

      <p className={`toast${message ? " is-shown" : ""}`} role="status" aria-live="polite">{message}</p>
    </div>
  );
}

function takenMessage(labels: string[]) {
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
  return `${list} ${labels.length === 1 ? "was" : "were"} just booked by someone else. Pick another seat.`;
}

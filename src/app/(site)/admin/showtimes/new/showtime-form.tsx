"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { createShowtime, updateShowtime } from "./actions";
import { CLEANING_MINUTES, type ShowtimeField, type ShowtimeFormState } from "./rules";

type Props = {
  movie: { id: number; title: string; posterUrl: string | null; runtime: number | null };
  halls: { id: number; name: string; seats: number }[];
  today: string;
  /** Editing an existing Showtime (ticket 07): its id and current Hall, date and time. */
  edit?: { showtimeId: number; hall: string; date: string; time: string };
};

// The create and edit form (docs/ui-design.md, section 5): visible labels, checked on submit, reasons under their
// fields, one status line. The end time updates as the Admin types.
export function ShowtimeForm({ movie, halls, today, edit }: Props) {
  const initial: ShowtimeFormState = edit
    ? { errors: {}, status: "", values: { hall: edit.hall, date: edit.date, time: edit.time, runtime: "" } }
    : { errors: {}, status: "", values: { hall: String(halls[0]?.id ?? ""), date: today, time: "", runtime: "" } };
  const [state, action, pending] = useActionState(edit ? updateShowtime : createShowtime, initial);
  const [time, setTime] = useState(initial.values.time);
  const [runtimeInput, setRuntimeInput] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  // Keep the typed time after a failed submit; clear it after a success (adjusted while rendering, per React docs).
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setTime(state.created ? "" : state.values.time);
  }

  // Move the focus to the first field to fix.
  useEffect(() => {
    const first = (["hall", "date", "time", "runtime"] as ShowtimeField[]).find((f) => state.errors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  const runtime = movie.runtime ?? (Number(runtimeInput) > 0 ? Number(runtimeInput) : null);
  const ends = endTime(time, runtime);

  const err = (f: ShowtimeField) => state.errors[f];
  const described = (f: ShowtimeField, extra?: string) => [extra, err(f) && `${f}-err`].filter(Boolean).join(" ") || undefined;

  return (
    <form ref={formRef} action={action} noValidate className="schedule-form">
      <div className="form">
        <input type="hidden" name="movie" value={movie.id} />
        {edit && <input type="hidden" name="showtime" value={edit.showtimeId} />}
        <div className="schedule-form__movie field--full">
          {movie.posterUrl ? (
            <Image suppressHydrationWarning src={movie.posterUrl} alt="" width={64} height={96} />
          ) : (
            <span className="poster-fallback poster-fallback--sm" aria-hidden="true" />
          )}
          <div>
            <p className="t-card">{movie.title}</p>
            <p className="muted">{movie.runtime ? `${movie.runtime} minutes` : "Runtime not on TMDB yet"}</p>
          </div>
        </div>

        <div className="field field--full">
          <label htmlFor="hall">Hall</label>
          <select id="hall" name="hall" defaultValue={state.values.hall} key={`hall-${state.values.hall}`} aria-invalid={err("hall") ? true : undefined} aria-describedby={described("hall")}>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>{h.name}, {h.seats} seats</option>
            ))}
          </select>
          {err("hall") && <p className="field__error" id="hall-err">{err("hall")}</p>}
        </div>

        <div className="field">
          <label htmlFor="date">Date</label>
          <input id="date" name="date" type="date" min={today} defaultValue={state.values.date} key={`date-${state.values.date}`} required aria-invalid={err("date") ? true : undefined} aria-describedby={described("date")} />
          {err("date") && <p className="field__error" id="date-err">{err("date")}</p>}
        </div>

        <div className="field">
          <label htmlFor="time">Start time</label>
          <input id="time" name="time" type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} required aria-invalid={err("time") ? true : undefined} aria-describedby={described("time", "ends-line")} />
          {err("time") && <p className="field__error" id="time-err">{err("time")}</p>}
        </div>

        {!movie.runtime && (
          <div className="field field--full">
            <label htmlFor="runtime">Runtime in minutes</label>
            <p className="t-small muted" id="runtime-hint">TMDB has no runtime for this film yet, so the end time needs it.</p>
            <input id="runtime" name="runtime" type="text" inputMode="numeric" value={runtimeInput} onChange={(e) => setRuntimeInput(e.target.value)} required aria-invalid={err("runtime") ? true : undefined} aria-describedby={described("runtime", "runtime-hint")} />
            {err("runtime") && <p className="field__error" id="runtime-err">{err("runtime")}</p>}
          </div>
        )}

        <p className="muted" id="ends-line">
          {ends ? `Ends ${ends}, including ${CLEANING_MINUTES} minutes' cleaning.` : `The end time includes ${CLEANING_MINUTES} minutes' cleaning.`}
        </p>

        <div className="btn-row">
          <button className="btn btn--primary btn--wide" type="submit" disabled={pending}>{edit ? (pending ? "Saving changes" : "Save changes") : pending ? "Creating showtime" : "Create showtime"}</button>
        </div>
        <p className="form__status" role="status">{pending ? "" : state.status}</p>
      </div>
    </form>
  );
}

function endTime(time: string, runtime: number | null) {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m || !runtime) return null;
  const total = Number(m[1]) * 60 + Number(m[2]) + runtime + CLEANING_MINUTES;
  const next = total >= 24 * 60 ? " the next day" : "";
  const t = total % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}${next}`;
}

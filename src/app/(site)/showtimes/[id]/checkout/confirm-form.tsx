"use client";

import { useActionState } from "react";
import { confirmBooking, type ConfirmState } from "./actions";

// One button, the action word for word, disabled while it works so a double press sends once (the database also
// returns the same Booking for a repeat).
export function ConfirmForm({ showtimeId, seatIds, total }: { showtimeId: number; seatIds: number[]; total: string }) {
  const [state, action, pending] = useActionState<ConfirmState, FormData>(confirmBooking, { status: "" });

  return (
    <form action={action} className="stack-4">
      <input type="hidden" name="showtime" value={showtimeId} />
      <input type="hidden" name="seats" value={seatIds.join(",")} />
      <div className="btn-row">
        <button className="btn btn--primary" type="submit" disabled={pending}>Pay and confirm {total}</button>
      </div>
      <p className="form__status" role="status">{pending ? "Confirming" : state.status}</p>
      <p className="t-small muted">Payment is simulated for this project. Nothing is charged.</p>
    </form>
  );
}

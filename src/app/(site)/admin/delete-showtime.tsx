"use client";

import { useActionState, useRef } from "react";
import { deleteShowtime, type DeleteState } from "./actions";

// "Delete" on a schedule row, confirmed in the same system-styled <dialog> as Cancel booking.
export function DeleteShowtime({ showtimeId, date, summary }: { showtimeId: number; date: string; summary: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteShowtime, { status: "" });
  const id = `delete-${showtimeId}`;

  return (
    <>
      <button className="link row-action" type="button" onClick={() => dialog.current?.showModal()} aria-label={`Delete ${summary}`}>Delete</button>
      <dialog ref={dialog} className="confirm-dialog" aria-labelledby={`${id}-h`}>
        <form action={action} className="stack-5">
          <input type="hidden" name="showtime" value={showtimeId} />
          <input type="hidden" name="date" value={date} />
          <h2 id={`${id}-h`} className="t-h3">Delete this showtime?</h2>
          <p>{summary}</p>
          <div className="btn-row">
            <button className="btn btn--secondary" type="button" onClick={() => dialog.current?.close()} autoFocus>Keep showtime</button>
            <button className="btn btn--primary" type="submit" disabled={pending}>Delete showtime</button>
          </div>
          <p className="form__status" role="status">{pending ? "Deleting" : state.status}</p>
        </form>
      </dialog>
    </>
  );
}

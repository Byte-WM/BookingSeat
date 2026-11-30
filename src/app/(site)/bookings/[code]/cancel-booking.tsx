"use client";

import { useActionState, useRef } from "react";
import { cancelBooking, type CancelState } from "./actions";

type Props = { code: string; summary: string; closesAt: string };

// The Cancel button and its confirmation (docs/ui-design.md: the one confirmation that needs a dialog). The native
// <dialog> gives a modal with focus held inside it and Escape to close.
export function CancelBooking({ code, summary, closesAt }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<CancelState, FormData>(cancelBooking, { status: "" });

  return (
    <div className="cancel stack-4">
      <div className="cancel__row">
        <button className="btn btn--secondary" type="button" onClick={() => dialog.current?.showModal()}>Cancel booking</button>
        <p className="muted">You can cancel until {closesAt}.</p>
      </div>
      {state.status && !pending && <p className="form__status" role="status">{state.status}</p>}

      <dialog ref={dialog} className="confirm-dialog" aria-labelledby="cancel-h" aria-describedby="cancel-d">
        <form action={action} className="stack-5">
          <input type="hidden" name="code" value={code} />
          <h2 id="cancel-h" className="t-h3">Cancel this booking?</h2>
          <div id="cancel-d" className="stack-2">
            <p>{summary}</p>
            <p className="muted">This can’t be undone. Your seats go back on sale at once.</p>
          </div>
          <div className="btn-row">
            <button className="btn btn--secondary" type="button" onClick={() => dialog.current?.close()} autoFocus>Keep booking</button>
            <button className="btn btn--primary" type="submit" disabled={pending}>Cancel booking</button>
          </div>
          <p className="form__status" role="status">{pending ? "Cancelling" : ""}</p>
        </form>
      </dialog>
    </div>
  );
}

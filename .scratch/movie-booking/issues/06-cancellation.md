# 06: Cancellation

**What to build:** From My Bookings, a Customer can Cancel a Confirmed Booking up to one hour before the Showtime starts, after a confirmation prompt. Its Seats become Available to other Customers immediately. Within the last hour, Cancel is unavailable with an explanation. See [spec](../../../docs/spec.md).

**Blocked by:** 05 — My Bookings

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- On the Booking detail page, under the details: one secondary button "Cancel booking" and a 16px muted line beside it, "You can cancel until 18:30 today."
- Clicking opens an AlertDialog (the one confirmation that needs a dialog; restyled to the system — ground, 1px hairline, square corners, no shadow): title "Cancel this booking?", the Movie, time and Seats as one line, "This can't be undone."; buttons "Keep booking" (secondary) and "Cancel booking" (primary, the only filled button in the dialog; its label stays the action, no red fill). Status line "Cancelling" after 300ms.
- After cancelling: toast "Booking cancelled. Your seats are free again."; the status word turns to "Cancelled" in the error ink; the button and line go.
- Inside the last hour: no button; a 16px muted line "Cancelling closed one hour before the showtime."

**Status:** done (cancel flow checked in the browser; the closed-window message is covered by tests only, as the demo schedule left no free slot within the hour)

- [x] `cancel_booking(booking)`: owning Customer only; only while Confirmed; only while now < start − 1 hour; marks Booking Cancelled and frees its Seats while keeping history
- [x] Cancel button with confirmation prompt; disabled/hidden with explanation inside the window
- [x] Booking shows Cancelled status afterwards
- [x] Tests: cancel more than 1 hour before succeeds and another Customer can then Confirm those Seats; cancel within 1 hour rejected; cancelling another Customer's Booking rejected; cancelling twice rejected

As built: the confirmation is a native <dialog> (no component library), and a cancelled Booking keeps its code with the QR code faded.

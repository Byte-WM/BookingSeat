# 04: Customer picks Seats and Confirms a Booking

**What to build:** A Customer opens a Showtime's seat map, selects 1–8 Available Seats, reviews a summary with the total price, and Confirms via a fake pay button. The first Customer to Confirm a Seat gets it; a later Customer is told which Seats were just taken and returned to the seat map. A successful Confirm shows the Booking Code and its QR code. See [spec](../../../docs/spec.md).

**Blocked by:** 02 — Admin schedules a Showtime (can run in parallel with 03; the seat map is reachable by its own link)

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- **Seat map page** (Seats as in guide §8):
  - Head row on the `.wrap`: h1 the Movie title; at its right a 16px line "Hall 2, Saturday 30 November, 19:30" and a "Change time" `.link` back to the Movie page.
  - The screen: a 2px ink line across the Seat grid's width, slightly curved, with "Screen" (13px label, sentence case) under it. No gradient.
  - The Seat grid centred under it on the `.wrap`; row letters (13px labels) at both ends of each row; aisles as gaps from the seeded layout; Premium rows at the back. Under 640 the grid scrolls sideways inside its own frame; the page never does.
  - Key row under the grid: Available, Premium, Selected, Taken — each a mini Seat and its word; Normal and Premium prices beside their keys.
  - Selection bar under the key on desktop (a `--p-surface` panel on the `.wrap`, never sticky — the header is the only fixed element on desktop): the chosen Seats as text ("F7, F8"), the total at the name size ("฿440"), one primary "Continue" button (disabled with no Seats). Under 640 this is the phone bar: Seats and total on the left, Continue on the right. A 9th Seat: toast "Up to 8 seats per booking."
- **Summary page:** h1 "Check your booking"; one `.rows` list (Movie, Hall, date and time, then each Seat with its type and price) and the total row in 500; one primary button "Pay and confirm ฿440" with the status line under it ("Confirming" after 300ms); a 14px muted line "Payment is simulated for this project."
- **Seat just taken:** back to the seat map with the fresh map; a toast naming them ("F7 was just booked by someone else. Pick another seat."); those Seats pulse once and leave the selection.
- **Confirmation page:** h1 "Your seats are booked"; a 6/6 split — left the Booking Code in the display face at h2 size, the QR code at 240px on a white square (quiet zone kept), right the `.rows` of Movie, Hall, time and Seats; one primary "See my bookings" and one secondary "Back to films".
- Skeleton: `--p-surface` Seat blocks in the Hall's shape.

**Status:** done (walked end to end in the browser at 1440 and 390: sign-in detour, a rival taking a seat, double press)

- [x] `bookings` (Customer, Showtime, status confirmed | cancelled, Booking Code, total price, timestamps) and `booking_seats` (booking, showtime, seat, price) with a partial unique index on (showtime, seat) for active rows
- [x] Row-level security: Customers read only their own Bookings; no direct inserts — only through `confirm_booking`
- [x] Seat availability for a Showtime exposed without revealing who booked
- [x] `confirm_booking(showtime, seats)`: signed-in Customer only; 1–8 Seats; all Seats in the Showtime's Hall; Showtime not started; single transaction; unique short Booking Code; "seat taken" error lists the taken Seats; all-or-nothing
- [x] Seat map: Hall layout with rows/numbers/aisles/screen, Normal vs Premium with prices, taken Seats unclickable, toggle selection, 8-Seat limit, running total, Continue disabled with zero Seats
- [x] Summary page with Movie, Hall, Showtime, Seats, total and fake pay-and-Confirm button; double-click cannot create two Bookings
- [x] Confirmation page with Booking Code and QR code (encodes only the code)
- [x] Visitors are sent to sign in when selecting Seats and returned to the same Showtime
- [x] Sold-out Showtimes indicated
- [x] Tests: two Customers Confirm overlapping Seats concurrently → exactly one succeeds, the other gets "seat taken" and has no partial Booking; 0 and 9 Seats rejected; Seats from another Hall rejected; started Showtime rejected

As built: the confirmation lives at `/bookings/<code>` (ticket 05 adds the list and reuses this page as the detail view). The "Confirming" status shows at once rather than after 300ms. Sold out on the Movie page shows the struck-through time with "Sold out".

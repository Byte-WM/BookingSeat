# 05: My Bookings

**What to build:** A Customer opens My Bookings and sees all their own Bookings — upcoming first, then past — with Movie poster, title, Hall, Showtime, Seats, total, status and Booking Code, and can open one to show a large QR code at the door. See [spec](../../../docs/spec.md).

**Blocked by:** 04 — Customer picks Seats and Confirms a Booking

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- **My Bookings page:** h1 "Your bookings"; two sections one after the other — h2 "Upcoming", then h2 "Past" — no tabs. Each Booking one linked `.rows` row, 96px: poster on the left (2:3, 64px wide), then Movie title (20/28), "Hall 2 · Sat 30 Nov, 19:30 · F7, F8" (16 muted), and at the right the Booking Code and status as a word ("Confirmed" in ink, "Cancelled" in the error ink). The row lifts 2px and the poster zooms 1.03 on hover.
- Empty: "No upcoming bookings." with one primary "Book tickets"; "No past bookings." with no button.
- **Booking detail page:** the QR code first at 280px on a white square, the Booking Code under it in the display face; then the `.rows` of Movie, Hall, date and time, Seats, total, status. On a 390x844 phone the QR and code fill the first screen without scrolling.

**Status:** done (checked in the browser at 1440 and 390 with upcoming, past and cancelled bookings)

- [x] My Bookings page: upcoming Bookings first, then past; Cancelled Bookings remain visible with status
- [x] Booking detail page with large QR code
- [x] A Customer can never see another Customer's Bookings (enforced by row-level security, not just the UI)
- [x] Link to My Bookings in the header when signed in
- [x] Test: a Customer reading Bookings through the Supabase client sees only their own

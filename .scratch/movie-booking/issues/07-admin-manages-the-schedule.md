# 07: Admin manages the schedule

**What to build:** An Admin sees the schedule per Hall per day with the number of Confirmed Bookings on each Showtime, and can edit (Hall, start time) or delete a Showtime — but only when it has no Confirmed Bookings. See [spec](../../../docs/spec.md).

**Blocked by:** 04 — Customer picks Seats and Confirms a Booking (can run in parallel with 05 and 06)

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- **Admin schedule page:** head row with h1 "Schedule" and, at its right, one primary "Create showtime"; under it the same seven date buttons as the Movie page plus a "Pick a date" secondary opening the Calendar popover.
- Body: one column per Hall on span-4 on desktop (stacked at 390), the Hall name as h2 at the name size, then its Showtimes as `.rows` in time order: "19:30 to 21:45", small poster, Movie title, and "12 booked" as a 16px muted word.
- Row actions as text links "Edit" and "Delete" (44px tap targets). With Confirmed Bookings both are replaced by the muted line "Has bookings, can't change" — visible text, not a tooltip.
- **Edit** goes to the create page pre-filled (no form in a modal), with the same live end-time line; overlap reasons under the Start time field.
- **Delete** opens the system-styled AlertDialog "Delete this showtime?" with "Keep showtime" and "Delete showtime".
- Empty day: "Nothing scheduled on Tuesday." with "Create showtime".

**Status:** done (edit, overlap refusal, delete and the locked state checked in the browser)

- [x] Admin schedule view: per day, per Hall, Showtimes with Movie, start/end time and Confirmed Booking count
- [x] `update_showtime` and `delete_showtime` database functions: Admin only; refused when the Showtime has Confirmed Bookings, with a clear message; update re-checks overlap
- [x] Edit and delete actions in the Admin UI with confirmation for delete
- [x] Tests: update/delete refused with Confirmed Bookings; delete of an empty Showtime allowed; update into an overlap refused; Customer calling either function rejected

As built: deleting a Showtime also removes its Cancelled Bookings (it has no Confirmed ones by then). The day picker is the seven date buttons plus a native date field. Dev-only quirk: the locked-showtime edit page (/admin/showtimes/<id>/edit for a booked showtime) can stay on "Loading the showtime" under `next dev`; the production build renders it correctly.

# Movie Booking

A website where Customers of a single cinema choose a Showtime and book specific Seats in a Hall. Movie information comes from TMDB; everything about scheduling and booking is owned here.

## Language

**Cinema**:
The one movie theater this site sells seats for. There is exactly one; it is not a selectable entity.
_Avoid_: Branch, venue, theater (for the business)

**Hall**:
A screening room inside the Cinema with a fixed Seat layout and one price per Seat Type.
_Avoid_: Screen, auditorium, theater, room

**Movie**:
A film as described by TMDB (title, poster, synopsis, runtime). This system references it by its TMDB id and never edits its details.
_Avoid_: Film, title

**Now Showing**:
The Movies that have at least one upcoming Showtime within the next seven days; the only Movies a Customer can book.
_Avoid_: Now playing (that is TMDB's list, not ours)

**Customer**:
A signed-in person who books Seats.
_Avoid_: User (too broad), guest, member

**Admin**:
A signed-in staff person who schedules Showtimes. Not a Customer role variant in the language — a separate actor.
_Avoid_: Staff, manager, owner

### Scheduling

**Showtime**:
One screening of a Movie in a Hall starting at a specific date and time.
_Avoid_: Screening, session, show, round

### Seating

**Seat**:
A fixed physical position in a Hall, identified by row letter and number (e.g. F7).
_Avoid_: Chair, spot

**Seat Type**:
The category of a Seat that determines its price within its Hall: Normal or Premium.
_Avoid_: Seat class, tier, zone

### Booking

**Booking**:
A Customer's claim on one to eight Seats for a single Showtime. It is either Confirmed or Cancelled.
_Avoid_: Reservation, order, ticket, purchase

**Booking Code**:
A short human-readable code identifying a Booking, also shown as a QR code.
_Avoid_: Ticket number, reference, confirmation number

**Confirm**:
The moment a Booking comes into existence; the first Customer to Confirm a Seat for a Showtime gets it.
_Avoid_: Checkout, pay, reserve

**Cancellation**:
A Customer withdrawing a Confirmed Booking, allowed until one hour before the Showtime starts; its Seats become available again.
_Avoid_: Refund, void

**Available Seat**:
A Seat with no Confirmed Booking for the Showtime in question.
_Avoid_: Free seat, open seat, empty seat

# 02: Admin schedules a Showtime

**What to build:** An Admin opens the Admin area, picks a Movie from TMDB's Thailand "now playing" list (or searches TMDB by title), chooses a Hall, date and start time, and creates a Showtime. The system refuses a Showtime that overlaps another in the same Hall. Customers cannot reach the Admin area or call its operations. See [spec](../../../docs/spec.md).

**Blocked by:** 01 — Project skeleton and Customer sign-in

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- "Admin" appears as a nav word for Admins only.
- **Create Showtime page**, 6/6 split on desktop (picker left, form right, top-aligned), stacked on mobile with the picker first:
  - **Movie picker:** one search field (label "Search TMDB") above a grid of posters on span-2 (2:3, square corners). With the field empty the grid shows TMDB's Thailand now playing; typing replaces it with search results — no tabs. A selected poster takes a 2px green outline and its title in the name size beneath; hover lifts 2px and zooms 1.03.
  - **Form** on `--p-surface`, 48px padding: the chosen Movie as one row (small poster, title, runtime); Hall (Select, Hall name and Seat count); Date (Popover + Calendar, past days disabled); Start time (text field, 15-minute steps); a 16px muted line "Ends 21:45, including 15 minutes' cleaning" updating as you type; Runtime field only when TMDB has none, with its reason under the label.
  - One primary button "Create showtime"; status line under it.
- Overlap: the reason under the Start time field in the error ink — "Overlaps *Movie* in Hall 2, 19:00 to 21:20."
- Success: toast "Showtime created"; Movie and Hall stay chosen, the time clears.

**Status:** done (checked in the browser with TMDB at 1024 and 375 wide)

As built, simpler than the UI notes above: the browser's own date and time inputs instead of Popover + Calendar (no component library yet); search runs on Enter or the Search button, not while typing; success shows in the form's status line rather than a toast.

- [x] `halls` (name, Normal price, Premium price), `seats` (hall, row letter, number, Seat Type, grid position), `movies` (TMDB id, title, poster path, runtime, release date), `showtimes` (movie, hall, starts_at, ends_at)
- [x] Idempotent seed: 3 Halls of different sizes with aisles and Premium back rows, prices in whole THB, and promotion of a configured email to Admin
- [x] Server-only TMDB client (key never sent to the browser): now playing (region TH), search, movie details; cached via Next.js fetch revalidation; English language
- [x] `create_showtime` database function: Admin only; snapshots Movie details on first use; ends_at = starts_at + runtime + 15 minutes; refuses past start times
- [x] Exclusion constraint prevents overlapping Showtimes in the same Hall; touching at the boundary is allowed; overlap surfaced as a distinguishable error naming the conflicting Showtime
- [x] Admin pages gated by role server-side; computed end time shown while creating
- [x] If TMDB has no runtime, Admin is asked to enter one
- [x] Tests: overlap in same Hall rejected; same time in different Hall allowed; back-to-back at exactly runtime + 15 min allowed; past start rejected; Customer calling `create_showtime` rejected

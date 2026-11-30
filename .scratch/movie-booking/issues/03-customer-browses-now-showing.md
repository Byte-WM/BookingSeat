# 03: Customer browses Now Showing

**What to build:** Any visitor (signed in or not) sees the Now Showing Movies on the home page and a Coming Soon row, opens a Movie page with TMDB details, picks a date from a 7-day strip, and sees that day's Showtimes per Hall. See [spec](../../../docs/spec.md).

**Blocked by:** 02 — Admin schedules a Showtime

**UI design:** follow the [UI design guide](../../../docs/ui-design.md).
- **Home page** — the skill's compact place plan, planned in screens (each section 1 or 2 screens at 1440x900, h2 first):
  1. **Hero** (the place hero): one full-bleed TMDB backdrop of the lead Now Showing Movie under the header, 480px tall at 1440, nothing on it. On the ground below: the h1 on columns 1–6 naming the Cinema and where ("Films tonight at *Name*, *District*"), the sub-line from the split line (what is on and today's first and last Showtime, from the data), one primary **Book tickets** button. Enters once on load.
  2. **Visit** (screen 2, `id="visit"`): h2 "Find us", then the `address` type moment — the district set large in the display face, linked to a map search ("See the area"). Under it a 6/6 split: panel on `--p-surface` (the Halls as `.rows`: name, Seat count; hours as `dl.hours` marked `data-assumed`, no open-now line) and a 4:3 stand-in photograph of a cinema foyer.
  3. **Now Showing** (the offer, `pair` composition): head row with h2 "Now showing" and at its right a 16px line and "All films" link; posters on span-3 (2:3) in full rows of four, name (20/28) and runtime · genre (16/24 muted) under each; whole card linked. Two rows at most, the rest behind the link.
  4. **Coming Soon** (second offer): head row "Coming soon"; four posters on span-3 with the release date as the meta line; linked to the Movie page; never a booking button, never a swipe row.
  5. **The Cinema** (`bleed`): head row ("Three halls, one screen each" style line from the seeded Halls), then one stand-in photograph of a hall's seat rows across the whole viewport, 1440x560 (4:5 crop at 390), carrying the dealt **picture-develops** moment.
  6. **Close** (`close-photo`) + **footer**: h2 (eight words at most), one line, **Book tickets**, a 1:1 photograph not used above; then the dark footer band.
  - Empty Now Showing: "No showtimes scheduled yet." with no button.
- **Movie page:**
  - The same place hero: the Movie's backdrop full-bleed with nothing on it; below, a 6/6 split — left the poster on span-3 and title as h1, meta line (runtime, release date, genres as plain words); right the synopsis at 20/30 and one secondary button "Watch trailer" that scrolls to the trailer section.
  - **Showtimes** (screen 2): h2 "Showtimes"; a row of seven date buttons (one style: 48px, the selected one filled ink, the rest outlined) wrapping to two rows at 390, never a swipe strip; under it one `.rows` group per Hall — the Hall name as a 13px label, then the times as secondary buttons in a wrap; sold out shown as the time with "Sold out" in muted, not a button. Empty date: "No showtimes on Tuesday. Pick another date."
  - **Trailer** (client slot): a 16:9 frame on the `.wrap` with the YouTube embed; the backdrop as its poster; no caption.
  - **Cast**: h2 "Cast"; up to eight people on span-3 in two rows, square photo, name (16/500) and character (16 muted); no round crops, no scroll row. Missing photos fall back to the flat surface frame with initials.
  - Coming Soon Movies show "Opens 12 December" in place of the Showtimes section.
- Skeletons in `--p-surface` shaped like posters, rows and buttons. Run the skill's copy-lint, checker and gate on the home page via the dev server (guide §11).

**Status:** done (design skill gate: PASS on the home page; checked in the browser at 1440 and 390)

- [x] Home page lists Now Showing Movies (at least one upcoming Showtime within 7 days) with poster and title
- [x] Coming Soon row from TMDB upcoming (region TH), clearly not bookable
- [x] Movie page shows synopsis, runtime, genres, release date, cast and trailer from TMDB
- [x] Date strip: today + next 6 days; Showtimes for the chosen date grouped by Hall with start time; each links to its seat map
- [x] Showtimes that have already started are hidden
- [x] All times displayed in Asia/Bangkok
- [x] TMDB attribution in the site footer
- [x] Verified manually (no automated tests for pages or TMDB)

Not yet: the "Sold out" state on a showtime needs Bookings, so it comes with ticket 04. Time buttons already link to `/showtimes/<id>`, which ticket 04 builds (404 until then).

Changed on 30 Nov 2026 at the user's request: no landing page. `/` is now the Now Showing grid with a search by title (filters the films showing this week); Coming Soon, the hero, visit and closing sections are gone, and `/movies` redirects to `/`.

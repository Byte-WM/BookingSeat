# Spec: Movie Booking website

Status: `ready-for-agent`
Glossary: see [CONTEXT.md](../CONTEXT.md) — all capitalised terms below are defined there.

## Problem Statement

A Customer of our single Cinema wants to see which Movies are Now Showing, pick a Showtime, choose exact Seats in the Hall, and get a Booking they can show at the door — without the risk of two people ending up with the same Seat. An Admin wants to schedule Movies into Halls without accidentally double-booking a Hall or stranding Customers who already booked. Movie details (posters, synopsis, cast, trailers) should not have to be typed in by hand.

This is a school assignment: it must run on both a Windows and a Linux AWS VM (deployed manually by the developer), so the app must be OS-agnostic and configured purely through environment variables.

## Solution

A Next.js website backed by Supabase (cloud) and TMDB:

- Customers sign in with email and password, browse Now Showing and Coming Soon Movies, pick a date (up to 7 days ahead) and Showtime, select 1–8 Available Seats on a seat map, review a fake payment summary, and Confirm. The first Customer to Confirm a Seat for a Showtime gets it; anyone else is told the Seat was just taken. Confirmed Bookings appear under My Bookings with a Booking Code and QR code, and can be Cancelled until one hour before the Showtime.
- Admins pick a Movie from TMDB's Thailand "now playing" list and schedule Showtimes into Halls. The system refuses overlapping Showtimes in the same Hall and refuses deleting or editing a Showtime that already has Confirmed Bookings.

## User Stories

### Account

1. As a visitor, I want to sign up with email and password, so that I can book Seats.
2. As a visitor, I want to sign up without waiting for a confirmation email, so that I can start booking immediately.
3. As a Customer, I want to sign in with email and password, so that I can access my Bookings.
4. As a Customer, I want to sign out, so that others on a shared computer can't use my account.
5. As a visitor, I want to browse Movies and Showtimes without signing in, so that I can decide before creating an account.
6. As a visitor, I want to be asked to sign in when I try to select Seats, and be returned to the same Showtime afterwards, so that I don't lose my place.
7. As a Customer, I want to see a clear error when my password is wrong, so that I know what to fix.

### Browsing

8. As a visitor, I want the home page to list Now Showing Movies with poster and title, so that I can quickly see what I can book.
9. As a visitor, I want a Coming Soon row from TMDB's upcoming Thai releases, so that I know what is arriving soon.
10. As a visitor, I want Coming Soon Movies to be clearly not bookable, so that I'm not confused when no Showtimes appear.
11. As a visitor, I want a Movie page with synopsis, runtime, genres, release date, cast and trailer, so that I can decide whether to watch it.
12. As a visitor, I want a date strip covering today plus the next 6 days on the Movie page, so that I can find a convenient day.
13. As a visitor, I want to see all Showtimes for the selected date grouped by Hall with start time, so that I can choose one.
14. As a visitor, I want Showtimes that have already started to be hidden, so that I can't try to book the past.
15. As a visitor, I want to see when a Showtime is sold out, so that I don't open a seat map with nothing to pick.
16. As a visitor, I want all times shown in Bangkok time, so that times match the Cinema clock.
17. As a visitor, I want TMDB attribution shown on the site, so that the data source is credited as TMDB's terms require.

### Seat selection

18. As a Customer, I want a seat map laid out like the Hall (rows lettered, seats numbered, aisles as gaps, screen at the front), so that I can pick where I'll actually sit.
19. As a Customer, I want Normal and Premium Seats visually distinguished with their prices, so that I know what I'm paying.
20. As a Customer, I want taken Seats shown as unavailable and unclickable, so that I only pick Available Seats.
21. As a Customer, I want to toggle Seats on and off, so that I can change my mind before confirming.
22. As a Customer, I want to be stopped from selecting more than 8 Seats, so that I understand the limit.
23. As a Customer, I want a running total of selected Seats and price, so that I know the cost before continuing.
24. As a Customer, I want the Continue button disabled until I select at least one Seat, so that I can't create an empty Booking.

### Confirming

25. As a Customer, I want a summary page showing Movie, Hall, Showtime, Seats and total price, so that I can check everything before I Confirm.
26. As a Customer, I want a (fake) pay-and-Confirm button, so that I can complete the Booking.
27. As a Customer, I want to be told which Seats were just taken if someone else Confirmed them first, and be returned to the seat map with fresh availability, so that I can pick others.
28. As a Customer, I want a Booking to be all-or-nothing, so that I never end up with only some of the Seats I chose.
29. As a Customer, I want a confirmation page with my Booking Code and QR code, so that I know it worked.
30. As a Customer, I want double-clicking Confirm not to create two Bookings, so that I'm not charged twice in a real system.
31. As a Customer, I want to be prevented from Confirming for a Showtime that has already started, so that I don't book something I can't attend.

### My Bookings

32. As a Customer, I want a My Bookings page listing upcoming Bookings first and past ones after, so that I can find what I need.
33. As a Customer, I want each Booking to show Movie poster, title, Hall, Showtime, Seats, total price, status and Booking Code, so that I have everything in one place.
34. As a Customer, I want to open a Booking and see its QR code large, so that it can be scanned at the door.
35. As a Customer, I want to see only my own Bookings, so that my information is private.
36. As a Customer, I want Cancelled Bookings to remain visible with a Cancelled status, so that I have a history.

### Cancellation

37. As a Customer, I want to Cancel a Confirmed Booking up to one hour before the Showtime, so that I can change plans.
38. As a Customer, I want to be asked to confirm before Cancelling, so that I don't cancel by accident.
39. As a Customer, I want the Cancel button hidden or disabled within one hour of the Showtime, with an explanation, so that I understand why I can't cancel.
40. As a Customer, I want my Seats to become Available to others immediately after I Cancel, so that the Cinema can resell them.
41. As a Customer, I want to be unable to Cancel someone else's Booking, so that nobody can sabotage my Booking.

### Admin: scheduling

42. As an Admin, I want an Admin area only visible to Admins, so that Customers can't schedule Showtimes.
43. As an Admin, I want to browse TMDB's Thailand "now playing" list inside the Admin area, so that I can pick Movies without typing details.
44. As an Admin, I want to search TMDB by title, so that I can schedule a Movie not on the now-playing list.
45. As an Admin, I want to create a Showtime by choosing Movie, Hall, date and start time, so that Customers can book it.
46. As an Admin, I want to see the computed end time (runtime plus 15-minute cleaning buffer) while creating a Showtime, so that I can plan the day.
47. As an Admin, I want creating an overlapping Showtime in the same Hall to be refused with a message naming the conflicting Showtime, so that I can fix the schedule.
48. As an Admin, I want back-to-back Showtimes that touch exactly at the buffer boundary to be allowed, so that I can pack the schedule tightly.
49. As an Admin, I want to be prevented from creating a Showtime in the past, so that the schedule stays sensible.
50. As an Admin, I want to see a schedule of all Showtimes per Hall per day, with a count of Confirmed Bookings for each, so that I can manage the Cinema.
51. As an Admin, I want to edit the start time or Hall of a Showtime with no Confirmed Bookings, so that I can correct mistakes.
52. As an Admin, I want to delete a Showtime with no Confirmed Bookings, so that I can remove mistakes.
53. As an Admin, I want edits and deletes of a Showtime with Confirmed Bookings to be refused with a clear message, so that Customers are never surprised.
54. As an Admin, I want a Movie's title, poster, runtime and release date saved when it is first scheduled, so that listings are fast and overlap checks have a runtime.
55. As an Admin, I want to be told when a TMDB Movie has no runtime yet and enter one manually, so that I can still schedule it.

### Platform

56. As the developer, I want all configuration (Supabase URL and keys, TMDB key, site URL) supplied via environment variables, so that the same build runs on both the Windows and Linux VMs.
57. As the developer, I want a seed script that creates the 3 Halls, their Seats, Seat Type prices and a first Admin account, so that a fresh Supabase project is usable in minutes.
58. As the developer, I want a README listing every environment variable and the setup steps, so that I can deploy manually to each VM.
59. As the developer, I want an ER diagram in the docs, so that I can present the data model in the assignment.
60. As the developer, I want the TMDB key never sent to the browser, so that it can't be stolen.

## Implementation Decisions

**Stack.** Next.js (App Router, TypeScript, Server Components and Server Actions), styled with the tasteskill design kit as the one system (tokens, grid, buttons, rows, forms, motion layer; see [UI design guide](ui-design.md)) and shadcn/ui only for behaviour primitives (AlertDialog, Popover + Calendar, Select, Sheet, toasts) restyled to its tokens; Tailwind only if its theme is set to the same tokens and spacing scale, Supabase cloud (Postgres, Auth, row-level security), TMDB v3 API. No OS-specific npm scripts; plain `next build` / `next start`. All times stored as `timestamptz` and displayed in Asia/Bangkok. Prices are whole THB integers.

**Modules.**

- **Booking operations (database functions)** — the single deep module holding every rule that must not be broken. Called by the website and the tests identically via the Supabase client (RPC). Interface:
  - `confirm_booking(showtime, seats[])` → Booking (id, Booking Code). Validates 1–8 Seats, all in the Showtime's Hall, Showtime not started, Customer signed in. Inserts the Booking and one row per Seat in a single transaction. Fails with a distinguishable "seat taken" error listing the taken Seats.
  - `cancel_booking(booking)` → Booking. Only the owning Customer; only while Confirmed; only while now < start − 1 hour. Marks the Booking Cancelled and frees its Seats.
  - `create_showtime(movie, hall, starts_at)`, `update_showtime(showtime, hall, starts_at)`, `delete_showtime(showtime)` — Admin only (checked via profile role). Snapshot Movie details on first use. Update and delete refused when Confirmed Bookings exist. Overlap enforced by the schema (below), surfaced as a distinguishable "overlap" error.
- **TMDB client** — server-only module wrapping the endpoints we use: now playing (region TH), upcoming (region TH), movie details with credits and videos, search. Responses cached with Next.js fetch revalidation. English language, region TH. Provides poster/backdrop URL building.
- **Pages** — home (Now Showing + Coming Soon), Movie detail with date strip and Showtimes, seat map, summary/Confirm, Booking confirmation, My Bookings, sign in / sign up, Admin schedule, Admin create/edit Showtime with TMDB picker.
- **Seed** — idempotent SQL/script creating Halls, Seats (row letter, number, Seat Type, grid position including aisle gaps), per-Hall Seat Type prices, and promoting a configured email to Admin.

**Schema (conceptual).**

- `profiles` — one per auth user; `role` ∈ {customer, admin}, default customer. Created by trigger on sign-up.
- `halls` — name, Normal price, Premium price.
- `seats` — hall, row letter, number, Seat Type, grid row/column for layout. Unique (hall, row, number).
- `movies` — TMDB id (primary key), title, poster path, runtime minutes, release date. Snapshot only.
- `showtimes` — movie, hall, starts_at, ends_at (= starts_at + runtime + 15 min, computed at write). Exclusion constraint on (hall, time range) so no two Showtimes in a Hall overlap; ranges are half-open so touching is allowed.
- `bookings` — Customer, Showtime, status ∈ {confirmed, cancelled}, Booking Code (unique, short, human-readable, unambiguous characters), total price, created_at, cancelled_at.
- `booking_seats` — booking, showtime (denormalised), seat, price at time of Booking. A partial unique index on (showtime, seat) **for active rows only** is the final guard that makes "first Confirm wins" true. Cancelling marks these rows inactive (or removes them) so the Seat is Available again while history remains on the Booking.

**Concurrency.** No seat hold. Correctness comes entirely from the unique index inside the `confirm_booking` transaction; a unique-violation is translated into the "seat taken" error. The seat map reads availability fresh on load and after a "seat taken" error; no realtime subscription is required.

**Security.** Row-level security on every table. Customers read Halls, Seats, Movies, Showtimes; read only their own Bookings and booking_seats; may not insert/update Bookings directly — only through the booking functions (security definer, checking `auth.uid()`). Seat availability for a Showtime is exposed via a function or view that reveals which Seats are taken but not who took them. Admin writes to Showtimes only through the Admin functions. The service-role key is used only by the seed script, never by the running site.

**Auth.** Supabase email + password, email confirmation disabled in the project settings. Session via the Supabase SSR helpers with middleware refreshing the session. Admin pages check the role server-side and the database functions check it again.

**Booking Code & QR.** Code generated in the database at Confirm. QR rendered client-side from the code; it encodes only the code.

**Cross-OS.** No reliance on shell features in scripts; seeds and tests run via Node/Supabase CLI commands that work on Windows and Linux.

## Testing Decisions

- **What makes a good test:** it exercises behaviour through the same public interface the website uses and asserts on outcomes a user or Admin would notice (Booking created, error kind, Seat available again), never on internal tables, SQL text or component internals.
- **One seam: the booking operations.** Tests call the database functions through the real Supabase client, signed in as real test users (two Customers and one Admin), against a **local Supabase stack started with the Supabase CLI (Docker)**. Each test run resets the database from migrations + seed.
- **Covered behaviour:**
  - First Confirm wins: two Customers Confirm overlapping Seats concurrently → exactly one succeeds, the other gets "seat taken" naming the shared Seats, and no partial Booking exists for the loser.
  - Confirm validation: 0 Seats and 9 Seats rejected; Seats from another Hall rejected; Showtime already started rejected.
  - Cancellation window: cancel at more than 1 hour before start succeeds and the Seats can then be Confirmed by another Customer; cancel within 1 hour rejected; cancelling another Customer's Booking rejected; cancelling twice rejected.
  - Overlap: a Showtime overlapping another in the same Hall rejected; same time in a different Hall allowed; back-to-back at exactly runtime + 15 minutes allowed.
  - Admin rules: Customer calling Admin functions rejected; delete/update of a Showtime with Confirmed Bookings rejected; delete of an empty Showtime allowed.
- **Not tested:** UI components, TMDB client, styling. Verified manually.
- **Tooling:** Vitest. No prior art in the repo (greenfield).
- Time-dependent cases (cancellation window, started Showtimes) are arranged by creating Showtimes at start times relative to now, not by mocking the clock.

## Out of Scope

- Real payments (Stripe, PromptPay) — Confirm is a fake pay button.
- Seat holds / reservation timers.
- Multiple cinemas or branches.
- Hall seat layout editor (layouts are seeded).
- Pair/couple seats; per-Showtime or weekend pricing.
- "No single gap" seat rule.
- Google or magic-link sign-in.
- Thai-language interface.
- Check-in / QR scanning at the door.
- Admin cancelling Showtimes that have Bookings ("Cancelled by cinema").
- Email notifications.
- Deployment automation — the developer deploys manually to the Windows and Linux AWS VMs.

## Further Notes

- TMDB terms: free key is non-commercial and requires attribution; the site shows the TMDB logo/notice in the footer.
- Runtimes for very new TMDB entries can be missing or zero; the Admin flow must ask for one in that case (story 55) because overlap checks depend on it.
- Candidate ADRs (not yet written, offered to the user): "first Confirm wins, no seat hold" and "TMDB is the source of truth for Movie details with a local snapshot".
- The issue tracker isn't configured; this spec lives in the repo. Run `/setup-matt-pocock-skills` to publish it as an issue.

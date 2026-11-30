# 01: Project skeleton and Customer sign-in

**What to build:** A visitor can sign up with email and password (no confirmation email), sign in, and sign out of the Movie Booking site. Every new sign-up becomes a Customer. The project is set up so later tickets can add pages, database functions and tests without further scaffolding. See [spec](../../../docs/spec.md) and [CONTEXT.md](../../../CONTEXT.md).

**Blocked by:** None (can start immediately).

**UI design:** follow the [UI design guide](../../../docs/ui-design.md) (tasteskill, kind *place*). This ticket sets up the one system everything else reuses.
- Copy the skill's kit (`system.css`, `system.js`, `motion/`) into the public folder and load it; paste the dealt `:root` tokens unchanged; load Zilla Slab + Rethink Sans from Google Fonts exactly as start.mjs prints the link; set `<html lang="en" data-type="place" data-radius="soft" data-buttons="block" data-motion>` and the `page-type`, `site-kind`, `page-kind` metas.
- Map the shadcn/ui theme onto the tokens; build Button, Card, Rows, Field from the one system (no shadcn Button variants).
- App shell: fixed `nav-cards` header (stack mark + Cinema name, nouns Movies / Visit / Bookings, *Sign in* word, **Book tickets** primary), full-screen sheet under 640, the phone bar (added with the home page in ticket 03), and the `footer-columns` footer on the page ground with the one TMDB + photo credits line.
- Sign in and Sign up: one column on the ground, h1 ("Sign in to book seats"), fields with visible labels, one full-width primary button ("Sign in", "Create account"), the other page as a `.link` under it. Errors under their own field on submit; one status line under the button. No card box, no modal.
- Head: title, description, og tags, `favicon.svg` from the stack mark, `theme-color` = `--p-bg`.

**Status:** done

- [x] Next.js (App Router, TypeScript) app styled with the design kit as the one system (no Tailwind; shadcn/Radix primitives are added by the first ticket that needs a dialog, popover or select, restyled to the tokens)
- [x] Supabase project structure with migrations; local Supabase via the Supabase CLI
- [x] All configuration via environment variables, with an example env file; no OS-specific npm scripts (must run on Windows and Linux)
- [x] `profiles` table with `role` (customer | admin, default customer), created automatically on sign-up; row-level security so a user can read only their own profile
- [x] Sign up, sign in and sign out pages using Supabase email + password; session refreshed via Supabase SSR helpers/middleware
- [x] Clear error on wrong password or existing email
- [x] Header shows signed-in state
- [x] Vitest harness that resets the local Supabase database from migrations + seed and can sign in as test users through the real Supabase client
- [x] Test: a new sign-up gets the customer role

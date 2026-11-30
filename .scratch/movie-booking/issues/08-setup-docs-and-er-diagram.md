# 08: Setup docs and ER diagram

**What to build:** The developer can take a fresh Supabase project and a fresh Windows or Linux VM and get the site running by following the README, and can present the data model with an ER diagram. See [spec](../../../docs/spec.md).

**Blocked by:** 06 — Cancellation; 07 — Admin manages the schedule

**UI design:** no new screens. README includes screenshots of the key screens at 1440 and 390 (home, Movie page, seat map, confirmation, My Bookings, Admin schedule), links to the [UI design guide](../../../docs/ui-design.md), reports the skill's gate line for the home page, and lists every stand-in photograph to replace, the assumed hours, the coined Cinema name's search and the `.example` contact.

**Status:** done

- [x] README: every environment variable with what it's for, Supabase project setup (including turning off email confirmation), running migrations and the seed, making the first Admin, running tests locally (Docker + Supabase CLI)
- [x] Build-and-run steps that work identically on Windows and Linux (Node version, `next build`, `next start`, port)
- [x] ER diagram of the 7 tables and their relationships (Mermaid in the docs)
- [x] Note on TMDB attribution and non-commercial key terms

As built: the README covers the Supabase cloud setup, Linux and Windows VM deployment (pm2 on both), every environment variable, the demo script, tests, the design gate result, working values and stand-ins, and troubleshooting. The VM steps are written from the Node, Next.js and Supabase CLI docs but were not run on a real VM. Also fixed on the way: the local-only Admin moved out of seed.sql into seeds/local-admin.sql so the cloud seed is safe; film pages no longer error without a TMDB key.

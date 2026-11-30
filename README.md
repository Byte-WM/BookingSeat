# Cinema: movie seat booking

A school project. A Next.js website where Customers pick a Showtime and book exact Seats in one Cinema, backed by Supabase (Postgres, Auth, row-level security). Movie details, posters, cast and trailers come from TMDB.

- Glossary: [CONTEXT.md](CONTEXT.md)
- Spec: [docs/spec.md](docs/spec.md)
- Data model and ER diagram: [docs/er-diagram.md](docs/er-diagram.md)
- UI design guide: [docs/ui-design.md](docs/ui-design.md)
- Tickets: `.scratch/movie-booking/issues/`

## Screens

| Screen | Desktop (1440) | Phone (390) |
|---|---|---|
| Home | [home-1440](docs/screenshots/home-1440.jpg) | [home-390](docs/screenshots/home-390.jpg) |
| Movie page | [movie-1440](docs/screenshots/movie-1440.jpg) | [movie-390](docs/screenshots/movie-390.jpg) |
| Seat map | [seat-map-1440](docs/screenshots/seat-map-1440.jpg) | [seat-map-390](docs/screenshots/seat-map-390.jpg) |
| Confirmation | [confirmation-1440](docs/screenshots/confirmation-1440.jpg) | [confirmation-390](docs/screenshots/confirmation-390.jpg) |
| Your bookings | [my-bookings-1440](docs/screenshots/my-bookings-1440.jpg) | [my-bookings-390](docs/screenshots/my-bookings-390.jpg) |
| Admin schedule | [admin-schedule-1440](docs/screenshots/admin-schedule-1440.jpg) | [admin-schedule-390](docs/screenshots/admin-schedule-390.jpg) |

![Home page at 1440](docs/screenshots/home-1440.jpg)
![Seat map at 1440](docs/screenshots/seat-map-1440.jpg)

## What's in it

- **Customers:** sign up and sign in with email and password; the main page lists Now Showing with a search by title; "Search all films" (`/search`) finds any film on TMDB, marking the ones showing here; open a Movie page with seven days of Showtimes per Hall, the trailer and the cast; choose 1 to 8 Seats on the seat map; confirm (the payment is simulated); get a Booking Code with a QR code; see their bookings; cancel up to an hour before.
- **Admins:** pick a film from TMDB's Thai "now playing" list or search; schedule it in a Hall; see each Hall's day with booked seats; move or delete Showtimes that have no bookings.
- **The rules live in the database:** first Confirm wins, no overlapping Showtimes, the cancellation window and Admin-only scheduling are enforced in Postgres functions and constraints (see [docs/er-diagram.md](docs/er-diagram.md)), so they hold whatever the website does.

## Requirements

- **Node.js 22 or newer** (Next.js 16 needs 20.9 or newer; 22 LTS is what this was built and tested on) and npm.
- **A Supabase project** (supabase.com, free tier) for the deployed site.
- **A TMDB API key or read access token** (themoviedb.org → Settings → API). The free key is for non-commercial use and needs the attribution the site already shows in its footer and on `/credits`.
- **For local development and tests only:** Docker Desktop, running.

## Environment variables

Set these in `.env.local` for local development, or `.env.production.local` on a server (both are git-ignored). `.env.example` lists them.

| Variable | Needed at | What it is |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | build and run | The Supabase project URL (Project Settings → API). Locally `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | build and run | The project's publishable key (Project Settings → API Keys). Safe in the browser: row-level security protects the data |
| `NEXT_PUBLIC_SITE_URL` | build and run | This site's own address, e.g. `http://203.0.113.10:3000` or `https://cinema.your-domain`. Used for share links |
| `TMDB_API_KEY` | run | Server only. TMDB v3 API key or v4 read access token. Without it, scheduled films still show (from the stored title, poster and runtime) but without backdrops, synopsis, cast or trailer, and the Admin picker shows a setup notice |

**`NEXT_PUBLIC_` values are baked in when you run `npm run build`** (Next.js inlines them into the browser code). Set them before building, and rebuild after changing them. `TMDB_API_KEY` is read when the server runs.

## 1. Set up the Supabase cloud project (once)

1. Create a project at supabase.com. Note its **project ref** (the id in its URL) and database password.
2. **Turn off email confirmation:** Authentication → Sign In / Providers → Email → switch off "Confirm email". (Sign-up then signs people straight in, as the site expects.)
3. **Set the site URL:** Authentication → URL Configuration → Site URL = your `NEXT_PUBLIC_SITE_URL`.
4. **Create the tables and functions** from this repo's migrations, from any machine with the repo and Node:

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --remote
   ```

   Do **not** add `--include-seed`: the seed config also contains a local-only Admin with a known password.
5. **Create the Halls and Seats:** open SQL Editor, paste the whole of `supabase/seed.sql` and run it (safe to run again). Never run `supabase/seeds/local-admin.sql` on the cloud project.
6. **Make yourself the Admin:** sign up on the deployed site, then in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'you@your-domain';
   ```

   Sign out and in again; "Admin" appears in the header.

Both VMs use this same Supabase project, so they show the same schedule and bookings.

## 2. Deploy on a Linux VM (Ubuntu 22.04 or 24.04)

```bash
# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git

# The code (clone your repository, or copy the project folder without node_modules and .next)
git clone <your-repo-url> lantern && cd lantern

# Settings: fill in the four variables
cp .env.example .env.production.local
nano .env.production.local

# Install and build (NEXT_PUBLIC_ values are baked in here)
npm ci
npm run build

# Run it, and keep it running across reboots
sudo npm install -g pm2
pm2 start npm --name lantern -- start -- -p 3000
pm2 save
pm2 startup        # run the command it prints
```

Then allow the port in. On AWS: the instance's security group → inbound rule TCP 3000 from your IP (or 0.0.0.0/0). If the VM runs `ufw`: `sudo ufw allow 3000/tcp`. Open `http://<public-ip>:3000`.

To update later: `git pull && npm ci && npm run build && pm2 restart lantern`.

## 3. Deploy on a Windows VM (Windows Server 2022 or Windows 11)

In PowerShell as Administrator:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Git.Git
```

Open a new PowerShell window (so `node` is on the path), then:

```powershell
git clone <your-repo-url> C:\lantern
```

```powershell
cd C:\lantern
```

```powershell
Copy-Item .env.example .env.production.local
```

```powershell
notepad .env.production.local
```

```powershell
npm ci
```

```powershell
npm run build
```

```powershell
npm start -- -p 3000
```

Allow the port through Windows Firewall:

```powershell
New-NetFirewallRule -DisplayName "Cinema" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
```

On AWS also add the inbound rule TCP 3000 to the instance's security group. Open `http://<public-ip>:3000`.

To keep it running after you log off or reboot, run it with pm2 (works on Windows too):

```powershell
npm install -g pm2 pm2-windows-startup
```

```powershell
pm2 start node_modules\next\dist\bin\next --name lantern -- start -p 3000
```

```powershell
pm2 save
```

```powershell
pm2-startup install
```

If `winget` isn't available (older Windows Server), install Node.js 22 LTS from nodejs.org and Git from git-scm.com instead.

## Fill the schedule

**Quickest, on the cloud project:** paste `supabase/demo-data.sql` into the Supabase SQL Editor and run it. It fills Halls and Seats, 8 current films with 7 days of showtimes, and demo Bookings for the first Customers who have signed up (sign up one to three accounts on the site first). Safe to run again.


An Admin schedules films at `/admin` → Create showtime. For a demo, this script fills the next seven days with TMDB's current Thai releases across the three Halls, through the same database rules:

```bash
node scripts/demo-schedule.mjs
```

It reads `.env.local`. Locally it signs in as the seeded Admin. Against the cloud project, put the cloud values in `.env.local` and pass your Admin login: `ADMIN_EMAIL=you@your-domain ADMIN_PASSWORD=... node scripts/demo-schedule.mjs` (PowerShell: set `$env:ADMIN_EMAIL` and `$env:ADMIN_PASSWORD` first).

## Develop locally

```bash
npm install
npx supabase start             # local Supabase in Docker: applies migrations and seeds
cp .env.example .env.local     # PowerShell: Copy-Item .env.example .env.local
```

Fill `.env.local` with the URL and publishable key `npx supabase status` prints, and your TMDB key, then:

```bash
node scripts/demo-schedule.mjs
npm run dev                    # http://localhost:3000
```

Local Admin (seeded from `supabase/seeds/local-admin.sql`, local stack only): `admin@lantern.test` / `admin-password-123`. Customers sign up on the site.

## Tests

```bash
npm test
```

39 tests call the database functions through the real Supabase client as real users: first Confirm wins (two Customers at once), Seat limits, the cancellation window, overlap rules, Admin-only access and row-level security. They run against the **local** stack only (they read it from `npx supabase status`) and **reset the local database before and after** the run, so no test data is left behind; run `node scripts/demo-schedule.mjs` again afterwards. `SKIP_DB_RESET=1 npm test` skips both resets.

## Design

The look follows [docs/ui-design.md](docs/ui-design.md). The main page is a plain film list with search (no landing page), so the design skill's landing-page gate no longer applies to it.

## Still to replace

- **Name and district:** the site is called "Cinema", and "Ari, Bangkok" is a working value; both are in `src/lib/site.ts`.
- **One stand-in photograph** from Wikimedia Commons (a hall's seat rows, Gilda, by JIP, CC BY-SA 4.0), credited on `/credits`. It only shows on a Movie page when TMDB has no backdrop.
- **Payment** is simulated: "Pay and confirm" books the seats without charging.

## Troubleshooting

- **`npm test` says local Supabase is not running:** start Docker Desktop, then `npx supabase start`.
- **No backdrops, synopsis or trailers, and the Admin picker asks for a TMDB key:** set `TMDB_API_KEY` and restart the server (no rebuild needed).
- **Sign-up says to confirm your email:** email confirmation is still on in the Supabase project (step 1.2).
- **Changed a `NEXT_PUBLIC_` value and nothing happened:** rebuild (`npm run build`) and restart.
- **Under `npm run dev`, the edit page of a booked showtime stays on "Loading"** (only when opened by URL; the schedule never links there). A dev-server quirk: the production build shows the notice correctly.
- **Test accounts ending in `.example` get a red dashed outline:** the design kit flags that domain on purpose; real addresses don't. The kit in `public/assets` is served as plain files; don't edit it.

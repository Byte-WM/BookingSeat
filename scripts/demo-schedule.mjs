// Fills the next seven days with demo Showtimes: TMDB's current Thai releases spread over the three Halls.
// Runs as the Admin through the same create_showtime function the Admin page uses, so every rule still applies.
//
//   node scripts/demo-schedule.mjs                     (local: the seeded admin@lantern.test)
//   ADMIN_EMAIL=you@x ADMIN_PASSWORD=... node scripts/demo-schedule.mjs   (any project)
//
// Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and TMDB_API_KEY from .env.local.
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const tmdbKey = process.env.TMDB_API_KEY;
if (!url || !key || !tmdbKey) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and TMDB_API_KEY in .env.local.");

async function tmdb(path, params = {}) {
  const u = new URL(`https://api.themoviedb.org/3${path}`);
  u.searchParams.set("language", "en-US");
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  const headers = { accept: "application/json" };
  if (tmdbKey.startsWith("eyJ")) headers.authorization = `Bearer ${tmdbKey}`;
  else u.searchParams.set("api_key", tmdbKey);
  const res = await fetch(u, { headers });
  if (!res.ok) throw new Error(`TMDB ${path}: ${res.status}`);
  return res.json();
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { error: signInError } = await supabase.auth.signInWithPassword({
  email: process.env.ADMIN_EMAIL ?? "admin@lantern.test",
  password: process.env.ADMIN_PASSWORD ?? "admin-password-123",
});
if (signInError) throw new Error(`Admin sign-in failed: ${signInError.message}`);

const { data: halls } = await supabase.from("halls").select("id, name").order("id");
const playing = (await tmdb("/movie/now_playing", { region: "TH" })).results.slice(0, 6);
const films = [];
for (const m of playing) {
  const d = await tmdb(`/movie/${m.id}`);
  films.push({ id: d.id, title: d.title, poster: d.poster_path, runtime: d.runtime > 0 ? d.runtime : 110, release: d.release_date || null });
}

// Bangkok date + time -> ISO instant.
const at = (date, hhmm) => new Date(`${date}T${hhmm}:00+07:00`).toISOString();
const bangkokDate = (offsetDays) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + offsetDays * 86_400_000));

let created = 0, skipped = 0;
for (let day = 0; day < 7; day++) {
  const date = bangkokDate(day);
  for (const [h, hall] of halls.entries()) {
    // Each Hall runs a few films back to back from 12:00, rotating which films it shows by day.
    let minutes = 12 * 60;
    for (let slot = 0; slot < 4; slot++) {
      const film = films[(day + h * 2 + slot) % films.length];
      const hhmm = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const { error } = await supabase.rpc("create_showtime", {
        p_movie_id: film.id, p_hall_id: hall.id, p_starts_at: at(date, hhmm),
        p_title: film.title, p_poster_path: film.poster, p_runtime: film.runtime, p_release_date: film.release,
      });
      if (error) skipped++; else created++;
      // Next start: after this film and its cleaning, rounded up to the next quarter hour.
      minutes = Math.ceil((minutes + film.runtime + 15) / 15) * 15;
      if (minutes > 23 * 60) break;
    }
  }
}
console.log(`Created ${created} showtimes; skipped ${skipped} (in the past or overlapping one already there).`);

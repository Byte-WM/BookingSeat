import "server-only";
import { createClient } from "@/lib/supabase/server";
import { bangkokToIso } from "@/lib/time";

// Reading the schedule. Anyone may read it (row-level security allows it); these run as the visitor.

export const BOOKING_WINDOW_DAYS = 7;

export type ScheduledMovie = {
  id: number;
  title: string;
  posterPath: string | null;
  runtime: number;
  releaseDate: string | null;
  showtimeCount: number;
  firstStartsAt: string;
};

export type ShowtimeRow = {
  id: number;
  startsAt: string;
  endsAt: string;
  hall: { id: number; name: string };
};

/** Now Showing: Movies with at least one Showtime that hasn't started, within the next seven days. Soonest first. */
export async function nowShowing(): Promise<ScheduledMovie[]> {
  const supabase = await createClient();
  const now = new Date();
  const until = new Date(now.getTime() + BOOKING_WINDOW_DAYS * 86_400_000);

  const { data, error } = await supabase
    .from("showtimes")
    .select("starts_at, movie:movies(id, title, poster_path, runtime, release_date)")
    .gt("starts_at", now.toISOString())
    .lt("starts_at", until.toISOString())
    .order("starts_at");
  if (error) throw new Error(`Could not read showtimes: ${error.message}`);

  const byMovie = new Map<number, ScheduledMovie>();
  for (const row of data ?? []) {
    const m = row.movie as unknown as { id: number; title: string; poster_path: string | null; runtime: number; release_date: string | null };
    const existing = byMovie.get(m.id);
    if (existing) existing.showtimeCount++;
    else byMovie.set(m.id, { id: m.id, title: m.title, posterPath: m.poster_path, runtime: m.runtime, releaseDate: m.release_date, showtimeCount: 1, firstStartsAt: row.starts_at });
  }
  return [...byMovie.values()];
}

/** A Movie's Showtimes on one Bangkok date that haven't started yet, earliest first. */
export async function showtimesOn(movieId: number, date: string): Promise<ShowtimeRow[]> {
  const supabase = await createClient();
  const from = new Date(Math.max(Date.now(), new Date(bangkokToIso(date, "00:00")).getTime())).toISOString();
  const to = new Date(new Date(bangkokToIso(date, "00:00")).getTime() + 86_400_000).toISOString();

  const { data, error } = await supabase
    .from("showtimes")
    .select("id, starts_at, ends_at, hall:halls(id, name)")
    .eq("movie_id", movieId)
    .gt("starts_at", from)
    .lt("starts_at", to)
    .order("starts_at");
  if (error) throw new Error(`Could not read showtimes: ${error.message}`);

  return (data ?? []).map((r) => ({ id: r.id, startsAt: r.starts_at, endsAt: r.ends_at, hall: r.hall as unknown as { id: number; name: string } }));
}

/** Which of the next seven Bangkok dates have Showtimes for this Movie. */
export async function datesWithShowtimes(movieId: number): Promise<Set<string>> {
  const supabase = await createClient();
  const now = new Date();
  const until = new Date(now.getTime() + BOOKING_WINDOW_DAYS * 86_400_000);
  const { data } = await supabase
    .from("showtimes")
    .select("starts_at")
    .eq("movie_id", movieId)
    .gt("starts_at", now.toISOString())
    .lt("starts_at", until.toISOString());
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });
  return new Set((data ?? []).map((r) => fmt.format(new Date(r.starts_at))));
}

/** A stored Movie (one that has been scheduled at least once), or null. */
export async function storedMovie(id: number) {
  const supabase = await createClient();
  const { data } = await supabase.from("movies").select("id, title, poster_path, runtime, release_date").eq("id", id).maybeSingle();
  return data;
}

export type MapSeat = {
  id: number;
  label: string;
  row: string;
  number: number;
  type: "normal" | "premium";
  gridRow: number;
  gridCol: number;
  price: number;
  taken: boolean;
};

/** Every Seat of a Showtime's Hall with its price and whether it is taken (never by whom). */
export async function seatMap(showtimeId: number): Promise<MapSeat[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("seat_map", { p_showtime_id: showtimeId });
  if (error) throw new Error(`Could not read the seat map: ${error.message}`);
  return (data as { seat_id: number; row_label: string; number: number; seat_type: "normal" | "premium"; grid_row: number; grid_col: number; price: number; taken: boolean }[]).map((s) => ({
    id: s.seat_id, label: `${s.row_label}${s.number}`, row: s.row_label, number: s.number, type: s.seat_type,
    gridRow: s.grid_row, gridCol: s.grid_col, price: s.price, taken: s.taken,
  }));
}

export type ShowtimeInfo = {
  id: number;
  startsAt: string;
  hall: { id: number; name: string };
  movie: { id: number; title: string; posterPath: string | null; runtime: number };
};

/** One Showtime with its Movie and Hall, or null. */
export async function showtimeInfo(id: number): Promise<ShowtimeInfo | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("showtimes")
    .select("id, starts_at, hall:halls(id, name), movie:movies(id, title, poster_path, runtime)")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const m = data.movie as unknown as { id: number; title: string; poster_path: string | null; runtime: number };
  return { id: data.id, startsAt: data.starts_at, hall: data.hall as unknown as { id: number; name: string }, movie: { id: m.id, title: m.title, posterPath: m.poster_path, runtime: m.runtime } };
}

/** Which of these Showtimes have no Seat left. */
export async function soldOut(showtimeIds: number[]): Promise<Set<number>> {
  if (!showtimeIds.length) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.rpc("showtime_availability", { p_showtime_ids: showtimeIds });
  return new Set(((data ?? []) as { showtime_id: number; capacity: number; taken: number }[]).filter((r) => r.taken >= r.capacity).map((r) => r.showtime_id));
}

/** The Halls with their Seat counts. */
export async function hallSummaries() {
  const supabase = await createClient();
  const { data } = await supabase.from("halls").select("id, name, seats(count)").order("id");
  return (data ?? []).map((h) => ({ id: h.id as number, name: h.name as string, seats: (h.seats as unknown as { count: number }[])[0]?.count ?? 0 }));
}

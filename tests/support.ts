import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { inject } from "vitest";

// Test helpers: real Supabase clients against the local stack, acting the way the website does.

const config = () => inject("supabase");

/** A client with no session, like a visitor's browser. */
export function anonClient(): SupabaseClient {
  const { url, publishableKey } = config();
  return createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** An all-powerful client for arranging test data only. The website never uses this key. */
export function serviceClient(): SupabaseClient {
  const { url, secretKey } = config();
  return createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The local Admin from supabase/seed.sql, signed in. */
export async function signInAdmin() {
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email: "admin@lantern.test", password: "admin-password-123" });
  if (error) throw new Error(`Admin sign-in failed: ${error.message}. Is the seed applied?`);
  return client;
}

/** Hall ids by name, from the seed. */
export async function hallIds() {
  const { data, error } = await anonClient().from("halls").select("id, name");
  if (error || !data) throw new Error(`Could not read Halls: ${error?.message}`);
  return Object.fromEntries(data.map((h) => [h.name, h.id])) as Record<string, number>;
}

/** A start time `days` from now at hh:mm UTC, as an ISO string. Each test uses its own day so tests never clash. */
export function at(days: number, hh: number, mm = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hh, mm, 0, 0);
  return d.toISOString();
}

let movieCounter = 0;

/** Schedules a fresh Showtime as the Admin (its own Movie id, so tests never clash) and returns its id and Seats. */
export async function newShowtime(hall = "Hall 3", startsAt?: string) {
  const admin = await signInAdmin();
  const halls = await hallIds();
  const movieId = 990000 + Date.now() % 9000 + movieCounter++;
  const { data, error } = await admin.rpc("create_showtime", {
    p_movie_id: movieId, p_hall_id: halls[hall], // A random slot 60 to 2,000 days out, so repeated runs without a reset never land on the same Hall time.
    p_starts_at: startsAt ?? at(60 + Math.floor(Math.random() * 1940), 3 * Math.floor(Math.random() * 7)),
    p_title: "Booking Test Film", p_poster_path: null, p_runtime: 90, p_release_date: null,
  });
  if (error) throw new Error(`Could not schedule: ${error.message}`);
  const { data: seats } = await anonClient().rpc("seat_map", { p_showtime_id: data.id });
  return { showtimeId: data.id as number, seats: seats as { seat_id: number; row_label: string; number: number; seat_type: string; price: number; taken: boolean }[] };
}

let counter = 0;

/** Signs up a brand-new user through the public sign-up and returns their signed-in client. */
export async function signUpNewUser(prefix = "customer") {
  const email = `${prefix}-${Date.now()}-${counter++}@test.example`;
  const password = "test-password-123";
  const client = anonClient();
  const { data, error } = await client.auth.signUp({ email, password });
  if (error || !data.user || !data.session) throw new Error(`Sign-up failed: ${error?.message ?? "no session"}`);
  return { client, user: data.user, email, password };
}

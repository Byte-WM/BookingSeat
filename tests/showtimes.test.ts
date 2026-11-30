import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, at, hallIds, signInAdmin, signUpNewUser } from "./support";

// A Movie as TMDB would describe it; 100 minutes, so a Showtime plus cleaning lasts 1h55.
const movie = { p_movie_id: 900001, p_title: "Test Film", p_poster_path: "/test.jpg", p_runtime: 100, p_release_date: "2026-11-01" };

let admin: SupabaseClient;
let halls: Record<string, number>;

beforeAll(async () => {
  admin = await signInAdmin();
  halls = await hallIds();
});

function schedule(client: SupabaseClient, hall: string, startsAt: string, extra: Partial<typeof movie> = {}) {
  return client.rpc("create_showtime", { ...movie, ...extra, p_hall_id: halls[hall], p_starts_at: startsAt });
}

describe("Admin schedules a Showtime", () => {
  it("creates a Showtime ending after the runtime plus 15 minutes' cleaning", async () => {
    const { data, error } = await schedule(admin, "Hall 1", at(10, 10));

    expect(error).toBeNull();
    expect(new Date(data.ends_at).getTime() - new Date(data.starts_at).getTime()).toBe((100 + 15) * 60_000);
  });

  it("keeps the Movie's details from the first scheduling and reuses them", async () => {
    await schedule(admin, "Hall 1", at(11, 10), { p_movie_id: 900002, p_title: "Kept Title", p_runtime: 90 });
    // A later call without details still works: the stored runtime is used.
    const { data, error } = await admin.rpc("create_showtime", { p_movie_id: 900002, p_hall_id: halls["Hall 2"], p_starts_at: at(11, 10) });

    expect(error).toBeNull();
    expect(new Date(data.ends_at).getTime() - new Date(data.starts_at).getTime()).toBe((90 + 15) * 60_000);
    const { data: stored } = await anonClient().from("movies").select("title, runtime").eq("id", 900002).single();
    expect(stored).toEqual({ title: "Kept Title", runtime: 90 });
  });

  it("refuses a Showtime that overlaps another in the same Hall, naming the clash", async () => {
    await schedule(admin, "Hall 1", at(12, 10));
    const { error } = await schedule(admin, "Hall 1", at(12, 11)); // 11:00 is inside 10:00 to 11:55

    expect(error?.code).toBe("BK003");
    expect(JSON.parse(error!.details)).toMatchObject({ title: "Test Film" });
  });

  it("allows the same time in a different Hall", async () => {
    await schedule(admin, "Hall 1", at(13, 10));
    const { error } = await schedule(admin, "Hall 2", at(13, 10));

    expect(error).toBeNull();
  });

  it("allows back-to-back Showtimes exactly at runtime plus 15 minutes", async () => {
    await schedule(admin, "Hall 3", at(14, 10));
    const { error } = await schedule(admin, "Hall 3", at(14, 11, 55));

    expect(error).toBeNull();
  });

  it("refuses one minute before the cleaning ends", async () => {
    await schedule(admin, "Hall 3", at(15, 10));
    const { error } = await schedule(admin, "Hall 3", at(15, 11, 54));

    expect(error?.code).toBe("BK003");
  });

  it("refuses a start time in the past", async () => {
    const { error } = await schedule(admin, "Hall 1", at(-1, 10));

    expect(error?.code).toBe("BK002");
  });

  it("asks for a runtime when the Movie is new and has none", async () => {
    const { error } = await schedule(admin, "Hall 1", at(16, 10), { p_movie_id: 900003, p_runtime: undefined });

    expect(error?.code).toBe("BK004");
  });

  it("refuses a Customer", async () => {
    const { client } = await signUpNewUser();
    const { error } = await schedule(client, "Hall 1", at(17, 10));

    expect(error?.code).toBe("BK001");
  });

  it("refuses a visitor who is not signed in", async () => {
    const { error } = await schedule(anonClient(), "Hall 1", at(18, 10));

    expect(error).not.toBeNull();
  });

  it("does not let anyone write Showtimes directly", async () => {
    const { error } = await admin.from("showtimes").insert({ movie_id: 900001, hall_id: halls["Hall 1"], starts_at: at(19, 10), ends_at: at(19, 12) });

    expect(error).not.toBeNull();
  });
});

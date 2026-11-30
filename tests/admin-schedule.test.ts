import { beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { anonClient, hallIds, newShowtime, signInAdmin, signUpNewUser } from "./support";

let admin: SupabaseClient;
let halls: Record<string, number>;

beforeAll(async () => {
  admin = await signInAdmin();
  halls = await hallIds();
});

// A random far-future instant on a quarter hour, away from every other test's slots.
const farSlot = () => {
  const d = new Date(Date.now() + (2100 + Math.floor(Math.random() * 3000)) * 86_400_000);
  d.setUTCHours(Math.floor(Math.random() * 20), 0, 0, 0);
  return d.toISOString();
};

async function withBooking() {
  const show = await newShowtime("Hall 3", farSlot());
  const { client } = await signUpNewUser();
  const { data } = await client.rpc("confirm_booking", { p_showtime_id: show.showtimeId, p_seat_ids: [show.seats[0].seat_id] });
  return { ...show, client, code: data[0].code as string };
}

describe("Admin manages the schedule", () => {
  it("moves an empty Showtime and recomputes its end from the runtime plus cleaning", async () => {
    const { showtimeId } = await newShowtime("Hall 3", farSlot());
    const to = farSlot();

    const { data, error } = await admin.rpc("update_showtime", { p_showtime_id: showtimeId, p_hall_id: halls["Hall 2"], p_starts_at: to });

    expect(error).toBeNull();
    expect(data.hall_id).toBe(halls["Hall 2"]);
    expect(new Date(data.ends_at).getTime() - new Date(to).getTime()).toBe((90 + 15) * 60_000);
  });

  it("refuses to move a Showtime into an overlap, naming the clash", async () => {
    const at = farSlot();
    await newShowtime("Hall 1", at);
    const { showtimeId } = await newShowtime("Hall 2", farSlot());

    const { error } = await admin.rpc("update_showtime", { p_showtime_id: showtimeId, p_hall_id: halls["Hall 1"], p_starts_at: at });

    expect(error?.code).toBe("BK003");
    expect(JSON.parse(error!.details)).toMatchObject({ title: "Booking Test Film" });
  });

  it("refuses to move or delete a Showtime with Confirmed Bookings", async () => {
    const { showtimeId } = await withBooking();

    const moved = await admin.rpc("update_showtime", { p_showtime_id: showtimeId, p_hall_id: halls["Hall 3"], p_starts_at: farSlot() });
    const deleted = await admin.rpc("delete_showtime", { p_showtime_id: showtimeId });

    expect(moved.error?.code).toBe("BK031");
    expect(deleted.error?.code).toBe("BK031");
    const { data } = await anonClient().from("showtimes").select("id").eq("id", showtimeId);
    expect(data).toHaveLength(1);
  });

  it("deletes an empty Showtime", async () => {
    const { showtimeId } = await newShowtime("Hall 3", farSlot());

    const { error } = await admin.rpc("delete_showtime", { p_showtime_id: showtimeId });

    expect(error).toBeNull();
    const { data } = await anonClient().from("showtimes").select("id").eq("id", showtimeId);
    expect(data).toEqual([]);
  });

  it("deletes a Showtime whose only Bookings were Cancelled", async () => {
    const { showtimeId, client, code } = await withBooking();
    await client.rpc("cancel_booking", { p_code: code });

    const { error } = await admin.rpc("delete_showtime", { p_showtime_id: showtimeId });

    expect(error).toBeNull();
  });

  it("counts booked Seats per Showtime on the Admin's schedule", async () => {
    const { showtimeId } = await withBooking();
    const { data: show } = await anonClient().from("showtimes").select("starts_at").eq("id", showtimeId).single();
    const from = new Date(new Date(show!.starts_at).getTime() - 60_000).toISOString();
    const to = new Date(new Date(show!.starts_at).getTime() + 60_000).toISOString();

    const { data, error } = await admin.rpc("admin_schedule", { p_from: from, p_to: to });

    expect(error).toBeNull();
    expect(data.find((r: { showtime_id: number }) => r.showtime_id === showtimeId)).toMatchObject({ booked_seats: 1, confirmed_bookings: 1 });
  });

  it("refuses a Customer on every Admin function", async () => {
    const { showtimeId } = await newShowtime("Hall 3", farSlot());
    const { client } = await signUpNewUser();

    const moved = await client.rpc("update_showtime", { p_showtime_id: showtimeId, p_hall_id: halls["Hall 3"], p_starts_at: farSlot() });
    const deleted = await client.rpc("delete_showtime", { p_showtime_id: showtimeId });
    const schedule = await client.rpc("admin_schedule", { p_from: new Date().toISOString(), p_to: farSlot() });

    expect(moved.error?.code).toBe("BK001");
    expect(deleted.error?.code).toBe("BK001");
    expect(schedule.error?.code).toBe("BK001");
  });
});

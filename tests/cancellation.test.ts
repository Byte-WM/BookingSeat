import { describe, expect, it } from "vitest";
import { anonClient, newShowtime, signUpNewUser } from "./support";

// Book `count` Seats for a new Customer on a Showtime starting at `startsAt` (default: far in the future).
async function bookedCustomer(startsAt?: string, hall = "Hall 3", count = 2) {
  const { showtimeId, seats } = await newShowtime(hall, startsAt);
  const customer = await signUpNewUser();
  const ids = seats.slice(0, count).map((s) => s.seat_id);
  const { data, error } = await customer.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: ids });
  if (error) throw new Error(error.message);
  return { ...customer, showtimeId, seatIds: ids, code: data[0].code as string };
}

const inMinutes = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

describe("Cancelling a Booking", () => {
  it("cancels more than an hour before and frees the Seats for someone else", async () => {
    const alice = await bookedCustomer();

    const { error } = await alice.client.rpc("cancel_booking", { p_code: alice.code });
    expect(error).toBeNull();

    const { data: booking } = await alice.client.from("bookings").select("status, cancelled_at").eq("code", alice.code).single();
    expect(booking!.status).toBe("cancelled");
    expect(booking!.cancelled_at).not.toBeNull();

    const bob = await signUpNewUser("bob");
    const rebook = await bob.client.rpc("confirm_booking", { p_showtime_id: alice.showtimeId, p_seat_ids: alice.seatIds });
    expect(rebook.error).toBeNull();
  });

  it("keeps the cancelled Booking's Seats in its history", async () => {
    const alice = await bookedCustomer();
    await alice.client.rpc("cancel_booking", { p_code: alice.code });

    const { data } = await alice.client.from("bookings").select("booking_seats(seat_id, active)").eq("code", alice.code).single();

    expect(data!.booking_seats).toHaveLength(2);
    expect(data!.booking_seats.every((s: { active: boolean }) => !s.active)).toBe(true);
  });

  it("refuses within the last hour before the Showtime", async () => {
    const alice = await bookedCustomer(inMinutes(45), "Hall 1");

    const { error } = await alice.client.rpc("cancel_booking", { p_code: alice.code });

    expect(error?.code).toBe("BK022");
    const { data: map } = await anonClient().rpc("seat_map", { p_showtime_id: alice.showtimeId });
    expect(map.filter((s: { taken: boolean }) => s.taken)).toHaveLength(2);
  });

  it("allows it just outside the hour", async () => {
    const alice = await bookedCustomer(inMinutes(62), "Hall 2");

    const { error } = await alice.client.rpc("cancel_booking", { p_code: alice.code });

    expect(error).toBeNull();
  });

  it("refuses another Customer's Booking without revealing it exists", async () => {
    const alice = await bookedCustomer();
    const bob = await signUpNewUser("bob");

    const { error } = await bob.client.rpc("cancel_booking", { p_code: alice.code });

    expect(error?.code).toBe("BK020");
    const { data } = await alice.client.from("bookings").select("status").eq("code", alice.code).single();
    expect(data!.status).toBe("confirmed");
  });

  it("refuses cancelling twice", async () => {
    const alice = await bookedCustomer();
    await alice.client.rpc("cancel_booking", { p_code: alice.code });

    const { error } = await alice.client.rpc("cancel_booking", { p_code: alice.code });

    expect(error?.code).toBe("BK021");
  });

  it("refuses a visitor who is not signed in", async () => {
    const alice = await bookedCustomer();

    const { error } = await anonClient().rpc("cancel_booking", { p_code: alice.code });

    expect(error).not.toBeNull();
  });
});

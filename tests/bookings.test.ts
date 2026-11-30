import { describe, expect, it } from "vitest";
import { anonClient, newShowtime, serviceClient, signUpNewUser } from "./support";

const label = (s: { row_label: string; number: number }) => `${s.row_label}${s.number}`;

describe("Confirming a Booking", () => {
  it("books the chosen Seats, prices them by Seat Type and returns a Booking Code", async () => {
    const { showtimeId, seats } = await newShowtime();
    const normal = seats.find((s) => s.seat_type === "normal")!;
    const premium = seats.find((s) => s.seat_type === "premium")!;
    const { client } = await signUpNewUser();

    const { data, error } = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [normal.seat_id, premium.seat_id] });

    expect(error).toBeNull();
    expect(data[0].code).toMatch(/^[A-Z0-9]{6}$/);
    const { data: booking } = await client.from("bookings").select("total_price, status").eq("id", data[0].booking_id).single();
    expect(booking).toEqual({ total_price: normal.price + premium.price, status: "confirmed" });
    const { data: map } = await anonClient().rpc("seat_map", { p_showtime_id: showtimeId });
    expect(map.filter((s: { taken: boolean }) => s.taken).map((s: { seat_id: number }) => s.seat_id).sort()).toEqual([normal.seat_id, premium.seat_id].sort());
  });

  it("gives a Seat to exactly one of two Customers confirming at the same moment", async () => {
    const { showtimeId, seats } = await newShowtime();
    const [a, b, c] = seats;
    const alice = await signUpNewUser("alice");
    const bob = await signUpNewUser("bob");

    // Both want B's seat: Alice asks for a+b, Bob for b+c, at once.
    const [ra, rb] = await Promise.all([
      alice.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [a.seat_id, b.seat_id] }),
      bob.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [b.seat_id, c.seat_id] }),
    ]);

    const results = [ra, rb];
    const winners = results.filter((r) => !r.error);
    const losers = results.filter((r) => r.error);
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    expect(losers[0].error!.code).toBe("BK014");
    expect(JSON.parse(losers[0].error!.details)).toEqual([label(b)]);

    // The loser keeps nothing: no partial Booking, and their other Seat is still free.
    const loser = ra.error ? alice : bob;
    const { data: theirs } = await loser.client.from("bookings").select("id");
    expect(theirs).toEqual([]);
    const loserOther = ra.error ? a : c;
    const { data: map } = await anonClient().rpc("seat_map", { p_showtime_id: showtimeId });
    expect(map.find((s: { seat_id: number }) => s.seat_id === loserOther.seat_id).taken).toBe(false);
  });

  it("returns the same Booking when the same Customer presses Confirm twice", async () => {
    const { showtimeId, seats } = await newShowtime();
    const { client } = await signUpNewUser();
    const ids = [seats[0].seat_id, seats[1].seat_id];

    const first = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: ids });
    const second = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [...ids].reverse() });

    expect(second.error).toBeNull();
    expect(second.data[0].code).toBe(first.data[0].code);
    const { data: all } = await client.from("bookings").select("id");
    expect(all).toHaveLength(1);
  });

  it("refuses no Seats and more than eight", async () => {
    const { showtimeId, seats } = await newShowtime();
    const { client } = await signUpNewUser();

    const none = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [] });
    const nine = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: seats.slice(0, 9).map((s) => s.seat_id) });

    expect(none.error?.code).toBe("BK011");
    expect(nine.error?.code).toBe("BK011");
  });

  it("refuses Seats from another Hall and a Seat listed twice", async () => {
    const { showtimeId, seats } = await newShowtime("Hall 3");
    const other = await newShowtime("Hall 2");
    const { client } = await signUpNewUser();

    const wrongHall = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id, other.seats[0].seat_id] });
    const twice = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id, seats[0].seat_id] });

    expect(wrongHall.error?.code).toBe("BK012");
    expect(twice.error?.code).toBe("BK012");
  });

  it("refuses a Showtime that has already started", async () => {
    const { showtimeId, seats } = await newShowtime();
    // Arrange a started Showtime directly (no rule allows scheduling one in the past).
    await serviceClient().from("showtimes").update({ starts_at: new Date(Date.now() - 60_000).toISOString(), ends_at: new Date(Date.now() + 3_600_000).toISOString() }).eq("id", showtimeId);
    const { client } = await signUpNewUser();

    const { error } = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id] });

    expect(error?.code).toBe("BK013");
  });

  it("refuses a visitor who is not signed in", async () => {
    const { showtimeId, seats } = await newShowtime();

    const { error } = await anonClient().rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id] });

    expect(error).not.toBeNull();
  });

  it("never shows a Customer who took a Seat", async () => {
    const { showtimeId, seats } = await newShowtime();
    const alice = await signUpNewUser("alice");
    await alice.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id] });
    const bob = await signUpNewUser("bob");

    const { data: bookings } = await bob.client.from("bookings").select("id").eq("showtime_id", showtimeId);
    const { data: claims } = await bob.client.from("booking_seats").select("seat_id").eq("showtime_id", showtimeId);

    expect(bookings).toEqual([]);
    expect(claims).toEqual([]);
  });

  it("reports a Showtime as sold out once every Seat is booked", async () => {
    const { showtimeId, seats } = await newShowtime("Hall 3");
    const { client } = await signUpNewUser();
    for (let i = 0; i < seats.length; i += 8) {
      const { error } = await client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: seats.slice(i, i + 8).map((s) => s.seat_id) });
      expect(error).toBeNull();
    }

    const { data } = await anonClient().rpc("showtime_availability", { p_showtime_ids: [showtimeId] });

    expect(data).toEqual([{ showtime_id: showtimeId, capacity: seats.length, taken: seats.length }]);
  });

  it("lists only the Customer's own Bookings, even when they know another's code", async () => {
    const { showtimeId, seats } = await newShowtime();
    const alice = await signUpNewUser("alice");
    const bob = await signUpNewUser("bob");
    const a = await alice.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[0].seat_id] });
    const b = await bob.client.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: [seats[1].seat_id] });

    const { data: bobs } = await bob.client.from("bookings").select("code");
    const { data: guessed } = await bob.client.from("bookings").select("id").eq("code", a.data[0].code);

    expect(bobs).toEqual([{ code: b.data[0].code }]);
    expect(guessed).toEqual([]);
  });

  it("does not let a Customer write Bookings directly", async () => {
    const { showtimeId } = await newShowtime();
    const { client, user } = await signUpNewUser();

    const { error } = await client.from("bookings").insert({ code: "AAAAAA", customer_id: user.id, showtime_id: showtimeId, total_price: 0 });

    expect(error).not.toBeNull();
  });
});

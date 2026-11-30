"use server";

import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ConfirmState = { status: string };

// Pay and confirm (the payment is simulated). The database decides who gets each Seat: the first Confirm wins.
export async function confirmBooking(_prev: ConfirmState, formData: FormData): Promise<ConfirmState> {
  const showtimeId = Number(formData.get("showtime"));
  const seatIds = String(formData.get("seats") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const back = `/showtimes/${showtimeId}`;

  if (!(await getViewer())) redirect(`/sign-in?next=${encodeURIComponent(`${back}/checkout?seats=${seatIds.join(",")}`)}`);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_booking", { p_showtime_id: showtimeId, p_seat_ids: seatIds });

  if (error) {
    switch (error.code) {
      case "BK014": {
        // Someone else was first: back to the map with the Seats still free kept chosen, the lost ones named.
        const taken: string[] = safeJson(error.details) ?? [];
        const { data: map } = await supabase.rpc("seat_map", { p_showtime_id: showtimeId });
        const free = ((map ?? []) as { seat_id: number; taken: boolean }[]).filter((s) => !s.taken).map((s) => s.seat_id);
        const keep = seatIds.filter((id) => free.includes(id));
        redirect(`${back}?seats=${keep.join(",")}&taken=${taken.join(",")}`);
      }
      case "BK013":
        return { status: "Not booked: this showtime has started. Pick another time." };
      case "BK011":
      case "BK012":
        return { status: "Not booked: choose 1 to 8 seats on the seat map again." };
      case "BK010":
        redirect(`/sign-in?next=${encodeURIComponent(`${back}/checkout?seats=${seatIds.join(",")}`)}`);
      default:
        return { status: "Not booked: the connection failed. Your seats are not held; try again." };
    }
  }

  const code = (data as { booking_id: number; code: string }[])[0].code;
  redirect(`/bookings/${code}?new=1`);
}

function safeJson(s: string | undefined) {
  try {
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

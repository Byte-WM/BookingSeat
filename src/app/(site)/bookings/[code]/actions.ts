"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CancelState = { status: string };

// Cancel a Booking. The database checks the owner, the status and the one-hour window again.
export async function cancelBooking(_prev: CancelState, formData: FormData): Promise<CancelState> {
  const code = String(formData.get("code") ?? "").toUpperCase();
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_booking", { p_code: code });

  if (error) {
    switch (error.code) {
      case "BK022":
        return { status: "Not cancelled: cancelling closed one hour before the showtime." };
      case "BK021":
        redirect(`/bookings/${code}`);
      case "BK020":
        return { status: "Not cancelled: this booking isn't on your account." };
      default:
        return { status: "Not cancelled: the connection failed. Your booking still stands; try again." };
    }
  }
  redirect(`/bookings/${code}?cancelled=1`);
}

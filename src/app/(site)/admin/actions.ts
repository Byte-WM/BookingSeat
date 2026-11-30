"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { status: string };

// Delete a Showtime (ticket 07). The database refuses one with Confirmed Bookings.
export async function deleteShowtime(_prev: DeleteState, formData: FormData): Promise<DeleteState> {
  await requireAdmin("/admin");
  const id = Number(formData.get("showtime"));
  const date = String(formData.get("date") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_showtime", { p_showtime_id: id });

  if (error) {
    if (error.code === "BK031") return { status: "Not deleted: this showtime has bookings now." };
    if (error.code !== "BK030") return { status: "Not deleted: the connection failed. Try again." };
  }
  redirect(`/admin?date=${date}&deleted=1`);
}

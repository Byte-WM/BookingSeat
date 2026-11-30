"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { movieDetails } from "@/lib/tmdb";
import { bangkokToIso, formatDay, formatTime } from "@/lib/time";
import type { ShowtimeFormState } from "./rules";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function createShowtime(prev: ShowtimeFormState, formData: FormData): Promise<ShowtimeFormState> {
  await requireAdmin("/admin/showtimes/new");

  const movieId = Number(formData.get("movie"));
  const hallId = Number(formData.get("hall"));
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const runtimeRaw = String(formData.get("runtime") ?? "").trim();
  const values = { hall: String(hallId || ""), date, time: "", runtime: runtimeRaw };

  const errors: ShowtimeFormState["errors"] = {};
  if (!Number.isInteger(movieId) || movieId <= 0) return { ...prev, errors: {}, status: "Choose a film first.", values };
  if (!hallId) errors.hall = "Choose the Hall.";
  if (!DATE.test(date)) errors.date = "Choose the date.";
  if (!TIME.test(time)) errors.time = "Write the start time as hours and minutes, like 19:30.";

  const movie = await movieDetails(movieId);
  if (!movie) return { ...prev, errors: {}, status: "Not created: TMDB did not answer for this film. Try again.", values: { ...values, time } };

  let runtime = movie.runtime;
  if (!runtime) {
    const n = Number(runtimeRaw);
    if (!Number.isInteger(n) || n <= 0 || n > 600) errors.runtime = "Write the runtime in whole minutes, like 118.";
    else runtime = n;
  }
  if (Object.keys(errors).length) return invalid(errors, { ...values, time });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_showtime", {
    p_movie_id: movie.id,
    p_hall_id: hallId,
    p_starts_at: bangkokToIso(date, time),
    p_title: movie.title,
    p_poster_path: movie.posterPath,
    p_runtime: runtime,
    p_release_date: movie.releaseDate,
  });

  if (error) {
    const keep = { ...values, time };
    switch (error.code) {
      case "BK002":
        return invalid({ time: "Choose a start time in the future." }, keep);
      case "BK003": {
        const clash = parseClash(error.details);
        return invalid({ time: clash ? `Overlaps ${clash.title} in this Hall, ${formatTime(clash.starts_at)} to ${formatTime(clash.ends_at)}.` : "Overlaps another showtime in this Hall." }, keep);
      }
      case "BK004":
        return invalid({ runtime: "Write the runtime in whole minutes, like 118." }, keep);
      case "BK005":
        return invalid({ hall: "Choose the Hall." }, keep);
      case "BK001":
        return { errors: {}, status: "Not created: only Admins can schedule showtimes.", values: keep };
      default:
        return { errors: {}, status: "Not created: the connection failed. Try again.", values: keep };
    }
  }

  const hall = await supabase.from("halls").select("name").eq("id", hallId).single();
  // Keep the film and Hall chosen for quick repeat scheduling; clear the time.
  return {
    errors: {},
    status: `Showtime created: ${movie.title}, ${hall.data?.name ?? "Hall"}, ${formatDay(data.starts_at)} at ${formatTime(data.starts_at)}.`,
    values,
    created: Date.now(),
  };
}

function invalid(errors: ShowtimeFormState["errors"], values: ShowtimeFormState["values"]): ShowtimeFormState {
  const n = Object.keys(errors).length;
  return { errors, values, status: n === 1 ? "1 field to fix." : `${n} fields to fix.` };
}

function parseClash(details: string | undefined): { title: string; starts_at: string; ends_at: string } | null {
  try {
    return details ? JSON.parse(details) : null;
  } catch {
    return null;
  }
}

// Move an existing Showtime (ticket 07). Refused by the database when it has Confirmed Bookings.
export async function updateShowtime(prev: ShowtimeFormState, formData: FormData): Promise<ShowtimeFormState> {
  const showtimeId = Number(formData.get("showtime"));
  await requireAdmin(`/admin/showtimes/${showtimeId}/edit`);

  const hallId = Number(formData.get("hall"));
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const values = { hall: String(hallId || ""), date, time, runtime: "" };

  const errors: ShowtimeFormState["errors"] = {};
  if (!hallId) errors.hall = "Choose the Hall.";
  if (!DATE.test(date)) errors.date = "Choose the date.";
  if (!TIME.test(time)) errors.time = "Write the start time as hours and minutes, like 19:30.";
  if (Object.keys(errors).length) return invalid(errors, values);

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_showtime", { p_showtime_id: showtimeId, p_hall_id: hallId, p_starts_at: bangkokToIso(date, time) });

  if (error) {
    switch (error.code) {
      case "BK002":
        return invalid({ time: "Choose a start time in the future." }, values);
      case "BK003": {
        const clash = parseClash(error.details);
        return invalid({ time: clash ? `Overlaps ${clash.title} in this Hall, ${formatTime(clash.starts_at)} to ${formatTime(clash.ends_at)}.` : "Overlaps another showtime in this Hall." }, values);
      }
      case "BK005":
        return invalid({ hall: "Choose the Hall." }, values);
      case "BK031":
        return { errors: {}, status: "Not saved: this showtime has bookings now, so it can't change.", values };
      case "BK030":
        return { errors: {}, status: "Not saved: this showtime no longer exists.", values };
      default:
        return { errors: {}, status: "Not saved: the connection failed. Try again.", values };
    }
  }
  redirect(`/admin?date=${date}`);
}

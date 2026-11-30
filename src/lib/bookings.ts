import "server-only";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";

export type BookingDetail = {
  id: number;
  code: string;
  status: "confirmed" | "cancelled";
  totalPrice: number;
  createdAt: string;
  cancelledAt: string | null;
  showtime: { id: number; startsAt: string; hall: string };
  movie: { id: number; title: string; posterPath: string | null };
  seats: { label: string; type: "normal" | "premium"; price: number }[];
};

const SELECT =
  "id, code, status, total_price, created_at, cancelled_at, showtime:showtimes(id, starts_at, hall:halls(name), movie:movies(id, title, poster_path)), booking_seats(price, seat_type, seat:seats(row_label, number, grid_row, grid_col))";

type Raw = {
  id: number; code: string; status: "confirmed" | "cancelled"; total_price: number; created_at: string; cancelled_at: string | null;
  showtime: { id: number; starts_at: string; hall: { name: string }; movie: { id: number; title: string; poster_path: string | null } };
  booking_seats: { price: number; seat_type: "normal" | "premium"; seat: { row_label: string; number: number; grid_row: number; grid_col: number } }[];
};

function toDetail(r: Raw): BookingDetail {
  return {
    id: r.id, code: r.code, status: r.status, totalPrice: r.total_price, createdAt: r.created_at, cancelledAt: r.cancelled_at,
    showtime: { id: r.showtime.id, startsAt: r.showtime.starts_at, hall: r.showtime.hall.name },
    movie: { id: r.showtime.movie.id, title: r.showtime.movie.title, posterPath: r.showtime.movie.poster_path },
    seats: [...r.booking_seats]
      .sort((a, b) => a.seat.grid_row - b.seat.grid_row || a.seat.grid_col - b.seat.grid_col)
      .map((s) => ({ label: `${s.seat.row_label}${s.seat.number}`, type: s.seat_type, price: s.price })),
  };
}

/** The signed-in Customer's Booking with this code, or null (row-level security hides everyone else's). */
export async function bookingByCode(code: string): Promise<BookingDetail | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("bookings").select(SELECT).eq("code", code).maybeSingle();
  return data ? toDetail(data as unknown as Raw) : null;
}

/** All of the signed-in Customer's Bookings, newest first. */
export async function myBookings(): Promise<BookingDetail[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("bookings").select(SELECT).order("created_at", { ascending: false });
  return ((data ?? []) as unknown as Raw[]).map(toDetail);
}

/** The Booking Code as an SVG QR code (it encodes the code only). */
export async function qrSvg(code: string) {
  return QRCode.toString(code, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2a1d17", light: "#ffffff" } });
}

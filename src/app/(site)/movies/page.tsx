import { redirect } from "next/navigation";

// The film list now lives on the main page; keep old links working.
export default function MoviesPage() {
  redirect("/");
}

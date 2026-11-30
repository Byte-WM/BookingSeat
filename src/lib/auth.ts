import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Viewer = { id: string; email: string; role: "customer" | "admin" } | null;

// Who is looking at the page: the signed-in user and their role, or null. Read once per request.
export const getViewer = cache(async function getViewer(): Promise<Viewer> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  return { id: data.user.id, email: data.user.email ?? "", role: profile?.role ?? "customer" };
});

/** For Admin pages and actions: the signed-in Admin, or a redirect (to sign in, or home for a Customer).
 *  The database checks the role again on every write. */
export async function requireAdmin(path: string) {
  const viewer = await getViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  if (viewer.role !== "admin") redirect("/");
  return viewer;
}

// Only allow redirects back to a path on this site, never to another host.
export function safeNext(value: FormDataEntryValue | string | null | undefined): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

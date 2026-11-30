import Link from "next/link";
import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { SITE } from "@/lib/site";
import { signOut } from "@/app/(site)/(auth)/actions";

// The fixed nav-cards header (docs/ui-design.md, section 4). The skip link comes first; the one filled
// button is the main action, Book tickets. The menu panels with picture cards arrive with ticket 03.
// The parts that depend on who is signed in stream in behind Suspense; the rest is the static shell.
export function SiteHeader() {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">Skip to content</a>
        <Link className="nav__logo" href="/">
          <span className="mark" data-mark="stack" aria-hidden="true" />
          {SITE.name}
        </Link>
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item"><Link className="nav__link" href="/">Now showing</Link></div>
          <div className="nav__item"><Link className="nav__link" href="/search">Search all films</Link></div>
          <Suspense fallback={null}><ViewerLinks /></Suspense>
        </nav>
        <div className="nav__actions">
          <Suspense fallback={null}><ViewerAction /></Suspense>
          <Link className="btn btn--primary" href="/">Book tickets</Link>
        </div>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
    </header>
  );
}

async function ViewerLinks() {
  const viewer = await getViewer();
  return (
    <>
      {viewer && <div className="nav__item"><Link className="nav__link" href="/bookings">Bookings</Link></div>}
      {viewer?.role === "admin" && <div className="nav__item"><Link className="nav__link" href="/admin">Admin</Link></div>}
    </>
  );
}

async function ViewerAction() {
  const viewer = await getViewer();
  if (!viewer) return <Link className="nav__link" href="/sign-in">Sign in</Link>;
  return (
    <form action={signOut}>
      <span className="nav__who">{viewer.email}</span>
      <button className="nav__link" type="submit">Sign out</button>
    </form>
  );
}

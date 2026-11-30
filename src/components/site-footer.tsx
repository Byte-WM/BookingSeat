import Link from "next/link";
import { SITE } from "@/lib/site";

// The footer on every page: the name and one line, the link columns, then the legal row with the one credits line.
// TMDB's required notice lives here.
async function FooterLinks() {
  "use cache";
  return (
    <>
      <div className="grid">
        <div className="span-4 stack-4">
          <Link className="nav__logo" href="/"><span className="mark" data-mark="stack" aria-hidden="true" />{SITE.name}</Link>
          <p className="footer__lede">Pick your film, your time and your exact seats.</p>
        </div>
        <div className="span-2 start-9 footer__col">
          <h3>Films</h3>
          <ul><li><Link href="/">Now showing</Link></li><li><Link href="/search">Search all films</Link></li></ul>
        </div>
        <div className="span-2 footer__col">
          <h3>Account</h3>
          <ul><li><Link href="/bookings">Bookings</Link></li><li><Link href="/sign-in">Sign in</Link></li></ul>
        </div>
      </div>
      <div className="footer__legal">
        <span>&copy; {new Date().getFullYear()} {SITE.name}</span>
        <span className="credits">
          Film data and images from <a href="https://www.themoviedb.org/">TMDB</a>; this product uses the TMDB API but is not endorsed or certified by TMDB.
          {" "}<Link href="/credits">Credits</Link>.
        </span>
      </div>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer footer--plain">
      <div className="wrap">
        <FooterLinks />
      </div>
    </footer>
  );
}

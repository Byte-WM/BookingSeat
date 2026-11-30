import type { Metadata } from "next";
import { PHOTOS } from "@/lib/site";

export const metadata: Metadata = { title: "Credits", description: "Where the site's photographs and film data come from." };

// The credits list the footer's one credits line links to (design rule: no captions, credits in one place).
export default function CreditsPage() {
  return (
    <section className="section--auto" aria-labelledby="credits-h">
      <div className="wrap">
       <div className="stack-6 credits-page">
        <h1 id="credits-h" className="t-h1">Credits</h1>
        <h2 className="t-h3">Film data</h2>
        <p>
          Film titles, posters, backdrops, cast and trailers come from <a className="link" href="https://www.themoviedb.org/">TMDB</a>.
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <h2 className="t-h3">Photographs</h2>
        <ul className="rows">
          {Object.values(PHOTOS).map((p) => (
            <li key={p.src}>
              <span className="rows__name">
                <a className="link" href={p.page}>{p.alt}</a>
              </span>
              <span className="rows__value">
                {p.by}, <a className="link" href={p.licenceUrl}>{p.licence}</a>
              </span>
            </li>
          ))}
        </ul>
       </div>
      </div>
    </section>
  );
}

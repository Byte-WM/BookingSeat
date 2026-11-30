import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PosterCard } from "@/components/poster-card";
import { nowShowing } from "@/lib/schedule";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Now showing · ${SITE.name}` },
  description: "Films showing this week. Search by title and book your seats.",
};

type Search = { q?: string };

// The main page: the Now Showing films and a search by title. No landing sections.
export default function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <section className="section--auto" aria-labelledby="now-showing-h" id="now-showing">
      <div className="wrap">
        <div className="head-row">
          <h1 id="now-showing-h" className="t-h1">Now showing</h1>
          <p>Films with showtimes in the next seven days. <Link className="link" href="/search">Search all films</Link></p>
        </div>
        <Suspense fallback={<SearchForm query="" />}>
          <Films searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

function SearchForm({ query }: { query: string }) {
  return (
    <form method="get" action="/" role="search" className="film-search">
      <label htmlFor="q">Search films</label>
      <div className="film-search__row">
        <input id="q" name="q" type="search" defaultValue={query} autoComplete="off" />
        <button className="btn btn--primary" type="submit">Search</button>
      </div>
    </form>
  );
}

async function Films({ searchParams }: { searchParams: Promise<Search> }) {
  const query = ((await searchParams).q ?? "").trim();
  const all = await nowShowing();
  const needle = query.toLocaleLowerCase();
  const films = needle ? all.filter((f) => f.title.toLocaleLowerCase().includes(needle)) : all;

  return (
    <>
      <SearchForm query={query} />
      {query && (
        <p className="film-search__summary" role="status">
          {films.length === 0
            ? `No films showing here match “${query}”.`
            : `${films.length} ${films.length === 1 ? "film matches" : "films match"} “${query}”.`}{" "}
          <Link className="link" href="/">Show all films</Link>
          {films.length === 0 && (
            <>
              {" "}or <Link className="link" href={`/search?q=${encodeURIComponent(query)}`}>search all films for “{query}”</Link>
            </>
          )}
        </p>
      )}
      {all.length === 0 ? (
        <p className="t-lead">No showtimes scheduled yet.</p>
      ) : (
        films.length > 0 && (
          <ul className="poster-grid">
            {films.map((f, i) => (
              <li key={f.id}>
                <PosterCard
                  id={f.id}
                  title={f.title}
                  posterPath={f.posterPath}
                  meta={`${f.runtime} min · ${f.showtimeCount} ${f.showtimeCount === 1 ? "showtime" : "showtimes"}`}
                  priority={i < 4}
                />
              </li>
            ))}
          </ul>
        )
      )}
    </>
  );
}

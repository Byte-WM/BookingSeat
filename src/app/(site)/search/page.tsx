import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PosterCard } from "@/components/poster-card";
import { nowShowing } from "@/lib/schedule";
import { searchMovies, tmdbConfigured } from "@/lib/tmdb";

export const metadata: Metadata = {
  title: "Search all films",
  description: "Search every film on TMDB, including ones not showing at the cinema.",
};

type Search = { q?: string };

// Search any film on TMDB, not only the ones showing here. Films with showtimes this week are marked.
export default function SearchPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <section className="section--auto" aria-labelledby="search-h">
      <div className="wrap">
        <div className="head-row">
          <h1 id="search-h" className="t-h1">Search all films</h1>
          <p>
            Any film on TMDB, including ones not showing here. <Link className="link" href="/">Now showing</Link>
          </p>
        </div>
        <Suspense fallback={<SearchForm query="" />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

function SearchForm({ query }: { query: string }) {
  return (
    <form method="get" action="/search" role="search" className="film-search">
      <label htmlFor="q">Film title</label>
      <div className="film-search__row">
        <input id="q" name="q" type="search" defaultValue={query} autoComplete="off" />
        <button className="btn btn--primary" type="submit">Search</button>
      </div>
    </form>
  );
}

async function Results({ searchParams }: { searchParams: Promise<Search> }) {
  const query = ((await searchParams).q ?? "").trim();

  if (!tmdbConfigured()) {
    return (
      <>
        <SearchForm query={query} />
        <p className="t-lead">Searching all films needs a TMDB key on the server. You can still search the films <Link className="link" href="/">showing here</Link>.</p>
      </>
    );
  }
  if (!query) {
    return (
      <>
        <SearchForm query="" />
        <p className="muted">Type a title to search every film on TMDB.</p>
      </>
    );
  }

  const [found, showing] = await Promise.all([searchMovies(query).catch(() => null), nowShowing()]);
  const here = new Set(showing.map((f) => f.id));

  return (
    <>
      <SearchForm query={query} />
      {found === null ? (
        <p role="status">TMDB did not answer. Try again in a moment.</p>
      ) : found.length === 0 ? (
        <p role="status">No films on TMDB match “{query}”.</p>
      ) : (
        <>
          <p className="film-search__summary" role="status">
            {found.length} {found.length === 1 ? "film" : "films"} on TMDB for “{query}”. Films marked “Showing here” have showtimes here this week.
          </p>
          <ul className="poster-grid">
            {found.slice(0, 20).map((f) => {
              const year = f.releaseDate?.slice(0, 4);
              const meta = [here.has(f.id) ? "Showing here" : null, year].filter(Boolean).join(" · ");
              return (
                <li key={f.id}>
                  <PosterCard id={f.id} title={f.title} posterPath={f.posterPath} meta={meta || undefined} />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

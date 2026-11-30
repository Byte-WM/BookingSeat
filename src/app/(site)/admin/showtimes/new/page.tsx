import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { imageUrl, movieDetails, nowPlaying, searchMovies, tmdbConfigured, type TmdbMovie } from "@/lib/tmdb";
import { todayInBangkok } from "@/lib/time";
import { ShowtimeForm } from "./showtime-form";

export const metadata: Metadata = { title: "Create showtime", description: "Schedule a film in a Hall." };

type Search = { q?: string; movie?: string };

// Picker left (search field over a poster grid), form right (docs/ui-design.md; ticket 02).
export default function NewShowtimePage({ searchParams }: PageProps<"/admin/showtimes/new">) {
  return (
    <section>
      <div className="wrap stack-6">
        <div className="section-head--split">
          <h1 className="t-h1">Create showtime</h1>
          <Link className="link" href="/admin">Back to schedule</Link>
        </div>
        <Suspense fallback={<p className="muted">Loading films</p>}>
          <Body searchParams={searchParams as Promise<Search>} />
        </Suspense>
      </div>
    </section>
  );
}

async function Body({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin("/admin/showtimes/new");

  if (!tmdbConfigured()) {
    return (
      <div className="notice measure stack-4">
        <h2 className="t-h3">Add your TMDB key to pick films</h2>
        <p>Films come from TMDB. Put your TMDB API key or read access token in <code>TMDB_API_KEY</code> in <code>.env.local</code>, then restart the site.</p>
      </div>
    );
  }

  const { q = "", movie } = await searchParams;
  const query = q.trim();
  const selectedId = Number(movie) || null;

  const supabase = await createClient();
  const [films, selected, halls] = await Promise.all([
    (query ? searchMovies(query) : nowPlaying()).catch(() => null),
    selectedId ? movieDetails(selectedId) : Promise.resolve(null),
    supabase.from("halls").select("id, name, seats(count)").order("id"),
  ]);

  const hallOptions = (halls.data ?? []).map((h) => ({
    id: h.id as number,
    name: h.name as string,
    seats: (h.seats as unknown as { count: number }[])[0]?.count ?? 0,
  }));

  return (
    <div className="grid grid--top">
      <div className="span-6 stack-5">
        <form method="get" className="picker__search" role="search">
          <div className="field">
            <label htmlFor="q">Search TMDB</label>
            <div className="picker__row">
              <input id="q" name="q" type="search" defaultValue={query} placeholder="Film title" />
              <button className="btn btn--secondary" type="submit">Search</button>
            </div>
          </div>
          {selectedId && <input type="hidden" name="movie" value={selectedId} />}
        </form>
        <p className="t-label">{query ? `Results for “${query}”` : "Now playing in Thailand"}</p>
        <MovieGrid films={films} query={query} selectedId={selectedId} />
      </div>

      {/* On a phone the chosen film's form comes first, so a tap on a poster doesn't leave it far below. */}
      <div className={`span-6 start-7${selected ? " schedule-col--chosen" : ""}`}>
        <div className="schedule-panel">
          {selected ? (
            <ShowtimeForm
              key={selected.id}
              movie={{ id: selected.id, title: selected.title, posterUrl: imageUrl(selected.posterPath, "w185"), runtime: selected.runtime }}
              halls={hallOptions}
              today={todayInBangkok()}
            />
          ) : (
            <p className="t-lead">Pick a film on the left to schedule it.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function MovieGrid({ films, query, selectedId }: { films: TmdbMovie[] | null; query: string; selectedId: number | null }) {
  if (!films) return <p>TMDB did not answer. Reload the page to try again.</p>;
  if (!films.length) return <p>No films match “{query}”. Try another title.</p>;

  return (
    <ul className="picker__grid">
      {films.slice(0, 18).map((f) => {
        const href = `/admin/showtimes/new?${new URLSearchParams({ ...(query ? { q: query } : {}), movie: String(f.id) })}`;
        const poster = imageUrl(f.posterPath, "w342");
        const year = f.releaseDate?.slice(0, 4);
        return (
          <li key={f.id}>
            <Link className="picker__item" href={href} aria-current={f.id === selectedId ? "true" : undefined} scroll={false}>
              <span className="m-zoom picker__poster">
                {poster ? <Image suppressHydrationWarning src={poster} alt="" width={342} height={513} sizes="(max-width: 639px) 33vw, 180px" /> : <span className="poster-fallback">{f.title}</span>}
              </span>
              <span className="picker__title">{f.title}</span>
              {year && <span className="muted t-small">{year}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KitHeading } from "@/components/kit-heading";
import { Suspense } from "react";
import { BOOKING_WINDOW_DAYS, datesWithShowtimes, showtimesOn, soldOut, storedMovie } from "@/lib/schedule";
import { PHOTOS } from "@/lib/site";
import { imageUrl, moviePage, tmdbConfigured, type TmdbMoviePage } from "@/lib/tmdb";
import { formatTime, todayInBangkok } from "@/lib/time";

type Params = { id: string };
type Search = { date?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const id = Number((await params).id);
  const movie = Number.isInteger(id) && tmdbConfigured() ? await moviePage(id).catch(() => null) : null;
  return movie ? { title: movie.title, description: movie.overview.slice(0, 155) || `Showtimes for ${movie.title}.` } : { title: "Film" };
}

// The Movie page (ticket 03): the place hero with the Movie's backdrop, its details, the next seven days of
// Showtimes per Hall, the trailer and the cast.
export default function MoviePage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<section className="section--auto"><div className="wrap"><p className="muted">Loading film</p></div></section>}>
      <Body params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  // Without a TMDB key the page still works from the stored Movie (title, poster, runtime), without the extras.
  const [movie, stored] = await Promise.all([tmdbConfigured() ? moviePage(id) : Promise.resolve(null), storedMovie(id)]);
  if (!movie && !stored) notFound();

  const title = movie?.title ?? stored!.title;
  const backdrop = imageUrl(movie?.backdropPath ?? null, "w1280");
  const poster = imageUrl(movie?.posterPath ?? stored?.poster_path ?? null, "w342");
  const runtime = movie?.runtime ?? stored?.runtime ?? null;
  const releaseDate = movie?.releaseDate ?? stored?.release_date ?? null;
  const opensLater = releaseDate && releaseDate > todayInBangkok() && !stored;

  return (
    <>
      <section suppressHydrationWarning className="hero hero--place movie-hero" data-enter aria-labelledby="movie-h">
        {/* eslint-disable-next-line @next/next/no-img-element -- the kit's hero layer is a plain img it positions itself */}
        <img suppressHydrationWarning className="hero__bg" data-phone-fill src={backdrop ?? PHOTOS.hall.src} alt={backdrop ? `A still from ${title}` : PHOTOS.hall.alt} fetchPriority="high" />
        <div className="wrap">
          <div className="hero-text">
            <div className="hero__text">
              <KitHeading id="movie-h" text={title} />
              <p className="hero__lead">{metaLine(runtime, releaseDate, movie)}</p>
              <div className="btn-row">
                {opensLater || !stored ? null : <a className="btn btn--primary" href="#showtimes">Choose a showtime</a>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section--auto" aria-labelledby="about-h">
        <div className="wrap grid grid--top">
          <div className="span-3">
            <div className="poster-card__frame">
              {poster ? <Image suppressHydrationWarning src={poster} alt={`Poster for ${title}`} width={342} height={513} sizes="282px" /> : <span className="poster-fallback">{title}</span>}
            </div>
          </div>
          <div className="span-7 start-5 stack-5">
            <h2 id="about-h">About the film</h2>
            {movie?.overview ? <p className="t-lead measure">{movie.overview}</p> : <p className="muted">No synopsis on TMDB yet.</p>}
            {movie?.trailerKey && <p><a className="link" href="#trailer">Watch the trailer</a></p>}
          </div>
        </div>
      </section>

      {opensLater ? (
        <section className="section--auto" id="showtimes" aria-labelledby="showtimes-h">
          <div className="wrap stack-5">
            <h2 id="showtimes-h">Showtimes</h2>
            <p className="t-lead">Opens {formatLongDate(releaseDate!)}. Showtimes appear here once it’s scheduled.</p>
          </div>
        </section>
      ) : (
        <Showtimes movieId={id} searchParams={searchParams} />
      )}

      {movie?.trailerKey && <Trailer title={title} videoKey={movie.trailerKey} />}
      {movie && movie.cast.length > 0 && <Cast cast={movie.cast} />}
    </>
  );
}

function metaLine(runtime: number | null, releaseDate: string | null, movie: TmdbMoviePage | null) {
  const parts = [runtime ? `${runtime} min` : null, releaseDate ? formatLongDate(releaseDate) : null, movie?.genres.slice(0, 3).join(", ") || null];
  return parts.filter(Boolean).join(" · ");
}

function formatLongDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));
}

/* ---------------------------------------------------------------- showtimes */

function nextDays() {
  const days: { date: string; label: string }[] = [];
  const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "Asia/Bangkok" });
  for (let i = 0; i < BOOKING_WINDOW_DAYS; i++) {
    const d = new Date(Date.now() + i * 86_400_000);
    days.push({ date: todayInBangkok(d), label: i === 0 ? "Today" : fmt.format(d) });
  }
  return days;
}

async function Showtimes({ movieId, searchParams }: { movieId: number; searchParams: Promise<Search> }) {
  const days = nextDays();
  const withShows = await datesWithShowtimes(movieId);

  // A film found through Search all films that isn't scheduled here this week.
  if (withShows.size === 0) {
    return (
      <section className="section--auto" id="showtimes" aria-labelledby="showtimes-h">
        <div className="wrap stack-5">
          <h2 id="showtimes-h">Showtimes</h2>
          <p className="t-lead">Not showing here this week. <Link className="link" href="/">See what’s showing</Link></p>
        </div>
      </section>
    );
  }

  const asked = (await searchParams).date;
  const selected = days.find((d) => d.date === asked)?.date ?? days.find((d) => withShows.has(d.date))?.date ?? days[0].date;
  const shows = await showtimesOn(movieId, selected);
  const full = await soldOut(shows.map((s) => s.id));
  const selectedLabel = days.find((d) => d.date === selected)!;

  const byHall = new Map<string, typeof shows>();
  for (const s of shows) byHall.set(s.hall.name, [...(byHall.get(s.hall.name) ?? []), s]);

  return (
    <section className="section--auto" id="showtimes" aria-labelledby="showtimes-h">
      <div className="wrap stack-6">
        <h2 id="showtimes-h">Showtimes</h2>
        <nav aria-label="Dates" className="date-row">
          {days.map((d) => (
            <Link
              key={d.date}
              href={`/movies/${movieId}?date=${d.date}#showtimes`}
              className={`btn ${d.date === selected ? "btn--primary" : "btn--secondary"}`}
              aria-current={d.date === selected ? "date" : undefined}
              scroll={false}
            >
              {d.label}
            </Link>
          ))}
        </nav>
        {byHall.size === 0 ? (
          <p className="t-lead">No showtimes on {selectedLabel.label === "Today" ? "today" : selectedLabel.label}. Pick another date.</p>
        ) : (
          <div className="hall-times">
            {[...byHall.entries()].map(([hall, list]) => (
              <div key={hall} className="hall-times__hall">
                <h3 className="t-label">{hall}</h3>
                <ul className="time-row">
                  {list.map((s) => (
                    <li key={s.id}>
                      {full.has(s.id) ? (
                        <span className="time-sold-out">
                          <s>{formatTime(s.startsAt)}</s> Sold out
                        </span>
                      ) : (
                        <Link className="btn btn--secondary" href={`/showtimes/${s.id}`} aria-label={`${formatTime(s.startsAt)} in ${hall}`}>
                          {formatTime(s.startsAt)}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- trailer and cast */

function Trailer({ title, videoKey }: { title: string; videoKey: string }) {
  return (
    <section className="section--auto" id="trailer" aria-labelledby="trailer-h">
      <div className="wrap stack-6">
        <h2 id="trailer-h">Trailer</h2>
        <div className="trailer">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoKey}`}
            title={`${title}: trailer`}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    </section>
  );
}

function Cast({ cast }: { cast: TmdbMoviePage["cast"] }) {
  return (
    <section className="section--auto" id="cast" aria-labelledby="cast-h">
      <div className="wrap stack-6">
        <h2 id="cast-h">Cast</h2>
        <ul className="cast-grid">
          {cast.map((c) => {
            const photo = imageUrl(c.profilePath, "w185");
            return (
              <li key={c.id}>
                <span className="cast-grid__photo">
                  {photo ? <Image suppressHydrationWarning src={photo} alt="" width={185} height={278} sizes="(max-width: 639px) 45vw, 282px" /> : <span className="cast-grid__initials" aria-hidden="true">{initials(c.name)}</span>}
                </span>
                <span className="cast-grid__name">{c.name}</span>
                {c.character && <span className="muted">{c.character}</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("");
}

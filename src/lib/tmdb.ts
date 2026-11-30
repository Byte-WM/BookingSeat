import "server-only";
import { cacheLife } from "next/cache";

// TMDB, server side only: the key never reaches the browser. Accepts either a v3 API key or a v4 read access
// token in TMDB_API_KEY. English text, Thai region (docs/spec.md, Implementation Decisions).

const API = "https://api.themoviedb.org/3";
const IMAGES = "https://image.tmdb.org/t/p";
const REGION = "TH";
const LANGUAGE = "en-US";

export type TmdbMovie = {
  id: number;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  overview: string;
};

export type TmdbMovieDetails = TmdbMovie & {
  runtime: number | null;
  genres: string[];
};

export class TmdbNotConfiguredError extends Error {
  constructor() {
    super("TMDB_API_KEY is not set. Add your TMDB API key or read access token to .env.local.");
  }
}

export function tmdbConfigured() {
  return Boolean(process.env.TMDB_API_KEY);
}

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new TmdbNotConfiguredError();

  const url = new URL(API + path);
  url.searchParams.set("language", LANGUAGE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  // A v4 read access token is a JWT (starts with "eyJ"); a v3 key goes in the query string.
  const headers: HeadersInit = { accept: "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`TMDB ${path} answered ${res.status}`);
  return res.json() as Promise<T>;
}

type RawMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  overview?: string;
};

const toMovie = (m: RawMovie): TmdbMovie => ({
  id: m.id,
  title: m.title,
  posterPath: m.poster_path,
  backdropPath: m.backdrop_path,
  releaseDate: m.release_date || null,
  overview: m.overview ?? "",
});

/** TMDB's "now playing" list for Thailand. */
export async function nowPlaying(): Promise<TmdbMovie[]> {
  "use cache";
  cacheLife("hours");
  const data = await get<{ results: RawMovie[] }>("/movie/now_playing", { region: REGION, page: "1" });
  return data.results.map(toMovie);
}

/** Search TMDB by title. */
export async function searchMovies(query: string): Promise<TmdbMovie[]> {
  "use cache";
  cacheLife("hours");
  const data = await get<{ results: RawMovie[] }>("/search/movie", { query, region: REGION, include_adult: "false" });
  return data.results.map(toMovie);
}

/** One Movie's details, including its runtime (null when TMDB has none yet). */
export async function movieDetails(id: number): Promise<TmdbMovieDetails | null> {
  "use cache";
  cacheLife("hours");
  try {
    const m = await get<RawMovie & { runtime: number | null; genres: { name: string }[] }>(`/movie/${id}`);
    return { ...toMovie(m), runtime: m.runtime && m.runtime > 0 ? m.runtime : null, genres: m.genres.map((g) => g.name) };
  } catch (e) {
    if (e instanceof TmdbNotConfiguredError) throw e;
    return null;
  }
}

export type TmdbCastMember = { id: number; name: string; character: string; profilePath: string | null };
export type TmdbMoviePage = TmdbMovieDetails & { cast: TmdbCastMember[]; trailerKey: string | null };

/** Everything the Movie page shows: details, the first eight cast members and a YouTube trailer key. */
export async function moviePage(id: number): Promise<TmdbMoviePage | null> {
  "use cache";
  cacheLife("hours");
  try {
    const m = await get<
      RawMovie & {
        runtime: number | null;
        genres: { name: string }[];
        credits: { cast: { id: number; name: string; character: string; profile_path: string | null }[] };
        videos: { results: { key: string; site: string; type: string; official: boolean }[] };
      }
    >(`/movie/${id}`, { append_to_response: "credits,videos" });
    const videos = m.videos?.results.filter((v) => v.site === "YouTube") ?? [];
    const trailer = videos.find((v) => v.type === "Trailer" && v.official) ?? videos.find((v) => v.type === "Trailer") ?? null;
    return {
      ...toMovie(m),
      runtime: m.runtime && m.runtime > 0 ? m.runtime : null,
      genres: m.genres.map((g) => g.name),
      cast: (m.credits?.cast ?? []).slice(0, 8).map((c) => ({ id: c.id, name: c.name, character: c.character, profilePath: c.profile_path })),
      trailerKey: trailer?.key ?? null,
    };
  } catch (e) {
    if (e instanceof TmdbNotConfiguredError) throw e;
    return null;
  }
}

/** A full image URL, or null. Sizes: posters w185/w342/w500, backdrops w780/w1280. */
export function imageUrl(path: string | null, size: "w92" | "w185" | "w342" | "w500" | "w780" | "w1280" | "original") {
  return path ? `${IMAGES}/${size}${path}` : null;
}

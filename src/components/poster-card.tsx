import Image from "next/image";
import Link from "next/link";
import { imageUrl } from "@/lib/tmdb";

// One linked poster card (docs/ui-design.md, section 6): the poster 2:3 with square corners, zooming 1.03 inside its
// frame on hover while the card lifts 2px; the title as the card's name under it, then one muted meta line.
export function PosterCard({ id, title, posterPath, meta, priority = false }: { id: number; title: string; posterPath: string | null; meta?: string; priority?: boolean }) {
  const src = imageUrl(posterPath, "w342");
  return (
    <Link className="poster-card" href={`/movies/${id}`}>
      <span className="m-zoom poster-card__frame">
        {src ? (
          <Image suppressHydrationWarning src={src} alt="" width={342} height={513} sizes="(max-width: 639px) 45vw, (max-width: 1023px) 30vw, 282px" priority={priority} />
        ) : (
          <span className="poster-fallback">{title}</span>
        )}
      </span>
      <span className="poster-card__name">{title}</span>
      {meta && <span className="poster-card__meta">{meta}</span>}
    </Link>
  );
}

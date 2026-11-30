// The Cinema's own details, in one place. The name and district are working values until the project settles on
// real ones.
export const SITE = {
  name: "Cinema",
  description: "Book exact seats for films showing this week in Ari, Bangkok.",
  timeZone: "Asia/Bangkok",
  district: "Ari",
  city: "Bangkok",
} as const;

/** Stand-in photographs from Wikimedia Commons, to be replaced by the Cinema's own (credited on /credits). */
export const PHOTOS = {
  /** Shown on a Movie page when TMDB has no backdrop for the film. */
  hall: {
    src: "/assets/img/photo-f164303687.webp",
    srcSet: "/assets/img/photo-f164303687-500.webp 500w, /assets/img/photo-f164303687-960.webp 960w, /assets/img/photo-f164303687.webp 1280w",
    width: 1280, height: 962,
    alt: "Rows of dark reclining seats with small lit side tables in a cinema hall",
    by: "JIP", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    page: "https://commons.wikimedia.org/wiki/File:Auditorium_at_Gilda_on_an_afternoon_in_January_2025.jpg",
  },
} as const;

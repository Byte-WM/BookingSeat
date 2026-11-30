import { SITE } from "./site";

// All times are shown and entered in Bangkok time (UTC+7, no daylight saving).
const OFFSET = "+07:00";

/** "2026-11-30" + "19:30" entered in Bangkok -> an ISO instant. */
export function bangkokToIso(date: string, time: string) {
  return new Date(`${date}T${time}:00${OFFSET}`).toISOString();
}

/** Today's date in Bangkok as YYYY-MM-DD. */
export function todayInBangkok(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: SITE.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Whether an instant is now or in the past (request time; pages calling this are dynamic). */
export function hasPassed(iso: string) {
  return new Date(iso).getTime() <= Date.now();
}

/** "19:30" */
export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: SITE.timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

/** "Sat 30 Nov" */
export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: SITE.timeZone, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

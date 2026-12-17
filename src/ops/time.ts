/* Dates for the operations store. Everything is a local calendar date string (YYYY-MM-DD) or an
   ISO timestamp, shown as DD/MM/YYYY and 24-hour time in Europe/Dublin. The seed is anchored on
   the day it is created, so the demo always reads as "this week". */

export const TZ = "Europe/Dublin";

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's date in Dublin as YYYY-MM-DD. */
export function todayISO(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  const p = (s: string) => {
    const [y, m, d] = s.slice(0, 10).split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 86400000);
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export const mondayOf = (iso: string) => addDays(iso, -weekday(iso));

/** ISO week number. */
export function isoWeek(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - day + 3);
  const first = new Date(Date.UTC(dt.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((dt.getTime() - first.getTime()) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const dayShort = (iso: string) => DAYS[weekday(iso)];
export const dayLong = (iso: string) => DAYS_LONG[weekday(iso)];
export const fmtDay = (iso: string) => `${dayShort(iso)} ${fmtDate(iso).slice(0, 5)}`;

/** A timestamp (ISO with time) as DD/MM/YYYY HH:MM in Dublin. */
export function fmtStamp(ts?: string | number | null): string {
  if (!ts) return "";
  const dt = new Date(ts);
  const s = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(dt);
  return s.replace(",", "");
}

export function fmtTime(ts?: string | number | null): string {
  if (!ts) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(ts));
}

/** Hour of day in Dublin, for greetings. */
export function dublinHour(now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(now)) % 24;
}

export function greeting(now = new Date()): string {
  const h = dublinHour(now);
  return h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** A Dublin wall-clock time on a date, as a timestamp. Close enough for display (DST-aware via offset probe). */
export function at(iso: string, hhmm: string): string {
  const [h, mi] = hhmm.split(":").map(Number);
  const [y, m, d] = iso.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const shown = new Date(guess).toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false });
  const offset = (Number(shown) % 24) - h;
  return new Date(guess - offset * 3600000).toISOString();
}

export function relAge(ts: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(ts).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

/* Money and numbers, Irish style. */
export const eur = (n: number, dp = 0) =>
  (n < 0 ? "-€" : "€") + Math.abs(n).toLocaleString("en-IE", { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const eurK = (n: number) => {
  const a = Math.abs(n);
  const s = a >= 1_000_000 ? (a / 1_000_000).toFixed(2) + "m" : a >= 10_000 ? Math.round(a / 1000) + "k" : a >= 1000 ? (a / 1000).toFixed(1) + "k" : String(Math.round(a));
  return (n < 0 ? "-€" : "€") + s;
};
export const pct = (n: number, dp = 2) => (n * 100).toFixed(dp) + "%";
export const signedEur = (n: number) => (n > 0 ? "+" : n < 0 ? "-" : "") + eur(Math.abs(n)).replace("-", "");

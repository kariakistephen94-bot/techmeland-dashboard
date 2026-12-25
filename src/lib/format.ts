/** Formatting with a fixed locale and time zone so server and browser render identical text. */
const TZ = "Africa/Lagos";

export const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
export function nairaShort(n: number) {
  const a = Math.abs(n);
  if (a >= 1e9) return `₦${(n / 1e9).toFixed(1)}B`;
  if (a >= 1e6) return `₦${(n / 1e6).toFixed(a >= 1e8 ? 0 : 1)}M`;
  if (a >= 1e3) return `₦${(n / 1e3).toFixed(0)}K`;
  return `₦${n}`;
}
export const num = (n: number) => n.toLocaleString("en-NG");
export const pct = (n: number, digits = 1) => `${n.toFixed(digits)}%`;

export const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
export const dateShort = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: TZ });
export const dateTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** "3 days ago", "in 5 days". `now` is passed in so server-rendered text stays stable. */
export function relative(iso: string, now = Date.now()) {
  const d = Math.round((new Date(iso).getTime() - now) / 86_400_000);
  if (d === 0) return "today";
  if (d === -1) return "yesterday";
  if (d === 1) return "tomorrow";
  return d < 0 ? `${-d} days ago` : `in ${d} days`;
}
export const daysSince = (iso: string, now = Date.now()) => Math.floor((now - new Date(iso).getTime()) / 86_400_000);
export const titleCase = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

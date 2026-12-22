// Dates in seed data are ISO days; format in UTC so server and client agree.

export function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function dayMonth(iso: string) {
  const d = new Date(iso);
  return {
    day: d.getUTCDate(),
    month: d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }),
  };
}

/** "3h", "2d", or a short date once it's older than a week. */
export function ago(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.round(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Whole currency units, e.g. 240 → "$240". */
export function money(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: amount < 10 ? 2 : 0 }).format(amount);
}

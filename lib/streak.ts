// Wear streaks: consecutive days with at least one wear logged. Days are ISO "YYYY-MM-DD" (UTC).

const DAY = 86_400_000;
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Days logged this week target. */
export const WEEKLY_GOAL = 5;

export type Streak = {
  /** Consecutive days ending today, or yesterday (so it isn't lost before you log today). */
  current: number;
  longest: number;
  loggedToday: boolean;
  /** Distinct days logged since Monday. */
  thisWeek: number;
};

export function streaks(days: string[], today = toDay(Date.now())): Streak {
  const set = new Set(days);
  const sorted = [...set].sort();

  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of sorted) {
    const t = toTime(d);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = t;
  }

  const todayT = toTime(today);
  const loggedToday = set.has(today);
  let current = 0;
  let cursor = loggedToday ? todayT : todayT - DAY;
  while (set.has(toDay(cursor))) {
    current++;
    cursor -= DAY;
  }

  const weekday = (new Date(todayT).getUTCDay() + 6) % 7; // Monday = 0
  const monday = todayT - weekday * DAY;
  const thisWeek = sorted.filter((d) => toTime(d) >= monday && toTime(d) <= todayT).length;

  return { current, longest, loggedToday, thisWeek };
}

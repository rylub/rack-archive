import Link from "next/link";
import { Flame } from "lucide-react";
import { WEEKLY_GOAL, type Streak } from "@/lib/streak";
import { cn } from "@/lib/utils";

/** "4-day streak · 3 of 5 days this week", with a nudge if today isn't logged yet. */
export function StreakBar({ streak }: { streak: Streak }) {
  const done = Math.min(streak.thisWeek, WEEKLY_GOAL);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <Flame className={cn("h-4 w-4", streak.current > 0 ? "fill-current" : "text-foreground/65")} aria-hidden />
        {streak.current > 0 ? `${streak.current}-day streak` : "No streak yet"}
      </span>
      <span className="flex items-center gap-2 text-foreground/70">
        <span className="flex gap-1" aria-hidden>
          {Array.from({ length: WEEKLY_GOAL }, (_, i) => (
            <span key={i} className={cn("h-2 w-5 rounded-full", i < done ? "bg-foreground/80" : "bg-foreground/15")} />
          ))}
        </span>
        {streak.thisWeek} of {WEEKLY_GOAL} days this week
      </span>
      {streak.longest > 1 && <span className="text-xs text-foreground/65">Best: {streak.longest} days</span>}
      {!streak.loggedToday && (
        <Link href="/collection#pieces" className="ml-auto text-xs font-medium text-foreground hover:underline">
          Log what you&apos;re wearing today →
        </Link>
      )}
    </div>
  );
}

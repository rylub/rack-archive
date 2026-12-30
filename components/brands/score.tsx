import { cn } from "@/lib/utils";

const SIZE = {
  sm: "h-6 min-w-7 px-1.5 text-xs",
  md: "h-8 min-w-9 px-2 text-sm",
  lg: "h-12 min-w-12 px-2.5 text-xl",
} as const;

/** A 0–10 score in a rounded chip: green for loved, amber for fine, red for not for me (same cut-offs as the buckets). */
export function Score({ value, size = "md", className }: { value: number; size?: keyof typeof SIZE; className?: string }) {
  const tone =
    value >= 6.7
      ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
      : value >= 3.4
        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
        : "bg-rose-500/15 text-rose-800 dark:text-rose-300";
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg font-semibold tabular-nums", SIZE[size], tone, className)}
      role="img"
      aria-label={`Score ${value.toFixed(1)} out of 10`}
    >
      {value.toFixed(1)}
    </span>
  );
}

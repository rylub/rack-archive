import { MARK_PATHS } from "@/lib/mark";

/** The hanger mark in the current text colour. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="96 82 320 332" className={className} fill="none" stroke="currentColor" strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

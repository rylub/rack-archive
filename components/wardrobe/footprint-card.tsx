import type { Footprint } from "@/lib/footprint";

const BAND = [
  { key: "good", label: "Good or better", cls: "bg-emerald-500/70" },
  { key: "fair", label: "Fair", cls: "bg-amber-500/70" },
  { key: "weak", label: "Weak or worse", cls: "bg-rose-500/70" },
] as const;

/** What the brands behind your owned pieces say, as a one-line verdict and a split bar. Estimates, labelled. */
export function FootprintCard({ footprint }: { footprint: Footprint }) {
  const total = footprint.assessed;
  return (
    <div className="mb-4 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/65">Wardrobe footprint</p>
        <span className="rounded-sm border border-border px-1.5 py-0.5 text-[9px] font-medium tracking-wide text-foreground/65">Estimate</span>
      </div>
      <p className="mt-2 text-sm font-medium leading-snug">{footprint.headline}</p>
      {total > 0 && (
        <>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-foreground/10" role="img" aria-label="Pieces by sustainability estimate">
            {BAND.map((b) => (
              <span key={b.key} className={b.cls} style={{ width: `${(footprint.bands[b.key] / total) * 100}%` }} />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/70">
            {BAND.map((b) => (
              <li key={b.key} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${b.cls}`} aria-hidden />
                {footprint.bands[b.key]} {b.label.toLowerCase()}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-[11px] text-foreground/65">
        Based on each brand&apos;s Rack Archive estimate, not on the piece itself. Estimates aren&apos;t audits.
      </p>
    </div>
  );
}

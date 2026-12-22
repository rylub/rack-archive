import { FIT_LABELS } from "@/lib/data/pieces";
import type { FitReport } from "@/lib/data/types";

/** One line on what owners say about fit and quality, or null with no reports. */
export function fitSummary(fit: FitReport): string | null {
  if (fit.reports === 0) return null;
  const fitTotal = fit.fit.small + fit.fit.tts + fit.fit.large;
  const single =
    fitTotal === 1 ? FIT_LABELS[fit.fit.small ? "RUNS_SMALL" : fit.fit.large ? "RUNS_LARGE" : "TRUE_TO_SIZE"] : null;
  const parts = [
    fit.verdict ? FIT_LABELS[fit.verdict] : (single ?? (fitTotal > 1 ? "Mixed reports on fit" : null)),
    fit.quality !== null && `quality ${fit.quality.toFixed(1)}/5`,
    fit.buyAgain !== null && `${Math.round(fit.buyAgain * 100)}% would buy again`,
  ].filter(Boolean);
  return parts.length ? `${parts.join(" · ")} (${fit.reports} ${fit.reports === 1 ? "owner" : "owners"})` : null;
}

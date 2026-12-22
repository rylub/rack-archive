// "Your wardrobe's footprint": what the brands behind the pieces you own say, using Rack Archive's
// labelled estimates (never audits). Pure so it's tested.

export type FootprintBrand = { ecoScore: number | null; fastFashion: boolean };

export type Footprint = {
  /** Owned pieces counted. */
  pieces: number;
  /** Of those, how many are from a brand with a sustainability estimate. */
  assessed: number;
  /** Average estimate (1–5) across assessed pieces, or null. */
  avgEco: number | null;
  /** Pieces from fast-fashion brands. */
  fastFashion: number;
  /** Pieces from brands estimated Good or better (4+), Fair (3), and Weak or worse (1–2). */
  bands: { good: number; fair: number; weak: number };
  headline: string;
};

const ECO_WORD = ["", "poor", "weak", "fair", "good", "leading"];

/** `brandOf` is one entry per owned piece (null when the brand isn't known). */
export function footprint(brandOf: (FootprintBrand | null)[]): Footprint {
  const known = brandOf.filter((b): b is FootprintBrand => b !== null);
  const scored = known.filter((b) => b.ecoScore !== null);
  const bands = {
    good: scored.filter((b) => b.ecoScore! >= 4).length,
    fair: scored.filter((b) => b.ecoScore === 3).length,
    weak: scored.filter((b) => b.ecoScore! <= 2).length,
  };
  const avgEco = scored.length ? Math.round((scored.reduce((s, b) => s + b.ecoScore!, 0) / scored.length) * 10) / 10 : null;
  const fastFashion = known.filter((b) => b.fastFashion).length;

  let headline: string;
  if (known.length === 0) headline = "Add the pieces you own to see where your wardrobe comes from.";
  else if (avgEco === null) headline = "No sustainability estimates for these brands yet.";
  else {
    const share = Math.round((fastFashion / known.length) * 100);
    headline =
      `Your wardrobe averages ${avgEco.toFixed(1)}/5 (${ECO_WORD[Math.round(avgEco)]})` +
      (fastFashion === 0 ? ", with no fast fashion." : `, and ${share}% of it is fast fashion.`);
  }
  return { pieces: known.length, assessed: scored.length, avgEco, fastFashion, bands, headline };
}

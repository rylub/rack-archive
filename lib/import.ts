// Bulk-import a ranking from pasted text: one brand per line, best first.
// Lines like "# Loved", "# Fine" and "# Not for me" switch the group. Without headings everything is "Loved it".
import { keyBetween, sortRanked, type Bucket, type Ranked } from "@/lib/ranking";

export type ImportLine = { raw: string; bucket: Bucket };
export const MAX_IMPORT = 150;

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Heading text → bucket, or null if the line isn't a heading. */
function heading(line: string): Bucket | null {
  const m = line.match(/^(?:#+|[-*]{2,}|=+)\s*(.+?)\s*(?:[-*=]+)?$/);
  if (!m) return null;
  const t = norm(m[1]);
  if (/^(love|loved|loved it|favou?rites?|best|great)/.test(t)) return 0;
  if (/^(fine|ok|okay|it was fine|meh|decent|good)/.test(t)) return 1;
  if (/^(not for me|bad|worst|dislike|disliked|avoid|no)/.test(t)) return 2;
  return null;
}

/** Split pasted text into brand lines with the group each belongs to. Numbering and bullets are stripped. */
export function parseImport(text: string): ImportLine[] {
  const out: ImportLine[] = [];
  let bucket: Bucket = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const h = heading(line);
    if (h !== null) {
      bucket = h;
      continue;
    }
    const name = line.replace(/^(?:\d+\s*[.):-]|[-*•])\s*/, "").trim();
    if (name) out.push({ raw: name, bucket });
  }
  return out;
}

export type Matchable = { id: string; name: string; slug: string; category: string | null };

/** Match typed names to brands (exact name, slug, or a unique prefix). Unmatched names are returned for the user to fix. */
export function matchBrands(lines: ImportLine[], brands: Matchable[]) {
  const byName = new Map<string, Matchable>();
  for (const b of brands) {
    byName.set(norm(b.name), b);
    byName.set(norm(b.slug), b);
  }
  const matched: { brand: Matchable; bucket: Bucket }[] = [];
  const unmatched: string[] = [];
  const seen = new Set<string>();
  for (const l of lines) {
    const key = norm(l.raw);
    let brand = byName.get(key);
    if (!brand && key.length >= 3) {
      const pre = brands.filter((b) => norm(b.name).startsWith(key));
      if (pre.length === 1) brand = pre[0];
    }
    if (!brand) unmatched.push(l.raw);
    else if (!seen.has(brand.id)) {
      seen.add(brand.id);
      matched.push({ brand, bucket: l.bucket });
    }
  }
  return { matched, unmatched };
}

/**
 * Append new brands to the end of their group, in the order given, keeping existing rankings as they are.
 * Returns each new brand's key. `existing` = what the member already ranked in this kind.
 */
export function appendKeys(existing: Ranked[], additions: { id: string; bucket: Bucket }[]): Map<string, number> {
  const last = new Map<Bucket, number>();
  for (const r of sortRanked(existing)) last.set(r.bucket, r.key);
  const keys = new Map<string, number>();
  for (const a of additions) {
    const key = keyBetween(last.get(a.bucket) ?? null, null);
    last.set(a.bucket, key);
    keys.set(a.id, key);
  }
  return keys;
}

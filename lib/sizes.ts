/** Count reported sizes, case-insensitively, most common first. */
export function tallySizes(sizes: (string | null)[]) {
  const m = new Map<string, { size: string; n: number }>();
  for (const raw of sizes) {
    const size = raw?.trim();
    if (!size) continue;
    const key = size.toUpperCase();
    const cur = m.get(key);
    if (cur) cur.n++;
    else m.set(key, { size: size.toUpperCase(), n: 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.size.localeCompare(b.size));
}

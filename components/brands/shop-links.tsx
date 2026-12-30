import { ExternalLink, Recycle } from "lucide-react";
import { shopLinks } from "@/lib/shop";

/** "Buy it used first" + a new-search link. Outbound, opens in a new tab. */
export function ShopLinks({ brand, piece }: { brand: string; piece?: string }) {
  const links = shopLinks(brand, piece);
  const used = links.filter((l) => l.used);
  const fresh = links.find((l) => !l.used)!;
  const a = "inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium transition-colors hover:border-foreground/40";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs text-foreground/70">
        <Recycle className="h-3.5 w-3.5" aria-hidden /> Buy it used:
      </span>
      {used.map((l) => (
        <a key={l.label} href={l.url} target="_blank" rel="noopener nofollow sponsored" className={a}>
          {l.label} <ExternalLink className="h-3 w-3 opacity-50" aria-hidden />
        </a>
      ))}
      <a href={fresh.url} target="_blank" rel="noopener nofollow sponsored" className={`${a} ml-1 text-foreground/70`}>
        {fresh.label} <ExternalLink className="h-3 w-3 opacity-50" aria-hidden />
      </a>
    </div>
  );
}

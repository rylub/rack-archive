"use client";

import { useState, useTransition } from "react";
import { Check, Shirt } from "lucide-react";
import { setPiecePrice, setPieceSize, toggleWear } from "@/app/actions";
import { costPerWear } from "@/lib/wardrobe";
import { ago, money } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Wore it today", wear count, what you paid and cost per wear, for one owned piece. */
export function WearControls({
  pieceId,
  wears: initialWears,
  woreToday: initialToday,
  lastWorn,
  price: initialPrice,
  size: initialSize = null,
}: {
  pieceId: string;
  wears: number;
  woreToday: boolean;
  lastWorn: string | null;
  price: number | null;
  size?: string | null;
}) {
  const [wears, setWears] = useState(initialWears);
  const [today, setToday] = useState(initialToday);
  const [price, setPrice] = useState(initialPrice);
  const [draft, setDraft] = useState(initialPrice?.toString() ?? "");
  const [editing, setEditing] = useState(false);
  const [size, setSize] = useState(initialSize);
  const [sizeDraft, setSizeDraft] = useState(initialSize ?? "");
  const [editingSize, setEditingSize] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const cpw = costPerWear(price, wears);

  function wear() {
    const next = !today;
    setToday(next);
    setWears((w) => w + (next ? 1 : -1));
    setError(null);
    startTransition(async () => {
      const res = await toggleWear(pieceId);
      if (!res.ok) {
        setToday(!next);
        setWears((w) => w + (next ? -1 : 1));
        setError(res.error);
      }
    });
  }

  function savePrice() {
    const value = draft.trim() === "" ? null : Number(draft.replace(/[^0-9.]/g, ""));
    setError(null);
    startTransition(async () => {
      const res = await setPiecePrice(pieceId, value);
      if (res.ok) {
        setPrice(res.data ?? null);
        setEditing(false);
      } else setError(res.error);
    });
  }

  function saveSize() {
    setError(null);
    startTransition(async () => {
      const res = await setPieceSize(pieceId, sizeDraft);
      if (res.ok) {
        setSize(res.data ?? null);
        setEditingSize(false);
      } else setError(res.error);
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-foreground/55">
      <button
        type="button"
        onClick={wear}
        disabled={pending}
        aria-pressed={today}
        className={cn(
          "inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium transition-colors disabled:opacity-60",
          today ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40 hover:text-foreground",
        )}
      >
        {today ? <Check className="h-3 w-3" aria-hidden /> : <Shirt className="h-3 w-3" aria-hidden />}
        {today ? "Worn today" : "Wore it today"}
      </button>
      <span>
        {wears} {wears === 1 ? "wear" : "wears"}
        {lastWorn && !today && ` · last ${ago(`${lastWorn}T12:00:00Z`)}`}
      </span>
      {editing ? (
        <span className="inline-flex items-center gap-1.5">
          <span>$</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && savePrice()}
            inputMode="decimal"
            autoFocus
            aria-label="Price paid in dollars"
            className="w-20 rounded border border-border bg-background px-1.5 py-0.5 outline-none focus:border-foreground/50"
          />
          <button type="button" onClick={savePrice} disabled={pending} className="font-medium text-foreground">
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className="hover:text-foreground">
            Cancel
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className="hover:text-foreground">
          {price === null ? "+ Add price paid" : `Paid ${money(price)}`}
        </button>
      )}
      {editingSize ? (
        <span className="inline-flex items-center gap-1.5">
          <input
            value={sizeDraft}
            onChange={(e) => setSizeDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveSize()}
            autoFocus
            maxLength={16}
            placeholder="M, 32x32, UK 9"
            aria-label="Size you own"
            className="w-24 rounded border border-border bg-background px-1.5 py-0.5 outline-none focus:border-foreground/50"
          />
          <button type="button" onClick={saveSize} disabled={pending} className="font-medium text-foreground">
            Save
          </button>
          <button type="button" onClick={() => setEditingSize(false)} className="hover:text-foreground">
            Cancel
          </button>
        </span>
      ) : (
        <button type="button" onClick={() => setEditingSize(true)} className="hover:text-foreground">
          {size ? `Size ${size}` : "+ Add your size"}
        </button>
      )}
      {cpw !== null && (
        <span className="font-medium text-foreground/75" title="Price paid divided by wears">
          {money(cpw)} per wear
        </span>
      )}
      {error && <span className="w-full text-red-700 dark:text-red-400">{error}</span>}
    </div>
  );
}

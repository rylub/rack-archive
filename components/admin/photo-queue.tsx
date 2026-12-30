"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { removePrivatePhoto, type SavedPhoto } from "@/app/actions";
import { savePaste } from "@/components/admin/save-paste";
import { PageHeader, primaryBtn, secondaryBtn } from "@/components/app/section";
import { PieceImage } from "@/components/brands/piece-image";
import { NOT_A_PICTURE, readLink, readPaste, type Paste } from "@/lib/pasted-photo";
import { imageSearchUrl, type QueueBrand, type QueuePiece } from "@/lib/photo-queue";
import { cn } from "@/lib/utils";

/** What's been done with a piece since the page opened. It stays out of the queue until that's undone. */
type Step = { key: number; piece: QueuePiece; pasted?: string } & (
  | { kind: "skipped" }
  | { kind: "saving" }
  | { kind: "saved"; photo: SavedPhoto }
  | { kind: "failed"; error: string }
);

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
const kbd = "rounded border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] text-foreground/70";

/**
 * Goes through the pieces without a private photo, one at a time. A paste moves straight on to the next piece and saves
 * in the background, so nobody waits for a slow shop.
 */
export function PhotoQueue({ pieces, brands }: { pieces: QueuePiece[]; brands: QueueBrand[] }) {
  const [steps, setSteps] = useState<Step[]>([]); // oldest first
  const [brand, setBrand] = useState("");
  const [back, setBack] = useState<string | null>(null); // a piece brought back up, which goes first
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();
  const area = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLAnchorElement>(null);
  const lastKey = useRef(0);
  const work = useRef<Promise<void>>(Promise.resolve());

  const shown = (p: QueuePiece) => !brand || p.brand.slug === brand;
  const handled = new Set(steps.map((s) => s.piece.id));
  const todo = pieces.filter((p) => shown(p) && !handled.has(p.id));
  const piece = todo.find((p) => p.id === back) ?? todo[0];
  const parked = steps.filter((s) => shown(s.piece) && (s.kind === "skipped" || s.kind === "failed"));

  const doneIn = (b: QueueBrand) => b.done + steps.filter((s) => s.kind === "saved" && s.piece.brand.slug === b.slug).length;
  const counted = brands.filter((b) => !brand || b.slug === brand);
  const total = sum(counted.map((b) => b.total));
  const done = sum(counted.map(doneIn));

  // Ready to paste whenever a piece comes up. Not after choosing a brand: the arrow keys are still moving through that list.
  useEffect(() => (box.current ?? end.current)?.focus(), [steps.length]);

  function clear() {
    setText("");
    setError(null);
  }

  /** Saves and undos go one at a time, in the order they were asked for, so an undo can't overtake its save. */
  function inOrder(task: () => Promise<void>) {
    work.current = work.current.then(task);
  }

  function save(paste: Paste | null) {
    if (!piece) return;
    if (!paste) return setError(NOT_A_PICTURE);
    // Pasting twice by accident would put this picture on the wrong piece.
    const pasted = "link" in paste ? paste.link : `${paste.picture.size} ${paste.source}`;
    const last = steps.findLast((s) => s.kind === "saving" || s.kind === "saved");
    if (last?.pasted === pasted) return setError(`That's the picture you just used for ${last.piece.name}. Copy a new one first.`);

    const step = { key: ++lastKey.current, piece, pasted };
    setSteps((all) => [...all, { ...step, kind: "saving" }]);
    clear();
    inOrder(async () => {
      const res = await savePaste(piece.id, paste, false);
      const next: Step = res.ok && res.data ? { ...step, kind: "saved", photo: res.data } : { ...step, kind: "failed", error: res.ok ? "" : res.error };
      setSteps((all) => all.map((s) => (s.key === step.key ? next : s)));
    });
  }

  function skip() {
    if (!piece) return;
    const step: Step = { key: ++lastKey.current, piece, kind: "skipped" };
    setSteps((all) => [...all, step]);
    clear();
  }

  /** Brings a piece back up, without the picture it was given. */
  function undo(step = steps.at(-1)) {
    if (!step) return;
    setSteps((all) => all.filter((s) => s.key !== step.key));
    setBack(step.piece.id);
    if (!shown(step.piece)) setBrand("");
    clear();
    if (step.kind === "saving" || step.kind === "saved") {
      inOrder(async () => {
        const res = await removePrivatePhoto(step.piece.id, false).catch(() => null);
        if (!res?.ok) setError(`${step.piece.name} still has its picture. Reload the page and try again.`);
      });
    }
  }

  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    // Works anywhere on this part of the page, or with nothing selected, but leaves other text boxes alone.
    const at = e.target as Node;
    if (!piece || (at !== document.body && !area.current?.contains(at))) return;
    const paste = readPaste(e.clipboardData);
    if (text && !(paste && "picture" in paste)) return; // part way through typing a link
    e.preventDefault();
    save(paste);
  });
  useEffect(() => {
    const listen = (e: ClipboardEvent) => onPaste(e);
    document.addEventListener("paste", listen);
    return () => document.removeEventListener("paste", listen);
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && e.repeat) return e.preventDefault(); // held down, it would open tab after tab
    if (text || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return; // typing, or a browser shortcut
    if (e.key === "ArrowRight") skip();
    else if (e.key === "ArrowLeft") undo();
    else return;
    e.preventDefault();
  }

  return (
    <div ref={area}>
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground/65 hover:text-foreground">
          <ArrowLeft className="h-3 w-3" aria-hidden /> Moderation
        </Link>
      </div>
      <PageHeader
        className="pt-3 md:pt-4"
        title="Fill in photos"
        subtitle="Copy a picture from the web and paste it here. Only you ever see it. Upcoming drops come first, then pieces you own, ones you want, and brands you like."
      >
        <label className="flex items-center gap-2 text-sm">
          <span className="text-foreground/70">Brand</span>
          <select
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              setBack(null);
              clear();
            }}
            className="w-56 max-w-full rounded-md border border-border bg-surface px-2.5 py-2 text-sm"
          >
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name} · {doneIn(b) < b.total ? `${b.total - doneIn(b)} left` : "done"}
              </option>
            ))}
          </select>
        </label>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
        <div className="flex items-center gap-4">
          <p className="shrink-0 text-sm font-medium tabular-nums">
            {done} of {total} done
          </p>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
            <div className="h-full rounded-full bg-foreground/70 transition-[width]" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {piece ? (
            <div className="grid content-start gap-x-4 gap-y-5 grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-x-6">
              <figure className="sm:row-span-2">
                <PieceImage key={piece.id} photo={piece.photo} name={piece.name} sizes="(min-width: 640px) 192px, 88px" plate="sm" className="aspect-[4/5] w-full rounded-lg ring-1 ring-border" />
                <figcaption className="mt-1.5 text-xs text-foreground/65">What visitors see</figcaption>
              </figure>
              <div className="min-w-0 self-center sm:self-start">
                <div aria-live="polite" aria-atomic>
                  <p className="text-sm font-medium text-foreground/70">{piece.brand.name}</p>
                  <h2 className="mt-0.5 text-2xl font-semibold tracking-tight">
                    <Link href={piece.href} prefetch={false} className="hover:underline">
                      {piece.name}
                    </Link>
                  </h2>
                  {piece.category && <p className="mt-1 text-sm text-foreground/70">{piece.category}</p>}
                </div>
                <a
                  ref={search}
                  href={imageSearchUrl(piece)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => box.current?.focus()} // so it's ready to paste into on the way back
                  className={cn(primaryBtn, "mt-4")}
                >
                  Search images <ExternalLink className="h-3.5 w-3.5 opacity-70" aria-hidden />
                </a>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (text.trim()) save(readLink(text));
                  else search.current?.click();
                }}
                className="col-span-2 sm:col-span-1 sm:col-start-2"
              >
                <label htmlFor={`${id}-box`} className="sr-only">
                  Paste a picture or link for {piece.brand.name} {piece.name}
                </label>
                <input
                  ref={box}
                  id={`${id}-box`}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={onKeyDown}
                  placeholder="Paste a picture or a link"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  aria-describedby={`${id}-keys`}
                  className="h-36 w-full scroll-mt-20 rounded-lg border-2 border-dashed border-foreground/25 bg-surface px-4 text-center text-base placeholder:text-foreground/65 focus:border-foreground/60"
                />
                {error && (
                  <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
                    {error}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {text.trim() && (
                    <button type="submit" className={primaryBtn}>
                      Save
                    </button>
                  )}
                  <button type="button" onClick={skip} className={secondaryBtn}>
                    Skip
                  </button>
                  <button type="button" onClick={() => undo()} disabled={steps.length === 0} className={secondaryBtn}>
                    Undo last
                  </button>
                </div>
                <p id={`${id}-keys`} className="mt-4 text-xs leading-6 text-foreground/70">
                  A copied picture, an image link or a product page link all work. While the box is empty: <kbd className={kbd}>Ctrl V</kbd> saves and moves on, <kbd className={kbd}>Enter</kbd> searches
                  images, <kbd className={kbd}>→</kbd> skips, <kbd className={kbd}>←</kbd> undoes the last one.
                </p>
              </form>
            </div>
          ) : (
            <div ref={end} tabIndex={-1} className="self-start rounded-lg border border-border bg-surface p-8 text-center outline-none">
              <p className="text-lg font-semibold">{parked.length ? "That's the end of the list" : "Every one has a picture"}</p>
              {parked.length > 0 && (
                <p className="mt-1 text-sm text-foreground/70">
                  {parked.length} {parked.length === 1 ? "piece was" : "pieces were"} skipped or didn&apos;t save.
                </p>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {parked.length > 0 && (
                  <button type="button" onClick={() => setSteps((all) => all.filter((s) => !parked.includes(s)))} className={primaryBtn}>
                    Go through them again
                  </button>
                )}
                {brand && (
                  <button type="button" onClick={() => setBrand("")} className={secondaryBtn}>
                    All brands
                  </button>
                )}
                <button type="button" onClick={() => undo()} disabled={steps.length === 0} className={secondaryBtn}>
                  Undo last
                </button>
              </div>
            </div>
          )}

          <Recent steps={steps.filter((s) => s.kind !== "skipped").reverse()} onUndo={undo} />
        </div>
      </div>
    </div>
  );
}

/** The last few pictures, big enough to notice a wrong one. Any that didn't save stay until they're dealt with. */
function Recent({ steps, onUndo }: { steps: Step[]; onUndo: (step: Step) => void }) {
  const newest = steps.find((s) => s.kind === "saved");
  return (
    <section aria-label="Just saved">
      <h2 className="border-b border-border pb-2 text-xs font-semibold uppercase tracking-[0.14em] text-foreground/70">Just saved</h2>
      <p role="status" className="sr-only">
        {newest && `Saved a picture for ${newest.piece.name}.`}
      </p>
      {steps.length === 0 ? (
        <p className="mt-3 text-sm text-foreground/65">Each picture shows up here, so you can undo a wrong one.</p>
      ) : (
        <ul className="divide-y divide-border">
          {steps
            .filter((s, i) => i < 5 || s.kind === "failed")
            .map((s) => (
              <li key={s.key} className="flex items-center gap-3 py-3">
                {s.kind === "saved" ? (
                  <PieceImage photo={s.photo.url} name={`${s.piece.name}, private photo`} sizes="64px" className="h-20 w-16 shrink-0 rounded-md ring-1 ring-border" />
                ) : (
                  <div className={cn("h-20 w-16 shrink-0 rounded-md bg-foreground/[0.07]", s.kind === "saving" && "animate-pulse")} />
                )}
                <div className="min-w-0 flex-1 text-xs text-foreground/70">
                  <p className="truncate text-sm font-medium text-foreground">{s.piece.name}</p>
                  <p className="truncate">{s.piece.brand.name}</p>
                  {s.kind === "saving" && <p>Saving…</p>}
                  {s.kind === "saved" && Math.min(s.photo.width, s.photo.height) < 300 && (
                    <p>
                      Small picture: {s.photo.width} × {s.photo.height}
                    </p>
                  )}
                  {s.kind === "failed" && (
                    <p role="alert" className="mt-0.5 text-red-700 dark:text-red-400">
                      {s.error}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onUndo(s)}
                  aria-label={s.kind === "failed" ? `Go back to ${s.piece.name}` : `Undo ${s.piece.name}`}
                  className="shrink-0 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium hover:border-foreground/40"
                >
                  {s.kind === "failed" ? "Go back" : "Undo"}
                </button>
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}

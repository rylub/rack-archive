"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { deleteList, moveListItem, setListItem, updateList } from "@/app/actions";
import { cn } from "@/lib/utils";

const linkCls = "text-xs font-medium text-foreground/50 transition-colors hover:text-foreground";

/** Rename, re-describe or delete a list. Owner only. */
export function ListHeaderTools({ id, title, note }: { id: string; title: string; note: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftNote, setDraftNote] = useState(note ?? "");
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await updateList(id, draftTitle, draftNote);
      if (res.ok) {
        setEditing(false);
        router.refresh();
      } else setError(res.error);
    });
  }

  function remove() {
    startTransition(async () => {
      const res = await deleteList(id);
      if (res.ok) router.push("/collection");
      else setError(res.error);
    });
  }

  if (editing) {
    return (
      <div className="mt-4 max-w-xl space-y-3 rounded-lg border border-border bg-surface p-4">
        <input
          value={draftTitle}
          onChange={(e) => setDraftTitle(e.target.value)}
          maxLength={80}
          aria-label="List title"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground/50"
        />
        <textarea
          value={draftNote}
          onChange={(e) => setDraftNote(e.target.value)}
          maxLength={400}
          rows={3}
          placeholder="A line on what ties them together"
          aria-label="List note"
          className="w-full resize-none rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/35 focus:border-foreground/50"
        />
        <div className="flex gap-6">
          <button type="button" onClick={save} disabled={pending || !draftTitle.trim()} className={cn(linkCls, "text-foreground")}>
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className={linkCls}>
            Cancel
          </button>
        </div>
        {error && <p className="text-xs text-red-700 dark:text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-3 flex items-center gap-4">
      <button type="button" onClick={() => setEditing(true)} className={linkCls}>
        Edit list
      </button>
      {confirming ? (
        <>
          <button type="button" onClick={remove} disabled={pending} className={cn(linkCls, "text-red-700 dark:text-red-400")}>
            Yes, delete it
          </button>
          <button type="button" onClick={() => setConfirming(false)} className={linkCls}>
            Keep it
          </button>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={linkCls}>
          Delete list
        </button>
      )}
      {error && <p className="text-xs text-red-700 dark:text-red-400">{error}</p>}
    </div>
  );
}

/** Up / down / remove for one house on the owner's list. */
export function ListItemTools({
  listId,
  slug,
  name,
  first,
  last,
}: {
  listId: string;
  slug: string;
  name: string;
  first: boolean;
  last: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const btn = "flex h-8 w-8 items-center justify-center text-foreground/45 transition-colors hover:text-foreground disabled:opacity-25";

  function run(task: () => Promise<{ ok: boolean }>) {
    startTransition(async () => {
      await task();
      router.refresh();
    });
  }

  return (
    <div className={cn("flex shrink-0 items-center", pending && "opacity-40")}>
      <button type="button" className={btn} disabled={pending || first} onClick={() => run(() => moveListItem(listId, slug, -1))} aria-label={`Move ${name} up`}>
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} disabled={pending || last} onClick={() => run(() => moveListItem(listId, slug, 1))} aria-label={`Move ${name} down`}>
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={btn} disabled={pending} onClick={() => run(() => setListItem(listId, slug, false))} aria-label={`Remove ${name} from the list`}>
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

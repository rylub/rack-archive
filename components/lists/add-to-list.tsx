"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createList, setListItem } from "@/app/actions";
import type { ViewerList } from "@/lib/data/viewer";
import { cn } from "@/lib/utils";

const linkCls = "text-xs font-medium text-foreground/50 transition-colors hover:text-foreground";

/** "Add to a list" on a brand page: tick existing lists, or start a new one with this house. */
export function AddToList({ slug, name, initial }: { slug: string; name: string; initial: ViewerList[] }) {
  const [lists, setLists] = useState(initial);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inCount = lists.filter((l) => l.contains).length;

  function toggle(list: ViewerList) {
    const next = !list.contains;
    const patch = (contains: boolean) =>
      setLists((ls) =>
        ls.map((l) => (l.id === list.id ? { ...l, contains, count: l.count + (contains ? 1 : -1) } : l)),
      );
    patch(next);
    setError(null);
    startTransition(async () => {
      const res = await setListItem(list.id, slug, next);
      if (!res.ok) {
        patch(!next);
        setError(res.error);
      }
    });
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await createList(title, null, slug);
      if (res.ok && res.data) {
        setLists((ls) => [{ id: res.data!, title: title.trim(), count: 1, contains: true }, ...ls]);
        setTitle("");
      } else if (!res.ok) {
        setError(res.error);
      }
    });
  }

  return (
    <div className="rounded-lg border border-border bg-surface px-4 py-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-baseline justify-between text-left"
      >
        <span className="text-sm font-medium">Add to a list</span>
        <span className="text-xs text-foreground/50">
          {inCount > 0 ? `In ${inCount} of your lists` : open ? "Close" : "Open"}
        </span>
      </button>

      {open && (
        <div className="mt-3">
          {lists.length > 0 && (
            <ul className="mb-3">
              {lists.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-4 border-b border-border py-2">
                  <Link href={`/lists/${l.id}`} className="min-w-0 truncate text-sm hover:opacity-60">
                    {l.title}
                    <span className="ml-2 text-xs text-foreground/45">{l.count}</span>
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => toggle(l)}
                    aria-pressed={l.contains}
                    aria-label={`${l.contains ? "Remove" : "Add"} ${name} ${l.contains ? "from" : "to"} ${l.title}`}
                    className={cn(
                      "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      l.contains
                        ? "bg-primary text-primary-foreground"
                        : "border border-foreground/30 hover:border-foreground",
                    )}
                  >
                    {l.contains ? "Added" : "Add"}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={create} className="flex items-end gap-3">
            <label className="min-w-0 flex-1">
              <span className="sr-only">New list title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                placeholder={lists.length ? "Or begin a new list…" : "Name your first list…"}
                className="w-full border-b border-foreground/30 bg-transparent py-1.5 text-sm outline-none placeholder:text-foreground/35 focus:border-foreground"
              />
            </label>
            <button type="submit" disabled={pending || !title.trim()} className={cn(linkCls, "pb-2 disabled:opacity-40")}>
              Create
            </button>
          </form>
          {error && <p className="mt-2 text-xs text-red-700 dark:text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { setPrivate, updateBio } from "@/app/actions";

const MAX = 160;
const linkCls = "text-xs font-medium text-foreground/65 transition-colors hover:text-foreground";

/** Link to the member's public page, with an editable one-line bio. */
export function PublicPage({
  username,
  bio: initial,
  isPrivate: initialPrivate,
}: {
  username: string;
  bio: string | null;
  isPrivate: boolean;
}) {
  const [isPrivate, setIsPrivate] = useState(initialPrivate);
  const [bio, setBio] = useState(initial ?? "");
  const [draft, setDraft] = useState(initial ?? "");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function togglePrivate() {
    const next = !isPrivate;
    setIsPrivate(next);
    setError(null);
    startTransition(async () => {
      const res = await setPrivate(next);
      if (!res.ok) {
        setIsPrivate(!next);
        setError(res.error);
      }
    });
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const res = await updateBio(draft);
      if (res.ok) {
        setBio(res.data ?? "");
        setEditing(false);
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div className="min-w-0">
      {editing ? (
        <div>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
            onKeyDown={(e) => e.key === "Enter" && save()}
            autoFocus
            placeholder="A line about your taste, e.g. Japanese denim and too many chore coats."
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/65 focus:border-foreground/50 sm:w-[28rem]"
          />
          <div className="mt-2 flex items-center gap-4">
            <span className="text-xs tabular-nums text-foreground/65">
              {draft.length}/{MAX}
            </span>
            <button
              type="button"
              onClick={() => {
                setDraft(bio);
                setEditing(false);
              }}
              className={linkCls}
            >
              Cancel
            </button>
            <button type="button" onClick={save} disabled={pending} className={linkCls + " text-foreground"}>
              {pending ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        bio && <p className="text-sm text-foreground/70">{bio}</p>
      )}
      {error && <p className="mt-2 text-xs text-foreground/70">{error}</p>}
      {!editing && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href={`/members/${username}`} className={linkCls}>
            {isPrivate ? "View your page" : "View your public page"}
          </Link>
          <button type="button" onClick={() => setEditing(true)} className={linkCls}>
            {bio ? "Edit bio" : "Add a bio"}
          </button>
          <button type="button" onClick={togglePrivate} disabled={pending} aria-pressed={isPrivate} className={linkCls}>
            {isPrivate ? "Make profile public" : "Make profile private"}
          </button>
        </div>
      )}
      {!editing && isPrivate && (
        <p className="mt-1.5 text-xs text-foreground/65">
          Your profile is private: only you can see your page, and your activity stays out of others&apos; feeds.
        </p>
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useClerk } from "@clerk/nextjs";
import { deleteAccount } from "@/app/actions";

/** Download your data, or delete your account (type your username to confirm). */
export function AccountSettings({ username }: { username: string }) {
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      const res = await deleteAccount(confirm);
      if (!res.ok) return setError(res.error);
      // The login is already gone on the server, so signing out may have nothing to end: don't wait on it.
      await Promise.race([signOut().catch(() => {}), new Promise((done) => setTimeout(done, 2500))]);
      // Full reload on purpose: the login no longer exists, so client-side navigation would keep stale auth state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/";
    });
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="text-sm font-medium">Your data</p>
        <p className="mt-1 text-xs text-foreground/55">Ratings, reviews, likes, pieces, wears and lists, as a JSON file.</p>
        <a href="/api/me/export" className="mt-3 inline-block rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:border-foreground/40">
          Download my data
        </a>
      </div>
      <div className="rounded-lg border border-border bg-surface p-4">
        <p className="text-sm font-medium">Delete account</p>
        <p className="mt-1 text-xs text-foreground/55">Removes everything you&apos;ve logged and your login. This can&apos;t be undone.</p>
        {open ? (
          <div className="mt-3 space-y-2">
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={`Type ${username} to confirm`}
              aria-label="Type your username to confirm"
              className="w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm outline-none focus:border-red-600"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={remove}
                disabled={pending || confirm.trim() !== username}
                className="rounded-md bg-red-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
              >
                {pending ? "Deleting…" : "Delete forever"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium text-foreground/50 hover:text-foreground">
                Cancel
              </button>
            </div>
            {error && <p className="text-xs text-red-700 dark:text-red-400">{error}</p>}
          </div>
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="mt-3 text-xs font-medium text-red-700 hover:underline dark:text-red-400">
            Delete my account…
          </button>
        )}
      </div>
    </div>
  );
}

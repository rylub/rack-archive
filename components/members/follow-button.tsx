"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { followMember } from "@/app/actions";
import type { FollowState } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const base = "inline-flex min-w-[7rem] items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors";

/** Follow / Following toggle on a member page. Optimistic; reverts on error. */
export function FollowButton({ username, name, initial }: { username: string; name: string; initial: FollowState }) {
  const [following, setFollowing] = useState(initial.following);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (initial.self) {
    return (
      <Link href="/collection" className={cn(base, "border border-border text-foreground/70 hover:text-foreground")}>
        Edit your archive
      </Link>
    );
  }

  if (!initial.signedIn) {
    return (
      <SignInButton mode="modal">
        <button type="button" className={cn(base, "bg-primary text-primary-foreground hover:opacity-85")}>
          Follow {name}
        </button>
      </SignInButton>
    );
  }

  function toggle() {
    const next = !following;
    setFollowing(next);
    setError(null);
    startTransition(async () => {
      const res = await followMember(username, next);
      if (!res.ok) {
        setFollowing(!next);
        setError(res.error);
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={following}
        disabled={pending}
        className={cn(
          base,
          "group border border-primary",
          following ? "bg-transparent text-foreground hover:bg-foreground/5" : "bg-primary text-primary-foreground hover:opacity-85"
        )}
      >
        {following ? (
          <>
            <span className="group-hover:hidden">Following</span>
            <span className="hidden group-hover:inline">Unfollow</span>
          </>
        ) : (
          `Follow ${name}`
        )}
      </button>
      {error && <p className="mt-1 text-xs text-foreground/70">{error}</p>}
    </div>
  );
}

export function FollowButtonSkeleton() {
  return <div className="h-9 w-28 animate-pulse rounded-md bg-foreground/[0.06]" />;
}

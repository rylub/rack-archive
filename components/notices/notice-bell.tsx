"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

/** Navbar bell with an unread count. Rendered for signed-in members only. */
export function NoticeBell({ pathname }: { pathname: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/notices/unread", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { count: 0 }))
        .then((j: { count: number }) => alive && setCount(j.count))
        .catch(() => {});
    load();
    const clear = () => setCount(0);
    window.addEventListener("focus", load);
    window.addEventListener("notices:seen", clear);
    return () => {
      alive = false;
      window.removeEventListener("focus", load);
      window.removeEventListener("notices:seen", clear);
    };
  }, [pathname]);

  const active = pathname.startsWith("/notices");
  return (
    <Link
      href="/notices"
      aria-label={count ? `Notices, ${count} unread` : "Notices"}
      className={cn(
        "relative flex items-center transition-colors hover:text-foreground",
        active ? "text-foreground" : "text-foreground/65"
      )}
    >
      <Bell className="h-4 w-4 md:h-3.5 md:w-3.5" strokeWidth={1.5} />
      {count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 font-sans text-[9px] leading-none text-background">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

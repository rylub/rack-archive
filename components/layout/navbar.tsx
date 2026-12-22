"use client";

import Link from "next/link";
import { Mark } from "@/components/layout/mark";
import { usePathname } from "next/navigation";
import { SignInButton, SignUpButton, Show, UserButton } from "@clerk/nextjs";
import { Suspense, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SearchPalette } from "@/components/layout/search-palette";
import { NoticeBell } from "@/components/notices/notice-bell";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/brands", label: "Brands" },
  { href: "/drops", label: "Drops" },
  { href: "/lists", label: "Lists" },
];

/**
 * The pathname is request data on routes with unknown params (e.g. /members/[username]),
 * so it's read inside Suspense; the shell renders first without an active link.
 */
export function Navbar() {
  return (
    <Suspense fallback={<NavbarView pathname="" />}>
      <NavbarWithPath />
    </Suspense>
  );
}

function NavbarWithPath() {
  return <NavbarView pathname={usePathname()} />;
}

function NavbarView({ pathname }: { pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);

  // Close the phone menu whenever the route changes.
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  // Lock page scroll behind the open menu.
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const linkCls = (href: string) =>
    cn(
      "transition-colors hover:text-foreground",
      pathname.startsWith(href) ? "text-foreground" : "text-foreground/50",
    );

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="-ml-2 flex h-10 w-10 flex-col items-center justify-center gap-[5px] md:hidden"
          >
            <span
              className={cn(
                "block h-px w-5 bg-foreground transition-transform duration-300",
                menuOpen && "translate-y-[3px] rotate-45",
              )}
            />
            <span
              className={cn(
                "block h-px w-5 bg-foreground transition-transform duration-300",
                menuOpen && "-translate-y-[3px] -rotate-45",
              )}
            />
          </button>

          <Link href="/" className="flex items-center gap-1.5 whitespace-nowrap font-serif text-lg font-semibold tracking-tight text-foreground">
            <Mark className="h-5 w-5 shrink-0" />
            Rack Archive
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={linkCls(l.href)}>
                {l.label}
              </Link>
            ))}
            <Suspense>
              <Show when="signed-in">
                <Link href="/feed" className={linkCls("/feed")}>
                  Feed
                </Link>
                <Link href="/collection" className={linkCls("/collection")}>
                  Collection
                </Link>
              </Show>
            </Suspense>
          </nav>

          <div className="ml-auto flex items-center justify-end gap-4 text-sm md:gap-5">
            <SearchPalette />
            <Suspense>
              <Show when="signed-in">
                <NoticeBell pathname={pathname} />
              </Show>
            </Suspense>
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
            <Suspense>
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="hidden text-foreground/60 transition-colors hover:text-foreground md:inline"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <button
                    type="button"
                    className="hidden rounded-md bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 md:inline"
                  >
                    Join
                  </button>
                </SignUpButton>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </Suspense>
          </div>
        </div>
      </header>
      {/* Skip-link target: every page renders the navbar first, so content starts here. */}
      <div id="content" tabIndex={-1} className="scroll-mt-16 outline-none" />

      {/* Phone menu — outside the header: its backdrop-blur would trap a fixed child. */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col overflow-y-auto bg-background px-6 pb-10 pt-8 md:hidden"
          >
            <nav className="flex flex-col">
              {[{ href: "/", label: "Home" }, ...LINKS].map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.04 * i }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block border-b border-border py-3.5 text-2xl font-semibold tracking-tight",
                      (l.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(l.href)) && "underline decoration-2 underline-offset-8",
                    )}
                  >
                    {l.label}
                  </Link>
                </motion.div>
              ))}
              <Suspense>
                <Show when="signed-in">
                  <Link
                    href="/feed"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block border-b border-border py-3.5 text-2xl font-semibold tracking-tight",
                      pathname.startsWith("/feed") && "underline decoration-2 underline-offset-8",
                    )}
                  >
                    Feed
                  </Link>
                  <Link
                    href="/collection"
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "block border-b border-border py-3.5 text-2xl font-semibold tracking-tight",
                      pathname.startsWith("/collection") && "underline decoration-2 underline-offset-8",
                    )}
                  >
                    Collection
                  </Link>
                </Show>
              </Suspense>
            </nav>

            <div className="mt-auto space-y-6 pt-12">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-foreground/50">
                <span>Light / dark</span>
                <ThemeToggle />
              </div>
              <Suspense>
                <Show when="signed-out">
                  <div className="grid grid-cols-2 gap-3">
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="rounded-md border border-primary py-3 text-sm font-medium"
                      >
                        Sign in
                      </button>
                    </SignInButton>
                    <SignUpButton mode="modal">
                      <button
                        type="button"
                        className="rounded-md bg-primary py-3 text-sm font-medium text-primary-foreground"
                      >
                        Join
                      </button>
                    </SignUpButton>
                  </div>
                </Show>
              </Suspense>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

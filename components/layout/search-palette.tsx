"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { rank, type SearchIndex, type SearchResult } from "@/lib/search";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

/** ⌘K / Ctrl+K search for brands, kinds and pieces, available from the navbar on every page. */
export function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else setOpen(true);
      } else if (e.key === "Escape" && open) {
        close();
      } else if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    if (index) return;
    fetch("/api/search")
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => setIndex({ brands: [], pieces: [] }));
  }, [open, index]);

  const results = useMemo(() => (index ? rank(index, query) : []), [index, query]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function go(r: SearchResult) {
    close();
    router.push(r.href);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="group flex items-center gap-2 text-foreground/65 transition-colors hover:text-foreground"
      >
        <Search className="h-4 w-4 md:h-3.5 md:w-3.5" strokeWidth={1.5} />
        <span className="sr-only md:not-sr-only">
          Search<span className="sr-only"> the archive</span>
        </span>
        <kbd aria-hidden className="ml-1 hidden rounded border border-border px-1.5 py-0.5 font-sans text-[10px] text-foreground/65 md:inline">⌘K</kbd>
      </button>

      {/* Outside the menu bar: its blur would otherwise trap the backdrop inside it. */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="search"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[80] flex items-start justify-center bg-foreground/15 px-4 pt-[10vh] sm:px-6 sm:pt-[14vh] backdrop-blur-[2px]"
                onMouseDown={(e) => e.target === e.currentTarget && close()}
              >
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease }}
                  role="dialog"
                  aria-label="Search the archive"
                  className="w-full max-w-xl overflow-hidden rounded-xl border border-border bg-background text-left text-foreground shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <Search className="h-5 w-5 text-foreground/65" strokeWidth={1.25} />
                    <input
                      ref={inputRef}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setActive((a) => Math.max(0, Math.min(a + 1, results.length - 1)));
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setActive((a) => Math.max(a - 1, 0));
                        } else if (e.key === "Enter" && results[active]) go(results[active]);
                      }}
                      placeholder={index ? `Search ${index.brands.length} brands and ${index.pieces.length} pieces…` : "Search brands and pieces…"}
                      className="flex-1 bg-transparent text-base outline-none placeholder:text-foreground/65"
                      role="combobox"
                      aria-label="Search brands and pieces"
                      aria-autocomplete="list"
                      aria-expanded={results.length > 0}
                      aria-controls="search-results"
                      aria-activedescendant={results[active] ? `search-result-${active}` : undefined}
                    />
                    <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-foreground/65">Esc</kbd>
                  </div>

                  <div className="max-h-[50vh] overflow-y-auto">
                    {!query.trim() ? (
                      <p className="px-4 py-6 text-sm text-foreground/65">
                        Type a brand, a kind or a piece: Margiela, denim, 501…
                      </p>
                    ) : !index ? (
                      <p className="px-4 py-6 text-sm text-foreground/65">Loading…</p>
                    ) : results.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-foreground/65">
                        No brands or pieces match &ldquo;{query}&rdquo;.
                      </p>
                    ) : (
                      <ul id="search-results" role="listbox" aria-label="Results" className="py-1.5">
                        {results.map((r, i) => (
                          <li
                            key={r.href}
                            id={`search-result-${i}`}
                            ref={i === active ? activeRef : undefined}
                            role="option"
                            aria-selected={i === active}
                            // Keyboards pick a result from the text box, so the option needs no button of its own.
                            onMouseEnter={() => setActive(i)}
                            onClick={() => go(r)}
                            className={cn(
                              "flex cursor-pointer items-center justify-between gap-4 px-4 py-2 transition-colors",
                              i === active ? "bg-foreground/[0.05]" : ""
                            )}
                          >
                            <span className="min-w-0 truncate text-sm font-medium">
                              {r.kind === "category" && <span className="font-normal text-foreground/65">All </span>}
                              {r.label}
                            </span>
                            <span className="flex shrink-0 items-center gap-2 text-xs text-foreground/65">
                              {r.meta}
                              <span className="rounded border border-border px-1 py-px text-[9px] uppercase tracking-wide">
                                {r.kind === "category" ? "Kind" : r.kind}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

"use client";

import { useState, useRef, useCallback, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useClerk } from "@clerk/nextjs";
import { saveOnboarding } from "@/app/actions";
import { motion, AnimatePresence } from "framer-motion";
import {
  ONBOARDING_BRANDS,
  ONBOARDING_CATEGORIES,
  type OnboardingBrand,
} from "@/lib/data/onboarding-brands";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

type Step = "welcome" | "brands";
const MIN = 5;
const STORAGE_KEY = "rack-archive:onboarding-picks";
const ease = [0.22, 1, 0.36, 1] as const;

const TASTE_COPY: { count: number; label: string }[] = [
  { count: 0, label: "Like the brands you wear, or wish you did." },
  { count: 1, label: "A beginning." },
  { count: 3, label: "A point of view is forming." },
  { count: MIN, label: "Enough to begin — though there's no hurry." },
  { count: 8, label: "Decided instincts." },
  { count: 12, label: "A considered wardrobe." },
  { count: 16, label: "Thoroughly curated." },
  { count: 20, label: "A collection worth keeping." },
];

function getTaste(count: number) {
  let result = TASTE_COPY[0];
  for (const t of TASTE_COPY) if (count >= t.count) result = t;
  return result;
}

type FloatingToast = { id: number; name: string; x: number; y: number };

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("welcome");
  const [activeCategory, setActiveCategory] = useState(ONBOARDING_CATEGORIES[0]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const gridRef = useRef<HTMLDivElement>(null);
  const toastId = useRef(0);
  const { isLoaded, isSignedIn } = useAuth();
  const clerk = useClerk();
  const [saving, startSaving] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const resumed = useRef(false);

  // Picks survive the sign-up detour (and accidental reloads) in localStorage.
  // `restored` holds back the save below until they're read, or it would overwrite them with an empty list.
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(stored) && stored.length) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
        setSelected(new Set(stored.filter((id) => ONBOARDING_BRANDS.some((b) => b.id === id))));
        setStep("brands");
      }
    } catch {}
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) localStorage.setItem(STORAGE_KEY, JSON.stringify([...selected]));
  }, [restored, selected]);

  const filtered = ONBOARDING_BRANDS.filter(
    (b) =>
      b.category === activeCategory &&
      (search === "" || b.name.toLowerCase().includes(search.toLowerCase()))
  );
  const taste = getTaste(selected.size);
  const canContinue = selected.size >= MIN;

  const spawnToast = useCallback((brand: OnboardingBrand, el: HTMLButtonElement) => {
    const rect = el.getBoundingClientRect();
    const id = ++toastId.current;
    setToasts((p) => [...p, { id, name: brand.name, x: rect.left + rect.width / 2, y: rect.top }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 900);
  }, []);

  function toggle(brand: OnboardingBrand, e: React.MouseEvent<HTMLButtonElement>) {
    const wasSelected = selected.has(brand.id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(brand.id)) next.delete(brand.id);
      else next.add(brand.id);
      return next;
    });
    if (!wasSelected) spawnToast(brand, e.currentTarget);
  }

  function shuffle() {
    const pool = ONBOARDING_BRANDS.filter((b) => b.category === activeCategory && !selected.has(b.id));
    const picks = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    setSelected((prev) => {
      const next = new Set(prev);
      picks.forEach((b) => next.add(b.id));
      return next;
    });
  }

  function switchCategory(cat: string) {
    setActiveCategory(cat);
    setSearch("");
    gridRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }

  function removeSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function save(ids: string[]) {
    startSaving(async () => {
      setSaveError(null);
      const res = await saveOnboarding(ids);
      if (!res.ok) return setSaveError(res.error);
      localStorage.removeItem(STORAGE_KEY);
      router.push("/rank");
    });
  }

  function finish() {
    if (isSignedIn) return save([...selected]);
    // Ask them to join, then come back here and save automatically.
    clerk.openSignUp({
      forceRedirectUrl: "/onboarding?resume=1",
      signInForceRedirectUrl: "/onboarding?resume=1",
    });
  }

  // Returning from sign-up: save what they picked before.
  useEffect(() => {
    if (resumed.current || !isLoaded || !isSignedIn) return;
    if (!new URLSearchParams(window.location.search).has("resume")) return;
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (Array.isArray(stored) && stored.length >= MIN) {
      resumed.current = true;
      save(stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when auth resolves
  }, [isLoaded, isSignedIn]);

  const selectedList = Array.from(selected)
    .map((id) => ONBOARDING_BRANDS.find((b) => b.id === id))
    .filter((b): b is OnboardingBrand => !!b);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Floating "+ Brand" notes */}
      <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 1, y: 0, x: "-50%" }}
              animate={{ opacity: 0, y: -50, x: "-50%" }}
              transition={{ duration: 0.85, ease }}
              style={{ left: t.x, top: t.y, position: "fixed" }}
              className="whitespace-nowrap font-serif text-lg italic text-foreground"
            >
              + {t.name}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {/* ══════ WELCOME ══════ */}
        {step === "welcome" && (
          <motion.div
            key="welcome"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.7, ease }}
            className="flex min-h-screen flex-col"
          >
            <header className="flex justify-center pt-10">
              <span className="font-serif text-xl font-semibold tracking-tight">Rack Archive</span>
            </header>

            <div className="flex flex-1 flex-col items-center justify-center px-10 text-center">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.8, ease }}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/65"
              >
                Start your collection
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 1, ease }}
                className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-tight md:text-5xl"
              >
                Like brands. Rank them.
                <br />
                <span className="text-foreground/65">Log what you own.</span>
              </motion.h1>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.8, ease }}
                className="mt-12 flex flex-col items-center gap-5"
              >
                <button
                  type="button"
                  onClick={() => setStep("brands")}
                  className="rounded-md bg-primary px-8 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85"
                >
                  Pick your brands
                </button>
                <p className="text-sm text-foreground/65">Takes about two minutes.</p>
              </motion.div>
            </div>

            <footer className="flex flex-wrap justify-center gap-x-8 gap-y-2 pb-10 text-xs text-foreground/65">
              <span>Folders by kind</span>
              <span>Where it&apos;s made</span>
              <span>Sustainability estimates</span>
              <span>Pieces you own</span>
            </footer>
          </motion.div>
        )}

        {/* ══════ BRAND PICKER ══════ */}
        {step === "brands" && (
          <motion.div
            key="brands"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, ease }}
            className="flex h-[100dvh] flex-col overflow-hidden"
          >
            {/* ── Top bar ── */}
            <div className="shrink-0 border-b border-border px-5 pb-5 pt-5 md:px-10 md:pb-6 md:pt-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:gap-8">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/65">Pick at least five</p>
                  <h2 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
                    Which brands do you wear?
                  </h2>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={taste.label}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.25 }}
                      className="mt-1 hidden text-sm text-foreground/70 md:block"
                    >
                      {taste.label}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="flex shrink-0 items-end justify-between gap-6 md:justify-start md:gap-8">
                  <div className="md:text-right">
                    <div className="text-3xl font-semibold tabular-nums leading-none md:text-4xl">
                      <motion.span
                        key={selected.size}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="inline-block"
                      >
                        {selected.size}
                      </motion.span>
                      {!canContinue && <span className="text-foreground/65"> / {MIN}</span>}
                    </div>
                    <div className="mt-1 text-xs text-foreground/65">
                      {canContinue ? "chosen" : `${MIN - selected.size} more to begin`}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <button
                      type="button"
                      onClick={finish}
                      disabled={!canContinue || saving}
                      className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-20"
                    >
                      {saving ? "Saving…" : isSignedIn || !canContinue ? "Continue" : "Join to save"}
                    </button>
                    {saveError && <p className="mt-2 font-serif text-sm italic text-foreground/70">{saveError}</p>}
                  </div>
                </div>
              </div>

              {/* Progress hairline */}
              <div className="mt-5 h-px bg-border md:mt-6">
                <motion.div
                  className="h-px bg-foreground"
                  animate={{ width: `${Math.min((selected.size / MIN) * 100, 100)}%` }}
                  transition={{ duration: 0.6, ease }}
                />
              </div>
            </div>

            {/* ── Body ── */}
            <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
              {/* Categories: a scrolling strip on phones, a column on desktop */}
              <aside className="flex shrink-0 flex-col border-b border-border md:w-60 md:border-b-0 md:border-r">
                <ul className="flex gap-6 overflow-x-auto px-5 py-3 [scrollbar-width:none] md:block md:flex-1 md:overflow-y-auto md:px-10 md:py-8">
                  {ONBOARDING_CATEGORIES.map((cat) => {
                    const count = ONBOARDING_BRANDS.filter((b) => b.category === cat && selected.has(b.id)).length;
                    const isActive = activeCategory === cat;
                    return (
                      <li key={cat} className="shrink-0">
                        <button
                          type="button"
                          onClick={() => switchCategory(cat)}
                          className={cn(
                            "flex w-full items-baseline gap-1.5 whitespace-nowrap py-1 text-left font-serif text-xl font-light transition-colors md:justify-between md:gap-0 md:py-2.5 md:text-2xl",
                            isActive ? "italic text-foreground" : "text-foreground/65 hover:text-foreground/80"
                          )}
                        >
                          {cat}
                          {count > 0 && (
                            <span className="font-serif text-sm not-italic text-foreground/70">{count}</span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* Grid */}
              <div className="flex flex-1 flex-col overflow-hidden">
                <div className="flex shrink-0 items-center gap-4 border-b border-border px-5 py-3 md:gap-8 md:px-8 md:py-4">
                  <div className="relative flex flex-1 items-center">
                    <Search className="absolute left-0 h-4 w-4 text-foreground/65" strokeWidth={1.25} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={`Search ${activeCategory.toLowerCase()}…`}
                      className="w-full bg-transparent py-1 pl-7 pr-6 font-serif text-xl outline-none placeholder:italic placeholder:text-foreground/65"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                        className="absolute right-0 text-foreground/65 hover:text-foreground"
                      >
                        <X className="h-4 w-4" strokeWidth={1.25} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={shuffle}
                    title="Add three brands from this kind at random"
                    className="shrink-0 text-[11px] uppercase tracking-[0.28em] underline decoration-foreground/30 underline-offset-[6px] transition-colors hover:decoration-foreground"
                  >
                    Surprise me
                  </button>
                  <span className="hidden shrink-0 font-serif text-sm italic text-foreground/65 md:inline">
                    {filtered.length} brands
                  </span>
                </div>

                <div ref={gridRef} className="flex-1 overflow-y-auto p-4 md:p-8">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeCategory + search}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="columns-2 gap-3 md:columns-3 md:gap-4 xl:columns-4"
                    >
                      {filtered.map((brand, i) => {
                        const isSelected = selected.has(brand.id);
                        const h = brand.size === "lg" ? "h-44" : brand.size === "sm" ? "h-24" : "h-32";
                        return (
                          <motion.button
                            key={brand.id}
                            type="button"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.015, duration: 0.35, ease }}
                            whileTap={{ scale: 0.98 }}
                            onClick={(e) => toggle(brand, e)}
                            aria-pressed={isSelected}
                            className={cn(
                              "relative mb-3 flex w-full break-inside-avoid flex-col justify-end p-4 text-left md:mb-4 md:p-5 transition-colors duration-300",
                              h,
                              isSelected
                                ? "bg-primary text-primary-foreground"
                                : "bg-plate text-foreground hover:bg-foreground/[0.08]"
                            )}
                          >
                            <AnimatePresence>
                              {isSelected && (
                                <motion.span
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="absolute right-5 top-4 font-serif text-sm italic"
                                >
                                  chosen
                                </motion.span>
                              )}
                            </AnimatePresence>
                            <span
                              className={cn(
                                "font-serif font-light leading-tight",
                                brand.size === "lg" ? "text-3xl" : "text-2xl"
                              )}
                            >
                              {brand.name}
                            </span>
                          </motion.button>
                        );
                      })}

                      {filtered.length === 0 && (
                        <p className="py-16 text-center font-serif text-2xl italic text-foreground/65">
                          No brand called &ldquo;{search}&rdquo;.
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Picks tray */}
                <AnimatePresence>
                  {selectedList.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 24 }}
                      transition={{ duration: 0.4, ease }}
                      className="flex shrink-0 items-center gap-6 border-t border-border px-8 py-4"
                    >
                      <span className="shrink-0 text-[10px] uppercase tracking-[0.3em] text-foreground/65">
                        Your picks
                      </span>
                      <div className="flex flex-1 gap-5 overflow-x-auto [scrollbar-width:none]">
                        <AnimatePresence>
                          {selectedList.map((brand) => (
                            <motion.button
                              key={brand.id}
                              type="button"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              onClick={() => removeSelected(brand.id)}
                              title={`Remove ${brand.name}`}
                              className="group flex shrink-0 items-center gap-1.5 font-serif text-lg italic text-foreground/75 transition-colors hover:text-foreground"
                            >
                              {brand.name}
                              <X className="h-3 w-3 opacity-40 group-hover:opacity-100" strokeWidth={1.5} />
                            </motion.button>
                          ))}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, X } from "lucide-react";
import { SignInButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "model"; text: string };

const ease = [0.22, 1, 0.36, 1] as const;

function suggestions(topic?: string) {
  return topic
    ? [
        `How does ${topic} fit?`,
        `What should I buy first from ${topic}?`,
        `Which brands are similar to ${topic}?`,
      ]
    : [
        "Where should I start with Japanese denim?",
        "Brands like Our Legacy, but quieter",
        "What's worth buying this winter?",
      ];
}

/**
 * "Ask the Archive" — the AI concierge. Renders its own trigger (a floating
 * button or an inline link) and a right-hand drawer.
 */
export function AskArchive({
  variant = "floating",
  topic,
  className,
}: {
  variant?: "floating" | "link";
  topic?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    const history = messages;
    setMessages([...history, { role: "user", text: message }]);
    setInput("");
    setError(null);
    setNeedsAuth(false);
    setPending(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, topic, history }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }
      if (!res.ok) throw new Error(data.error ?? "The Archive is unavailable right now.");
      setMessages((m) => [...m, { role: "model", text: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {variant === "floating" ? (
        <motion.button
          type="button"
          onClick={() => setOpen(true)}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.6, ease }}
          className={cn(
            "fixed bottom-5 right-5 z-40 bg-primary px-5 py-3 sm:bottom-8 sm:right-8 sm:px-6 sm:py-3.5 text-[11px] uppercase tracking-[0.28em] text-primary-foreground shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)] transition-opacity hover:opacity-90",
            className
          )}
        >
          Ask the Archive
        </motion.button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "text-[11px] uppercase tracking-[0.28em] text-foreground underline decoration-foreground/30 underline-offset-[6px] transition-colors hover:decoration-foreground",
            className
          )}
        >
          Ask the Archive
        </button>
      )}

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-foreground/15 backdrop-blur-[2px]"
            />
            <motion.aside
              key="drawer"
              role="dialog"
              aria-label="Ask the Archive"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.55, ease }}
              className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[440px] flex-col sm:border-l border-border bg-background text-left text-foreground"
            >
              <header className="flex items-start justify-between border-b border-border px-8 pb-6 pt-8">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-foreground/65">Concierge</p>
                  <h2 className="mt-1 font-serif text-4xl font-light italic">Ask the Archive</h2>
                  {topic && <p className="mt-1 font-serif text-sm italic text-foreground/65">On {topic}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="mt-1 text-foreground/65 transition-colors hover:text-foreground"
                >
                  <X className="h-5 w-5" strokeWidth={1.25} />
                </button>
              </header>

              <div ref={scrollRef} className="flex-1 space-y-8 overflow-y-auto px-8 py-8">
                {messages.length === 0 && (
                  <div>
                    <p className="font-serif text-2xl font-light leading-snug text-foreground/75">
                      Questions on fit, where to begin, or what to look at next — ask away.
                    </p>
                    <ul className="mt-8 border-t border-border">
                      {suggestions(topic).map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            onClick={() => send(s)}
                            className="w-full border-b border-border py-4 text-left font-serif text-lg italic text-foreground/70 transition-colors hover:text-foreground"
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <p key={i} className="ml-auto max-w-[85%] text-right text-[14px] leading-relaxed text-foreground/70">
                      {m.text}
                    </p>
                  ) : (
                    <div
                      key={i}
                      className="whitespace-pre-wrap font-serif text-[1.15rem] font-light leading-relaxed text-foreground/90"
                    >
                      {m.text}
                    </div>
                  )
                )}

                {pending && (
                  <p className="font-serif text-lg italic text-foreground/65">
                    Consulting the archive<span className="animate-pulse">…</span>
                  </p>
                )}
                {error && <p className="font-serif text-lg italic text-foreground/70">{error}</p>}
                {needsAuth && (
                  <div className="border-t border-border pt-8">
                    <p className="font-serif text-2xl font-light leading-snug">
                      The concierge is for <em>members</em>.
                    </p>
                    <p className="mt-2 font-serif text-lg italic text-foreground/70">
                      Sign in and your question will be waiting.
                    </p>
                    <SignInButton mode="modal">
                      <button
                        type="button"
                        className="mt-6 bg-primary px-6 py-3 text-[11px] uppercase tracking-[0.28em] text-primary-foreground transition-opacity hover:opacity-85"
                      >
                        Sign in
                      </button>
                    </SignInButton>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="flex items-end gap-3 border-t border-border px-8 py-6"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  placeholder="Write a question…"
                  className="max-h-40 flex-1 resize-none border-b border-foreground/20 bg-transparent pb-2 font-serif text-lg outline-none placeholder:italic placeholder:text-foreground/65 focus:border-foreground/60"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || pending}
                  aria-label="Send"
                  className="flex h-9 w-9 shrink-0 items-center justify-center bg-primary text-primary-foreground transition-opacity disabled:opacity-25"
                >
                  <ArrowUp className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

"use client";

import { useState, useTransition } from "react";
import { suggestFactCorrection, type FactField } from "@/app/actions";

const FIELDS: { value: FactField; label: string }[] = [
  { value: "madeIn", label: "Where it's made" },
  { value: "ecoScore", label: "Sustainability" },
  { value: "fastFashion", label: "Fast fashion" },
  { value: "other", label: "Something else" },
];

const input = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/35 focus:border-foreground/50";

/** "Suggest a correction": members send fixes to brand facts, with a source, for review. */
export function FactCorrection({ slug, name }: { slug: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [field, setField] = useState<FactField>("madeIn");
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await suggestFactCorrection(slug, field, text, source);
      if (res.ok) {
        setText("");
        setSource("");
        setOpen(false);
        setMsg("Thanks. We'll check it against the source and update the facts.");
      } else setMsg(res.error);
    });
  }

  if (!open) {
    return (
      <span className="text-xs">
        <button type="button" onClick={() => setOpen(true)} className="font-medium text-foreground/60 underline-offset-4 hover:text-foreground hover:underline">
          Suggest a correction
        </button>
        {msg && <span className="ml-2 text-foreground/55">{msg}</span>}
      </span>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-lg border border-border bg-surface p-4">
      <p className="text-sm font-medium">Something wrong about {name}?</p>
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <select value={field} onChange={(e) => setField(e.target.value as FactField)} aria-label="Which fact" className={input}>
          {FIELDS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} required placeholder="What it should say" aria-label="Correction" className={input} />
      </div>
      <input
        value={source}
        onChange={(e) => setSource(e.target.value)}
        type="url"
        maxLength={300}
        placeholder="Source link (brand report, certification page…), optional but it helps"
        aria-label="Source link"
        className={input}
      />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending || text.trim().length < 5} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-40">
          {pending ? "Sending…" : "Send"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-xs font-medium text-foreground/50 hover:text-foreground">
          Cancel
        </button>
        {msg && <span className="text-xs text-red-700 dark:text-red-400">{msg}</span>}
      </div>
    </form>
  );
}

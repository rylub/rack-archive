"use client";

import { useState } from "react";
import { StarRating } from "@/components/ui/star-rating";
import type { PieceInput } from "@/app/actions";
import { FIT_LABELS, PIECE_TYPES } from "@/lib/data/pieces";
import type { FitLabel, PieceView } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const label = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/65";
const field =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-foreground/65 focus:border-foreground/50";

function Choice<T extends string | boolean>({
  value,
  options,
  onChange,
}: {
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T | null) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(value === o.value ? null : o.value)}
          className={cn(
            "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
            value === o.value
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-foreground/70 hover:border-foreground/40"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Log or edit a piece: what it is, whether you own it, and (if so) your verdict. */
export function PieceForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial?: PieceView;
  submitLabel: string;
  pending: boolean;
  onSubmit: (input: PieceInput) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? PIECE_TYPES[0]);
  const [status, setStatus] = useState<"OWNED" | "WISHLIST">(initial?.status === "WISHLIST" ? "WISHLIST" : "OWNED");
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [quality, setQuality] = useState(initial?.quality ?? 0);
  const [fit, setFit] = useState<FitLabel | null>(initial?.fit ?? null);
  const [again, setAgain] = useState<boolean | null>(initial?.wouldBuyAgain ?? null);
  const [review, setReview] = useState(initial?.review ?? "");

  const owned = status === "OWNED";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          name,
          category,
          status,
          rating: rating || null,
          quality: quality || null,
          fit,
          wouldBuyAgain: again,
          review,
        });
      }}
      className="space-y-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="piece-name">
            The piece
          </label>
          <input
            id="piece-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 80))}
            placeholder="e.g. Beta LT Jacket"
            autoFocus
            required
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="piece-type">
            Type
          </label>
          <select
            id="piece-type"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={cn(field, "cursor-pointer appearance-none")}
          >
            {PIECE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <span className={label}>In your wardrobe?</span>
        <Choice
          value={status}
          options={[
            { value: "OWNED", label: "I own it" },
            { value: "WISHLIST", label: "On my wishlist" },
          ]}
          onChange={(v) => setStatus(v ?? "OWNED")}
        />
      </div>

      {owned && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className={label}>Overall</span>
              <StarRating value={rating} onChange={setRating} size="md" />
            </div>
            <div>
              <span className={label}>Quality</span>
              <StarRating value={quality} onChange={setQuality} size="md" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className={label}>Fit</span>
              <Choice
                value={fit}
                options={(Object.keys(FIT_LABELS) as FitLabel[]).map((k) => ({ value: k, label: FIT_LABELS[k] }))}
                onChange={setFit}
              />
            </div>
            <div>
              <span className={label}>Would you buy it again?</span>
              <Choice
                value={again}
                options={[
                  { value: true, label: "Yes" },
                  { value: false, label: "No" },
                ]}
                onChange={setAgain}
              />
            </div>
          </div>
          <div>
            <label className={label} htmlFor="piece-notes">
              Notes
            </label>
            <textarea
              id="piece-notes"
              value={review}
              onChange={(e) => setReview(e.target.value.slice(0, 600))}
              rows={2}
              placeholder="Size you took, how it's wearing in, anything worth knowing…"
              className={cn(field, "resize-none text-lg")}
            />
          </div>
          {!rating && (
            <p className="text-xs text-foreground/65">
              Give it an overall rating to share your fit and quality notes with other members.
            </p>
          )}
        </>
      )}

      <div className="flex items-center justify-end gap-6">
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-foreground/65 transition-colors hover:text-foreground"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending || !name.trim()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-40"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

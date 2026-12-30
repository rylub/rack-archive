import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Compact page title row: what this screen is, a line of context, and actions on the right. */
export function PageHeader({
  title,
  subtitle,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mx-auto flex max-w-7xl flex-col gap-4 px-4 pb-6 pt-8 sm:flex-row sm:items-end sm:justify-between sm:px-6 md:pt-10",
        className,
      )}
    >
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-foreground/70">{subtitle}</div>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

/** A titled block: small uppercase label with a hairline, optional "See all" link. */
export function Section({
  title,
  href,
  more = "See all",
  aside,
  children,
  className,
  id,
}: {
  title: React.ReactNode;
  href?: string;
  more?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-8", className)}>
      <div className="mb-4 flex items-center justify-between gap-4 border-b border-border pb-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/70">{title}</h2>
        <div className="flex items-center gap-4 text-xs text-foreground/65">
          {aside}
          {href && (
            <Link href={href} className="inline-flex items-center gap-0.5 transition-colors hover:text-foreground">
              {more}
              <ChevronRight className="h-3 w-3" aria-hidden />
            </Link>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Row of big numbers, like a profile's stats. */
export function Stats({ items }: { items: { label: string; value: React.ReactNode; href?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 divide-border overflow-hidden rounded-lg border border-border bg-surface sm:grid-cols-4 sm:divide-x">
      {items.map((s) => (
        // Label first for screen readers, number first on screen.
        <div
          key={s.label}
          className="relative flex flex-col-reverse justify-end border-b border-border px-4 py-3 last:border-b-0 sm:border-b-0 [&:nth-child(odd)]:border-r sm:[&:nth-child(odd)]:border-r-0"
        >
          <dt className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-foreground/65">{s.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums tracking-tight">
            {s.href ? (
              // Covers the whole box, so all of it can be clicked.
              <Link href={s.href} className="transition-opacity after:absolute after:inset-0 hover:opacity-70">
                {s.value}
                <span className="sr-only"> {s.label}</span>
              </Link>
            ) : (
              s.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Pill-shaped filter link, for kinds and tags. */
export function Chip({ href, active, children }: { href: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-surface text-foreground/70 hover:border-foreground/40 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

export const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-40";
export const secondaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium transition-colors hover:border-foreground/40 disabled:opacity-40";

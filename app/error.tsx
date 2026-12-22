"use client";

import { useEffect } from "react";
import Link from "next/link";
import { primaryBtn, secondaryBtn } from "@/components/app/section";

/** Any page that fails to render lands here. Pages draw their own navbar, so this brings a minimal one. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6">
          <Link href="/" className="whitespace-nowrap font-serif text-lg font-semibold tracking-tight text-foreground">
            Rack Archive
          </Link>
        </div>
      </header>
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/50">
          Something went wrong
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          This page didn&apos;t load
        </h1>
        <p className="mt-2 text-sm text-foreground/55">
          It&apos;s usually temporary. Try again, or head back to the brands.
        </p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={() => retry()} className={primaryBtn}>
            Try again
          </button>
          <Link href="/brands" className={secondaryBtn}>
            Browse brands
          </Link>
        </div>
        {digest && (
          <p className="mt-6 text-[11px] text-foreground/35">
            Error reference {digest}
          </p>
        )}
      </main>
    </>
  );
}

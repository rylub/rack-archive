import Link from "next/link";
import { Suspense } from "react";
import { Plate } from "@/components/brands/plate";

/** Split editorial frame for the Clerk sign-in / sign-up pages. */
export function AuthFrame({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2 text-foreground">
      <div className="relative flex flex-col justify-between overflow-hidden border-b border-border p-8 lg:border-b-0 lg:border-r lg:p-12">
        <Plate name="Rack Archive" size="lg" className="absolute inset-0" />
        <Link href="/" className="relative font-serif text-xl font-semibold tracking-tight">
          Rack Archive
        </Link>
        <div className="relative mt-16 lg:mt-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/50">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight lg:text-5xl">{title}</h1>
        </div>
      </div>
      <div className="flex items-center justify-center p-4 py-10 sm:p-12">
        <Suspense>{children}</Suspense>
      </div>
    </div>
  );
}

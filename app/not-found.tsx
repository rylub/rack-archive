import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { primaryBtn, secondaryBtn } from "@/components/app/section";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground/65">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-sm text-foreground/70">It may have moved, or the brand isn&apos;t in the archive yet.</p>
        <div className="mt-6 flex gap-3">
          <Link href="/brands" className={primaryBtn}>
            Browse brands
          </Link>
          <Link href="/" className={secondaryBtn}>
            Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

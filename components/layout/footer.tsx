import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-10 border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-foreground/65 sm:px-6">
        <Link href="/" className="font-serif text-base font-semibold tracking-tight text-foreground">
          Rack Archive
        </Link>
        <nav className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/brands" className="hover:text-foreground">Brands</Link>
          <Link href="/lists" className="hover:text-foreground">Lists</Link>
          <Link href="/drops" className="hover:text-foreground">Drops</Link>
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/photo-credits" className="hover:text-foreground">Photo credits</Link>
        </nav>
        <span>Independent. Not affiliated with any brand listed.</span>
      </div>
    </footer>
  );
}

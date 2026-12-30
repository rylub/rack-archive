import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

/** Plain reading layout for policy pages. */
export function DocPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <article className="mx-auto max-w-2xl px-4 py-10 sm:px-6 [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_li]:mt-1 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 text-sm leading-relaxed text-foreground/80">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="text-xs text-foreground/65">Last updated {updated}</p>
        {children}
      </article>
      <Footer />
    </div>
  );
}

export const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

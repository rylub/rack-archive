import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getViewerArchive } from "@/lib/data/viewer";
import { getAllBrands } from "@/lib/data/queries";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PageHeader } from "@/components/app/section";
import { ImportForm } from "@/components/rank/import-form";

export const metadata: Metadata = { title: "Import your ranking — Rack Archive", robots: { index: false } };

async function Form() {
  const archive = await getAllBrands().then(getViewerArchive);
  if (!archive) redirect("/sign-in");
  return (
    <section className="mx-auto max-w-xl px-4 pb-12 sm:px-6">
      <ImportForm />
    </section>
  );
}

export default function ImportPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <PageHeader title="Import your ranking" subtitle="Already know your favourites? Paste them in and skip the comparisons." />
      <Suspense fallback={<div className="mx-auto h-64 max-w-xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Form />
      </Suspense>
      <Footer />
    </div>
  );
}

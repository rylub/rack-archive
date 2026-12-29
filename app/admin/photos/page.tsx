import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getPhotoQueue } from "@/lib/data/private-photos";
import { PhotoQueue } from "@/components/admin/photo-queue";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = { title: "Fill in photos — Rack Archive", robots: { index: false } };

async function Queue() {
  const queue = await getPhotoQueue();
  if (!queue) notFound();
  // A fresh list starts fresh: without the key, coming back here would keep what was skipped or undone last time.
  return <PhotoQueue key={queue.loadedAt} pieces={queue.pieces} brands={queue.brands} />;
}

export default function AdminPhotosPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <Suspense fallback={<div className="mx-auto mt-10 h-96 max-w-7xl animate-pulse rounded-lg bg-foreground/[0.04]" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

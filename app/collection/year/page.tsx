import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data/viewer";

// Reads the signed-in member, so it runs inside Suspense and the page shell can still prerender.
async function Redirect(): Promise<null> {
  const user = await getViewer();
  return redirect(user ? `/members/${user.username}/year` : "/sign-in");
}

// Shortcut from your collection to your own Year in review.
export default function MyYear() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-foreground/55">Opening your year…</p>}>
      <Redirect />
    </Suspense>
  );
}

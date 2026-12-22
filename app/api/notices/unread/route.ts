import { getUnreadNoticeCount } from "@/lib/data/viewer";

// Polled by the navbar bell. Per member, never cached.
export async function GET() {
  const count = await getUnreadNoticeCount();
  return Response.json({ count }, { headers: { "Cache-Control": "private, no-store" } });
}

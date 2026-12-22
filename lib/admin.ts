import "server-only";
import { ensureViewer } from "@/lib/data/viewer";

/** Admins are listed by username in ADMIN_USERNAMES (comma-separated). Nobody is an admin by default. */
export async function getAdmin() {
  const user = await ensureViewer();
  const admins = (process.env.ADMIN_USERNAMES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return user && admins.includes(user.username) ? user : null;
}

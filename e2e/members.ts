// Throwaway members for the browser tests. Clerk test keys only.
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

/** Every test member's username starts with this; cleanup only ever touches these. */
export const PREFIX = "e2e_";
/** This run's own members. */
const RUN_PREFIX = `${PREFIX}${process.env.E2E_RUN}_`;
const HOUR = 60 * 60 * 1000;

export type Member = { clerkId: string; username: string; ticket: string };

export const db = new PrismaClient({
  adapter: new PrismaPg(new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 })),
});

async function clerk<T>(method: string, path: string, body?: unknown): Promise<T> {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw new Error("Browser tests need a Clerk test key (sk_test_).");
  const res = await fetch(`https://api.clerk.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  // Already gone is fine when deleting.
  if (!res.ok && !(method === "DELETE" && res.status === 404)) {
    throw new Error(`Clerk ${method} ${path}: ${res.status} ${(await res.text()).slice(0, 300)}`);
  }
  return res.json() as Promise<T>;
}

export async function createMember(username = `${RUN_PREFIX}${randomBytes(5).toString("hex")}`): Promise<Member> {
  const { id } = await clerk<{ id: string }>("POST", "/users", {
    email_address: [`${username}+clerk_test@example.com`],
    username,
    first_name: "Test",
    last_name: username.slice(-4),
    skip_password_requirement: true,
  });
  const { token } = await clerk<{ token: string }>("POST", "/sign_in_tokens", { user_id: id, expires_in_seconds: 600 });
  return { clerkId: id, username, ticket: token };
}

const bucket = (name: string) =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }).storage.from(name);
/** The stored photo files. */
export const photoFiles = () => bucket("piece-photos");
export const privatePhotoFiles = () => bucket("private-photos");

/** Removes a test member's rows and Clerk login. Mirrors deleteAccount in app/actions.ts. */
export async function deleteMember({ clerkId, username }: Pick<Member, "clerkId" | "username">) {
  if (!username.startsWith(PREFIX)) throw new Error(`Refusing to delete ${username}: not a test member.`);
  const user = await db.user.findUnique({ where: { clerkId } });
  if (user) {
    const userId = user.id;
    const photos = await db.piecePhoto.findMany({ where: { userId }, select: { path: true } });
    if (photos.length) await photoFiles().remove(photos.map((p) => p.path));
    const privatePhotos = await db.privatePhoto.findMany({ where: { userId }, select: { path: true } });
    if (privatePhotos.length) await privatePhotoFiles().remove(privatePhotos.map((p) => p.path));
    await db.$transaction([
      db.wear.deleteMany({ where: { userId } }),
      db.pieceRating.deleteMany({ where: { userId } }),
      db.userPiece.deleteMany({ where: { userId } }),
      db.brandRating.deleteMany({ where: { userId } }),
      db.userBrand.deleteMany({ where: { userId } }),
      db.user.delete({ where: { id: userId } }),
    ]);
  }
  await clerk("DELETE", `/users/${clerkId}`);
}

/**
 * Test members still in the database or Clerk: this run's, and any over an hour old from an interrupted one.
 * Newer ones may belong to a run that's still going, since every run shares the same Clerk test app.
 */
export async function findLeftovers() {
  const rows = await db.user.findMany({ where: { username: { startsWith: PREFIX } }, select: { clerkId: true, username: true, createdAt: true } });
  const logins = await clerk<{ id: string; username: string | null; created_at: number }[]>("GET", `/users?query=${PREFIX}&limit=100`);
  const all = [
    ...rows.map((u) => ({ clerkId: u.clerkId, username: u.username, made: u.createdAt.getTime() })),
    ...logins.map((u) => ({ clerkId: u.id, username: u.username ?? "", made: u.created_at })),
  ];
  const left = all.filter((m) => m.username.startsWith(RUN_PREFIX) || (m.username.startsWith(PREFIX) && Date.now() - m.made > HOUR));
  return [...new Map(left.map((m) => [m.clerkId, m])).values()];
}

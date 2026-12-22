import { auth } from "@clerk/nextjs/server";
import { chat, type ChatTurn } from "@/lib/gemini";
import { db } from "@/lib/db";
import { ensureViewer } from "@/lib/data/viewer";

// Per member: a burst limit and a daily cap, so one account can't run up the Gemini bill.
const PER_MINUTE = 6;
const PER_DAY = 60;

const MAX_MESSAGE = 1000;
const MAX_HISTORY = 20;

export async function POST(req: Request) {
  // Members only: keeps the Gemini key from being an open proxy.
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Sign in to ask the Archive." }, { status: 401 });
  }

  const member = await ensureViewer();
  if (!member) return Response.json({ error: "Sign in to ask the Archive." }, { status: 401 });
  const now = Date.now();
  const [lastMinute, lastDay] = await Promise.all([
    db.aiRequest.count({ where: { userId: member.id, createdAt: { gte: new Date(now - 60_000) } } }),
    db.aiRequest.count({ where: { userId: member.id, createdAt: { gte: new Date(now - 86_400_000) } } }),
  ]);
  if (lastMinute >= PER_MINUTE || lastDay >= PER_DAY) {
    const wait = lastDay >= PER_DAY ? "tomorrow" : "in a minute";
    return Response.json({ error: `You've asked a lot. Try again ${wait}.` }, { status: 429, headers: { "Retry-After": lastDay >= PER_DAY ? "3600" : "60" } });
  }

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, MAX_MESSAGE) : "";
  if (!message) return Response.json({ error: "Write a question first." }, { status: 400 });

  const topic = typeof body?.topic === "string" ? body.topic.slice(0, 80) : undefined;
  const history: ChatTurn[] = Array.isArray(body?.history)
    ? body.history
        .filter(
          (t: unknown): t is ChatTurn =>
            !!t &&
            typeof t === "object" &&
            ((t as ChatTurn).role === "user" || (t as ChatTurn).role === "model") &&
            typeof (t as ChatTurn).text === "string"
        )
        .slice(-MAX_HISTORY)
        .map((t: ChatTurn) => ({ role: t.role, text: t.text.slice(0, 4000) }))
    : [];

  await db.aiRequest.create({ data: { userId: member.id } });
  try {
    const reply = await chat(message, history, topic);
    return Response.json({ reply });
  } catch (err) {
    console.error("[api/ask]", err);
    return Response.json({ error: "The Archive is unavailable right now. Try again shortly." }, { status: 502 });
  }
}

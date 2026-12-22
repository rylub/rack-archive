import { GoogleGenerativeAI } from "@google/generative-ai";
import { getAllBrands } from "@/lib/data/queries";

// gemini-1.5/2.5-flash are closed to new keys. Flash-lite answered in ~4s in
// testing (Dec 2026); full 3.5-flash took ~40s and flash-latest was overloaded.
const MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 30_000;

async function catalog() {
  const brands = await getAllBrands();
  const profiled = brands
    .filter((b) => b.description)
    .map(
      (b) =>
        `- ${b.name} (${[b.category, b.origin, b.priceRange].filter(Boolean).join(", ")}; ${b.tags.join(", ")}): ${b.description}`
    );
  const others = brands.filter((b) => !b.description).map((b) => `${b.name} (${b.category ?? "unclassified"})`);
  return others.length
    ? `${profiled.join("\n")}\n\nAlso in the archive, without full profiles yet: ${others.join(", ")}.`
    : profiled.join("\n");
}

const system = (catalogue: string) => `You are the concierge of Rack Archive, a fashion brand archive — think a knowledgeable
shop assistant at a good boutique, or a fashion editor answering a reader's letter.

You are independent of every brand: never speak as a brand ("our jacket"), always about it.
Voice: warm, assured, concise. Plain prose, no bullet-point walls, no emoji, no markdown headings.
Keep most answers under 120 words. Use a short list only when comparing several items.

You help with brand discovery, sizing and fit, what to buy first, care, and how pieces are made.
Draw on general fashion knowledge freely, but when a brand in the archive fits the question,
prefer recommending it. Never invent release dates, prices or collaborations; if unsure, say so.

Brands currently in the archive:
${catalogue}`;

async function getModel() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel(
    { model: MODEL, systemInstruction: system(await catalog()) },
    { timeout: TIMEOUT_MS }
  );
}

export type ChatTurn = { role: "user" | "model"; text: string };

export async function chat(message: string, history: ChatTurn[] = [], topic?: string) {
  const session = (await getModel()).startChat({
    history: history.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
  });
  const prompt = topic ? `[The reader is looking at the ${topic} page.]\n\n${message}` : message;
  const result = await session.sendMessage(prompt);
  return result.response.text();
}

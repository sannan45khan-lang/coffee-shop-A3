import { anthropic } from "@ai-sdk/anthropic";
import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage } from "ai";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson, requireApiUser, serverError } from "@/lib/api";

// Model id can be changed in .env without touching code.
const MODEL = process.env.AI_MODEL || "claude-opus-5-5";

// POST /api/chat  – logged in. The "Barista Bot": answers questions about our menu.
// The current menu is read from the database and given to the model, so the
// answers always match what is really for sale.
export async function POST(request: Request) {
  const { error } = await requireApiUser();
  if (error) return error;
  if (!process.env.ANTHROPIC_API_KEY) return jsonError("The AI assistant is not configured.", 503);

  try {
    const body = (await readJson(request)) as { messages?: UIMessage[] } | null;
    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
      return jsonError("Invalid chat messages.", 400);
    }

    const [drinks, options] = await Promise.all([
      prisma.drink.findMany({
        where: { available: true },
        orderBy: { name: "asc" },
        select: { name: true, slug: true, description: true, price: true, calories: true, caffeineMg: true, rating: true, category: { select: { name: true } } },
      }),
      prisma.option.findMany({ orderBy: { sortOrder: "asc" } }),
    ]);

    const menu = drinks
      .map((d) => `- ${d.name} (${d.category.name}) Rs ${d.price}, ${d.calories} kcal, ${d.caffeineMg} mg caffeine, rated ${d.rating}/5, link /menu/${d.slug}: ${d.description}`)
      .join("\n");
    const extras = options.map((o) => `${o.type.toLowerCase()}: ${o.name} (+Rs ${o.extraPrice})`).join(", ");

    const result = streamText({
      model: anthropic(MODEL),
      system: `You are the friendly "Barista Bot" for Brew Haven, a coffee shop in Pakistan. Prices are in Pakistani Rupees (Rs).
Help customers choose drinks from the menu below: recommend drinks, compare caffeine or calories, and explain customisation options.
Only talk about Brew Haven, its drinks and coffee in general. If asked about anything else, politely steer back to the menu.
Never invent drinks or prices that are not listed. Keep answers short (2 to 5 sentences) and mention the drink page link when recommending a drink.
You cannot place orders yourself; tell the customer to open the drink page and press "Add to Order".

MENU (base price is for a Small cup):
${menu}

CUSTOMISATION OPTIONS: ${extras}`,
      messages: await convertToModelMessages(messages),
    });

    return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
  } catch (error) {
    return serverError(error);
  }
}

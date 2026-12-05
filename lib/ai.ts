import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";

// The Barista Bot works with either provider through the Vercel AI SDK.
// Google Gemini is used when its (free) key is set, otherwise Anthropic Claude.
// AI_MODEL in .env overrides the default model id of the chosen provider.

export function chatModel() {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return google(process.env.AI_MODEL || "gemini-flash-lite-latest");
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return anthropic(process.env.AI_MODEL || "claude-opus-5-5");
  }
  return null;
}

export const isChatEnabled = () =>
  Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.ANTHROPIC_API_KEY);

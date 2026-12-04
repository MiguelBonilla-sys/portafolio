import { after } from "next/server";
import { getEnv } from "@/agent/config.ts";
import { handleUpdate } from "@/agent/handlers.ts";
import { logError } from "@/agent/lib/redact.ts";
import { handleTelegram } from "./handler.ts";

export const runtime = "nodejs";
export const maxDuration = 300;

// Webhook del bot. Responde 200 de inmediato y procesa en segundo plano (after → waitUntil en Vercel),
// para que Telegram no reenvíe el update mientras el grafo trabaja.
export async function POST(req: Request) {
  let env;
  try {
    env = getEnv();
  } catch {
    return new Response("Content Engine sin configurar", { status: 503 });
  }
  return handleTelegram(req, { env, accept: (update) => after(() => handleUpdate(update).catch((e) => logError("telegram", e))) });
}

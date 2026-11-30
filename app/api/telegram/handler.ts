import { chatOwner } from "../../../agent/chat.ts";
import type { AgentEnv } from "../../../agent/config.ts";
import { safeEqual } from "../../../agent/lib/auth.ts";
import type { TelegramUpdate } from "../../../agent/lib/telegram.ts";

// A Telegram update is a few KB (files are downloaded separately with getFile)
const MAX_BODY = 256 * 1024;

export interface TelegramDeps {
  env: Pick<AgentEnv, "TELEGRAM_WEBHOOK_SECRET" | "AGENT_CHAT_OWNER">;
  /** Processes an authenticated update in the background */
  accept: (update: TelegramUpdate) => void;
}

export async function handleTelegram(req: Request, { env, accept }: TelegramDeps): Promise<Response> {
  if (!safeEqual(req.headers.get("x-telegram-bot-api-secret-token"), env.TELEGRAM_WEBHOOK_SECRET)) {
    return new Response("Unauthorized", { status: 401 });
  }
  // Hermes owns the chat: acknowledge and do nothing. Any other status makes Telegram redeliver.
  if (chatOwner(env) === "hermes") return Response.json({ ok: true });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return new Response("Payload too large", { status: 413 });
  let update: TelegramUpdate;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return new Response("Payload too large", { status: 413 });
    update = JSON.parse(raw) as TelegramUpdate;
    if (!Number.isSafeInteger(update?.update_id)) throw new Error("update_id inválido");
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  accept(update);
  return Response.json({ ok: true });
}

import { handleContact } from "./handler.ts";

export const runtime = "nodejs";
export const maxDuration = 20;

// /api is excluded from the middleware (proxy.ts), so the handler checks the request itself.
export async function POST(req: Request) {
  return handleContact(req, { apiKey: process.env.RESEND_API_KEY });
}

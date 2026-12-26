import { json, optionsResponse } from "@/lib/http";
import { telegramAuthRequired } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return optionsResponse();
}

export function GET() {
  return json({ ok: true, telegram_required: telegramAuthRequired() });
}

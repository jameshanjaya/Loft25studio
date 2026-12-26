import { json, optionsResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

export function OPTIONS() {
  return optionsResponse();
}

export function GET() {
  return json({ ok: true });
}

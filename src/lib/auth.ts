import { createHash, timingSafeEqual } from "node:crypto";
import { json } from "@/lib/http";
import { readInitData, telegramAuthRequired, verifyTelegramInitData, type TelegramIdentity } from "@/lib/telegram";

function syncToken(): string {
  return (process.env.LOFT25_SO_SYNC_TOKEN ?? "").trim();
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function tokensMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  return timingSafeEqual(digest(provided), digest(expected));
}

export function readSyncToken(request: Request): string {
  const authorization = (request.headers.get("authorization") ?? "").trim();
  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }
  return (request.headers.get("x-so-sync-token") ?? "").trim();
}

export function hasValidSyncToken(request: Request): boolean {
  return tokensMatch(readSyncToken(request), syncToken());
}

export function authorizeHistory(
  request: Request,
): { ok: true; actor: string } | { ok: false; response: Response } {
  if (!telegramAuthRequired()) return { ok: true, actor: "local" };
  if (hasValidSyncToken(request)) return { ok: true, actor: "sync" };
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return { ok: false, response: json({ ok: false, error: "Aplikasi belum siap. Token Telegram belum diatur." }, 503) };
  }
  const identity = verifyTelegramInitData(readInitData(request));
  if (identity) return { ok: true, actor: identity.id };
  return { ok: false, response: json({ ok: false, error: "Buka aplikasi ini dari Telegram." }, 401) };
}

export function authorizeSubmit(
  request: Request,
): { ok: true; identity: TelegramIdentity | null } | { ok: false; response: Response } {
  if (!telegramAuthRequired()) return { ok: true, identity: null };
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return { ok: false, response: json({ ok: false, error: "Aplikasi belum siap. Token Telegram belum diatur." }, 503) };
  }
  const identity = verifyTelegramInitData(readInitData(request));
  if (!identity) {
    return { ok: false, response: json({ ok: false, error: "Buka aplikasi ini dari Telegram." }, 401) };
  }
  return { ok: true, identity };
}

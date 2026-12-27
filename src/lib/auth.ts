import { createHash, timingSafeEqual } from "node:crypto";
import { json } from "@/lib/http";
import {
  isOpsGroupMember,
  opsMembershipRequired,
  readInitData,
  telegramAuthRequired,
  verifyTelegramInitData,
  type TelegramIdentity,
} from "@/lib/telegram";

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

async function requireOpsMember(userId: string): Promise<Response | null> {
  if (!opsMembershipRequired()) return null;
  const member = await isOpsGroupMember(userId);
  if (member == null) {
    return json({ ok: false, error: "Aplikasi belum siap. ID grup Loft 25 ops belum diatur." }, 503);
  }
  if (!member) {
    return json({ ok: false, error: "Hanya anggota grup Loft 25 ops yang bisa isi SO." }, 403);
  }
  return null;
}

export async function authorizeHistory(
  request: Request,
): Promise<{ ok: true; actor: string } | { ok: false; response: Response }> {
  if (!telegramAuthRequired()) return { ok: true, actor: "local" };
  if (hasValidSyncToken(request)) return { ok: true, actor: "sync" };
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return { ok: false, response: json({ ok: false, error: "Aplikasi belum siap. Token Telegram belum diatur." }, 503) };
  }
  const identity = verifyTelegramInitData(readInitData(request));
  if (!identity) {
    return { ok: false, response: json({ ok: false, error: "Buka aplikasi ini dari Telegram." }, 401) };
  }
  const denied = await requireOpsMember(identity.id);
  if (denied) return { ok: false, response: denied };
  return { ok: true, actor: identity.id };
}

export async function authorizeSubmit(
  request: Request,
): Promise<{ ok: true; identity: TelegramIdentity | null } | { ok: false; response: Response }> {
  if (!telegramAuthRequired()) return { ok: true, identity: null };
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return { ok: false, response: json({ ok: false, error: "Aplikasi belum siap. Token Telegram belum diatur." }, 503) };
  }
  const identity = verifyTelegramInitData(readInitData(request));
  if (!identity) {
    return { ok: false, response: json({ ok: false, error: "Buka aplikasi ini dari Telegram." }, 401) };
  }
  const denied = await requireOpsMember(identity.id);
  if (denied) return { ok: false, response: denied };
  return { ok: true, identity };
}

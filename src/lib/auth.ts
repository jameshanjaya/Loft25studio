import { createHash, timingSafeEqual } from "node:crypto";
import { json } from "@/lib/http";
import {
  isOpsGroupMember,
  isOutletOpsGroupMember,
  opsMembershipRequired,
  sotoOpsMembershipRequired,
  type OpsOutlet,
  readInitData,
  telegramAuthRequired,
  verifyTelegramInitData,
  type TelegramIdentity,
} from "@/lib/telegram";

function syncToken(): string {
  return (process.env.LOFT25_SO_SYNC_TOKEN ?? "").trim().replace(/^['"]|['"]$/g, "");
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function tokensMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  return timingSafeEqual(digest(provided), digest(expected));
}

export function readSyncTokens(request: Request): string[] {
  const tokens: string[] = [];
  const authorization = (request.headers.get("authorization") ?? "").trim();
  if (authorization.toLowerCase().startsWith("bearer ")) {
    tokens.push(authorization.slice(7).trim().replace(/^['"]|['"]$/g, ""));
  } else if (authorization) {
    tokens.push(authorization.replace(/^['"]|['"]$/g, ""));
  }
  const headerToken = (request.headers.get("x-so-sync-token") ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (headerToken) tokens.push(headerToken);
  return tokens.filter(Boolean);
}

export function readSyncToken(request: Request): string {
  return readSyncTokens(request)[0] ?? "";
}

export function hasValidSyncToken(request: Request): boolean {
  const expected = syncToken();
  return readSyncTokens(request).some((provided) => tokensMatch(provided, expected));
}

async function requireOpsMember(identity: TelegramIdentity, outlet: OpsOutlet = "LOFT25"): Promise<Response | null> {
  if (outlet === "SOTO") {
    if (!sotoOpsMembershipRequired()) return null;
    try {
      const member = await isOutletOpsGroupMember("SOTO", identity.id, identity.chatId);
      if (member == null) {
        return json({ ok: false, error: "Aplikasi belum siap. ID grup Soto Ops belum diatur." }, 503);
      }
      if (!member) {
        return json({ ok: false, error: "Hanya anggota grup Soto Ops yang bisa isi SO Soto." }, 403);
      }
      return null;
    } catch {
      return json({ ok: false, error: "Gagal memeriksa anggota grup Soto Ops." }, 503);
    }
  }
  if (!opsMembershipRequired()) return null;
  try {
    const member = await isOpsGroupMember(identity.id, identity.chatId);
    if (member == null) {
      return json({ ok: false, error: "Aplikasi belum siap. ID grup Loft 25 ops belum diatur." }, 503);
    }
    if (!member) {
      return json({ ok: false, error: "Hanya anggota grup Loft 25 ops yang bisa isi SO." }, 403);
    }
    return null;
  } catch {
    return json({ ok: false, error: "Gagal memeriksa anggota grup Loft 25 ops." }, 503);
  }
}

export async function authorizeHistory(
  request: Request,
  outlet: OpsOutlet = "LOFT25",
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
  const denied = await requireOpsMember(identity, outlet);
  if (denied) return { ok: false, response: denied };
  return { ok: true, actor: identity.id };
}

export async function authorizeSubmit(
  request: Request,
  outlet: OpsOutlet = "LOFT25",
): Promise<{ ok: true; identity: TelegramIdentity | null } | { ok: false; response: Response }> {
  if (!telegramAuthRequired()) return { ok: true, identity: null };
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) {
    return { ok: false, response: json({ ok: false, error: "Aplikasi belum siap. Token Telegram belum diatur." }, 503) };
  }
  const identity = verifyTelegramInitData(readInitData(request));
  if (!identity) {
    return { ok: false, response: json({ ok: false, error: "Buka aplikasi ini dari Telegram." }, 401) };
  }
  const denied = await requireOpsMember(identity, outlet);
  if (denied) return { ok: false, response: denied };
  return { ok: true, identity };
}

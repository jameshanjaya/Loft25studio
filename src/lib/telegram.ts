import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AUTH_AGE_SEC = 60 * 60 * 24;

export type TelegramIdentity = {
  id: string;
  name: string;
};

function botToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
}

function opsChatId(): string {
  return process.env.TELEGRAM_OPS_CHAT_ID?.trim() ?? "";
}

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

export function opsMembershipRequired(): boolean {
  return published() || opsChatId() !== "";
}

export function telegramAuthRequired(): boolean {
  return published() || botToken() !== "";
}

function safeEqualHex(left: string, right: string): boolean {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function reporterName(user: { first_name?: unknown; last_name?: unknown; username?: unknown; id?: unknown }): string {
  const full = [user.first_name, user.last_name]
    .filter((part): part is string => typeof part === "string" && part.trim() !== "")
    .join(" ")
    .trim();
  if (full) return full.slice(0, 80);
  if (typeof user.username === "string" && user.username.trim()) return user.username.trim().slice(0, 80);
  return `Telegram ${String(user.id ?? "")}`.trim().slice(0, 80);
}

export function readInitData(request: Request): string {
  return request.headers.get("x-telegram-init-data")?.trim() ?? "";
}

const MEMBER_OK = new Set(["creator", "administrator", "member"]);
const membershipCache = new Map<string, { ok: boolean; expiresAt: number }>();
const MEMBERSHIP_TTL_MS = 60_000;

export async function isOpsGroupMember(userId: string): Promise<boolean | null> {
  const token = botToken();
  const chatId = opsChatId();
  if (!token || !chatId) return null;

  const cached = membershipCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.ok;

  const url = new URL(`https://api.telegram.org/bot${token}/getChatMember`);
  url.searchParams.set("chat_id", chatId);
  url.searchParams.set("user_id", userId);

  try {
    const response = await fetch(url, { method: "GET", cache: "no-store" });
    const payload = (await response.json()) as {
      ok?: boolean;
      result?: { status?: string; is_member?: boolean };
    };
    const status = payload.result?.status ?? "";
    const ok = Boolean(payload.ok) && (MEMBER_OK.has(status) || (status === "restricted" && payload.result?.is_member === true));
    membershipCache.set(userId, { ok, expiresAt: Date.now() + MEMBERSHIP_TTL_MS });
    return ok;
  } catch {
    return false;
  }
}

export function verifyTelegramInitData(initData: string): TelegramIdentity | null {
  const token = botToken();
  if (!token || !initData) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash")?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(hash)) return null;
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData").update(token).digest();
  const calculated = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  if (!safeEqualHex(calculated, hash.toLowerCase())) return null;

  const authDate = Number(params.get("auth_date"));
  if (!Number.isInteger(authDate) || authDate <= 0) return null;
  const ageSec = Math.floor(Date.now() / 1000) - authDate;
  if (ageSec < -60 || ageSec > MAX_AUTH_AGE_SEC) return null;

  const rawUser = params.get("user");
  if (!rawUser) return null;
  try {
    const user = JSON.parse(rawUser) as { id?: unknown; first_name?: unknown; last_name?: unknown; username?: unknown };
    const id = typeof user.id === "number" && Number.isInteger(user.id) && user.id > 0 ? String(user.id) : "";
    if (!id) return null;
    return { id, name: reporterName(user) };
  } catch {
    return null;
  }
}

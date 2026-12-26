import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AUTH_AGE_SEC = 60 * 60 * 24;

export type TelegramIdentity = {
  id: string;
  name: string;
};

function botToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
}

function published(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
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

import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_AUTH_AGE_SEC = 60 * 60 * 24;

export type TelegramIdentity = {
  id: string;
  name: string;
  chatId: string | null;
};

function botToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
}

function opsChatId(): string {
  return normalizeChatId(process.env.TELEGRAM_OPS_CHAT_ID ?? "");
}

export function normalizeChatId(raw: string): string {
  return raw.trim().replace(/^['"]|['"]$/g, "");
}

export function chatIdsMatch(left: string, right: string): boolean {
  const a = chatIdCandidates(left);
  const b = new Set(chatIdCandidates(right));
  return a.some((id) => b.has(id));
}

function chatIdCandidates(raw: string): string[] {
  const cleaned = normalizeChatId(raw);
  if (!cleaned) return [];
  const ids = new Set<string>([cleaned]);
  if (/^\d+$/.test(cleaned)) {
    ids.add(`-${cleaned}`);
    if (!cleaned.startsWith("100")) ids.add(`-100${cleaned}`);
  }
  if (/^-\d+$/.test(cleaned) && !cleaned.startsWith("-100")) {
    ids.add(`-100${cleaned.slice(1)}`);
  }
  return [...ids];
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

async function telegramGet(method: string, params: Record<string, string>): Promise<{
  ok?: boolean;
  description?: string;
  result?: { status?: string; is_member?: boolean; id?: number };
}> {
  const token = botToken();
  const url = new URL(`https://api.telegram.org/bot${token}/${method}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { method: "GET", cache: "no-store" });
  return (await response.json()) as {
    ok?: boolean;
    description?: string;
    result?: { status?: string; is_member?: boolean; id?: number };
  };
}

function memberFromStatus(payload: { ok?: boolean; result?: { status?: string; is_member?: boolean } }): boolean {
  const status = payload.result?.status ?? "";
  return Boolean(payload.ok) && (MEMBER_OK.has(status) || (status === "restricted" && payload.result?.is_member === true));
}

export async function isOpsGroupMember(userId: string, launchChatId?: string | null): Promise<boolean | null> {
  const token = botToken();
  const configuredChatId = opsChatId();
  if (!token || !configuredChatId) return null;

  if (launchChatId && chatIdsMatch(launchChatId, configuredChatId)) return true;

  const cacheKey = `${configuredChatId}:${userId}`;
  const cached = membershipCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.ok;

  let sawDefinitiveMiss = false;
  let sawApiFailure = false;

  for (const chatId of chatIdCandidates(configuredChatId)) {
    try {
      const payload = await telegramGet("getChatMember", { chat_id: chatId, user_id: userId });
      if (payload.ok) {
        const ok = memberFromStatus(payload);
        membershipCache.set(cacheKey, { ok, expiresAt: Date.now() + MEMBERSHIP_TTL_MS });
        return ok;
      }
      const description = (payload.description ?? "").toLowerCase();
      if (description.includes("user not found") || description.includes("participant_id_invalid")) {
        sawDefinitiveMiss = true;
        continue;
      }
      if (description.includes("chat not found") || description.includes("bot is not a member")) {
        sawApiFailure = true;
        continue;
      }
      sawApiFailure = true;
    } catch {
      sawApiFailure = true;
    }
  }

  if (sawDefinitiveMiss && !sawApiFailure) {
    membershipCache.set(cacheKey, { ok: false, expiresAt: Date.now() + MEMBERSHIP_TTL_MS });
    return false;
  }
  if (sawApiFailure) {
    throw new Error("Telegram membership check failed");
  }
  return false;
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
    const id =
      typeof user.id === "number" && Number.isInteger(user.id) && user.id > 0
        ? String(user.id)
        : typeof user.id === "string" && /^\d{1,20}$/.test(user.id)
          ? user.id
          : "";
    if (!id) return null;
    let chatId: string | null = null;
    const rawChat = params.get("chat");
    if (rawChat) {
      try {
        const chat = JSON.parse(rawChat) as { id?: unknown };
        if (typeof chat.id === "number" && Number.isInteger(chat.id)) chatId = String(chat.id);
        if (typeof chat.id === "string" && /^-?\d+$/.test(chat.id)) chatId = chat.id;
      } catch {
        chatId = null;
      }
    }
    return { id, name: reporterName(user), chatId };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Soto Oseng
export type OpsOutlet = "LOFT25" | "SOTO";

function sotoOpsChatId(): string {
  return normalizeChatId(process.env.TELEGRAM_SOTO_OPS_CHAT_ID ?? "");
}

/** Membership check for the ops group of one outlet. Loft25 keeps the existing behaviour. */
export async function isOutletOpsGroupMember(
  outlet: OpsOutlet,
  userId: string,
  launchChatId?: string | null,
): Promise<boolean | null> {
  if (outlet !== "SOTO") return isOpsGroupMember(userId, launchChatId);
  const token = botToken();
  const configuredChatId = sotoOpsChatId();
  if (!token || !configuredChatId) return null;
  if (launchChatId && chatIdsMatch(launchChatId, configuredChatId)) return true;
  const cacheKey = "soto:" + configuredChatId + ":" + userId;
  const cached = membershipCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.ok;
  let sawDefinitiveMiss = false;
  let sawApiFailure = false;
  for (const chatId of chatIdCandidates(configuredChatId)) {
    try {
      const payload = await telegramGet("getChatMember", { chat_id: chatId, user_id: userId });
      if (payload.ok) {
        const ok = memberFromStatus(payload);
        membershipCache.set(cacheKey, { ok, expiresAt: Date.now() + MEMBERSHIP_TTL_MS });
        return ok;
      }
      const description = (payload.description ?? "").toLowerCase();
      if (description.includes("user not found") || description.includes("participant_id_invalid")) {
        sawDefinitiveMiss = true;
        continue;
      }
      sawApiFailure = true;
    } catch {
      sawApiFailure = true;
    }
  }
  if (sawDefinitiveMiss && !sawApiFailure) {
    membershipCache.set(cacheKey, { ok: false, expiresAt: Date.now() + MEMBERSHIP_TTL_MS });
    return false;
  }
  if (sawApiFailure) throw new Error("Telegram membership check failed");
  return false;
}

export function sotoOpsMembershipRequired(): boolean {
  return published() || sotoOpsChatId() !== "";
}

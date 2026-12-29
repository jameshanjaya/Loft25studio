import { authorizeHistory, authorizeSubmit } from "@/lib/auth";
import { sql } from "@/lib/db";
import { json, optionsResponse } from "@/lib/http";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import {
  MATCHA_PACK_SIZE_GRAMS,
  OUTLET_CODE,
  formatWib,
  makeMatchaCount,
  sessionLabel,
  type ExtraItem,
  type SessionId,
  type SoSubmission,
} from "@/lib/so";
import { parseAfterId, parseLimit, parseOutlet, validateSubmission } from "@/lib/validate";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16_384;
const GET_LIMIT_PER_MINUTE = 60;
const POST_LIMIT_PER_MINUTE = 20;

function tooManyRequests(retryAfterSec: number) {
  return json(
    { ok: false, error: "Terlalu banyak permintaan. Coba lagi sebentar." },
    429,
    { "Retry-After": String(retryAfterSec) },
  );
}

async function readJsonBody(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const declared = request.headers.get("content-length");
  if (declared != null && declared !== "") {
    const length = Number(declared);
    if (!Number.isFinite(length) || length < 0) {
      return { ok: false, response: json({ ok: false, error: "Data SO tidak valid." }, 400) };
    }
    if (length > MAX_BODY_BYTES) {
      return { ok: false, response: json({ ok: false, error: "Data SO terlalu besar." }, 413) };
    }
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_BODY_BYTES) {
    return { ok: false, response: json({ ok: false, error: "Data SO terlalu besar." }, 413) };
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return { ok: true, body: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: json({ ok: false, error: "Data SO harus JSON." }, 400) };
  }
}

type Row = {
  id: string | number;
  outlet: string;
  session: SessionId;
  session_label: string | null;
  reporter_name: string;
  telegram_user_id: string | null;
  matcha_mori_gram: string | number;
  matcha_hikari_gram: string | number;
  matcha_mori_packs: string | number;
  matcha_mori_loose_grams: string | number;
  matcha_hikari_packs: string | number;
  matcha_hikari_loose_grams: string | number;
  cup_12oz_pcs: string | number;
  cup_22oz_pcs: string | number;
  extra_items: ExtraItem[] | string;
  notes: string;
  created_at_wib: string;
  created_at_iso: string;
};

function mapRow(row: Row): SoSubmission {
  const extra =
    typeof row.extra_items === "string" ? (JSON.parse(row.extra_items) as ExtraItem[]) : row.extra_items;
  const mori = makeMatchaCount(Number(row.matcha_mori_packs ?? 0), Number(row.matcha_mori_loose_grams ?? 0));
  const hikari = makeMatchaCount(Number(row.matcha_hikari_packs ?? 0), Number(row.matcha_hikari_loose_grams ?? 0));
  if (mori.total_grams === 0 && Number(row.matcha_mori_gram) > 0) {
    mori.loose_grams = Number(row.matcha_mori_gram);
    mori.total_grams = Number(row.matcha_mori_gram);
    mori.pack_size_grams = MATCHA_PACK_SIZE_GRAMS;
  }
  if (hikari.total_grams === 0 && Number(row.matcha_hikari_gram) > 0) {
    hikari.loose_grams = Number(row.matcha_hikari_gram);
    hikari.total_grams = Number(row.matcha_hikari_gram);
    hikari.pack_size_grams = MATCHA_PACK_SIZE_GRAMS;
  }
  return {
    id: Number(row.id),
    outlet: row.outlet,
    session: row.session,
    session_label: row.session_label?.trim() || sessionLabel(row.session),
    reporter_name: row.reporter_name,
    telegram_user_id: row.telegram_user_id,
    matcha_mori: mori,
    matcha_hikari: hikari,
    matcha_mori_gram: mori.total_grams,
    matcha_hikari_gram: hikari.total_grams,
    cup_12oz_pcs: Number(row.cup_12oz_pcs),
    cup_22oz_pcs: Number(row.cup_22oz_pcs),
    extra_items: Array.isArray(extra) ? extra : [],
    notes: row.notes ?? "",
    created_at_wib: row.created_at_wib,
    created_at_iso: row.created_at_iso,
  };
}

const SELECT_COLUMNS = `
  id, outlet, session, session_label, reporter_name, telegram_user_id,
  matcha_mori_gram, matcha_hikari_gram,
  matcha_mori_packs, matcha_mori_loose_grams,
  matcha_hikari_packs, matcha_hikari_loose_grams,
  cup_12oz_pcs, cup_22oz_pcs,
  extra_items, notes, created_at_wib, created_at_iso
`;

export function OPTIONS() {
  return optionsResponse();
}

export async function GET(request: Request) {
  try {
    const limited = rateLimit(`so:get:${clientKey()}`, GET_LIMIT_PER_MINUTE * 5);
    if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

    const url = new URL(request.url);
    const outlet = parseOutlet(url.searchParams.get("outlet"));
    if (outlet == null) {
      return json({ ok: false, error: "Parameter outlet tidak valid." }, 400);
    }

    const auth = await authorizeHistory(request, outlet);
    if (!auth.ok) return auth.response;

    const actorLimited = rateLimit(`so:get:actor:${auth.actor}`, GET_LIMIT_PER_MINUTE);
    if (!actorLimited.ok) return tooManyRequests(actorLimited.retryAfterSec);

    const limit = parseLimit(url.searchParams.get("limit"));
    const afterId = parseAfterId(url.searchParams.get("after_id"));
    if (limit == null) {
      return json({ ok: false, error: "Parameter limit tidak valid." }, 400);
    }
    if (afterId === null) {
      return json({ ok: false, error: "Parameter after_id tidak valid." }, 400);
    }

    const rows =
      afterId === undefined
        ? await sql<Row>(
            `select ${SELECT_COLUMNS} from so_submissions where outlet = $2 order by id desc limit $1`,
            [limit, outlet],
          )
        : await sql<Row>(
            `select ${SELECT_COLUMNS} from so_submissions where id > $1 and outlet = $3 order by id asc limit $2`,
            [afterId, limit, outlet],
          );

    return json({ ok: true, submissions: rows.map(mapRow) });
  } catch (error) {
    console.error("GET /api/so failed", error);
    return json({ ok: false, error: "Gagal memuat riwayat SO." }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const limited = rateLimit(`so:post:${clientKey()}`, POST_LIMIT_PER_MINUTE * 5);
    if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

    const raw = await readJsonBody(request);
    if (!raw.ok) return raw.response;

    const reqOutlet =
      raw.body != null && typeof raw.body === "object" && String((raw.body as Record<string, unknown>).outlet ?? "").trim().toUpperCase() === "SOTO"
        ? "SOTO"
        : "LOFT25";
    const auth = await authorizeSubmit(request, reqOutlet);
    if (!auth.ok) return auth.response;

    const actorLimited = rateLimit(`so:post:actor:${auth.identity?.id ?? "local"}`, POST_LIMIT_PER_MINUTE);
    if (!actorLimited.ok) return tooManyRequests(actorLimited.retryAfterSec);

    const parsed = validateSubmission(raw.body);
    if (!parsed.ok) {
      return json({ ok: false, error: parsed.error }, 400);
    }

    const now = new Date();
    const createdAtIso = now.toISOString();
    const createdAtWib = formatWib(now);
    const data = {
      ...parsed.data,
      reporter_name: auth.identity?.name ?? parsed.data.reporter_name,
      telegram_user_id: auth.identity?.id ?? parsed.data.telegram_user_id,
    };

    const rows = await sql<Row>(
      `insert into so_submissions (
        outlet, session, session_label, reporter_name, telegram_user_id,
        matcha_mori_gram, matcha_hikari_gram,
        matcha_mori_packs, matcha_mori_loose_grams,
        matcha_hikari_packs, matcha_hikari_loose_grams,
        cup_12oz_pcs, cup_22oz_pcs,
        extra_items, notes, created_at, created_at_iso, created_at_wib
      ) values (
        $1, $2, $3, $4, $5,
        $6, $7,
        $8, $9,
        $10, $11,
        $12, $13,
        $14::jsonb, $15, $16::timestamptz, $17, $18
      )
      returning ${SELECT_COLUMNS}`,
      [
        data.outlet === "SOTO" ? "SOTO" : OUTLET_CODE,
        data.session,
        data.session_label,
        data.reporter_name,
        data.telegram_user_id,
        data.matcha_mori.total_grams,
        data.matcha_hikari.total_grams,
        data.matcha_mori.packs,
        data.matcha_mori.loose_grams,
        data.matcha_hikari.packs,
        data.matcha_hikari.loose_grams,
        data.cup_12oz_pcs,
        data.cup_22oz_pcs,
        JSON.stringify(data.extra_items),
        data.notes,
        createdAtIso,
        createdAtIso,
        createdAtWib,
      ],
    );

    const submission = rows[0] ? mapRow(rows[0]) : null;
    if (!submission) {
      return json({ ok: false, error: "Gagal menyimpan SO." }, 500);
    }
    return json({ ok: true, submission }, 201);
  } catch (error) {
    console.error("POST /api/so failed", error);
    return json({ ok: false, error: "Gagal menyimpan SO." }, 500);
  }
}

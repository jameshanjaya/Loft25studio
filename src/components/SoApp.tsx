"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  CUP_ITEMS,
  DEFAULT_SESSION,
  EXTRA_UNITS,
  MATCHA_ITEMS,
  MATCHA_PACK_SIZE_GRAMS,
  OUTLET_CODE,
  OUTLET_LABEL,
  SO_MODES,
  WEEKLY_ITEMS,
  WEEKLY_PACK_RULES,
  convertWeeklyPack,
  weeklyPackHint,
  formatMatchaBreakdown,
  formatMatchaTotal,
  formatWibDisplay,
  isIntegerUnit,
  makeMatchaCount,
  parseDecimal,
  parseInteger,
  parseOptionalDecimal,
  parseOptionalInteger,
  type ExtraUnit,
  type MatchaCount,
  type SoModeId,
  type SoSubmission,
} from "@/lib/so";

type TabId = "form" | "history";

type ExtraDraft = {
  id: string;
  name: string;
  qty: string;
  unit: ExtraUnit;
};

type MatchaDraft = {
  packs: string;
  loose_grams: string;
};

type FieldErrors = Partial<
  Record<"reporter" | "extras" | "weekly" | "cup_12oz_pcs" | "cup_22oz_pcs" | "matcha_mori" | "matcha_hikari", string>
>;

type TelegramUser = {
  id?: number;
  first_name?: string;
  last_name?: string;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        close: () => void;
        initData?: string;
        initDataUnsafe?: { user?: TelegramUser; start_param?: string };
      };
    };
  }
}

const emptyMatcha: MatchaDraft = { packs: "", loose_grams: "" };
const emptyCups = { cup_12oz_pcs: "", cup_22oz_pcs: "" };
const emptyWeekly = Object.fromEntries(WEEKLY_ITEMS.map((item) => [item.name, ""])) as Record<string, string>;
const emptyWeeklyPacks = Object.fromEntries(
  Object.keys(WEEKLY_PACK_RULES).map((name) => [name, {} as Record<string, string>]),
) as Record<string, Record<string, string>>;

type FilledWeekly = { name: string; qty: number; unit: ExtraUnit; breakdown?: string };

function telegramUser(): TelegramUser | null {
  return window.Telegram?.WebApp?.initDataUnsafe?.user ?? null;
}

function reporterFromTelegram(user: TelegramUser | null): string {
  if (!user) return "";
  return [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
}

function newExtra(): ExtraDraft {
  return { id: crypto.randomUUID(), name: "", qty: "", unit: "gram" };
}

function parseMatchaDraft(draft: MatchaDraft): MatchaCount | null {
  const packs = parseOptionalInteger(draft.packs);
  const loose = parseOptionalDecimal(draft.loose_grams);
  if (packs == null || loose == null) return null;
  return makeMatchaCount(packs, loose);
}

function parseWeeklyQty(raw: string, unit: string): number | null {
  if (raw.trim() === "") return null;
  return isIntegerUnit(unit) ? parseInteger(raw) : parseDecimal(raw);
}

function detectModeFromEnvironment(): SoModeId {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode")?.trim().toLowerCase();
  const startParam = params.get("tgWebAppStartParam")?.trim().toLowerCase();
  const telegramStart = window.Telegram?.WebApp?.initDataUnsafe?.start_param?.trim().toLowerCase();
  if (mode === "mingguan" || startParam === "mingguan" || telegramStart === "mingguan") return "mingguan";
  return "harian";
}

export function SoApp() {
  const [tab, setTab] = useState<TabId>("form");
  const [mode, setMode] = useState<SoModeId>("harian");
  const [modeLockedByUser, setModeLockedByUser] = useState(false);
  const [insideTelegram, setInsideTelegram] = useState(false);
  const [telegramId, setTelegramId] = useState<string | null>(null);
  const [telegramInitData, setTelegramInitData] = useState("");
  const [telegramRequired, setTelegramRequired] = useState(false);
  const [telegramChecked, setTelegramChecked] = useState(false);
  const [reporterName, setReporterName] = useState("");
  const [clock, setClock] = useState({ date: "—", time: "—" });
  const [matcha, setMatcha] = useState({ matcha_mori: emptyMatcha, matcha_hikari: emptyMatcha });
  const [cups, setCups] = useState(emptyCups);
  const [weekly, setWeekly] = useState<Record<string, string>>(emptyWeekly);
  const [weeklyPacks, setWeeklyPacks] = useState<Record<string, Record<string, string>>>(emptyWeeklyPacks);
  const [extras, setExtras] = useState<ExtraDraft[]>([]);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState<SoSubmission | null>(null);
  const [history, setHistory] = useState<SoSubmission[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);

  const activeMode = SO_MODES.find((item) => item.id === mode) ?? SO_MODES[0];

  useEffect(() => {
    setMode(detectModeFromEnvironment());
  }, []);

  useEffect(() => {
    void fetch("/api/health")
      .then((response) => response.json() as Promise<{ telegram_required?: boolean }>)
      .then((data) => {
        setTelegramRequired(Boolean(data.telegram_required));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const boot = () => {
      const tg = window.Telegram?.WebApp;
      if (!tg) return false;
      tg.ready();
      tg.expand();
      const initData = tg.initData?.trim() ?? "";
      if (initData) setTelegramInitData(initData);
      const user = telegramUser();
      if (user?.id) {
        setInsideTelegram(true);
        setTelegramId(String(user.id));
        const name = reporterFromTelegram(user);
        if (name) setReporterName(name);
      } else if (initData) {
        setInsideTelegram(true);
      }
      if (!modeLockedByUser) setMode(detectModeFromEnvironment());
      setTelegramChecked(true);
      return true;
    };
    if (boot()) return;
    const timer = window.setInterval(() => {
      if (boot()) window.clearInterval(timer);
    }, 80);
    const stop = window.setTimeout(() => {
      window.clearInterval(timer);
      setTelegramChecked(true);
    }, 2500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [modeLockedByUser]);

  useEffect(() => {
    const tick = () => {
      setClock(formatWibDisplay());
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (tab === "history") void loadHistory();
  }, [tab]);

  const parsedMatcha = useMemo(
    () => ({
      matcha_mori: parseMatchaDraft(matcha.matcha_mori),
      matcha_hikari: parseMatchaDraft(matcha.matcha_hikari),
    }),
    [matcha],
  );

  const parsedCups = useMemo(
    () => ({
      cup_12oz_pcs: parseInteger(cups.cup_12oz_pcs),
      cup_22oz_pcs: parseInteger(cups.cup_22oz_pcs),
    }),
    [cups],
  );

  const filledWeekly = useMemo<FilledWeekly[]>(() => {
    if (mode !== "mingguan") return [];
    return WEEKLY_ITEMS.flatMap((item): FilledWeekly[] => {
      const rule = WEEKLY_PACK_RULES[item.name];
      if (rule) {
        const res = convertWeeklyPack(rule, weeklyPacks[item.name] ?? {});
        if (!res.ok || res.empty) return [];
        return [{ name: item.name, qty: res.total, unit: item.unit, breakdown: res.breakdown }];
      }
      const raw = weekly[item.name] ?? "";
      if (raw.trim() === "") return [];
      const qty = parseWeeklyQty(raw, item.unit);
      if (qty == null) return [];
      return [{ name: item.name, qty, unit: item.unit }];
    });
  }, [mode, weekly, weeklyPacks]);

  function apiHeaders(jsonBody = false): HeadersInit {
    const headers: Record<string, string> = {};
    if (jsonBody) headers["Content-Type"] = "application/json";
    const initData = telegramInitData || window.Telegram?.WebApp?.initData?.trim() || "";
    if (initData) headers["X-Telegram-Init-Data"] = initData;
    return headers;
  }

  async function loadHistory() {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await fetch("/api/so?limit=50", { headers: apiHeaders() });
      const data = (await response.json()) as { ok: boolean; submissions?: SoSubmission[]; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Gagal memuat riwayat.");
      }
      setHistory(data.submissions ?? []);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Gagal memuat riwayat.");
    } finally {
      setHistoryLoading(false);
    }
  }

  function validateForm(): boolean {
    const next: FieldErrors = {};
    if (!reporterName.trim()) next.reporter = "Nama pelapor wajib diisi.";
    for (const item of MATCHA_ITEMS) {
      if (parsedMatcha[item.key] == null) {
        next[item.key] = "Pack harus angka bulat, gram sisa harus angka 0 atau lebih.";
      }
    }
    for (const item of CUP_ITEMS) {
      if (parsedCups[item.key] == null) {
        next[item.key] = "Isi angka bulat 0 atau lebih.";
      }
    }
    if (mode === "mingguan") {
      for (const item of WEEKLY_ITEMS) {
        const rule = WEEKLY_PACK_RULES[item.name];
        if (rule) {
          const res = convertWeeklyPack(rule, weeklyPacks[item.name] ?? {});
          if (!res.ok) {
            next.weekly = `${item.name}: ${res.error}`;
            break;
          }
          continue;
        }
        const raw = weekly[item.name] ?? "";
        if (raw.trim() !== "" && parseWeeklyQty(raw, item.unit) == null) {
          next.weekly = "Jumlah bahan mingguan harus angka 0 atau lebih.";
          break;
        }
      }
    }
    for (const extra of extras) {
      const qty = isIntegerUnit(extra.unit) ? parseInteger(extra.qty) : parseDecimal(extra.qty);
      if (!extra.name.trim() || qty == null) {
        next.extras = "Lengkapi nama dan jumlah setiap item tambahan, atau hapus barisnya.";
        break;
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function openConfirm(event: FormEvent) {
    event.preventDefault();
    setSubmitError("");
    if (!validateForm()) return;
    setConfirmOpen(true);
  }

  function chooseMode(next: SoModeId) {
    setModeLockedByUser(true);
    setMode(next);
    setSuccess(null);
    setConfirmOpen(false);
    setErrors((current) => ({ ...current, weekly: undefined }));
  }

  async function submitSo() {
    if (!validateForm() || !parsedMatcha.matcha_mori || !parsedMatcha.matcha_hikari) {
      setConfirmOpen(false);
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const extra_items = [
        ...filledWeekly,
        ...extras.map((extra) => ({
          name: extra.name.trim(),
          qty: isIntegerUnit(extra.unit) ? parseInteger(extra.qty) : parseDecimal(extra.qty),
          unit: extra.unit,
        })),
      ];
      const response = await fetch("/api/so", {
        method: "POST",
        headers: apiHeaders(true),
        body: JSON.stringify({
          outlet: OUTLET_CODE,
          session: DEFAULT_SESSION,
          session_label: activeMode.session_label,
          reporter_name: reporterName.trim(),
          telegram_user_id: telegramId,
          matcha_mori: {
            packs: parsedMatcha.matcha_mori.packs,
            loose_grams: parsedMatcha.matcha_mori.loose_grams,
          },
          matcha_hikari: {
            packs: parsedMatcha.matcha_hikari.packs,
            loose_grams: parsedMatcha.matcha_hikari.loose_grams,
          },
          cup_12oz_pcs: parsedCups.cup_12oz_pcs,
          cup_22oz_pcs: parsedCups.cup_22oz_pcs,
          extra_items,
          notes: notes.trim(),
        }),
      });
      const data = (await response.json()) as { ok: boolean; submission?: SoSubmission; error?: string };
      if (!response.ok || !data.ok || !data.submission) {
        throw new Error(data.error || "Gagal mengirim SO.");
      }
      setConfirmOpen(false);
      setSuccess(data.submission);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Gagal mengirim SO.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setMatcha({ matcha_mori: emptyMatcha, matcha_hikari: emptyMatcha });
    setCups(emptyCups);
    setWeekly(emptyWeekly);
    setWeeklyPacks(emptyWeeklyPacks);
    setExtras([]);
    setNotes("");
    setErrors({});
    setSubmitError("");
    setSuccess(null);
    setTab("form");
  }

  function closeApp() {
    if (insideTelegram) {
      window.Telegram?.WebApp?.close();
      return;
    }
    resetForm();
  }

  const blockedOutsideTelegram = telegramRequired && telegramChecked && !telegramInitData;

  if (blockedOutsideTelegram) {
    return (
      <div className="app-shell">
        <header className="hero">
          <div className="hero-top">
            <div>
              <p className="eyebrow">Loft 25 ops</p>
              <h1>SO Harian</h1>
            </div>
            <span className="outlet-badge">{OUTLET_LABEL}</span>
          </div>
        </header>
        <section className="card empty">Buka aplikasi ini dari Telegram untuk isi SO dan lihat riwayat.</section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-top">
          <div>
            <p className="eyebrow">Loft 25 ops</p>
            <h1>{activeMode.title}</h1>
          </div>
          <span className="outlet-badge">{OUTLET_LABEL}</span>
        </div>
        <p className="hero-copy">
          {mode === "mingguan"
            ? "Isi 4 item wajib plus 15 bahan mingguan. Bahan kemasan: isi jumlah utuh + sisa eceran, total dihitung otomatis. Bahan kosong tidak dikirim."
            : "Hitung pack matcha 500 gr plus sisa gram. Total muncul otomatis, tanpa hitung manual."}
        </p>
        {insideTelegram && reporterName ? (
          <div className="reporter-badge">Pelapor: {reporterName}</div>
        ) : (
          <label className="field">
            <span>Nama Pelapor</span>
            <input
              value={reporterName}
              onChange={(event) => {
                setReporterName(event.target.value);
                setErrors((current) => ({ ...current, reporter: undefined }));
              }}
              placeholder="Nama crew"
              autoComplete="name"
              maxLength={80}
            />
            {errors.reporter ? <em>{errors.reporter}</em> : null}
          </label>
        )}
      </header>

      <div className="mode-toggle" role="tablist" aria-label="Mode SO">
        {SO_MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={mode === item.id ? "active" : ""}
            onClick={() => chooseMode(item.id)}
          >
            {item.toggle}
          </button>
        ))}
      </div>

      <nav className="tabs" aria-label="Menu SO">
        <button type="button" className={tab === "form" ? "active" : ""} onClick={() => setTab("form")}>
          Form SO
        </button>
        <button
          type="button"
          className={tab === "history" ? "active" : ""}
          onClick={() => {
            setSuccess(null);
            setTab("history");
          }}
        >
          Riwayat SO
        </button>
      </nav>

      {success ? (
        <section className="card success-card">
          <p className="success-kicker">SO tersimpan</p>
          <h2>#{success.id}</h2>
          <p className="muted">{success.created_at_wib}</p>
          <dl className="summary-list">
            <div><dt>Mode</dt><dd>{success.session_label}</dd></div>
            <div><dt>Pelapor</dt><dd>{success.reporter_name}</dd></div>
            <div><dt>Matcha Mori</dt><dd>{formatMatchaBreakdown(success.matcha_mori)}</dd></div>
            <div><dt>Matcha Hikari</dt><dd>{formatMatchaBreakdown(success.matcha_hikari)}</dd></div>
            <div><dt>Cup 12oz</dt><dd>{success.cup_12oz_pcs} pcs</dd></div>
            <div><dt>Cup 22oz</dt><dd>{success.cup_22oz_pcs} pcs</dd></div>
          </dl>
          {success.extra_items.length > 0 ? (
            <p className="notes">
              Tambahan:{" "}
              {success.extra_items
                .map((item) => (item.breakdown ? `${item.name} ${item.breakdown}` : `${item.name} ${item.qty} ${item.unit}`))
                .join(", ")}
            </p>
          ) : null}
          <div className="stack-actions">
            <button type="button" className="primary" onClick={resetForm}>Isi SO lagi</button>
            <button type="button" className="ghost" onClick={closeApp}>
              {insideTelegram ? "Tutup Mini App" : "Selesai"}
            </button>
          </div>
        </section>
      ) : tab === "form" ? (
        <form className="card" onSubmit={openConfirm}>
          <div className="meta-grid">
            <div>
              <span>Outlet</span>
              <strong>{OUTLET_LABEL}</strong>
              <small>{OUTLET_CODE}</small>
            </div>
            <div>
              <span>Tanggal</span>
              <strong>{clock.date}</strong>
              <small>WIB</small>
            </div>
            <div>
              <span>Jam</span>
              <strong>{clock.time.replace(" WIB", "")}</strong>
              <small>Asia/Jakarta</small>
            </div>
          </div>

          <p className="decimal-note">Kalau koma pakai titik (.) — contoh 1.5</p>

          <section className="item-list">
            <h2>4 Item Wajib Loft25</h2>
            {MATCHA_ITEMS.map((item) => {
              const draft = matcha[item.key];
              const parsed = parsedMatcha[item.key];
              return (
                <div key={item.key} className="item-row matcha-card">
                  <div>
                    <strong>{item.label}</strong>
                    <span className="unit-lock">1 pack = {MATCHA_PACK_SIZE_GRAMS} gr</span>
                  </div>
                  <div className="matcha-fields">
                    <label>
                      <span>Pack (500gr)</span>
                      <input
                        value={draft.packs}
                        onChange={(event) => {
                          const value = event.target.value;
                          setMatcha((current) => ({
                            ...current,
                            [item.key]: { ...current[item.key], packs: value },
                          }));
                          setErrors((current) => ({ ...current, [item.key]: undefined }));
                        }}
                        inputMode="numeric"
                        placeholder="0"
                        aria-label={`${item.label} pack 500 gram`}
                      />
                    </label>
                    <label>
                      <span>Gram (sisa/buka)</span>
                      <div className="gram-input">
                        <input
                          value={draft.loose_grams}
                          onChange={(event) => {
                            const value = event.target.value;
                            setMatcha((current) => ({
                              ...current,
                              [item.key]: { ...current[item.key], loose_grams: value },
                            }));
                            setErrors((current) => ({ ...current, [item.key]: undefined }));
                          }}
                          inputMode="decimal"
                          placeholder="0"
                          aria-label={`${item.label} gram sisa atau buka`}
                        />
                        <span>gr</span>
                      </div>
                    </label>
                  </div>
                  <p className="matcha-total">
                    Total: {parsed ? formatMatchaTotal(parsed.total_grams) : "—"}
                  </p>
                  {errors[item.key] ? <em>{errors[item.key]}</em> : null}
                </div>
              );
            })}
            {CUP_ITEMS.map((item) => (
              <label key={item.key} className="item-row">
                <div>
                  <strong>{item.label}</strong>
                  <span className="unit-lock">{item.unit}</span>
                </div>
                <input
                  value={cups[item.key]}
                  onChange={(event) => {
                    setCups((current) => ({ ...current, [item.key]: event.target.value }));
                    setErrors((current) => ({ ...current, [item.key]: undefined }));
                  }}
                  inputMode="numeric"
                  placeholder="0"
                  aria-label={`${item.label} dalam pcs`}
                />
                {errors[item.key] ? <em>{errors[item.key]}</em> : null}
              </label>
            ))}
          </section>

          {mode === "mingguan" ? (
            <section className="item-list">
              <div className="section-head">
                <h2>Bahan Mingguan (15 item)</h2>
                <span>Opsional</span>
              </div>
              {WEEKLY_ITEMS.map((item) => {
                const rule = WEEKLY_PACK_RULES[item.name];
                if (!rule) {
                  return (
                    <label key={item.name} className="weekly-row">
                      <div>
                        <strong>{item.name}</strong>
                        <small>{item.unit}</small>
                      </div>
                      <input
                        value={weekly[item.name] ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          setWeekly((current) => ({ ...current, [item.name]: value }));
                          setErrors((current) => ({ ...current, weekly: undefined }));
                        }}
                        inputMode={item.unit === "pcs" ? "numeric" : "decimal"}
                        placeholder="0"
                        aria-label={`${item.name} dalam ${item.unit}`}
                      />
                    </label>
                  );
                }
                const draft = weeklyPacks[item.name] ?? {};
                const res = convertWeeklyPack(rule, draft);
                const setField = (key: string, value: string) => {
                  setWeeklyPacks((current) => ({
                    ...current,
                    [item.name]: { ...(current[item.name] ?? {}), [key]: value },
                  }));
                  setErrors((current) => ({ ...current, weekly: undefined }));
                };
                return (
                  <div key={item.name} className="weekly-pack">
                    <div className="weekly-pack-head">
                      <strong>{item.name}</strong>
                      <small>{weeklyPackHint(rule)}</small>
                    </div>
                    <div className={`weekly-pack-fields${rule.containers.length > 1 ? " three" : ""}`}>
                      {rule.containers.map((c) => (
                        <label key={c.key}>
                          <span>{c.label}</span>
                          <input
                            value={draft[c.key] ?? ""}
                            onChange={(event) => setField(c.key, event.target.value)}
                            inputMode="numeric"
                            placeholder="0"
                            aria-label={`${item.name} ${c.label.toLowerCase()}`}
                          />
                        </label>
                      ))}
                      <label className={rule.tare ? "wide" : undefined}>
                        <span>{rule.looseLabel}</span>
                        <input
                          value={draft.loose ?? ""}
                          onChange={(event) => setField("loose", event.target.value)}
                          inputMode={rule.base === "pcs" ? "numeric" : "decimal"}
                          placeholder="0"
                          aria-label={`${item.name} ${rule.looseLabel}`}
                        />
                      </label>
                    </div>
                    <p className={`weekly-pack-total${res.ok ? "" : " bad"}`}>
                      {!res.ok
                        ? res.error
                        : res.empty
                          ? "Belum diisi"
                          : `Total: ${res.breakdown}`}
                    </p>
                  </div>
                );
              })}
              {errors.weekly ? <em className="block-error">{errors.weekly}</em> : null}
            </section>
          ) : null}

          <section className="extras">
            <div className="section-head">
              <h2>Item Tambahan</h2>
              <span>Opsional</span>
            </div>
            {extras.map((extra) => (
              <div key={extra.id} className="extra-row">
                <input
                  value={extra.name}
                  onChange={(event) =>
                    setExtras((current) =>
                      current.map((row) => (row.id === extra.id ? { ...row, name: event.target.value } : row)),
                    )
                  }
                  placeholder="Nama item"
                  maxLength={80}
                />
                <input
                  value={extra.qty}
                  onChange={(event) =>
                    setExtras((current) =>
                      current.map((row) => (row.id === extra.id ? { ...row, qty: event.target.value } : row)),
                    )
                  }
                  inputMode={isIntegerUnit(extra.unit) ? "numeric" : "decimal"}
                  placeholder="Jumlah"
                />
                <select
                  value={extra.unit}
                  onChange={(event) =>
                    setExtras((current) =>
                      current.map((row) =>
                        row.id === extra.id ? { ...row, unit: event.target.value as ExtraUnit } : row,
                      ),
                    )
                  }
                >
                  {EXTRA_UNITS.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setExtras((current) => current.filter((row) => row.id !== extra.id))}
                  aria-label="Hapus item tambahan"
                >
                  ×
                </button>
              </div>
            ))}
            {errors.extras ? <em className="block-error">{errors.extras}</em> : null}
            <button type="button" className="add-btn" onClick={() => setExtras((current) => [...current, newExtra()])}>
              + Tambah item lain
            </button>
          </section>

          <label className="field">
            <span>Catatan <small>Opsional</small></span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder='Contoh: "Kaleng baru dibuka", "Timbangan aman"'
              maxLength={280}
              rows={3}
            />
          </label>

          {submitError ? <p className="form-error">{submitError}</p> : null}
          <button type="submit" className="primary wide">{activeMode.submit}</button>
        </form>
      ) : (
        <section className="history">
          <div className="section-head">
            <h2>Riwayat terbaru</h2>
            <button type="button" className="ghost small" onClick={() => void loadHistory()}>Muat ulang</button>
          </div>
          {historyLoading ? <p className="muted">Memuat riwayat...</p> : null}
          {historyError ? <p className="form-error">{historyError}</p> : null}
          {!historyLoading && history.length === 0 ? (
            <div className="card empty">Belum ada SO tersimpan.</div>
          ) : null}
          {history.map((entry) => (
            <article key={entry.id} className="card history-card">
              <div className="history-top">
                <strong>#{entry.id}</strong>
                <span>{entry.session_label}</span>
              </div>
              <p className="muted">{entry.created_at_wib} · {entry.reporter_name}</p>
              <ul>
                <li><span>Matcha Mori</span> <b>{formatMatchaBreakdown(entry.matcha_mori)}</b></li>
                <li><span>Matcha Hikari</span> <b>{formatMatchaBreakdown(entry.matcha_hikari)}</b></li>
                <li><span>Cup 12oz</span> <b>{entry.cup_12oz_pcs} pcs</b></li>
                <li><span>Cup 22oz</span> <b>{entry.cup_22oz_pcs} pcs</b></li>
              </ul>
              {entry.extra_items.length > 0 ? (
                <p className="notes">
                  Tambahan:{" "}
                {entry.extra_items
                  .map((item) => (item.breakdown ? `${item.name} ${item.breakdown}` : `${item.name} ${item.qty} ${item.unit}`))
                  .join(", ")}
                </p>
              ) : null}
              {entry.notes ? <p className="notes">Catatan: {entry.notes}</p> : null}
            </article>
          ))}
        </section>
      )}

      {confirmOpen && parsedMatcha.matcha_mori && parsedMatcha.matcha_hikari ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="modal">
            <h2 id="confirm-title">Cek angka SO</h2>
            <p className="muted">Pastikan pack, sisa gram, dan hitungan cup sudah benar sebelum dikirim.</p>
            <dl className="summary-list">
              <div><dt>Mode</dt><dd>{activeMode.session_label}</dd></div>
              <div><dt>Pelapor</dt><dd>{reporterName.trim()}</dd></div>
              <div><dt>Waktu</dt><dd>{clock.date} {clock.time}</dd></div>
              <div><dt>Matcha Mori</dt><dd>{formatMatchaBreakdown(parsedMatcha.matcha_mori)}</dd></div>
              <div><dt>Matcha Hikari</dt><dd>{formatMatchaBreakdown(parsedMatcha.matcha_hikari)}</dd></div>
              <div><dt>Cup 12oz</dt><dd>{parsedCups.cup_12oz_pcs} pcs</dd></div>
              <div><dt>Cup 22oz</dt><dd>{parsedCups.cup_22oz_pcs} pcs</dd></div>
            </dl>
            {filledWeekly.length > 0 ? (
              <p className="notes">
                Mingguan:{" "}
                {filledWeekly
                  .map((item) =>
                    item.breakdown ? `${item.name} ${item.breakdown} (${item.unit})` : `${item.name} ${item.qty} ${item.unit}`,
                  )
                  .join(", ")}
              </p>
            ) : null}
            {extras.length > 0 ? (
              <p className="notes">
                Tambahan: {extras.map((item) => `${item.name} ${item.qty} ${item.unit}`).join(", ")}
              </p>
            ) : null}
            {notes.trim() ? <p className="notes">Catatan: {notes.trim()}</p> : null}
            {submitError ? <p className="form-error">{submitError}</p> : null}
            <div className="stack-actions">
              <button type="button" className="primary" disabled={submitting} onClick={() => void submitSo()}>
                {submitting ? "Mengirim..." : activeMode.submit}
              </button>
              <button type="button" className="ghost" disabled={submitting} onClick={() => setConfirmOpen(false)}>
                Ubah angka
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

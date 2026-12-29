"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { formatWibDisplay, parseDecimal, parseInteger } from "@/lib/so";
import {
  SOTO_GROUP_LABEL,
  SOTO_MODES,
  SOTO_OUTLET_CODE,
  SOTO_OUTLET_LABEL,
  isSotoIntegerUnit,
  sotoItemsForMode,
  type SotoModeId,
} from "@/lib/soto";

type TelegramUser = { id?: number; first_name?: string; last_name?: string; username?: string };
type SotoSubmission = {
  id: number;
  outlet: string;
  session_label: string;
  reporter_name: string;
  extra_items: { name: string; qty: number; unit: string }[];
  notes: string;
  created_at_wib: string;
};

function reporterFromTelegram(user: TelegramUser): string {
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.username || "";
}

function fmt(n: number): string {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(n);
}

export function SotoSoApp({ initialMode }: { initialMode: SotoModeId }) {
  const [mode, setMode] = useState<SotoModeId>(initialMode);
  const [tab, setTab] = useState<"form" | "history">("form");
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [telegramId, setTelegramId] = useState<string | null>(null);
  const [initData, setInitData] = useState("");
  const [insideTelegram, setInsideTelegram] = useState(false);
  const [telegramRequired, setTelegramRequired] = useState(true);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<SotoSubmission | null>(null);
  const [history, setHistory] = useState<SotoSubmission[]>([]);
  const [historyError, setHistoryError] = useState("");
  const [clock, setClock] = useState(formatWibDisplay());

  const items = sotoItemsForMode(mode);
  const activeMode = SOTO_MODES.find((m) => m.id === mode) ?? SOTO_MODES[0];

  useEffect(() => {
    void fetch("/api/health")
      .then((r) => r.json() as Promise<{ telegram_required?: boolean }>)
      .then((d) => setTelegramRequired(Boolean(d.telegram_required)))
      .catch(() => undefined);
    const boot = () => {
      const tg = window.Telegram?.WebApp;
      if (!tg) return false;
      tg.ready?.();
      tg.expand?.();
      const data = tg.initData?.trim() ?? "";
      if (data) setInitData(data);
      const user = tg.initDataUnsafe?.user;
      if (user?.id) {
        setInsideTelegram(true);
        setTelegramId(String(user.id));
        const name = reporterFromTelegram(user);
        if (name) setReporterName(name);
      } else if (data) {
        setInsideTelegram(true);
      }
      setChecked(true);
      return true;
    };
    if (boot()) return;
    const timer = window.setInterval(() => {
      if (boot()) window.clearInterval(timer);
    }, 80);
    const stop = window.setTimeout(() => {
      window.clearInterval(timer);
      setChecked(true);
    }, 2500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setClock(formatWibDisplay()), 1000);
    return () => window.clearInterval(t);
  }, []);

  function headers(jsonBody = false): HeadersInit {
    const h: Record<string, string> = {};
    if (jsonBody) h["Content-Type"] = "application/json";
    const data = initData || window.Telegram?.WebApp?.initData?.trim() || "";
    if (data) h["X-Telegram-Init-Data"] = data;
    return h;
  }

  async function loadHistory() {
    setHistoryError("");
    try {
      const r = await fetch("/api/so?limit=50&outlet=SOTO", { headers: headers() });
      const d = (await r.json()) as { ok: boolean; submissions?: SotoSubmission[]; error?: string };
      if (!r.ok || !d.ok) throw new Error(d.error || "Gagal memuat riwayat.");
      setHistory(d.submissions ?? []);
    } catch (e) {
      setHistoryError(e instanceof Error ? e.message : "Gagal memuat riwayat.");
    }
  }

  useEffect(() => {
    if (tab === "history") void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const filled = useMemo(() => {
    return items.flatMap((it) => {
      const raw = (values[it.name] ?? "").trim();
      if (raw === "") return [];
      const qty = isSotoIntegerUnit(it.unit) ? parseInteger(raw) : parseDecimal(raw);
      return qty == null ? [] : [{ name: it.name, qty, unit: it.unit }];
    });
  }, [items, values]);

  function validate(): boolean {
    if (!reporterName.trim()) {
      setError("Nama pelapor wajib diisi.");
      return false;
    }
    for (const it of items) {
      const raw = (values[it.name] ?? "").trim();
      if (raw === "") continue;
      const qty = isSotoIntegerUnit(it.unit) ? parseInteger(raw) : parseDecimal(raw);
      if (qty == null) {
        setError(it.name + ": isi angka 0 atau lebih" + (isSotoIntegerUnit(it.unit) ? " (bilangan bulat)." : "."));
        return false;
      }
    }
    if (filled.length === 0) {
      setError("Isi minimal satu item.");
      return false;
    }
    setError("");
    return true;
  }

  function openConfirm(e: FormEvent) {
    e.preventDefault();
    if (validate()) setConfirmOpen(true);
  }

  async function submit() {
    if (!validate()) {
      setConfirmOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      const r = await fetch("/api/so", {
        method: "POST",
        headers: headers(true),
        body: JSON.stringify({
          outlet: SOTO_OUTLET_CODE,
          session: "closing",
          mode,
          session_label: activeMode.session_label,
          reporter_name: reporterName.trim(),
          telegram_user_id: telegramId,
          items: filled,
          notes: notes.trim(),
        }),
      });
      const d = (await r.json()) as { ok: boolean; submission?: SotoSubmission; error?: string };
      if (!r.ok || !d.ok || !d.submission) throw new Error(d.error || "Gagal mengirim SO.");
      setConfirmOpen(false);
      setSuccess(d.submission);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengirim SO.");
    } finally {
      setSubmitting(false);
    }
  }

  const blocked = telegramRequired && checked && !insideTelegram;

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{SOTO_GROUP_LABEL}</p>
            <h1>{activeMode.title}</h1>
          </div>
          <span className="outlet-badge">{SOTO_OUTLET_LABEL}</span>
        </div>
        {!blocked ? (
          <p className="hero-copy">
            {mode === "mingguan"
              ? "Isi 16 bahan SO Mingguan (Senin). Bahan yang kosong tidak dikirim."
              : "Isi 7 item SO Harian. Item yang kosong tidak dikirim."}
          </p>
        ) : null}
        {insideTelegram && reporterName ? <div className="reporter-badge">Pelapor: {reporterName}</div> : null}
      </header>

      {blocked ? (
        <section className="card empty">Buka aplikasi ini dari Telegram untuk isi SO dan lihat riwayat.</section>
      ) : success ? (
        <section className="card">
          <h2>SO tersimpan #{success.id}</h2>
          <p className="muted">{success.session_label} · {success.created_at_wib}</p>
          <ul>
            {success.extra_items.map((it) => (
              <li key={it.name}>{it.name}: {fmt(it.qty)} {it.unit}</li>
            ))}
          </ul>
          <button
            type="button"
            className="primary wide"
            onClick={() => {
              setSuccess(null);
              setValues({});
              setNotes("");
            }}
          >
            Isi SO lagi
          </button>
        </section>
      ) : (
        <>
          <div className="mode-toggle" role="tablist" aria-label="Mode SO">
            {SOTO_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={mode === m.id ? "active" : ""}
                onClick={() => {
                  setMode(m.id);
                  setError("");
                  setConfirmOpen(false);
                }}
              >
                {m.toggle}
              </button>
            ))}
          </div>
          <div className="mode-toggle" role="tablist" aria-label="Tab">
            <button type="button" className={tab === "form" ? "active" : ""} onClick={() => setTab("form")}>Isi SO</button>
            <button type="button" className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>Riwayat SO</button>
          </div>

          {tab === "form" ? (
            <form onSubmit={openConfirm}>
              {!insideTelegram ? (
                <label className="field">
                  <span>Nama Pelapor</span>
                  <input value={reporterName} onChange={(e) => setReporterName(e.target.value)} />
                </label>
              ) : null}
              <section className="item-list">
                <div className="section-head">
                  <h2>{mode === "mingguan" ? "Bahan Mingguan (16 item)" : "SO Harian (7 item)"}</h2>
                </div>
                {items.map((it) => (
                  <label key={it.name} className="weekly-row">
                    <div>
                      <strong>{it.name}</strong>
                      <small>{it.unit}</small>
                    </div>
                    <input
                      value={values[it.name] ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        setValues((cur) => ({ ...cur, [it.name]: v }));
                        setError("");
                      }}
                      inputMode={isSotoIntegerUnit(it.unit) ? "numeric" : "decimal"}
                      placeholder="0"
                      aria-label={it.name + " dalam " + it.unit}
                    />
                  </label>
                ))}
              </section>
              <label className="field">
                <span>Catatan (opsional)</span>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={280} />
              </label>
              {error ? <p className="form-error">{error}</p> : null}
              <button type="submit" className="primary wide">{activeMode.submit}</button>
            </form>
          ) : (
            <section className="history">
              <div className="section-head">
                <h2>Riwayat terbaru Soto Oseng</h2>
                <button type="button" className="ghost small" onClick={() => void loadHistory()}>Muat ulang</button>
              </div>
              {historyError ? <p className="form-error">{historyError}</p> : null}
              {history.length === 0 && !historyError ? <div className="card empty">Belum ada SO tersimpan.</div> : null}
              {history.map((entry) => (
                <article key={entry.id} className="card history-card">
                  <div className="history-top">
                    <strong>#{entry.id}</strong>
                    <span>{entry.session_label}</span>
                  </div>
                  <p className="muted">{entry.created_at_wib} · {entry.reporter_name}</p>
                  <ul>
                    {entry.extra_items.map((it) => (
                      <li key={it.name}><span>{it.name}</span> <b>{fmt(it.qty)} {it.unit}</b></li>
                    ))}
                  </ul>
                  {entry.notes ? <p className="notes">Catatan: {entry.notes}</p> : null}
                </article>
              ))}
            </section>
          )}
        </>
      )}

      {confirmOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <h2>Cek angka SO Soto Oseng</h2>
            <dl className="summary-list">
              <div><dt>Mode</dt><dd>{activeMode.session_label}</dd></div>
              <div><dt>Pelapor</dt><dd>{reporterName.trim()}</dd></div>
              <div><dt>Waktu</dt><dd>{clock.date} {clock.time}</dd></div>
            </dl>
            <ul>
              {filled.map((it) => (
                <li key={it.name}>{it.name}: {fmt(it.qty)} {it.unit}</li>
              ))}
            </ul>
            {notes.trim() ? <p className="notes">Catatan: {notes.trim()}</p> : null}
            {error ? <p className="form-error">{error}</p> : null}
            <div className="stack-actions">
              <button type="button" className="primary" disabled={submitting} onClick={() => void submit()}>
                {submitting ? "Mengirim..." : activeMode.submit}
              </button>
              <button type="button" className="ghost" disabled={submitting} onClick={() => setConfirmOpen(false)}>Ubah angka</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { PO_BASIS_NOTE } from "@/lib/poBasis";
import {
  WEEKDAYS,
  formatAvgDaily,
  formatCoverDays,
  formatPoPacks,
  formatQty,
  formatShiftRange,
  needsPo,
  statusRank,
  wibWeekday,
  type OrderPlan,
  type ShiftEntry,
  type StockItem,
  type StockStatus,
} from "@/lib/stock";

type Snapshot = {
  updatedAtWib: string;
  posWindowNote: string;
  orderPlan?: OrderPlan;
  items: StockItem[];
  shifts: ShiftEntry[];
};

type TabId = "stok" | "shift";

const STATUS_STYLE: Record<StockStatus, { badge: string; bar: string }> = {
  KRITIS: {
    badge: "bg-[#FDEEEE] text-[#B42318] border-[#F3C7C7]",
    bar: "bg-[#E07A7A]",
  },
  "PERLU PO": {
    badge: "bg-[#FFF4E4] text-[#A15C12] border-[#F0D3A4]",
    bar: "bg-[#E0A04A]",
  },
  AMAN: {
    badge: "bg-[#EBF3ED] text-[#4E7A5B] border-[#C9DCCF]",
    bar: "bg-[#7FA98B]",
  },
  "DATA KURANG": {
    badge: "bg-[#EEF1EF] text-[#5F6862] border-[#D5DBD7]",
    bar: "bg-[#C5CDC8]",
  },
  "BELUM SO": {
    badge: "bg-[#EEF1EF] text-[#5F6862] border-[#D5DBD7]",
    bar: "bg-[#C5CDC8]",
  },
};

function progressWidth(item: StockItem): number {
  if (item.qty === null) return 0;
  if (item.forecast7dQty && item.forecast7dQty > 0) {
    return Math.min(100, Math.max(0, (item.qty / item.forecast7dQty) * 100));
  }
  if (item.threshold <= 0) return 0;
  return Math.min(100, Math.max(0, (item.qty / item.threshold) * 100));
}

function poLabel(item: StockItem): string {
  return item.recommendedPoIsWeeklyBaseline ? "Baseline 7 hari" : "Rekomendasi Qty PO";
}

export function Dashboard() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<TabId>("stok");
  const [query, setQuery] = useState("");
  const [poOnly, setPoOnly] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stock", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat stok");
      const data = (await res.json()) as Snapshot;
      setSnapshot(data);
    } catch {
      setError("Data belum bisa dimuat. Coba refresh sebentar lagi.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const items = useMemo(() => snapshot?.items ?? [], [snapshot]);
  const shifts = snapshot?.shifts ?? [];

  const counts = useMemo(() => {
    return {
      KRITIS: items.filter((item) => item.status === "KRITIS").length,
      "PERLU PO": items.filter((item) => item.status === "PERLU PO").length,
      AMAN: items.filter((item) => item.status === "AMAN").length,
      "DATA KURANG": items.filter((item) => item.status === "DATA KURANG" || item.status === "BELUM SO").length,
      "BELUM SO": items.filter((item) => item.status === "BELUM SO").length,
    };
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (poOnly && !needsPo(item.status)) return false;
        if (q && !item.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const rank = statusRank(a.status) - statusRank(b.status);
        if (rank !== 0) return rank;
        return a.sortOrder - b.sortOrder;
      });
  }, [items, poOnly, query]);

  return (
    <div className="min-h-screen bg-[#F7FAF7] text-[#243028]">
      <header className="sticky top-0 z-20 border-b border-[#DCE6DE] bg-[#F7FAF7]">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4E7A5B]">
              Loft25 Matcha Studio
            </p>
            <h1 className="mt-1 text-[1.65rem] font-semibold leading-tight tracking-tight sm:text-3xl">
              dashboard loft 25
            </h1>
            <p className="mt-1 text-sm text-[#5D6B62]">
              Running Stock & Status PO — Loft25 Matcha Studio
            </p>
            <p className="mt-2 text-xs text-[#5D6B62]">
              Update terakhir:{" "}
              <span className="font-medium text-[#243028]">
                {snapshot?.updatedAtWib ?? (loading ? "Memuat..." : "—")}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => void load(true)}
            className="mt-1 inline-flex h-10 shrink-0 items-center rounded-full border border-[#C9DCCF] bg-white px-3 text-sm font-medium text-[#4E7A5B]"
            aria-label="Refresh data"
          >
            {refreshing ? "Memuat" : "Refresh"}
          </button>
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-4 pb-3 sm:px-6">
          <TabButton active={tab === "stok"} onClick={() => setTab("stok")}>
            Stok Berjalan
          </TabButton>
          <TabButton active={tab === "shift"} onClick={() => setTab("shift")}>
            Schedule Shift
          </TabButton>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        {error ? (
          <p className="mb-4 rounded-2xl border border-[#F3C7C7] bg-[#FDEEEE] px-4 py-3 text-sm text-[#B42318]">
            {error}
          </p>
        ) : null}

        {tab === "stok" ? (
          <>
            {snapshot?.orderPlan ? (
              <p className="mb-2 text-xs font-medium leading-5 text-[#243028]">
                {snapshot.orderPlan.summary}
              </p>
            ) : null}
            <p className="mb-3 text-xs leading-5 text-[#5D6B62]">
              {snapshot?.posWindowNote ?? PO_BASIS_NOTE}
            </p>
            <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <KpiCard label="Merah / Kritis" value={counts.KRITIS} tone="kritis" />
              <KpiCard label="Kuning / Perlu PO" value={counts["PERLU PO"]} tone="po" />
              <KpiCard label="Hijau / Aman" value={counts.AMAN} tone="aman" />
              <KpiCard label="Data Kurang" value={counts["DATA KURANG"]} tone="belum" />
            </section>

            <section className="mt-4 rounded-2xl border border-[#DCE6DE] bg-white p-3 sm:p-4">
              <label className="block">
                <span className="sr-only">Cari item</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari item..."
                  className="h-11 w-full rounded-xl border border-[#DCE6DE] bg-[#F7FAF7] px-3 text-sm outline-none focus:border-[#7FA98B]"
                />
              </label>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-[#5D6B62]">
                  {poOnly || query.trim()
                    ? `${visible.length} item tampil`
                    : `${visible.length} item tampil · semua status, termasuk AMAN`}
                </p>
                <button
                  type="button"
                  onClick={() => setPoOnly((value) => !value)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                    poOnly
                      ? "border-[#E0A04A] bg-[#FFF4E4] text-[#A15C12]"
                      : "border-[#DCE6DE] bg-[#F7FAF7] text-[#5D6B62]"
                  }`}
                >
                  Perlu PO saja
                </button>
              </div>
            </section>

            <section className="mt-4 hidden overflow-x-auto rounded-2xl border border-[#DCE6DE] bg-white md:block">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead className="bg-[#EBF3ED] text-xs uppercase tracking-wide text-[#4E7A5B]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nama Item</th>
                    <th className="px-3 py-3 font-semibold">Sisa Berjalan</th>
                    <th className="px-3 py-3 font-semibold">Rata2 Okt–Des</th>
                    <th className="px-3 py-3 font-semibold">Rata2 Des</th>
                    <th className="px-3 py-3 font-semibold">Kebutuhan PO</th>
                    <th className="px-3 py-3 font-semibold">Cover</th>
                    <th className="px-3 py-3 font-semibold">Masuk</th>
                    <th className="px-3 py-3 font-semibold">Threshold</th>
                    <th className="px-3 py-3 font-semibold">PO</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((item) => (
                    <Fragment key={item.name}>
                      <tr className="border-t border-[#EEF3EF] align-top">
                        <td className="px-4 pt-3">
                          <p className="font-medium">{item.name}</p>
                          <div className="mt-1">
                            <StatusBadge status={item.status} />
                          </div>
                          <div className="mt-2">
                            <Progress item={item} />
                          </div>
                        </td>
                        <td className="px-3 pt-3">
                          {item.qty === null ? "belum ada SO" : formatQty(item.qty, item.unit)}
                        </td>
                        <td className="px-3 pt-3">{formatAvgDaily(item.avgDailyOktDesQty, item.unit)}</td>
                        <td className="px-3 pt-3">{formatAvgDaily(item.avgDailyDesQty, item.unit)}</td>
                        <td className="px-3 pt-3">
                          {item.forecast7dQty === null
                            ? "—"
                            : formatQty(item.forecast7dQty, item.unit)}
                        </td>
                        <td className="px-3 pt-3">{formatCoverDays(item.coverDays)}</td>
                        <td className="px-3 pt-3">{formatQty(item.incomingQty, item.unit)}</td>
                        <td className="px-3 pt-3">{formatQty(item.threshold, item.unit)}</td>
                        <td className="px-3 pt-3">
                          <p className="font-medium">
                            {formatPoPacks(item) ?? (item.recommendedPoQty === null ? "—" : "-")}
                          </p>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 pb-3 pt-2 text-xs leading-5 text-[#5D6B62]" colSpan={9}>
                          <span className="font-medium text-[#4E7A5B]">Alasan: </span>
                          {item.poReason}
                        </td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="mt-4 grid gap-3 md:hidden">
              {visible.map((item) => (
                <article key={item.name} className="rounded-2xl border border-[#DCE6DE] bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold">{item.name}</h2>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <Metric
                      label="Sisa Berjalan"
                      value={item.qty === null ? "belum ada SO" : formatQty(item.qty, item.unit)}
                    />
                    <Metric
                      label="Rata2 Okt–Des"
                      value={formatAvgDaily(item.avgDailyOktDesQty, item.unit)}
                    />
                    <Metric label="Rata2 Des" value={formatAvgDaily(item.avgDailyDesQty, item.unit)} />
                    <Metric
                      label="Kebutuhan PO"
                      value={
                        item.forecast7dQty === null ? "—" : formatQty(item.forecast7dQty, item.unit)
                      }
                    />
                    <Metric label="Cover" value={formatCoverDays(item.coverDays)} />
                    <Metric label="Barang Masuk" value={formatQty(item.incomingQty, item.unit)} />
                    <Metric label="Threshold PO" value={formatQty(item.threshold, item.unit)} />
                  </div>
                  <div className="mt-3">
                    <Progress item={item} />
                  </div>
                  <div className="mt-3 rounded-xl bg-[#F7FAF7] px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-[#5D6B62]">
                      {poLabel(item)}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatPoPacks(item) ?? (item.recommendedPoQty === null ? "—" : "-")}
                    </p>
                    <p className="mt-2 text-[11px] uppercase tracking-wide text-[#5D6B62]">Alasan</p>
                    <p className="mt-1 text-xs leading-5 text-[#5D6B62]">{item.poReason}</p>
                  </div>
                </article>
              ))}
            </section>

            {!loading && visible.length === 0 ? (
              <p className="mt-6 text-center text-sm text-[#5D6B62]">Tidak ada item yang cocok.</p>
            ) : null}
          </>
        ) : (
          <ShiftPanel shifts={shifts} loading={loading} />
        )}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 rounded-2xl border text-sm font-semibold ${
        active
          ? "border-[#7FA98B] bg-[#EBF3ED] text-[#4E7A5B]"
          : "border-[#DCE6DE] bg-white text-[#5D6B62]"
      }`}
    >
      {children}
    </button>
  );
}

function KpiCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "kritis" | "po" | "aman" | "belum";
}) {
  const toneClass =
    tone === "kritis"
      ? "text-[#B42318]"
      : tone === "po"
        ? "text-[#A15C12]"
        : tone === "aman"
          ? "text-[#4E7A5B]"
          : "text-[#5F6862]";

  return (
    <div className="rounded-2xl border border-[#DCE6DE] bg-white px-3 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-[#5D6B62]">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: StockStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[status].badge}`}
    >
      {status}
    </span>
  );
}

function Progress({ item }: { item: StockItem }) {
  return (
    <div className="min-w-[110px]">
      <div className="h-2 overflow-hidden rounded-full bg-[#EEF3EF]">
        <div
          className={`h-full rounded-full ${STATUS_STYLE[item.status].bar}`}
          style={{ width: `${progressWidth(item)}%` }}
        />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-[#5D6B62]">{label}</p>
      <p className="mt-1 text-[13px] font-semibold leading-5">{value}</p>
    </div>
  );
}

function ShiftPanel({ shifts, loading }: { shifts: ShiftEntry[]; loading: boolean }) {
  const today = wibWeekday();
  const staffNames = [...new Set(shifts.map((shift) => shift.name))];
  const todayShifts = staffNames
    .map((name) => shifts.find((shift) => shift.name === name && shift.dateLabel === today))
    .filter((shift): shift is ShiftEntry => Boolean(shift));

  if (!loading && shifts.length === 0) {
    return (
      <section className="rounded-2xl border border-[#DCE6DE] bg-white px-4 py-10 text-center">
        <p className="text-base font-semibold">Schedule Shift</p>
        <p className="mt-2 text-sm text-[#5D6B62]">Jadwal shift belum tersedia.</p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-[#C9DCCF] bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4E7A5B]">
              Shift Hari Ini
            </p>
            <h2 className="mt-1 text-lg font-semibold">{today}</h2>
          </div>
          <p className="text-right text-xs leading-5 text-[#5D6B62]">
            Jam buka
            <br />
            09:00–21:00 WIB
          </p>
        </div>
        <div className="mt-4 grid gap-2">
          {todayShifts.map((shift) => (
            <div
              key={shift.name}
              className="flex items-center justify-between gap-3 rounded-xl bg-[#F7FAF7] px-3 py-3"
            >
              <div>
                <p className="font-semibold">{shift.name}</p>
                {shift.fullName && shift.fullName !== shift.name ? (
                  <p className="text-xs text-[#5D6B62]">{shift.fullName}</p>
                ) : null}
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{shift.jamMasuk || "—"}</p>
                <ShiftBadge label={shift.shiftLabel} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold">Jadwal Mingguan (Senin–Minggu)</h2>
        <p className="mb-3 mt-1 text-xs text-[#5D6B62]">Jadwal tetap mulai Senin, 28 Des 2026.</p>

        <div className="hidden overflow-x-auto rounded-2xl border border-[#DCE6DE] bg-white md:block">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-[#EBF3ED] text-xs uppercase tracking-wide text-[#4E7A5B]">
              <tr>
                <th className="px-3 py-3 font-semibold">Nama</th>
                {WEEKDAYS.map((day) => (
                  <th
                    key={day}
                    className={`px-3 py-3 font-semibold ${day === today ? "bg-[#DCEBDF] text-[#243028]" : ""}`}
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staffNames.map((name) => {
                const sample = shifts.find((shift) => shift.name === name);
                return (
                  <tr key={name} className="border-t border-[#EEF3EF] align-top">
                    <td className="px-3 py-3">
                      <p className="font-medium">{name}</p>
                      {sample?.fullName && sample.fullName !== name ? (
                        <p className="text-xs text-[#5D6B62]">{sample.fullName}</p>
                      ) : null}
                    </td>
                    {WEEKDAYS.map((day) => {
                      const shift = shifts.find(
                        (entry) => entry.name === name && entry.dateLabel === day,
                      );
                      return (
                        <td
                          key={day}
                          className={`px-3 py-3 ${day === today ? "bg-[#EBF3ED]" : ""}`}
                        >
                          <p className="font-medium">{shift ? formatShiftRange(shift) : "—"}</p>
                          {shift?.shiftLabel && shift.shiftLabel !== "OFF" ? (
                            <p className="mt-1 text-[11px] text-[#5D6B62]">{shift.shiftLabel}</p>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 md:hidden">
          {staffNames.map((name) => {
            const sample = shifts.find((shift) => shift.name === name);
            return (
              <article key={name} className="rounded-2xl border border-[#DCE6DE] bg-white p-4">
                <h3 className="text-base font-semibold">{name}</h3>
                {sample?.fullName && sample.fullName !== name ? (
                  <p className="text-xs text-[#5D6B62]">{sample.fullName}</p>
                ) : null}
                <div className="mt-3 grid gap-1.5">
                  {WEEKDAYS.map((day) => {
                    const shift = shifts.find(
                      (entry) => entry.name === name && entry.dateLabel === day,
                    );
                    const isToday = day === today;
                    return (
                      <div
                        key={day}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                          isToday ? "bg-[#EBF3ED]" : "bg-[#F7FAF7]"
                        }`}
                      >
                        <span className={isToday ? "font-semibold text-[#4E7A5B]" : "text-[#5D6B62]"}>
                          {day}
                          {isToday ? " · hari ini" : ""}
                        </span>
                        <span className="text-right font-medium">
                          {shift ? formatShiftRange(shift) : "—"}
                          {shift?.shiftLabel && shift.shiftLabel !== "OFF" ? (
                            <span className="ml-2 text-[11px] font-normal text-[#5D6B62]">
                              {shift.shiftLabel}
                            </span>
                          ) : null}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ShiftBadge({ label }: { label: string | null }) {
  if (!label) return null;
  const off = label === "OFF";
  return (
    <span
      className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        off
          ? "border-[#D5DBD7] bg-[#EEF1EF] text-[#5F6862]"
          : label === "Opening"
            ? "border-[#C9DCCF] bg-[#EBF3ED] text-[#4E7A5B]"
            : "border-[#F0D3A4] bg-[#FFF4E4] text-[#A15C12]"
      }`}
    >
      {label}
    </span>
  );
}

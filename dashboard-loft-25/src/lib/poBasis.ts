export type PoUsageBasis = "oktDes" | "des";

/** Switch to "des" to base PO on the December daily average. */
export const PO_USAGE_BASIS: PoUsageBasis = "oktDes";

export function basisIsDes(basis: PoUsageBasis = PO_USAGE_BASIS): boolean {
  return basis === "des";
}

export const PO_BASIS_NOTE = basisIsDes(PO_USAGE_BASIS)
  ? "Basis PO: rata-rata harian Desember (POS + online, resep terbaru). Teoritis, belum termasuk waste."
  : "Basis PO: rata-rata harian 1 Okt–29 Des (POS + online, resep terbaru). Teoritis, belum termasuk waste.";

export function poUsageLabel(): string {
  return basisIsDes(PO_USAGE_BASIS) ? "Rata2 Des" : "Rata2 Okt–Des";
}

import { NextResponse } from "next/server";
import { readStock } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await readStock();
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "Gagal memuat stok" }, { status: 500 });
  }
}

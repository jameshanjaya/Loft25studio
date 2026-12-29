"use client";

import { useEffect, useState } from "react";
import { SoApp } from "@/components/SoApp";
import { SotoSoApp } from "@/components/SotoSoApp";
import { detectOutletAndMode } from "@/lib/soto";

type Start = { outlet: "LOFT25" | "SOTO"; mode: "harian" | "mingguan" };

function readStart(): Start {
  const params = new URLSearchParams(window.location.search);
  return detectOutletAndMode({
    mode: params.get("mode"),
    outlet: params.get("outlet"),
    startParams: [
      params.get("tgWebAppStartParam"),
      window.Telegram?.WebApp?.initDataUnsafe?.start_param,
    ],
  });
}

export function OutletSwitch() {
  const [start, setStart] = useState<Start | null>(null);
  useEffect(() => {
    const update = () => setStart(readStart());
    update();
    // Telegram script may load after hydration; re-check briefly.
    const timer = window.setInterval(update, 100);
    const stop = window.setTimeout(() => window.clearInterval(timer), 2500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, []);
  if (!start) return null;
  if (start.outlet === "SOTO") return <SotoSoApp initialMode={start.mode} />;
  return <SoApp />;
}

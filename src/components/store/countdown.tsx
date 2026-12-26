"use client";

import { useEffect, useState } from "react";

function endTime(endsAt?: string | null) {
  if (endsAt) {
    const d = new Date(endsAt);
    if (!Number.isNaN(d.getTime()) && d.getTime() > Date.now()) return d.getTime();
  }
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

export function Countdown({ endsAt }: { endsAt?: string | null }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = endTime(endsAt);
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [endsAt]);

  if (left === null) {
    return <div className="h-11 w-[190px] animate-pulse rounded-xl bg-mist" aria-hidden="true" />;
  }

  const s = Math.floor(left / 1000);
  const parts = [
    { v: Math.floor(s / 86400), l: "Days" },
    { v: Math.floor((s % 86400) / 3600), l: "Hours" },
    { v: Math.floor((s % 3600) / 60), l: "Mins" },
    { v: s % 60, l: "Secs" },
  ];

  return (
    <div className="flex items-center gap-2" role="timer" aria-label="Time left for the flash sale">
      {parts.map((p) => (
        <div key={p.l} className="min-w-[46px] rounded-xl bg-ink px-2.5 py-2 text-center text-white">
          <div className="text-base font-semibold leading-none tabular-nums">{String(p.v).padStart(2, "0")}</div>
          <div className="mt-1 text-[10px] uppercase tracking-wider text-white/60">{p.l}</div>
        </div>
      ))}
    </div>
  );
}

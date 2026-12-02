"use client";

import { useEffect, useState } from "react";
import { clock, elapsedSeconds, initials, type TimeEntry } from "@/lib/time/shared";
import { cn } from "@/lib/utils";

/** „Läuft gerade": laufende Stoppuhren aller Mitarbeiter mit Name, Kunde und Live-Zeit */
export function RunningNow({ entries, me }: { entries: TimeEntry[]; me: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!entries.length) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [entries.length]);
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-ink/[0.06]">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <span className={cn("size-2 rounded-full", entries.length ? "animate-pulse bg-emerald-500" : "bg-ink/20")} />
        Läuft gerade
      </p>
      {entries.length ? (
        <ul className="space-y-1.5">
          {entries.map((e) => {
            const who = e.user_name || e.user_email;
            const customer = e.customer ? e.customer.company_name || e.customer.name : "Ohne Kunde";
            return (
              <li key={e.id} className={cn("flex items-center gap-2.5 rounded-xl px-2.5 py-2", e.user_email === me ? "bg-accent/[0.07]" : "bg-ink/[0.03]")}>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[0.7rem] font-bold text-white">{initials(who)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {who}
                    {e.user_email === me ? <span className="ml-1 font-normal text-stone-dark">(du)</span> : null}
                  </span>
                  <span className="block truncate text-xs text-stone-dark">
                    {customer}
                    {e.paused_at ? " · pausiert" : ""}
                  </span>
                </span>
                <span className={cn("font-mono text-sm font-bold tabular-nums", e.paused_at ? "text-amber-600" : "text-ink")}>{clock(elapsedSeconds(e, now))}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-1 text-sm text-stone-dark">Gerade läuft keine Stoppuhr.</p>
      )}
    </section>
  );
}

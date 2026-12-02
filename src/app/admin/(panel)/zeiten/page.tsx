import Link from "next/link";
import { hasFullAccess, requireAdmin } from "@/lib/auth";
import { listEntries, listRunning } from "@/lib/time/server";
import { customerOptionsForFolders } from "@/lib/files/server";
import { elapsedSeconds, hoursLabel, initials } from "@/lib/time/shared";
import { TimeEntries } from "@/components/admin/time/TimeEntries";
import { RunningNow } from "@/components/admin/time/RunningNow";
import { PageHeader } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export const metadata = { title: "Zeiterfassung" };

function sinceFor(range: string) {
  const now = new Date();
  if (range === "alle") return undefined;
  if (range === "woche") return new Date(now.getTime() - 7 * 864e5).toISOString();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

/**
 * Zeiterfassung: jede Stoppuhr gehört genau einer Person.
 * „Meine Zeiten" (Standard) oder „Team" mit Summen je Person und je Kunde.
 */
export default async function TimesPage({ searchParams }: { searchParams: Promise<{ zeitraum?: string; kunde?: string; wer?: string }> }) {
  const admin = await requireAdmin();
  const me = admin.email.toLowerCase();
  const sp = await searchParams;
  const range = sp.zeitraum === "woche" || sp.zeitraum === "alle" ? sp.zeitraum : "monat";
  const since = sinceFor(range);
  const customerId = sp.kunde && /^[0-9a-f-]{36}$/.test(sp.kunde) ? sp.kunde : undefined;
  // wer: leer = ich, "team" = alle, sonst E-Mail einer Person
  const wer = sp.wer === "team" ? "team" : sp.wer && sp.wer.includes("@") ? sp.wer.toLowerCase() : "ich";
  const userFilter = wer === "ich" ? me : wer === "team" ? undefined : wer;

  const [entries, teamEntries, running, customers] = await Promise.all([
    listEntries({ since, customerId, user: userFilter, limit: 1000 }),
    listEntries({ since, customerId, limit: 2000 }),
    listRunning(),
    customerOptionsForFolders(),
  ]);

  // Summe je Person (immer Team-weit, damit man sieht, wer wie viel gearbeitet hat)
  const people = new Map<string, { email: string; name: string; secs: number; count: number }>();
  for (const e of teamEntries.filter((x) => x.ended_at)) {
    const cur = people.get(e.user_email) ?? { email: e.user_email, name: e.user_name || e.user_email, secs: 0, count: 0 };
    if (e.user_name) cur.name = e.user_name;
    cur.secs += elapsedSeconds(e);
    cur.count += 1;
    people.set(e.user_email, cur);
  }
  const personRanking = [...people.values()].sort((a, b) => b.secs - a.secs);
  const teamTotal = personRanking.reduce((s, p) => s + p.secs, 0);

  // Summe je Kunde (für die gewählte Ansicht)
  const per = new Map<string, { id: string | null; label: string; secs: number }>();
  for (const e of entries.filter((x) => x.ended_at)) {
    const k = e.customer_id ?? "–";
    const label = e.customer ? e.customer.company_name || e.customer.name : "Ohne Kunde";
    const cur = per.get(k) ?? { id: e.customer_id, label, secs: 0 };
    cur.secs += elapsedSeconds(e);
    per.set(k, cur);
  }
  const ranking = [...per.values()].sort((a, b) => b.secs - a.secs);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(
      Object.entries({ zeitraum: range === "monat" ? undefined : range, kunde: customerId, wer: wer === "ich" ? undefined : wer, ...patch }).filter(([, v]) => v) as [string, string][],
    );
    return `/admin/zeiten${p.size ? `?${p}` : ""}`;
  };
  const personName = wer !== "ich" && wer !== "team" ? (people.get(wer)?.name ?? wer) : null;

  return (
    <>
      <PageHeader
        title="Zeiterfassung"
        description="Jede Stoppuhr gehört nur dir. Im Team siehst du, wer gerade woran arbeitet und wie viel jede Person erfasst hat."
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-2xl bg-ink/[0.05] p-1">
          {(
            [
              ["ich", "Meine Zeiten"],
              ["team", "Team"],
            ] as const
          ).map(([k, l]) => (
            <Link key={k} href={href({ wer: k === "ich" ? undefined : k })} className={cn("h-8 rounded-xl px-3 text-sm leading-8", (k === "team" ? wer !== "ich" : wer === "ich") ? "bg-white font-semibold shadow-sm" : "text-stone-dark")}>
              {l}
            </Link>
          ))}
        </div>
        <div className="flex gap-1 rounded-2xl bg-ink/[0.05] p-1">
          {(
            [
              ["woche", "7 Tage"],
              ["monat", "Dieser Monat"],
              ["alle", "Alle"],
            ] as const
          ).map(([k, l]) => (
            <Link key={k} href={href({ zeitraum: k === "monat" ? undefined : k })} className={cn("h-8 rounded-xl px-3 text-sm leading-8", range === k ? "bg-white font-semibold shadow-sm" : "text-stone-dark")}>
              {l}
            </Link>
          ))}
        </div>
        {personName ? (
          <Link href={href({ wer: "team" })} className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-accent/10 px-3 text-sm font-semibold text-accent">
            {personName} ✕
          </Link>
        ) : null}
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <TimeEntries entries={entries} customers={customers} customerId={customerId} me={me} canEditAll={hasFullAccess(admin.role)} showPerson={wer !== "ich"} />
        <aside className="space-y-4">
          <RunningNow entries={running} me={me} />
          <section className="rounded-2xl bg-white p-4 ring-1 ring-ink/[0.06]">
            <p className="mb-2 flex items-baseline justify-between text-sm font-semibold">
              Nach Personen <span className="font-normal tabular-nums text-stone-dark">{hoursLabel(teamTotal)}</span>
            </p>
            <ul className="space-y-1">
              {personRanking.map((p) => (
                <li key={p.email}>
                  <Link
                    href={href({ wer: wer === p.email ? "team" : p.email })}
                    className={cn("flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm hover:bg-ink/[0.04]", wer === p.email && "bg-accent/10 text-accent")}
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[0.65rem] font-bold text-white">{initials(p.name)}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {p.name}
                      {p.email === me ? <span className="font-normal text-stone-dark"> (du)</span> : null}
                    </span>
                    <span className="tabular-nums">{hoursLabel(p.secs)}</span>
                  </Link>
                </li>
              ))}
              {!personRanking.length ? <li className="px-2 py-2 text-sm text-stone-dark">Keine Einträge im Zeitraum.</li> : null}
            </ul>
          </section>
          <section className="rounded-2xl bg-white p-4 ring-1 ring-ink/[0.06]">
            <p className="mb-2 text-sm font-semibold">Nach Kunden{wer === "ich" ? " (meine)" : personName ? ` (${personName})` : ""}</p>
            <ul className="space-y-1">
              {ranking.map((r) => (
                <li key={r.id ?? "ohne"}>
                  <Link
                    href={r.id ? href({ kunde: customerId === r.id ? undefined : r.id }) : "#"}
                    className={cn("flex items-center justify-between rounded-xl px-2.5 py-2 text-sm hover:bg-ink/[0.04]", customerId === r.id && "bg-accent/10 font-semibold text-accent")}
                  >
                    <span className="truncate">{r.label}</span>
                    <span className="tabular-nums">{hoursLabel(r.secs)}</span>
                  </Link>
                </li>
              ))}
              {!ranking.length ? <li className="px-2.5 py-2 text-sm text-stone-dark">Keine Einträge im Zeitraum.</li> : null}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}

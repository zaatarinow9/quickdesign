import { needFull, route } from "@/lib/app/auth";
import { db } from "@/lib/supabase/admin";
import { teamMembers } from "@/lib/files/server";
import { addDays, berlinToIso, todayBerlin } from "@/lib/appointments/shared";

export const dynamic = "force-dynamic";

/** Übersicht für Inhaber/Admin: Umsatz der letzten Monate, Woche, Team, offene Rechnungen */
export const GET = route(async (_req, u) => {
  needFull(u);
  const today = todayBerlin();
  const dow = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -dow);
  const weekFrom = berlinToIso(monday, "00:00");
  const weekTo = berlinToIso(addDays(monday, 7), "00:00");
  const first = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() - 7);
  const since = first.toISOString().slice(0, 10);

  const [invoices, shop, week, measures, openInv, team] = await Promise.all([
    db().from("documents").select("doc_date, gross_total, status").eq("kind", "rechnung").gte("doc_date", since).not("status", "in", "(entwurf,storniert)"),
    db().from("shop_orders").select("created_at, amount_total, status").gte("created_at", since).neq("status", "storniert"),
    db().from("appointments").select("kind, status, staff").gte("starts_at", weekFrom).lt("starts_at", weekTo).neq("status", "abgesagt"),
    db().from("measurements").select("id", { count: "exact", head: true }).gte("created_at", weekFrom),
    db().from("documents").select("gross_total, paid_amount, due_date, status").eq("kind", "rechnung").in("status", ["offen", "versendet", "teilbezahlt", "ueberfaellig"]),
    teamMembers(),
  ]);

  // Umsatz je Monat (Rechnungen brutto + Shop), letzte 8 Monate, in Cent
  const months: { key: string; cents: number }[] = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - i);
    months.push({ key: d.toISOString().slice(0, 7), cents: 0 });
  }
  const add = (key: string, cents: number) => {
    const m = months.find((x) => x.key === key);
    if (m) m.cents += Math.round(cents);
  };
  for (const r of invoices.data ?? []) add(String(r.doc_date).slice(0, 7), Number(r.gross_total ?? 0) * 100);
  for (const r of shop.data ?? []) add(String(r.created_at).slice(0, 7), Number(r.amount_total ?? 0));

  const appts = week.data ?? [];
  const per = new Map<string, { done: number; total: number }>();
  for (const a of appts) for (const s of (a.staff as string[]) ?? []) {
    const v = per.get(s) ?? { done: 0, total: 0 };
    v.total++;
    if (a.status === "erledigt") v.done++;
    per.set(s, v);
  }
  const people = team
    .filter((m) => per.has(m.email))
    .map((m) => ({ email: m.email, name: m.name, avatar: m.avatar, ...per.get(m.email)! }))
    .sort((a, b) => b.total - a.total);

  const inv = openInv.data ?? [];
  const openSum = inv.reduce((s, r) => s + (Number(r.gross_total ?? 0) - Number(r.paid_amount ?? 0)), 0);
  const overdue = inv.filter((r) => r.status === "ueberfaellig" || (r.due_date && String(r.due_date) < today)).length;

  const cur = months[months.length - 1].cents;
  const prev = months[months.length - 2].cents;
  return {
    months,
    month: { cents: cur, change: prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null },
    week: {
      appointments: appts.filter((a) => a.kind !== "montage").length,
      montage: appts.filter((a) => a.kind === "montage").length,
      measurements: measures.count ?? 0,
      pickups: appts.filter((a) => (a.kind === "abholung" || a.kind === "lieferung") && a.status !== "erledigt").length,
      done: appts.filter((a) => a.status === "erledigt").length,
      total: appts.length,
    },
    team: people,
    invoices: { count: inv.length, cents: Math.round(openSum * 100), overdue },
  };
});

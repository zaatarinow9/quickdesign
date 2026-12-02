import { AppError, body, route } from "@/lib/app/auth";
import { listMeasurements } from "@/lib/measure/server";
import { createMeasurementCore, isId, type NewCustomer } from "@/lib/measure/write";
import { displayName } from "@/lib/admin/profile";

export const dynamic = "force-dynamic";

/** Aufmaße – ?kunde=<id>&q=… */
export const GET = route(async (req) => {
  const sp = new URL(req.url).searchParams;
  const customerId = sp.get("kunde");
  const items = await listMeasurements({ customerId: isId(customerId) ? customerId : undefined, q: (sp.get("q") ?? "").slice(0, 100), limit: 100 });
  return {
    items: items.map((m) => ({
      id: m.id,
      number: m.number,
      title: m.title,
      status: m.status,
      measured_at: m.measured_at,
      site_address: m.site_address,
      customer: m.customer,
      count: m.items.length,
      photos: m.items.filter((i) => i.photo_key).length,
    })),
  };
});

/** Neues Aufmaß: vorhandener Kunde, neuer Kunde oder ohne Kunde */
export const POST = route(async (req, u) => {
  const b = await body<{ customerId?: string | null; newCustomer?: NewCustomer | null; title?: string; address?: string; date?: string }>(req);
  const r = await createMeasurementCore(b, { email: u.email, name: (await displayName(u.email, u.name ?? null)) ?? u.email });
  if ("error" in r) throw new AppError(400, r.error ?? "Fehler");
  return r;
});

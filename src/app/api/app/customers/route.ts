import { AppError, body, route } from "@/lib/app/auth";
import { createCustomerQuick, type NewCustomer } from "@/lib/measure/write";
import { displayName } from "@/lib/admin/profile";
import { db } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/[%,()]/g, " ").trim().slice(0, 100);
  let query = db().from("customers").select("id, customer_number, kind, status, name, company_name, email, phone, city, last_contact_at, updated_at");
  if (q) query = query.or(`name.ilike.%${q}%,company_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%,customer_number.ilike.%${q}%,city.ilike.%${q}%`);
  const { data } = await query.order("updated_at", { ascending: false }).limit(100);
  return { items: data ?? [] };
});

/** Neuen Kunden aus der App anlegen (z. B. vor Ort beim Aufmaß) */
export const POST = route(async (req, u) => {
  const b = await body<NewCustomer>(req);
  const r = await createCustomerQuick(b, (await displayName(u.email, u.name ?? null)) ?? u.email, "app");
  if ("error" in r) throw new AppError(400, r.error ?? "Fehler");
  return { id: r.id };
});

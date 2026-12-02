import "server-only";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { headObject } from "@/lib/files/r2";
import { ensureCustomerFolder } from "@/lib/customers/folder";
import { joinFolder } from "@/lib/files/shared";
import { getSettings } from "@/lib/settings/server";

/**
 * Aufmaß – gemeinsame Schreib-Logik für Verwaltung (Server-Aktionen) und Mitarbeiter-App (/api/app/measurements).
 */
const uuid = z.uuid();
export const isId = (v: unknown): v is string => typeof v === "string" && uuid.safeParse(v).success;

export type NewCustomer = { name: string; company?: string | null; phone?: string | null; email?: string | null; street?: string | null; postal_code?: string | null; city?: string | null };

/** Kunden schnell anlegen (aus Aufmaß oder App) – inkl. Kundenordner */
export async function createCustomerQuick(nc: NewCustomer, by: string, source = "aufmass") {
  const name = nc.name?.trim().slice(0, 160);
  if (!name) return { error: "Bitte einen Namen angeben." } as const;
  const email = nc.email?.trim().toLowerCase().slice(0, 200) || null;
  if (email && !z.email().safeParse(email).success) return { error: "E-Mail-Adresse ist ungültig." } as const;
  const { data, error } = await db()
    .from("customers")
    .insert({
      name,
      company_name: nc.company?.trim().slice(0, 160) || null,
      phone: nc.phone?.trim().slice(0, 60) || null,
      email,
      street: nc.street?.trim().slice(0, 160) || null,
      postal_code: nc.postal_code?.trim().slice(0, 12) || null,
      city: nc.city?.trim().slice(0, 80) || null,
      kind: nc.company?.trim() ? "firma" : "privat",
      status: "lead",
      source,
      created_by: by,
    })
    .select("id, name, company_name, customer_number, created_at")
    .single();
  if (error || !data) return { error: "Kunde konnte nicht angelegt werden." } as const;
  await ensureCustomerFolder(data).catch(() => null);
  return { id: data.id as string, customer: data } as const;
}

/** Neues Aufmaß (Kunde vorhanden, neu oder ohne) → { id, number } */
export async function createMeasurementCore(input: { customerId?: string | null; newCustomer?: NewCustomer | null; title?: string; address?: string; date?: string }, by: { email: string; name: string }) {
  const client = db();
  let customerId = isId(input.customerId) ? input.customerId : null;
  if (!customerId && input.newCustomer?.name?.trim()) {
    const r = await createCustomerQuick(input.newCustomer, by.email);
    if ("error" in r) return { error: r.error } as const;
    customerId = r.id;
  }
  let address = input.address?.trim().slice(0, 300) || null;
  if (!address && customerId) {
    const { data: c } = await client.from("customers").select("street, postal_code, city").eq("id", customerId).maybeSingle();
    if (c) address = [c.street, [c.postal_code, c.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") || null;
  }
  const { data: num } = await client.rpc("next_measurement_number");
  const { data, error } = await client
    .from("measurements")
    .insert({
      number: num as string,
      customer_id: customerId,
      title: input.title?.trim().slice(0, 200) || "Aufmaß",
      site_address: address,
      measured_at: /^\d{4}-\d{2}-\d{2}$/.test(input.date ?? "") ? input.date : undefined,
      created_by: by.name || by.email,
    })
    .select("id, number, customer_id")
    .single();
  if (error || !data) return { error: "Aufmaß konnte nicht angelegt werden." } as const;
  return { id: data.id as string, number: data.number as string, customerId: data.customer_id as string | null } as const;
}

/** Foto einer Position zusätzlich im Kundenordner ablegen (Aufmaß & Fotos/AM-…) */
export async function fileMeasurePhoto(measurementId: string, itemId: string, key: string, by: string) {
  const client = db();
  const { data: m } = await client.from("measurements").select("number, customer_id, customer:customers(id, name, company_name, customer_number, folder_path, created_at)").eq("id", measurementId).maybeSingle();
  const cust = m && (Array.isArray(m.customer) ? m.customer[0] : m.customer);
  if (!m || !cust) return;
  const root = await ensureCustomerFolder(cust as never);
  const s = await getSettings();
  const sub = s.files.customerSubfolders.find((f) => /aufma/i.test(f)) ?? "Aufmaß & Fotos";
  const folder = joinFolder(root, sub, m.number as string);
  await client.from("file_folders").upsert([{ path: joinFolder(root, sub), created_by: "system" }, { path: folder, created_by: "system" }], { onConflict: "path", ignoreDuplicates: true });
  const head = await headObject(key).catch(() => null);
  const { data: it } = await client.from("measurement_items").select("position, label").eq("id", itemId).maybeSingle();
  const name = `${String(it?.position ?? 1).padStart(2, "0")} ${(it?.label || "Position").replace(/[\\/]/g, "-")}.jpg`;
  // vorherige Version dieser Position ersetzen
  await client.from("files").delete().eq("folder", folder).eq("name", name);
  await client.from("files").insert({
    object_key: key,
    name,
    size: head?.size ?? 0,
    content_type: "image/jpeg",
    folder,
    customer_id: cust.id,
    status: "neu",
    uploaded_by: by,
    complete: true,
    message: `Aufmaß ${m.number}`,
  });
}

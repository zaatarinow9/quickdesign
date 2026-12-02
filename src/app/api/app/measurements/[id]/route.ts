import { AppError, body, idOf, route } from "@/lib/app/auth";
import { getMeasurement } from "@/lib/measure/server";
import { db } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, _u, ctx) => {
  const r = await getMeasurement(idOf(await ctx.params));
  if (!r) throw new AppError(404, "not_found");
  return { item: r.m, customer: r.customer, project: r.project, items: r.items.map((i) => ({ ...i, photo_key: undefined, marked_key: undefined })) };
});

/** Kopf ändern: Titel, Adresse, Datum, Status, Notizen */
export const PATCH = route<Ctx>(async (req, _u, ctx) => {
  const id = idOf(await ctx.params);
  const b = await body<{ title?: string; address?: string | null; date?: string; status?: string; notes?: string | null }>(req);
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (b.title !== undefined) patch.title = String(b.title).trim().slice(0, 200) || "Aufmaß";
  if (b.address !== undefined) patch.site_address = b.address?.trim().slice(0, 300) || null;
  if (b.date && /^\d{4}-\d{2}-\d{2}$/.test(b.date)) patch.measured_at = b.date;
  if (b.status === "offen" || b.status === "fertig") patch.status = b.status;
  if (b.notes !== undefined) patch.notes = b.notes?.trim().slice(0, 4000) || null;
  const { error } = await db().from("measurements").update(patch).eq("id", id);
  if (error) throw new AppError(400, "Speichern fehlgeschlagen.");
  return { ok: true };
});

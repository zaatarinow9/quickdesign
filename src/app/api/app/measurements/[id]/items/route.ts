import { after } from "next/server";
import { z } from "zod";
import { AppError, body, idOf, route } from "@/lib/app/auth";
import { db } from "@/lib/supabase/admin";
import { fileMeasurePhoto, isId } from "@/lib/measure/write";
import { displayName } from "@/lib/admin/profile";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const cm = z.number().min(0).max(100000).nullable();
const schema = z.object({
  id: z.uuid().optional(),
  label: z.string().trim().max(120).default(""),
  width: cm.default(null),
  height: cm.default(null),
  quantity: z.number().int().min(1).max(10000).default(1),
  material: z.string().trim().max(200).nullable().default(null),
  notes: z.string().trim().max(4000).nullable().default(null),
  photo: z.object({ key: z.string().max(300), width: z.number().int().positive(), height: z.number().int().positive() }).nullable().optional(),
});

/** Position anlegen/ändern (Maße in cm, Menge, Material, Foto) */
export const POST = route<Ctx>(async (req, u, ctx) => {
  const measurementId = idOf(await ctx.params);
  const p = schema.safeParse(await body(req));
  if (!p.success) throw new AppError(400, p.error.issues[0]?.message ?? "Bitte Eingaben prüfen.");
  const d = p.data;
  if (d.photo && !d.photo.key.startsWith(`aufmass/${measurementId}/`)) throw new AppError(400, "Ungültiges Foto.");
  const client = db();
  const row: Record<string, unknown> = {
    measurement_id: measurementId,
    label: d.label,
    width_cm: d.width,
    height_cm: d.height,
    quantity: d.quantity,
    material: d.material || null,
    notes: d.notes || null,
    updated_at: new Date().toISOString(),
  };
  if (d.photo !== undefined) Object.assign(row, { photo_key: d.photo?.key ?? null, photo_width: d.photo?.width ?? null, photo_height: d.photo?.height ?? null });
  let id = d.id;
  if (id) {
    const { error } = await client.from("measurement_items").update(row).eq("id", id).eq("measurement_id", measurementId);
    if (error) throw new AppError(400, "Speichern fehlgeschlagen.");
  } else {
    const { count } = await client.from("measurement_items").select("id", { count: "exact", head: true }).eq("measurement_id", measurementId);
    const { data, error } = await client.from("measurement_items").insert({ ...row, position: (count ?? 0) + 1 }).select("id").single();
    if (error || !data) throw new AppError(400, "Speichern fehlgeschlagen.");
    id = data.id as string;
  }
  await client.from("measurements").update({ updated_at: new Date().toISOString() }).eq("id", measurementId);
  if (d.photo?.key) {
    const key = d.photo.key;
    const itemId = id!;
    const by = (await displayName(u.email, u.name ?? null)) ?? u.email;
    after(() => fileMeasurePhoto(measurementId, itemId, key, by));
  }
  return { id };
});

/** Position löschen – ?item=<id> */
export const DELETE = route<Ctx>(async (req, _u, ctx) => {
  const measurementId = idOf(await ctx.params);
  const item = new URL(req.url).searchParams.get("item");
  if (!isId(item)) throw new AppError(404, "not_found");
  await db().from("measurement_items").delete().eq("id", item).eq("measurement_id", measurementId);
  return { ok: true };
});

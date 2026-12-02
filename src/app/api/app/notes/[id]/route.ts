import { AppError, body, idOf, route } from "@/lib/app/auth";
import { deleteNoteFor, updateNoteFor } from "@/lib/notes/server";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Ändern: { title?, done?, dueAt? (ISO oder null) } */
export const PATCH = route<Ctx>(async (req, u, ctx) => {
  const id = idOf(await ctx.params);
  const b = await body<{ title?: string; done?: boolean; dueAt?: string | null }>(req);
  const r = await updateNoteFor(u.email, id, b);
  if ("error" in r) throw new AppError(400, r.error ?? "Fehler");
  return { ok: true };
});

export const DELETE = route<Ctx>(async (_req, u, ctx) => {
  await deleteNoteFor(u.email, idOf(await ctx.params));
  return { ok: true };
});

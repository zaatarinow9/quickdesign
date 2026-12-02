import { AppError, body, isUuid, route } from "@/lib/app/auth";
import { addNoteFor, clearDoneFor, listNotes, reorderNotesFor } from "@/lib/notes/server";

export const dynamic = "force-dynamic";

/** Merkzettel der angemeldeten Person */
export const GET = route(async (_req, u) => ({ items: await listNotes(u.email) }));

/** Neuer Punkt: { title, dueAt? } – oder { order: [ids] } zum Sortieren, { clearDone: true } */
export const POST = route(async (req, u) => {
  const b = await body<{ title?: string; dueAt?: string | null; order?: string[]; clearDone?: boolean }>(req);
  if (Array.isArray(b.order)) {
    await reorderNotesFor(u.email, b.order.filter(isUuid));
    return { ok: true };
  }
  if (b.clearDone) {
    await clearDoneFor(u.email);
    return { ok: true };
  }
  const r = await addNoteFor(u.email, String(b.title ?? ""), b.dueAt ?? null);
  if ("error" in r) throw new AppError(400, r.error ?? "Fehler");
  return { item: r.note };
});

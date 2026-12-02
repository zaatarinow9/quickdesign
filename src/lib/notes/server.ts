import "server-only";
import { db } from "@/lib/supabase/admin";

/** Merkzettel: persönliche Punkte – jede Person sieht nur ihre eigenen */
export type Note = { id: string; title: string; done: boolean; done_at: string | null; due_at: string | null; sort: number; created_at: string };
const COLS = "id, title, done, done_at, due_at, sort, created_at";

export async function listNotes(email: string): Promise<Note[]> {
  const me = email.toLowerCase();
  const client = db();
  const [open, done] = await Promise.all([
    client.from("staff_notes").select(COLS).eq("user_email", me).eq("done", false).order("sort"),
    // Erledigte der letzten 14 Tage (älteres verschwindet automatisch aus der Ansicht)
    client.from("staff_notes").select(COLS).eq("user_email", me).eq("done", true).gte("done_at", new Date(Date.now() - 14 * 864e5).toISOString()).order("done_at", { ascending: false }).limit(50),
  ]);
  return [...((open.data ?? []) as Note[]), ...((done.data ?? []) as Note[])];
}

export async function addNoteFor(email: string, title: string, dueAt?: string | null) {
  const t = title.trim().slice(0, 300);
  if (!t) return { error: "Bitte etwas eingeben." } as const;
  const me = email.toLowerCase();
  // neue Punkte oben einsortieren
  const { data: first } = await db().from("staff_notes").select("sort").eq("user_email", me).eq("done", false).order("sort").limit(1).maybeSingle();
  const sort = first ? Number(first.sort) - 1 : Date.now() / 1000;
  const { data, error } = await db()
    .from("staff_notes")
    .insert({ user_email: me, title: t, due_at: validIso(dueAt), sort })
    .select(COLS)
    .single();
  if (error || !data) return { error: "Speichern fehlgeschlagen." } as const;
  return { note: data as Note } as const;
}

export async function updateNoteFor(email: string, id: string, patch: { title?: string; done?: boolean; dueAt?: string | null }) {
  const row: Record<string, unknown> = {};
  if (patch.title !== undefined) {
    const t = patch.title.trim().slice(0, 300);
    if (!t) return { error: "Bitte etwas eingeben." } as const;
    row.title = t;
  }
  if (patch.done !== undefined) row.done = !!patch.done;
  if (patch.dueAt !== undefined) row.due_at = validIso(patch.dueAt);
  const { error } = await db().from("staff_notes").update(row).eq("id", id).eq("user_email", email.toLowerCase());
  return error ? ({ error: "Speichern fehlgeschlagen." } as const) : ({ ok: true } as const);
}

export async function deleteNoteFor(email: string, id: string) {
  await db().from("staff_notes").delete().eq("id", id).eq("user_email", email.toLowerCase());
}

export async function clearDoneFor(email: string) {
  await db().from("staff_notes").delete().eq("user_email", email.toLowerCase()).eq("done", true);
}

/** Reihenfolge der offenen Punkte (ids von oben nach unten) */
export async function reorderNotesFor(email: string, ids: string[]) {
  const me = email.toLowerCase();
  await Promise.all(ids.slice(0, 300).map((id, i) => db().from("staff_notes").update({ sort: i }).eq("id", id).eq("user_email", me)));
}

function validIso(v?: string | null) {
  if (!v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth";
import { addNoteFor, clearDoneFor, deleteNoteFor, reorderNotesFor, updateNoteFor } from "@/lib/notes/server";

const id = z.uuid();
const refresh = () => revalidatePath("/admin", "layout");

export async function addNote(title: string, dueAt?: string | null) {
  const a = await assertAdmin();
  const r = await addNoteFor(a.email, title, dueAt);
  refresh();
  return r;
}

export async function updateNote(noteId: string, patch: { title?: string; done?: boolean; dueAt?: string | null }) {
  const a = await assertAdmin();
  if (!id.safeParse(noteId).success) return { error: "Ungültig." };
  const r = await updateNoteFor(a.email, noteId, patch);
  refresh();
  return r;
}

export async function deleteNote(noteId: string) {
  const a = await assertAdmin();
  if (!id.safeParse(noteId).success) return;
  await deleteNoteFor(a.email, noteId);
  refresh();
}

export async function clearDoneNotes() {
  const a = await assertAdmin();
  await clearDoneFor(a.email);
  refresh();
}

export async function reorderNotes(ids: string[]) {
  const a = await assertAdmin();
  await reorderNotesFor(a.email, ids.filter((x) => id.safeParse(x).success));
  refresh();
}

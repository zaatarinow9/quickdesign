"use server";

import { z } from "zod";
import { assertAdmin, hasFullAccess } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { listFiles, teamMembers } from "@/lib/files/server";
import { deleteObject, headObject, isR2Configured, presignUpload } from "@/lib/files/r2";
import { pushChat } from "@/lib/push/server";
import { CHAT_COLS, convMeta, deletedSince, getMessages, incomingSince, latestChatId, listConversations, markRead } from "@/lib/chat/server";
import { convFor, isMember, preview, type ChatAttachment, type ChatConversation, type ChatMessage } from "@/lib/chat/shared";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const MAX_CHAT_FILE = 500 * 1024 * 1024;

/** Gegenüber prüfen: „alle“ oder ein aktiver Kollege */
async function resolveConv(me: string, to: string) {
  const team = await teamMembers();
  if (to === "alle") return { conv: "all", team };
  const t = to.toLowerCase();
  if (t === me || !team.some((m) => m.email === t)) return null;
  return { conv: convFor(me, t), team };
}

const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120) || "datei";

/** Upload-Links für Anhänge (gehen direkt vom Browser in den Cloud-Speicher) */
export async function startChatUpload(files: { name: string; size: number; type: string }[]): Promise<Result<{ key: string; url: string; contentType: string }[]>> {
  await assertAdmin();
  if (!isR2Configured()) return { ok: false, error: "Cloud-Speicher ist nicht eingerichtet." };
  const p = z.array(z.object({ name: z.string().trim().min(1).max(255), size: z.number().int().min(1).max(MAX_CHAT_FILE), type: z.string().max(200) })).min(1).max(10).safeParse(files);
  if (!p.success) return { ok: false, error: "Bis zu 10 Dateien, je höchstens 500 MB." };
  const now = new Date();
  const prefix = `chat/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const out = await Promise.all(
    p.data.map(async (f) => {
      const key = `${prefix}/${crypto.randomUUID()}/${safeName(f.name)}`;
      const contentType = f.type || "application/octet-stream";
      return { key, contentType, url: await presignUpload(key, contentType, 3 * 3600) };
    }),
  );
  return { ok: true, data: out };
}

const attSchema = z.union([
  z.object({ kind: z.literal("upload"), key: z.string().regex(/^chat\/\d{4}\/\d{2}\/[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/), name: z.string().trim().min(1).max(255), type: z.string().max(200) }),
  z.object({ kind: z.literal("file"), fileId: z.uuid() }),
]);
const sendSchema = z.object({ to: z.string().min(1).max(254), body: z.string().trim().max(4000), urgent: z.boolean().optional(), attachments: z.array(attSchema).max(10).optional() });

export async function sendChatMessage(input: z.input<typeof sendSchema>): Promise<Result<ChatMessage>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const p = sendSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Nachricht ist zu lang oder ungültig." };
  if (!p.data.body && !p.data.attachments?.length) return { ok: false, error: "Nachricht ist leer." };
  const r = await resolveConv(me, p.data.to);
  if (!r) return { ok: false, error: "Empfänger nicht gefunden." };

  // Anhänge prüfen: hochgeladene Dateien müssen wirklich da sein, Website-Dateien müssen existieren
  const attachments: ChatAttachment[] = [];
  for (const a of p.data.attachments ?? []) {
    if (a.kind === "upload") {
      const head = await headObject(a.key).catch(() => null);
      if (!head) return { ok: false, error: `„${a.name}“ wurde nicht vollständig hochgeladen.` };
      attachments.push({ kind: "upload", key: a.key, name: a.name, size: head.size, type: a.type || head.contentType || "application/octet-stream" });
    } else {
      const { data: f } = await db().from("files").select("id, name, size, content_type, complete").eq("id", a.fileId).maybeSingle();
      if (!f?.complete) return { ok: false, error: "Eine gewählte Datei gibt es nicht mehr." };
      attachments.push({ kind: "file", fileId: f.id as string, name: f.name as string, size: Number(f.size ?? 0), type: (f.content_type as string) || "application/octet-stream" });
    }
  }

  const { data, error } = await db()
    .from("staff_chat_messages")
    .insert({ conv: r.conv, sender_email: me, body: p.data.body, urgent: !!p.data.urgent, attachments })
    .select(CHAT_COLS)
    .single();
  if (error || !data) return { ok: false, error: "Senden fehlgeschlagen." };
  const msg = data as ChatMessage;
  await markRead(me, r.conv, msg.id);

  const myName = r.team.find((m) => m.email === me)?.name ?? admin.name ?? me;
  const recipients = r.conv === "all" ? r.team.map((m) => m.email).filter((e) => e !== me) : [p.data.to.toLowerCase()];
  const text = preview(msg);
  await pushChat(recipients, {
    title: `${p.data.urgent ? "🔴 DRINGEND · " : "💬 "}${r.conv === "all" ? `${myName} → Alle` : myName}`,
    body: text.length > 180 ? `${text.slice(0, 177)}…` : text,
    url: `/admin/chat?mit=${encodeURIComponent(r.conv === "all" ? "alle" : me)}`,
    tag: `qd-chat-${msg.id}`,
    urgent: !!p.data.urgent,
  }).catch((e) => console.error("chat push", e));
  return { ok: true, data: msg };
}

/** Neue Nachrichten seit afterId (als gelesen markieren) + gelöschte + aktualisierte Gesprächsliste */
export async function pollChat(to: string, afterId: number, since: string, fromId = 0): Promise<Result<{ messages: ChatMessage[]; deleted: number[]; conversations: ChatConversation[]; meta: Awaited<ReturnType<typeof convMeta>> }>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const r = await resolveConv(me, to);
  if (!r) return { ok: false, error: "Gespräch nicht gefunden." };
  const [messages, deleted] = await Promise.all([getMessages(me, r.conv, Math.max(0, Math.floor(afterId) || 0)), deletedSince(r.conv, since)]);
  const lastId = messages.at(-1)?.id ?? 0;
  if (lastId) await markRead(me, r.conv, lastId);
  const [conversations, meta] = await Promise.all([listConversations(me), convMeta(me, r.conv, Math.floor(fromId) || 0)]);
  return { ok: true, data: { messages, deleted, conversations, meta } };
}

/** Reaktion setzen, ändern oder (gleiches Emoji / null) entfernen – eine pro Person */
export async function reactChat(id: number, emoji: string | null): Promise<Result<null>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  if (emoji !== null && (typeof emoji !== "string" || !emoji.trim() || emoji.length > 16)) return { ok: false, error: "Ungültige Reaktion." };
  const { data: m } = await db().from("staff_chat_messages").select("id, conv, deleted_at").eq("id", Math.floor(id)).maybeSingle();
  if (!m || m.deleted_at || !isMember(m.conv, me)) return { ok: false, error: "Nachricht nicht gefunden." };
  const { data: cur } = await db().from("staff_chat_reactions").select("emoji").eq("message_id", m.id).eq("user_email", me).maybeSingle();
  if (!emoji || cur?.emoji === emoji) {
    await db().from("staff_chat_reactions").delete().eq("message_id", m.id).eq("user_email", me);
    return { ok: true, data: null };
  }
  const { error } = await db().from("staff_chat_reactions").upsert({ message_id: m.id, user_email: me, conv: m.conv, emoji, created_at: new Date().toISOString() });
  return error ? { ok: false, error: "Reaktion fehlgeschlagen." } : { ok: true, data: null };
}

/** Eigene Nachricht löschen (Inhaber/Admin dürfen jede löschen) – für alle */
export async function deleteChatMessage(id: number): Promise<Result<null>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const { data: m } = await db().from("staff_chat_messages").select("id, conv, sender_email, attachments").eq("id", id).maybeSingle();
  if (!m) return { ok: false, error: "Nachricht nicht gefunden." };
  if (m.sender_email !== me && !hasFullAccess(admin.role)) return { ok: false, error: "Nur eigene Nachrichten können gelöscht werden." };
  const { error } = await db().from("staff_chat_messages").update({ deleted_at: new Date().toISOString(), body: "", attachments: [] }).eq("id", id);
  if (error) return { ok: false, error: "Löschen fehlgeschlagen." };
  for (const a of (m.attachments ?? []) as ChatAttachment[]) if (a.kind === "upload") await deleteObject(a.key).catch(() => null);
  return { ok: true, data: null };
}

/** Gespräch für mich leeren (die anderen sehen es weiter) */
export async function clearChat(to: string): Promise<Result<null>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const r = await resolveConv(me, to);
  if (!r) return { ok: false, error: "Gespräch nicht gefunden." };
  const { data } = await db().from("staff_chat_messages").select("id").eq("conv", r.conv).order("id", { ascending: false }).limit(1).maybeSingle();
  const top = Number(data?.id ?? 0);
  if (!top) return { ok: true, data: null };
  await db().from("staff_chat_reads").upsert({ user_email: me, conv: r.conv, last_read_id: top, cleared_id: top }, { onConflict: "user_email,conv" });
  return { ok: true, data: null };
}

/** Dateien von der Website zum Anhängen suchen */
export async function searchChatFiles(q: string): Promise<Result<{ id: string; name: string; size: number; type: string; folder: string; created_at: string }[]>> {
  await assertAdmin();
  const files = await listFiles({ q: q.trim().slice(0, 80) || undefined, limit: 40 });
  return { ok: true, data: files.map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.content_type ?? "", folder: f.folder, created_at: f.created_at })) };
}

/** Für den Hinweis auf allen Seiten: neue Nachrichten an mich seit afterId */
export async function chatIncoming(afterId: number): Promise<Result<{ messages: ChatMessage[]; latest: number; names: Record<string, string> }>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const [messages, latest, team] = await Promise.all([afterId > 0 ? incomingSince(me, afterId) : Promise.resolve([]), latestChatId(), teamMembers()]);
  return { ok: true, data: { messages, latest, names: Object.fromEntries(team.map((m) => [m.email, m.name])) } };
}

/** Test: schickt mir selbst einen Desktop-Hinweis */
export async function sendTestPush(): Promise<Result<{ sent: number }>> {
  const admin = await assertAdmin();
  const r = await pushChat([admin.email], { title: "🔔 Test: Desktop-Hinweise funktionieren", body: "Wenn du das siehst, kommen Chat-Nachrichten an.", url: "/admin/chat", tag: `qd-test-${Date.now()}`, urgent: false });
  return { ok: true, data: r };
}

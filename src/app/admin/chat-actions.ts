"use server";

import { z } from "zod";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { teamMembers } from "@/lib/files/server";
import { pushChat } from "@/lib/push/server";
import { getMessages, listConversations, markRead } from "@/lib/chat/server";
import { convFor, type ChatConversation, type ChatMessage } from "@/lib/chat/shared";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** Gegenüber prüfen: „alle“ oder ein aktiver Kollege */
async function resolveConv(me: string, to: string) {
  const team = await teamMembers();
  if (to === "alle") return { conv: "all", team };
  const t = to.toLowerCase();
  if (t === me || !team.some((m) => m.email === t)) return null;
  return { conv: convFor(me, t), team };
}

const sendSchema = z.object({ to: z.string().min(1).max(254), body: z.string().trim().min(1).max(4000), urgent: z.boolean().optional() });

export async function sendChatMessage(input: z.input<typeof sendSchema>): Promise<Result<ChatMessage>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const p = sendSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Nachricht ist leer oder zu lang." };
  const r = await resolveConv(me, p.data.to);
  if (!r) return { ok: false, error: "Empfänger nicht gefunden." };
  const { data, error } = await db()
    .from("staff_chat_messages")
    .insert({ conv: r.conv, sender_email: me, body: p.data.body, urgent: !!p.data.urgent })
    .select("id, conv, sender_email, body, urgent, created_at")
    .single();
  if (error || !data) return { ok: false, error: "Senden fehlgeschlagen." };
  await markRead(me, r.conv, data.id as number);

  const myName = r.team.find((m) => m.email === me)?.name ?? admin.name ?? me;
  const recipients = r.conv === "all" ? r.team.map((m) => m.email).filter((e) => e !== me) : [p.data.to.toLowerCase()];
  const preview = p.data.body.length > 180 ? `${p.data.body.slice(0, 177)}…` : p.data.body;
  await pushChat(recipients, {
    title: `${p.data.urgent ? "🔴 DRINGEND · " : ""}${r.conv === "all" ? `${myName} → Alle` : myName}`,
    body: preview,
    url: `/admin/chat?mit=${encodeURIComponent(r.conv === "all" ? "alle" : me)}`,
    tag: `qd-chat-${r.conv === "all" ? "all" : me}`,
    urgent: !!p.data.urgent,
  }).catch(() => null);
  return { ok: true, data: data as ChatMessage };
}

/** Neue Nachrichten seit afterId holen (und als gelesen markieren) + aktualisierte Gesprächsliste */
export async function pollChat(to: string, afterId: number): Promise<Result<{ messages: ChatMessage[]; conversations: ChatConversation[] }>> {
  const admin = await assertAdmin();
  const me = admin.email.toLowerCase();
  const r = await resolveConv(me, to);
  if (!r) return { ok: false, error: "Gespräch nicht gefunden." };
  const messages = await getMessages(r.conv, Math.max(0, Math.floor(afterId) || 0));
  const lastId = messages.at(-1)?.id ?? 0;
  if (lastId) await markRead(me, r.conv, lastId);
  return { ok: true, data: { messages, conversations: await listConversations(me) } };
}

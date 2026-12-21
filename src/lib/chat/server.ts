import "server-only";
import { db } from "@/lib/supabase/admin";
import { teamMembers } from "@/lib/files/server";
import { convFor, otherOf, type ChatConversation, type ChatMessage, type ChatReaction, type ChatReadState } from "./shared";

export const CHAT_COLS = "id, conv, sender_email, body, urgent, created_at, attachments, deleted_at";

async function readState(me: string) {
  const { data } = await db().from("staff_chat_reads").select("conv, last_read_id, cleared_id").eq("user_email", me);
  return new Map((data ?? []).map((r) => [r.conv as string, { read: Number(r.last_read_id), cleared: Number(r.cleared_id ?? 0) }]));
}

/** Alle Gespräche der Person: Gruppe „Alle“ + je ein Gespräch pro Kollege, mit letzter Nachricht und Ungelesen-Zähler */
export async function listConversations(me: string): Promise<ChatConversation[]> {
  me = me.toLowerCase();
  const team = (await teamMembers()).filter((m) => m.email !== me);
  const convs = ["all", ...team.map((m) => convFor(me, m.email))];
  const [{ data: msgs }, state] = await Promise.all([
    db().from("staff_chat_messages").select(CHAT_COLS).in("conv", convs).order("id", { ascending: false }).limit(1000),
    readState(me),
  ]);
  const last = new Map<string, ChatMessage>();
  const unread = new Map<string, number>();
  for (const m of (msgs ?? []) as ChatMessage[]) {
    const s = state.get(m.conv);
    if (m.id <= (s?.cleared ?? 0)) continue;
    if (!last.has(m.conv)) last.set(m.conv, m);
    if (m.sender_email !== me && !m.deleted_at && m.id > (s?.read ?? 0)) unread.set(m.conv, (unread.get(m.conv) ?? 0) + 1);
  }
  const list: ChatConversation[] = [
    { key: "alle", conv: "all", title: "Alle (Team)", email: null, last: last.get("all") ?? null, unread: unread.get("all") ?? 0 },
    ...team.map((m) => {
      const c = convFor(me, m.email);
      return { key: m.email, conv: c, title: m.name, email: m.email, last: last.get(c) ?? null, unread: unread.get(c) ?? 0 };
    }),
  ];
  return [list[0], ...list.slice(1).sort((a, b) => (b.last?.id ?? 0) - (a.last?.id ?? 0) || a.title.localeCompare(b.title, "de"))];
}

export async function chatUnreadTotal(me: string): Promise<number> {
  return (await listConversations(me)).reduce((s, c) => s + c.unread, 0);
}

/** Nachrichten eines Gesprächs (ab afterId), ohne die für diese Person geleerten */
export async function getMessages(me: string, conv: string, afterId = 0): Promise<ChatMessage[]> {
  const cleared = (await readState(me.toLowerCase())).get(conv)?.cleared ?? 0;
  const from = Math.max(afterId, cleared);
  if (afterId > 0) {
    const { data } = await db().from("staff_chat_messages").select(CHAT_COLS).eq("conv", conv).gt("id", from).order("id").limit(200);
    return (data ?? []) as ChatMessage[];
  }
  const { data } = await db().from("staff_chat_messages").select(CHAT_COLS).eq("conv", conv).gt("id", from).order("id", { ascending: false }).limit(200);
  return ((data ?? []) as ChatMessage[]).reverse();
}

/** Gelöschte/geänderte Nachrichten seit einem Zeitpunkt (damit offene Chats sie ausblenden) */
export async function deletedSince(conv: string, sinceIso: string): Promise<number[]> {
  const { data } = await db().from("staff_chat_messages").select("id").eq("conv", conv).gte("deleted_at", sinceIso).limit(200);
  return (data ?? []).map((r) => Number(r.id));
}

export async function markRead(me: string, conv: string, id: number) {
  if (!id) return;
  me = me.toLowerCase();
  const { data } = await db().from("staff_chat_reads").select("last_read_id").eq("user_email", me).eq("conv", conv).maybeSingle();
  if (data && Number(data.last_read_id) >= id) return;
  const read_at = new Date().toISOString();
  if (data) await db().from("staff_chat_reads").update({ last_read_id: id, read_at }).eq("user_email", me).eq("conv", conv);
  else await db().from("staff_chat_reads").insert({ user_email: me, conv, last_read_id: id, read_at });
}

/** Neue, ungelesene Nachrichten an mich (für den Hinweis auf allen Seiten) */
export async function incomingSince(me: string, afterId: number): Promise<ChatMessage[]> {
  me = me.toLowerCase();
  const team = (await teamMembers()).filter((m) => m.email !== me);
  const convs = ["all", ...team.map((m) => convFor(me, m.email))];
  let q = db().from("staff_chat_messages").select(CHAT_COLS).in("conv", convs).neq("sender_email", me).is("deleted_at", null);
  if (afterId > 0) q = q.gt("id", afterId);
  else q = q.gte("created_at", new Date(Date.now() - 60_000).toISOString());
  const { data } = await q.order("id").limit(20);
  const state = await readState(me);
  return ((data ?? []) as ChatMessage[]).filter((m) => m.id > (state.get(m.conv)?.read ?? 0));
}

export async function latestChatId(): Promise<number> {
  const { data } = await db().from("staff_chat_messages").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  return Number(data?.id ?? 0);
}

/** Wer im Gespräch bis wohin gelesen hat (ohne mich) + Reaktionen ab einer Nachricht */
export async function convMeta(me: string, conv: string, fromId: number): Promise<{ reads: ChatReadState[]; reactions: ChatReaction[]; members: string[] }> {
  me = me.toLowerCase();
  const members = conv === "all" ? (await teamMembers()).map((m) => m.email).filter((e) => e !== me) : [otherOf(conv, me)!].filter(Boolean);
  const [{ data: reads }, { data: reactions }] = await Promise.all([
    db().from("staff_chat_reads").select("user_email, last_read_id, read_at").eq("conv", conv).in("user_email", members.length ? members : ["-"]),
    db().from("staff_chat_reactions").select("message_id, user_email, emoji").eq("conv", conv).gte("message_id", Math.max(0, fromId)).order("created_at").limit(2000),
  ]);
  return {
    members,
    reads: (reads ?? []).map((r) => ({ email: r.user_email as string, last_read_id: Number(r.last_read_id), read_at: r.read_at as string })),
    reactions: (reactions ?? []).map((r) => ({ message_id: Number(r.message_id), user_email: r.user_email as string, emoji: r.emoji as string })),
  };
}

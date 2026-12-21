import "server-only";
import { db } from "@/lib/supabase/admin";
import { teamMembers } from "@/lib/files/server";
import { convFor, type ChatConversation, type ChatMessage } from "./shared";

const COLS = "id, conv, sender_email, body, urgent, created_at";

/** Alle Gespräche der Person: Gruppe „Alle“ + je ein Gespräch pro Kollege, mit letzter Nachricht und Ungelesen-Zähler */
export async function listConversations(me: string): Promise<ChatConversation[]> {
  me = me.toLowerCase();
  const team = (await teamMembers()).filter((m) => m.email !== me);
  const convs = ["all", ...team.map((m) => convFor(me, m.email))];
  const [{ data: msgs }, { data: reads }] = await Promise.all([
    db().from("staff_chat_messages").select(COLS).in("conv", convs).order("id", { ascending: false }).limit(1000),
    db().from("staff_chat_reads").select("conv, last_read_id").eq("user_email", me),
  ]);
  const readMap = new Map((reads ?? []).map((r) => [r.conv as string, Number(r.last_read_id)]));
  const last = new Map<string, ChatMessage>();
  const unread = new Map<string, number>();
  for (const m of (msgs ?? []) as ChatMessage[]) {
    if (!last.has(m.conv)) last.set(m.conv, m);
    if (m.sender_email !== me && m.id > (readMap.get(m.conv) ?? 0)) unread.set(m.conv, (unread.get(m.conv) ?? 0) + 1);
  }
  const list: ChatConversation[] = [
    { key: "alle", conv: "all", title: "Alle (Team)", email: null, last: last.get("all") ?? null, unread: unread.get("all") ?? 0 },
    ...team.map((m) => {
      const c = convFor(me, m.email);
      return { key: m.email, conv: c, title: m.name, email: m.email, last: last.get(c) ?? null, unread: unread.get(c) ?? 0 };
    }),
  ];
  // Gruppe oben, dann nach letzter Nachricht
  return [list[0], ...list.slice(1).sort((a, b) => (b.last?.id ?? 0) - (a.last?.id ?? 0) || a.title.localeCompare(b.title, "de"))];
}

export async function chatUnreadTotal(me: string): Promise<number> {
  return (await listConversations(me)).reduce((s, c) => s + c.unread, 0);
}

export async function getMessages(conv: string, afterId = 0): Promise<ChatMessage[]> {
  if (afterId > 0) {
    const { data } = await db().from("staff_chat_messages").select(COLS).eq("conv", conv).gt("id", afterId).order("id").limit(200);
    return (data ?? []) as ChatMessage[];
  }
  const { data } = await db().from("staff_chat_messages").select(COLS).eq("conv", conv).order("id", { ascending: false }).limit(200);
  return ((data ?? []) as ChatMessage[]).reverse();
}

export async function markRead(me: string, conv: string, id: number) {
  if (!id) return;
  const { data } = await db().from("staff_chat_reads").select("last_read_id").eq("user_email", me.toLowerCase()).eq("conv", conv).maybeSingle();
  if (data && Number(data.last_read_id) >= id) return;
  await db().from("staff_chat_reads").upsert({ user_email: me.toLowerCase(), conv, last_read_id: id }, { onConflict: "user_email,conv" });
}

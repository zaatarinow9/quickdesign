/** Team-Chat: gemeinsame Typen und Helfer (Server + Browser) */
export type ChatAttachment = { kind: "upload"; key: string; name: string; size: number; type: string } | { kind: "file"; fileId: string; name: string; size: number; type: string };
export type ChatMessage = { id: number; conv: string; sender_email: string; body: string; urgent: boolean; created_at: string; attachments: ChatAttachment[]; deleted_at: string | null };
export type ChatReaction = { message_id: number; user_email: string; emoji: string };
/** Lesestand der anderen Mitglieder eines Gesprächs */
export type ChatReadState = { email: string; last_read_id: number; read_at: string };
export const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "✅", "🔥"] as const;
export type ChatConversation = { key: string; conv: string; title: string; email: string | null; last: ChatMessage | null; unread: number };

/** Gesprächs-Schlüssel: „alle“ → Gruppe, sonst E-Mail des Gegenübers */
export function convFor(me: string, other: string) {
  if (other === "alle" || other === "all") return "all";
  const [a, b] = [me.toLowerCase(), other.toLowerCase()].sort();
  return `dm:${a}|${b}`;
}

export function otherOf(conv: string, me: string): string | null {
  if (!conv.startsWith("dm:")) return null;
  const [a, b] = conv.slice(3).split("|");
  return a === me.toLowerCase() ? b : a;
}

export const isMember = (conv: string, me: string) => conv === "all" || conv.slice(3).split("|").includes(me.toLowerCase());

export function preview(m: Pick<ChatMessage, "body" | "attachments" | "deleted_at">) {
  if (m.deleted_at) return "🚫 Nachricht gelöscht";
  if (m.body) return m.body;
  const a = m.attachments ?? [];
  return a.length ? `📎 ${a[0].name}${a.length > 1 ? ` +${a.length - 1}` : ""}` : "";
}

export const isImage = (a: Pick<ChatAttachment, "type" | "name">) => /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/i.test(a.type) || /\.(png|jpe?g|gif|webp|avif)$/i.test(a.name);

export const fmtSize = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);

/** Team-Chat: gemeinsame Typen und Helfer (Server + Browser) */
export type ChatMessage = { id: number; conv: string; sender_email: string; body: string; urgent: boolean; created_at: string };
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

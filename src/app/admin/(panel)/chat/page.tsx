import { hasFullAccess, requireAdmin } from "@/lib/auth";
import { teamMembers } from "@/lib/files/server";
import { convMeta, getMessages, listConversations, markRead } from "@/lib/chat/server";
import { ChatView } from "@/components/admin/chat/ChatView";

export const metadata = { title: "Chat" };

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ mit?: string }> }) {
  const admin = await requireAdmin();
  const me = admin.email.toLowerCase();
  const sp = await searchParams;
  const [team, conversations] = await Promise.all([teamMembers(), listConversations(me)]);
  const want = (sp.mit ?? "alle").toLowerCase();
  const active = conversations.find((c) => c.key === want) ?? conversations[0];
  const messages = await getMessages(me, active.conv);
  const lastId = messages.at(-1)?.id ?? 0;
  if (lastId) await markRead(me, active.conv, lastId);
  const meta = await convMeta(me, active.conv, messages[0]?.id ?? 0);
  const convs = conversations.map((c) => (c.key === active.key ? { ...c, unread: 0 } : c));
  return <ChatView key={active.key} me={me} team={team} conversations={convs} activeKey={active.key} initial={messages} initialMeta={meta} listFirst={!sp.mit} canModerate={hasFullAccess(admin.role)} />;
}

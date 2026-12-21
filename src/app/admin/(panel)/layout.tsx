import { hasFullAccess, requireAdmin, roleLabels } from "@/lib/auth";
import { countNewInquiries } from "@/lib/admin/stats";
import { taskBadge } from "@/lib/tasks/server";
import { todayCount } from "@/lib/appointments/server";
import { todayBerlin } from "@/lib/appointments/shared";
import { getNotifications } from "@/lib/admin/notifications";
import { db } from "@/lib/supabase/admin";
import { runningEntry } from "@/lib/time/server";
import { TimerDock } from "@/components/admin/time/TimerDock";
import { PushRuntime } from "@/components/admin/push/PushRuntime";
import { NoteBubble } from "@/components/admin/notes/NoteBubble";
import { getPrefs } from "@/lib/push/server";
import { listNotes } from "@/lib/notes/server";
import { chatUnreadTotal } from "@/lib/chat/server";
import { signOut } from "@/app/admin/auth-actions";
import { Sidebar } from "@/components/admin/Sidebar";
import { AdminLive } from "@/components/admin/AdminLive";
import { ChatAlert } from "@/components/admin/chat/ChatAlert";
import { FeedbackProvider } from "@/components/admin/feedback";
import { CommandPalette } from "@/components/admin/CommandPalette";
import { NavProgress } from "@/components/admin/NavProgress";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function PanelLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  const [admin, newInquiries] = await Promise.all([requireAdmin(), countNewInquiries()]);
  const [tasks, running, notifications, { data: profile }, appointmentsToday, pushPrefs, notes, chatUnread] = await Promise.all([
    taskBadge(admin.email),
    runningEntry(admin.email),
    getNotifications(admin.email),
    db().from("staff_profiles").select("avatar_url, display_name").eq("email", admin.email.toLowerCase()).maybeSingle(),
    todayCount(admin.email, todayBerlin()),
    getPrefs(admin.email),
    listNotes(admin.email),
    chatUnreadTotal(admin.email).catch(() => 0),
  ]);
  return (
    <FeedbackProvider>
      <div className="min-h-dvh lg:pl-[17rem] print:pl-0">
        <Sidebar
          fullAccess={hasFullAccess(admin.role)}
          newInquiries={newInquiries}
          openTasks={tasks.open}
          unreadTasks={tasks.unread.length}
          todayAppointments={appointmentsToday}
          chatUnread={chatUnread}
          notifications={notifications}
          user={{ name: profile?.display_name || admin.name || admin.email, email: admin.email, role: roleLabels[admin.role], avatar: profile?.avatar_url ?? null }}
          signOut={signOut}
        />
        <AdminLive
          url={process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}
          anonKey={process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""}
        />
        <main className="w-full max-w-[120rem] px-4 py-6 sm:px-6 lg:px-7 lg:py-7 print:max-w-none print:p-0">
          {children}
        </main>
        {modal}
        <CommandPalette />
        <TimerDock running={running} />
        <NoteBubble notes={notes} timerRunning={!!running} />
        <PushRuntime unread={notifications.unread} sound={pushPrefs.sound} />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <Suspense fallback={null}>
          <ChatAlert url={process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""} anonKey={process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""} />
        </Suspense>
      </div>
    </FeedbackProvider>
  );
}

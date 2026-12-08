import { AppError, body, route } from "@/lib/app/auth";
import { db } from "@/lib/supabase/admin";
import { displayName } from "@/lib/admin/profile";

export const dynamic = "force-dynamic";

const running = async (email: string) => (await db().from("time_entries").select("id, started_at, paused_at, paused_seconds, note").eq("user_email", email).is("ended_at", null).maybeSingle()).data;

/** Stempeluhr: läuft gerade etwas? */
export const GET = route(async (_req, u) => ({ entry: await running(u.email) }));

/** { action: "start" | "pause" | "resume" | "stop", note? } */
export const POST = route(async (req, u) => {
  const b = await body<{ action?: string; note?: string }>(req);
  const client = db();
  const e = await running(u.email);
  const now = Date.now();
  const pausedTotal = (x: NonNullable<typeof e>) => (x.paused_seconds ?? 0) + (x.paused_at ? Math.max(0, Math.floor((now - Date.parse(x.paused_at)) / 1000)) : 0);
  if (b.action === "start") {
    if (e) return { entry: e };
    await client.from("time_entries").insert({ user_email: u.email, user_name: await displayName(u.email, u.name), note: typeof b.note === "string" ? b.note.slice(0, 1000) || null : null });
  } else if (b.action === "pause" && e && !e.paused_at) {
    await client.from("time_entries").update({ paused_at: new Date(now).toISOString() }).eq("id", e.id);
  } else if (b.action === "resume" && e?.paused_at) {
    await client.from("time_entries").update({ paused_at: null, paused_seconds: pausedTotal(e) }).eq("id", e.id);
  } else if (b.action === "stop" && e) {
    const paused = pausedTotal(e);
    const secs = Math.max(0, Math.floor((now - Date.parse(e.started_at)) / 1000) - paused);
    await client.from("time_entries").update({ ended_at: new Date(now).toISOString(), paused_at: null, paused_seconds: paused, duration_seconds: secs }).eq("id", e.id);
    return { entry: null, seconds: secs };
  } else if (!["start", "pause", "resume", "stop"].includes(String(b.action))) {
    throw new AppError(400, "bad_action");
  }
  return { entry: await running(u.email) };
});

import { AppError, body, idOf, isUuid, route } from "@/lib/app/auth";
import { db } from "@/lib/supabase/admin";
import { isTaskStatus } from "@/lib/tasks/shared";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Aufgabe ansehen (aus Benachrichtigungen) */
export const GET = route<Ctx>(async (_req, u, ctx) => {
  const id = idOf(await ctx.params);
  const client = db();
  const [{ data: t }, { data: checklist }, { data: comments }] = await Promise.all([
    client.from("tasks").select("id, title, description, status, priority, assignees, due_date, customer:customers(id, name, company_name)").eq("id", id).maybeSingle(),
    client.from("task_checklist").select("id, text, done").eq("task_id", id).order("position").order("created_at"),
    client.from("task_comments").select("id, author, body, created_at").eq("task_id", id).order("created_at"),
  ]);
  if (!t) throw new AppError(404, "not_found");
  await client.from("task_seen").upsert({ task_id: id, email: u.email, seen_at: new Date().toISOString() }, { onConflict: "task_id,email" });
  const customer = Array.isArray(t.customer) ? t.customer[0] : t.customer;
  return { item: { ...t, customer: customer ?? null }, checklist: checklist ?? [], comments: comments ?? [] };
});

/** { status } oder { checklistId, done } */
export const PATCH = route<Ctx>(async (req, u, ctx) => {
  const id = idOf(await ctx.params);
  const b = await body<{ status?: string; checklistId?: string; done?: boolean }>(req);
  const client = db();
  if (b.checklistId !== undefined) {
    if (!isUuid(b.checklistId)) throw new AppError(400, "bad_id");
    await client.from("task_checklist").update({ done: b.done === true }).eq("id", b.checklistId).eq("task_id", id);
    return { ok: true };
  }
  if (!isTaskStatus(b.status)) throw new AppError(400, "bad_status");
  await client.from("tasks").update({ status: b.status, completed_at: b.status === "erledigt" ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", id);
  await client.from("task_events").insert({ task_id: id, actor: u.email, type: "status", note: b.status });
  return { ok: true };
});

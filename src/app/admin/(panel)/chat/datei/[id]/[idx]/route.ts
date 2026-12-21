import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { isR2Configured, presignDownload } from "@/lib/files/r2";
import { isMember, type ChatAttachment } from "@/lib/chat/shared";

/** Chat-Anhang öffnen/herunterladen: nur für Teilnehmer des Gesprächs, kurzlebiger Link */
export async function GET(request: Request, { params }: { params: Promise<{ id: string; idx: string }> }) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.redirect(new URL("/admin/login", request.url));
  const { id, idx } = await params;
  if (!/^\d+$/.test(id) || !/^\d$/.test(idx) || !isR2Configured()) return new NextResponse("Nicht gefunden", { status: 404 });
  const { data: m } = await db().from("staff_chat_messages").select("conv, attachments, deleted_at").eq("id", Number(id)).maybeSingle();
  if (!m || m.deleted_at || !isMember(m.conv as string, admin.email)) return new NextResponse("Nicht gefunden", { status: 404 });
  const a = ((m.attachments ?? []) as ChatAttachment[])[Number(idx)];
  if (!a) return new NextResponse("Nicht gefunden", { status: 404 });
  let key = a.kind === "upload" ? a.key : null;
  if (a.kind === "file") {
    const { data: f } = await db().from("files").select("object_key, complete").eq("id", a.fileId).maybeSingle();
    if (!f?.complete) return new NextResponse("Datei wurde entfernt", { status: 404 });
    key = f.object_key as string;
  }
  const inline = new URL(request.url).searchParams.get("ansicht") === "1";
  const url = await presignDownload(key!, a.name, { inline, seconds: 900, contentType: a.type });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store" } });
}

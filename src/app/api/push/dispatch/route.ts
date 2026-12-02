import { NextResponse } from "next/server";
import { dispatchNotification } from "@/lib/push/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Wird von der Datenbank aufgerufen (Trigger auf staff_notifications) und verschickt die Benachrichtigung
 * an die Browser. Erwartet nur die ID; Inhalt und Empfänger liest der Server selbst – nur frische,
 * noch nicht versendete Benachrichtigungen werden einmalig verschickt.
 */
export async function POST(req: Request) {
  let id = 0;
  try {
    const body = (await req.json()) as { id?: unknown };
    id = Number(body.id);
  } catch {
    /* ungültig */
  }
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await dispatchNotification(id);
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    console.error("push dispatch", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

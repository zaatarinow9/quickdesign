"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { getPrefs, vapidKeys } from "@/lib/push/server";
import { ALL_PUSH_CATEGORIES, type PushPrefs } from "@/lib/push/shared";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

/** Öffentlicher Schlüssel für das Browser-Abo */
export async function pushPublicKey(): Promise<string> {
  await requireAdmin();
  return (await vapidKeys()).publicKey;
}

const subSchema = z.object({
  endpoint: z.url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(4).max(100) }),
  device: z.string().max(120).optional(),
});

/** Dieses Gerät für Desktop-Benachrichtigungen anmelden */
export async function savePushSubscription(input: z.input<typeof subSchema>): Promise<Result> {
  const me = await requireAdmin();
  const p = subSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Ungültiges Abo." };
  // nur echte Push-Dienste der Browser zulassen
  const host = new URL(p.data.endpoint).hostname;
  if (!/(googleapis\.com|mozilla\.com|mozaws\.net|windows\.com|notify\.windows\.com|push\.apple\.com|pushnotification\.opera\.com|web\.push\.apple\.com)$/i.test(host) && !host.endsWith(".googleapis.com"))
    return { ok: false, error: "Unbekannter Push-Dienst." };
  const { error } = await db()
    .from("staff_web_push")
    .upsert(
      { user_email: me.email.toLowerCase(), endpoint: p.data.endpoint, p256dh: p.data.keys.p256dh, auth: p.data.keys.auth, device: p.data.device ?? null, last_seen_at: new Date().toISOString() },
      { onConflict: "endpoint" },
    );
  if (error) return { ok: false, error: "Speichern fehlgeschlagen." };
  return { ok: true };
}

/** Gerät abmelden */
export async function removePushSubscription(endpoint: string): Promise<Result> {
  const me = await requireAdmin();
  await db().from("staff_web_push").delete().eq("endpoint", endpoint).eq("user_email", me.email.toLowerCase());
  return { ok: true };
}

export async function loadPushPrefs(): Promise<PushPrefs & { devices: number }> {
  const me = await requireAdmin();
  const [prefs, { count }] = await Promise.all([getPrefs(me.email), db().from("staff_web_push").select("id", { count: "exact", head: true }).eq("user_email", me.email.toLowerCase())]);
  return { ...prefs, devices: count ?? 0 };
}

const prefsSchema = z.object({
  categories: z.array(z.enum(ALL_PUSH_CATEGORIES as [string, ...string[]])).max(10),
  quietFrom: z.number().int().min(0).max(23).nullable(),
  quietTo: z.number().int().min(0).max(23).nullable(),
  sound: z.boolean(),
});

export async function savePushPrefs(input: PushPrefs): Promise<Result> {
  const me = await requireAdmin();
  const p = prefsSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Ungültige Einstellungen." };
  const { error } = await db()
    .from("staff_push_prefs")
    .upsert({ user_email: me.email.toLowerCase(), categories: p.data.categories, quiet_from: p.data.quietFrom, quiet_to: p.data.quietTo, sound: p.data.sound, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "Speichern fehlgeschlagen." };
  return { ok: true };
}

/** Testbenachrichtigung nur an mich (läuft den echten Weg: Datenbank → Handy-App + Desktop) */
export async function sendTestPush(): Promise<Result> {
  const me = await requireAdmin();
  const { error } = await db().rpc("staff_notify", {
    p_category: "system",
    p_title_de: "Test: Benachrichtigungen funktionieren ✓",
    p_body_de: "So sehen neue Aufgaben, Erinnerungen und Uploads auf diesem Gerät aus.",
    p_title_ar: "تجربة: الإشعارات تعمل ✓",
    p_body_ar: "هكذا تظهر المهام والتذكيرات والملفات الجديدة على هذا الجهاز.",
    p_link: "/notes",
    p_target: me.email.toLowerCase(),
  });
  if (error) return { ok: false, error: "Test fehlgeschlagen." };
  return { ok: true };
}

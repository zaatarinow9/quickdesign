import "server-only";
import webpush from "web-push";
import { db } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { toAdminHref } from "@/lib/admin/notifications";
import { ALL_PUSH_CATEGORIES, DEFAULT_PUSH_PREFS, inQuietHours, type PushCategory, type PushPrefs } from "./shared";

/**
 * Web Push (Desktop-Benachrichtigungen) für die Verwaltung.
 * Die VAPID-Schlüssel erzeugt der Server beim ersten Gebrauch selbst und legt sie in der Datenbank ab
 * (nur mit Service-Rolle lesbar) – keine Geheimnisse in Umgebungsvariablen nötig.
 */
let cached: { publicKey: string; privateKey: string } | null = null;

export async function vapidKeys() {
  if (cached) return cached;
  const client = db();
  let { data } = await client.from("web_push_keys").select("public_key, private_key").eq("id", 1).maybeSingle();
  if (!data) {
    const k = webpush.generateVAPIDKeys();
    await client.from("web_push_keys").upsert({ id: 1, public_key: k.publicKey, private_key: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
    ({ data } = await client.from("web_push_keys").select("public_key, private_key").eq("id", 1).maybeSingle());
  }
  if (!data) throw new Error("VAPID-Schlüssel fehlen");
  cached = { publicKey: data.public_key, privateKey: data.private_key };
  return cached;
}

export async function getPrefs(email: string): Promise<PushPrefs> {
  const { data } = await db().from("staff_push_prefs").select("categories, quiet_from, quiet_to, sound").eq("user_email", email.toLowerCase()).maybeSingle();
  if (!data) return { ...DEFAULT_PUSH_PREFS };
  return {
    categories: (data.categories as string[]).filter((c): c is PushCategory => (ALL_PUSH_CATEGORIES as string[]).includes(c)),
    quietFrom: data.quiet_from,
    quietTo: data.quiet_to,
    sound: data.sound,
  };
}

const berlinHour = () => Number(new Intl.DateTimeFormat("de-DE", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(new Date()));

/**
 * Eine Benachrichtigung an alle passenden Browser schicken. Jede Benachrichtigung wird höchstens einmal
 * versendet (web_sent_at) und nur, wenn sie frisch ist – ein Aufruf von außen kann also nichts Altes erneut auslösen.
 */
export async function dispatchNotification(id: number) {
  const client = db();
  const { data: n } = await client
    .from("staff_notifications")
    .update({ web_sent_at: new Date().toISOString() })
    .eq("id", id)
    .is("web_sent_at", null)
    .gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString())
    .select("id, category, title_de, body_de, link, target_email, exclude_email, group_key")
    .maybeSingle();
  if (!n) return { sent: 0 };

  const { data: subs } = await client.from("staff_web_push").select("id, user_email, endpoint, p256dh, auth");
  const target = n.target_email?.toLowerCase() ?? null;
  const exclude = n.exclude_email?.toLowerCase() ?? null;
  const list = (subs ?? []).filter((s) => {
    const e = s.user_email.toLowerCase();
    return (!target || e === target) && (!exclude || e !== exclude);
  });
  if (!list.length) return { sent: 0 };

  const emails = [...new Set(list.map((s) => s.user_email.toLowerCase()))];
  const { data: prefRows } = await client.from("staff_push_prefs").select("user_email, categories, quiet_from, quiet_to").in("user_email", emails);
  const prefs = new Map((prefRows ?? []).map((p) => [p.user_email.toLowerCase(), p]));
  const hour = berlinHour();

  const keys = await vapidKeys();
  const url = toAdminHref(n.link) ?? "/admin";
  const payload = JSON.stringify({
    id: n.id,
    title: n.title_de,
    body: n.body_de ?? "",
    url,
    category: n.category,
    tag: n.group_key ? `qd-${n.group_key}` : `qd-${n.category}-${n.id}`,
  });

  let sent = 0;
  await Promise.all(
    list.map(async (s) => {
      const p = prefs.get(s.user_email.toLowerCase());
      if (p) {
        if (!(p.categories as string[]).includes(n.category)) return;
        if (inQuietHours(hour, p.quiet_from, p.quiet_to)) return;
      }
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 6 * 3600,
          urgency: "high",
          topic: undefined,
          vapidDetails: { subject: env.siteUrl.startsWith("https://") ? env.siteUrl : "mailto:info@quickdesign24.de", publicKey: keys.publicKey, privateKey: keys.privateKey },
        });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // Abo abgelaufen oder vom Nutzer entfernt → aufräumen
        if (code === 404 || code === 410) await client.from("staff_web_push").delete().eq("id", s.id);
      }
    }),
  );
  return { sent };
}

/**
 * Chat-Nachricht direkt an die Browser bestimmter Personen – IMMER (ohne Kategorien und Ruhezeiten),
 * damit dringende Nachrichten nie verloren gehen. Die Benachrichtigung bleibt stehen, bis sie angeklickt wird.
 */
export async function pushChat(emails: string[], msg: { title: string; body: string; url: string; tag: string; urgent: boolean }) {
  const targets = new Set(emails.map((e) => e.toLowerCase()));
  if (!targets.size) return { sent: 0 };
  const client = db();
  const { data: subs } = await client.from("staff_web_push").select("id, user_email, endpoint, p256dh, auth");
  const list = (subs ?? []).filter((s) => targets.has(s.user_email.toLowerCase()));
  if (!list.length) return { sent: 0 };
  const keys = await vapidKeys();
  const payload = JSON.stringify({ title: msg.title, body: msg.body, url: msg.url, category: "chat", tag: msg.tag, sticky: true, urgent: msg.urgent });
  let sent = 0;
  await Promise.all(
    list.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 24 * 3600,
          urgency: "high",
          vapidDetails: { subject: env.siteUrl.startsWith("https://") ? env.siteUrl : "mailto:info@quickdesign24.de", publicKey: keys.publicKey, privateKey: keys.privateKey },
        });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await client.from("staff_web_push").delete().eq("id", s.id);
      }
    }),
  );
  return { sent };
}

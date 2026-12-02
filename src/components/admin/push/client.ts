"use client";

import { pushPublicKey, removePushSubscription, savePushSubscription } from "@/app/admin/push-actions";

/** Desktop-Benachrichtigungen im Browser: Service Worker, Abo, Ton, App-Zähler */
export const pushSupported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function swRegistration() {
  if (!pushSupported()) return null;
  return navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" });
}

const b64ToBytes = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

function deviceName() {
  const ua = navigator.userAgent;
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "Gerät";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} · ${os}`;
}

/** Berechtigung anfragen und dieses Gerät anmelden */
export async function enablePush(): Promise<{ ok: boolean; error?: string }> {
  if (!pushSupported()) return { ok: false, error: "Dieser Browser unterstützt keine Benachrichtigungen." };
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, error: perm === "denied" ? "Benachrichtigungen sind im Browser blockiert – über das Schloss-Symbol neben der Adresse erlauben." : "Nicht erlaubt." };
  const reg = await swRegistration();
  if (!reg) return { ok: false, error: "Service Worker nicht verfügbar." };
  await navigator.serviceWorker.ready;
  const key = await pushPublicKey();
  let sub = await reg.pushManager.getSubscription();
  // Schlüssel geändert → neu abonnieren
  if (sub && sub.options.applicationServerKey) {
    const cur = new Uint8Array(sub.options.applicationServerKey);
    const want = b64ToBytes(key);
    if (cur.length !== want.length || cur.some((b, i) => b !== want[i])) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
  const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const r = await savePushSubscription({ endpoint: json.endpoint, keys: json.keys, device: deviceName() });
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

export async function disablePush() {
  const reg = await swRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await removePushSubscription(sub.endpoint);
    await sub.unsubscribe();
  }
}

export async function pushActiveHere() {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("/admin");
  return !!(await reg?.pushManager.getSubscription());
}

/** kurzer, dezenter Hinweiston (zwei Töne, ohne Audiodatei) */
export function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    const t = ac.currentTime;
    [880, 1318.5].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.16, t + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.35);
      o.connect(g).connect(ac.destination);
      o.start(t + i * 0.12);
      o.stop(t + i * 0.12 + 0.4);
    });
    setTimeout(() => void ac.close(), 900);
  } catch {
    /* kein Ton möglich */
  }
}

/** Zähler auf dem App-Symbol (installierte Verwaltung) */
export function setBadge(n: number) {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  try {
    if (n > 0) void nav.setAppBadge?.(n);
    else void nav.clearAppBadge?.();
  } catch {
    /* nicht unterstützt */
  }
}

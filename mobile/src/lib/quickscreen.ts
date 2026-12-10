import * as Crypto from "expo-crypto";
import { secureStorage } from "@/lib/storage";

/**
 * QuickScreen-Boxen, die mit diesem Handy gekoppelt sind.
 * Der Schlüssel erlaubt nur Gerätefunktionen (WLAN, Neustart, Bildschirm aus …) – Inhalte bleiben im Studio.
 */
const URL = "https://bnhdxgltfuvbsgyzegvj.supabase.co";
// öffentlicher Schlüssel (wie im Browser-Player) – Zugriff nur über die Box-Funktionen mit Kopplungs-Schlüssel
const KEY = "sb_publishable_fkdSehZL4KU5Z714d1kGsQ_DzrgRqIv";
const STORE = "quickscreen.boxes";

/** secret/ssid/pass: vom Box-Sticker – damit steuert das Handy die Box auch ohne Internet (direkt über das Box-WLAN) */
export type QsBox = { code: string; token: string; name: string; secret?: string; ssid?: string; pass?: string; serial?: number };
export type QsCommand = "reload" | "restart" | "clear_cache" | "standby" | "update" | "wifi_setup" | "identify" | "remote_qr" | "power" | "hdmi" | "schedule";
/** Zeitplan: Bildschirm an/aus zu festen Zeiten, days 1 = Mo … 7 = So */
export type QsSchedule = { enabled: boolean; on: string; off: string; days: number[] };
export type QsStatus = {
  code: string;
  serial: number | null;
  label: string | null;
  model: string | null;
  version: string | null;
  ip: string | null;
  last_seen: string | null;
  online: boolean;
  paired: boolean;
  screen: string | null;
  org: string | null;
  status: { standby?: boolean; content?: boolean; loading?: boolean; pct?: number | null; mb?: number; total_mb?: number; kind?: string; ssid?: string | null; power?: boolean; schedule?: QsSchedule | null } | null;
  status_at: string | null;
  pending: number;
};

export class QsError extends Error {
  constructor(public code: "auth" | "expired" | "limit" | "network") {
    super(code);
  }
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
  } catch {
    throw new QsError("network");
  }
  if (!r.ok) {
    const body = (await r.json().catch(() => ({}))) as { message?: string };
    const m = body.message ?? "";
    if (/expired|invalid or expired/.test(m)) throw new QsError("expired");
    if (/auth failed/.test(m)) throw new QsError("auth");
    if (/invalid sticker/.test(m)) throw new QsError("auth");
    if (/too many/.test(m)) throw new QsError("limit");
    throw new QsError("network");
  }
  const text = await r.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function loadBoxes(): Promise<QsBox[]> {
  try {
    const raw = await secureStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as QsBox[]) : [];
  } catch {
    return [];
  }
}

export async function saveBox(b: QsBox) {
  const list = (await loadBoxes()).filter((x) => x.code !== b.code);
  await secureStorage.setItem(STORE, JSON.stringify([b, ...list]));
}

export async function removeBox(code: string) {
  const list = await loadBoxes();
  const b = list.find((x) => x.code === code);
  if (b) await rpc("remote_unlink", { p_code: b.code, p_token: b.token }).catch(() => null);
  await secureStorage.setItem(STORE, JSON.stringify(list.filter((x) => x.code !== code)));
}

export async function renameBox(code: string, name: string) {
  const list = await loadBoxes();
  await secureStorage.setItem(STORE, JSON.stringify(list.map((x) => (x.code === code ? { ...x, name } : x))));
}

/** neuer Kopplungs-Schlüssel für die WLAN-Einrichtung (geht direkt über den Box-Hotspot an die Box) */
export const newToken = () => Array.from(Crypto.getRandomBytes(24), (b) => b.toString(16).padStart(2, "0")).join("");

export const claimSticker = (code: string, secret: string, name: string) => rpc<{ token: string; code: string; serial: number }>("remote_claim_sticker", { p_code: code, p_secret: secret, p_name: name });
export const claim = (code: string, offer: string, name: string) => rpc<{ token: string; code: string }>("remote_claim", { p_code: code, p_offer: offer, p_name: name });
export const status = (b: QsBox) => rpc<QsStatus>("remote_status", { p_code: b.code, p_token: b.token });
export const command = (b: QsBox, c: QsCommand, payload: Record<string, unknown> = {}) => rpc<number>("remote_command", { p_code: b.code, p_token: b.token, p_command: c, p_payload: payload });

/** Inhalt eines QuickScreen-QR-Codes: Box-Sticker, WLAN-Einrichtung (Box-Hotspot) oder Kopplung */
export type QsQr =
  | { kind: "sticker"; b: string; k: string; s: string; p: string; n: number }
  | { kind: "wifi"; s: string; p: string; t: string; h: string }
  | { kind: "pair"; c: string; r: string };

export function parseQr(data: string): QsQr | null {
  const i = data.search(/[#?]/);
  if (i < 0 || !/quickdesign24\.de\/qs|quickscreen/i.test(data)) return null;
  const q = new URLSearchParams(data.slice(i + 1).replace(/#/g, "&"));
  return fromParams(Object.fromEntries(q.entries()));
}

export function fromParams(q: Record<string, string | undefined>): QsQr | null {
  if (q.b && q.k && q.s && q.p && /^[A-Za-z0-9]{8,32}$/.test(q.b) && /^[a-f0-9]{16,64}$/i.test(q.k) && q.s.startsWith("DIRECT-"))
    return { kind: "sticker", b: q.b.toUpperCase(), k: q.k.toLowerCase(), s: q.s, p: q.p, n: Number(q.n) || 0 };
  if (q.c && q.r && /^[A-Za-z0-9]{8,32}$/.test(q.c) && /^[a-f0-9]{16,96}$/.test(q.r)) return { kind: "pair", c: q.c.toUpperCase(), r: q.r };
  if (q.s && q.h && /^[\d.]+(:\d+)?$/.test(q.h)) return { kind: "wifi", s: q.s, p: q.p ?? "", t: q.t ?? "WPA", h: q.h };
  return null;
}

// ------------------------------------------------------------------ direkt am Box-WLAN (ohne Internet)

/** Die Box ist im eigenen WLAN (Wi-Fi Direct) immer unter dieser Adresse erreichbar */
const BOX_URL = "http://192.168.49.1:8787";

export type QsLocalInfo = {
  code: string;
  serial: number;
  version: string;
  model: string;
  online: boolean;
  ssid: string | null;
  power: boolean;
  schedule: QsSchedule | Record<string, never>;
  wifi_try?: { ssid?: string; ok?: boolean | null; at?: number } | null;
};

export async function local<T>(b: QsBox, path: string, body?: Record<string, unknown>, timeout = 5000): Promise<T> {
  if (!b.secret) throw new QsError("auth");
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(BOX_URL + path, {
      method: body ? "POST" : "GET",
      headers: { "X-QS-Key": b.secret, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
    if (r.status === 401) throw new QsError("auth");
    if (!r.ok) throw new QsError("network");
    return (await r.json()) as T;
  } catch (e) {
    throw e instanceof QsError ? e : new QsError("network");
  } finally {
    clearTimeout(t);
  }
}

/** Befehl direkt an die Box (gleiche Namen wie online) */
export function localCommand(b: QsBox, c: QsCommand, payload: Record<string, unknown> = {}) {
  const path: Partial<Record<QsCommand, string>> = { power: "/api/power", standby: "/api/power", hdmi: "/api/hdmi", schedule: "/api/schedule", restart: "/api/restart", reload: "/api/restart", identify: "/api/identify" };
  const p = path[c];
  if (!p) throw new QsError("network");
  return local<{ ok: boolean }>(b, p, c === "standby" ? { on: payload.on !== true } : payload);
}

/** Befehle, die auch ohne Internet direkt an der Box gehen */
export const LOCAL_COMMANDS: QsCommand[] = ["power", "hdmi", "schedule", "restart", "reload", "identify"];

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Handy mit dem Box-WLAN verbinden und warten, bis die Box antwortet */
export async function joinBox(b: QsBox, join?: (ssid: string, pass: string) => Promise<boolean>): Promise<QsLocalInfo | null> {
  if (!b.ssid || !b.secret) return null;
  // vielleicht schon verbunden
  const quick = await local<QsLocalInfo>(b, "/api/info", undefined, 1500).catch(() => null);
  if (quick) return quick;
  if (join) {
    try {
      await join(b.ssid, b.pass ?? "");
    } catch (e) {
      if ((e as { code?: string }).code === "E_DENIED") throw new QsError("auth");
    }
  }
  for (let i = 0; i < 12; i++) {
    const info = await local<QsLocalInfo>(b, "/api/info", undefined, 2000).catch(() => null);
    if (info) return info;
    await sleep(1200);
  }
  return null;
}

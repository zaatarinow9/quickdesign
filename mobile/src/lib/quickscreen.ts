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

export type QsBox = { code: string; token: string; name: string };
export type QsCommand = "reload" | "restart" | "clear_cache" | "standby" | "update" | "wifi_setup" | "identify" | "remote_qr";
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
  status: { standby?: boolean; content?: boolean; loading?: boolean; pct?: number | null; mb?: number; total_mb?: number; kind?: string; ssid?: string | null } | null;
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

export const claim = (code: string, offer: string, name: string) => rpc<{ token: string; code: string }>("remote_claim", { p_code: code, p_offer: offer, p_name: name });
export const status = (b: QsBox) => rpc<QsStatus>("remote_status", { p_code: b.code, p_token: b.token });
export const command = (b: QsBox, c: QsCommand, payload: Record<string, unknown> = {}) => rpc<number>("remote_command", { p_code: b.code, p_token: b.token, p_command: c, p_payload: payload });

/** Inhalt eines QuickScreen-QR-Codes: WLAN-Einrichtung (Box-Hotspot) oder Kopplung */
export type QsQr = { kind: "wifi"; s: string; p: string; t: string; h: string } | { kind: "pair"; c: string; r: string };

export function parseQr(data: string): QsQr | null {
  const i = data.search(/[#?]/);
  if (i < 0 || !/quickdesign24\.de\/qs|quickscreen/i.test(data)) return null;
  const q = new URLSearchParams(data.slice(i + 1).replace(/#/g, "&"));
  return fromParams(Object.fromEntries(q.entries()));
}

export function fromParams(q: Record<string, string | undefined>): QsQr | null {
  if (q.c && q.r && /^[A-Za-z0-9]{8,32}$/.test(q.c) && /^[a-f0-9]{16,96}$/.test(q.r)) return { kind: "pair", c: q.c.toUpperCase(), r: q.r };
  if (q.s && q.h && /^[\d.]+(:\d+)?$/.test(q.h)) return { kind: "wifi", s: q.s, p: q.p ?? "", t: q.t ?? "WPA", h: q.h };
  return null;
}

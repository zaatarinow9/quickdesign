import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { sb } from "./supabase";

export type Schedule = { enabled: boolean; tz?: string; week?: ({ on: string; off: string } | null)[]; on?: string; off?: string; days?: number[]; pull?: boolean; pull_min?: number };
export type BoxStatus = { power?: boolean; ssid?: string | null; schedule?: Schedule | null; standby?: boolean; keep_tv?: boolean };
export type Device = { id: string; serial: number | null; label: string | null; screen_id: string | null; last_seen_at: string | null; app_version: string | null; status: BoxStatus | null };
export type Screen = { id: string; name: string; content: string | null; video_media_id: string | null; orientation: string | null };
export type Media = { id: string; name: string; kind: "image" | "video"; path: string; poster_path: string | null; duration_ms: number | null; created_at: string };
export type Wall = { id: string; name: string; cols: number; rows: number; orientation: string | null; active: boolean };
export type Slot = { wall_id: string; screen_id: string; col: number; row: number };
export type PowerEvent = { at: string; is_on: boolean; src: string | null };
export type Command = "reload" | "restart" | "clear_cache" | "update" | "identify" | "power" | "hdmi" | "schedule";

const ONLINE_MS = 90_000;
export const isOnline = (d: Device, now = Date.now()) => !!d.last_seen_at && now - new Date(d.last_seen_at).getTime() < ONLINE_MS;
/** dritte Zahl der App-Version (2.0.131-direct → 131) */
export const boxBuild = (d: Device) => Number(/\d+\.\d+\.(\d+)/.exec(d.app_version ?? "")?.[1] ?? 0);
export const boxNo = (d: Device) => (d.serial ? String(d.serial) : "?");

type Data = {
  devices: Device[];
  screens: Screen[];
  media: Media[];
  walls: Wall[];
  slots: Slot[];
  latest: number;
  loading: boolean;
  error: boolean;
  refresh: () => Promise<void>;
  screenOf: (d: Device) => Screen | undefined;
  nameOf: (d: Device) => string;
  send: (deviceIds: string[], command: Command, payload?: Record<string, unknown>) => Promise<boolean>;
};
const DataCtx = createContext<Data | null>(null);

export function DataProvider({ orgId, children }: { orgId: string; children: ReactNode }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [walls, setWalls] = useState<Wall[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [latest, setLatest] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    const id = orgId;
    const [d, s, m, w, sl] = await Promise.all([
      sb.from("devices").select("id, serial, label, screen_id, last_seen_at, app_version, status").eq("org_id", id).order("serial"),
      sb.from("screens").select("id, name, content, video_media_id, orientation").eq("org_id", id).order("created_at"),
      sb.from("media").select("id, name, kind, path, poster_path, duration_ms, created_at").eq("org_id", id).order("created_at", { ascending: false }).limit(200),
      sb.from("walls").select("id, name, cols, rows, orientation, active").eq("org_id", id).order("created_at"),
      sb.from("wall_slots").select("wall_id, screen_id, col, row").eq("org_id", id),
    ]);
    if (d.error) {
      setError(true);
      setLoading(false);
      return;
    }
    setError(false);
    setDevices((d.data ?? []) as Device[]);
    setScreens((s.data ?? []) as Screen[]);
    setMedia((m.data ?? []) as Media[]);
    setWalls((w.data ?? []) as Wall[]);
    setSlots((sl.data ?? []) as Slot[]);
    setLoading(false);
  }, [orgId]);

  useEffect(() => {
    void refresh();
    // neueste Box-App (für „Update“-Hinweis)
    fetch("https://tv.quickdesign24.de/download/version.json")
      .then((r) => r.json())
      .then((v: { versionCode?: number }) => setLatest(Number(v.versionCode) || 0))
      .catch(() => null);
    const iv = setInterval(() => {
      if (AppState.currentState === "active") void refresh();
    }, 15_000);
    return () => clearInterval(iv);
  }, [orgId, refresh]);

  const value = useMemo<Data>(() => {
    const byId = new Map(screens.map((s) => [s.id, s]));
    const screenOf = (d: Device) => (d.screen_id ? byId.get(d.screen_id) : undefined);
    return {
      devices,
      screens,
      media,
      walls,
      slots,
      latest,
      loading,
      error,
      refresh,
      screenOf,
      nameOf: (d) => d.label?.trim() || screenOf(d)?.name?.trim() || `Box ${boxNo(d)}`,
      send: async (ids, command, payload = {}) => {
        if (!ids.length) return false;
        const { error: e } = await sb.from("device_commands").insert(ids.map((device_id) => ({ device_id, command, payload })));
        return !e;
      },
    };
  }, [devices, screens, media, walls, slots, latest, loading, error, refresh]);

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}

export function useData() {
  const v = useContext(DataCtx);
  if (!v) throw new Error("DataProvider fehlt");
  return v;
}

/** Zustand einer Box für Anzeige */
export function boxState(d: Device, latest: number): "on" | "off" | "offline" | "update" {
  if (!isOnline(d)) return "offline";
  if (latest && boxBuild(d) && boxBuild(d) < latest) return "update";
  if (d.status?.power === false || d.status?.standby) return "off";
  return "on";
}

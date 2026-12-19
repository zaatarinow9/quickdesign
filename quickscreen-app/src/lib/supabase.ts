import "react-native-url-polyfill/auto";
import { AppState } from "react-native";
import { createClient } from "@supabase/supabase-js";
import { secureStorage } from "./storage";

/** QuickScreen-Backend. Der Publishable Key ist öffentlich – Zugriff regeln die Datenbank-Regeln (nur eigene Bildschirme). */
export const SUPABASE_URL = "https://bnhdxgltfuvbsgyzegvj.supabase.co";
const KEY = "sb_publishable_fkdSehZL4KU5Z714d1kGsQ_DzrgRqIv";

export const sb = createClient(SUPABASE_URL, KEY, {
  auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

AppState.addEventListener("change", (s) => {
  if (s === "active") void sb.auth.startAutoRefresh();
  else void sb.auth.stopAutoRefresh();
});

export const mediaUrl = (path: string | null | undefined) => (path ? `${SUPABASE_URL}/storage/v1/object/public/media/${path.split("/").map(encodeURIComponent).join("/")}` : null);

import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { api } from "./api";
import { prefs } from "./storage";

export const CATEGORIES = ["anfrage", "shop", "datei", "projekt", "dokument"] as const;

// Hinweise auch im Vordergrund als Banner zeigen
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
});

let currentToken: string | null = null;

/** Push-Erlaubnis holen und Gerät bei der API anmelden */
export async function registerPush(lang: "de" | "ar", categories?: string[]): Promise<"ok" | "denied" | "unsupported"> {
  if (!Device.isDevice) return "unsupported";
  if (Platform.OS === "android") {
    // eslint-disable-next-line import/namespace -- Enum ist vorhanden (Typprüfung ok)
    await Notifications.setNotificationChannelAsync("default", { name: "QuickDesign", importance: Notifications.AndroidImportance.HIGH, sound: "default" });
  }
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return "denied";
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  currentToken = token;
  await prefs.set("pushToken", token);
  await api("/devices", { method: "POST", body: { token, platform: Platform.OS, lang, ...(categories ? { categories } : {}) } });
  return "ok";
}

export async function pushToken(): Promise<string | null> {
  return currentToken ?? (await prefs.get("pushToken"));
}

export async function unregisterPush() {
  const token = await pushToken();
  if (token) await api("/devices", { method: "DELETE", body: { token } }).catch(() => {});
  currentToken = null;
}

/** Link aus der Benachrichtigung → Bildschirm in der App */
export function routeFor(link: string | null | undefined): string | null {
  if (!link) return null;
  if (link === "/notes") return "/notes";
  const m = link.match(/^\/(inquiries|shop|files|projects|documents|appointments|tasks)\/([0-9a-f-]{36})$/i);
  if (!m) return null;
  const [, kind, id] = m;
  if (kind === "inquiries") return `/inquiries/${id}`;
  if (kind === "projects") return `/auftrag/${id}`;
  if (kind === "appointments") return `/termin/${id}`;
  if (kind === "tasks") return `/aufgabe/${id}`;
  if (kind === "files") return `/files/${id}`;
  if (kind === "shop") return `/more/shop/${id}`;
  return `/more/documents/${id}`;
}

/** Ziel aus einer Benachrichtigung (Server-Push: data.link, lokale Erinnerung: data.route) */
export function targetOf(r: Notifications.NotificationResponse | null | undefined): string | null {
  const data = r?.notification.request.content.data as { link?: string; route?: string } | undefined;
  if (data?.route && data.route.startsWith("/")) return data.route;
  return routeFor(data?.link);
}

const handled = new Set<string>();
/** Tippen auf eine Benachrichtigung öffnet das passende Element – auch beim Kaltstart (App war zu).
 *  `ready` muss wahr sein, sobald die Navigation bereit ist. */
export function listenForTaps(isReady: () => boolean) {
  const go = (r: Notifications.NotificationResponse | null) => {
    if (!r) return;
    const key = r.notification.request.identifier + r.actionIdentifier;
    if (handled.has(key)) return;
    const to = targetOf(r);
    if (!to) return;
    handled.add(key);
    let tries = 0;
    const open = () => {
      if (isReady() || tries > 40) {
        router.push(to as never);
        Notifications.clearLastNotificationResponse();
      } else {
        tries++;
        setTimeout(open, 100);
      }
    };
    setTimeout(open, 60);
  };
  go(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(go);
  return () => sub.remove();
}

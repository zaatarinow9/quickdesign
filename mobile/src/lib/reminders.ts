import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { api } from "./api";
import { prefs } from "./storage";
import { apptWho, localTime, type CalItem } from "./appointments";

/** Zusätzliche Erinnerung vor eigenen Terminen (Minuten vorher, 0 = aus).
 *  Die Erinnerung 1 Std. vorher schickt immer der Server. */
export const REMINDER_OPTIONS = [0, 15, 30, 1440] as const;
export type ReminderMin = (typeof REMINDER_OPTIONS)[number];

export async function reminderMinutes(): Promise<ReminderMin> {
  const v = Number(await prefs.get("reminderMin"));
  return (REMINDER_OPTIONS as readonly number[]).includes(v) ? (v as ReminderMin) : 0;
}

export async function setReminderMinutes(v: ReminderMin) {
  await prefs.set("reminderMin", String(v));
  await scheduleReminders();
}

/** Lokale Erinnerungen neu planen (alte eigene vorher entfernen) */
export async function scheduleReminders() {
  if (Platform.OS === "web") return;
  const min = await reminderMinutes();
  const planned = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(planned.filter((n) => n.identifier.startsWith("appt-")).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!min) return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") return;
  const { items } = await api<{ items: CalItem[] }>("/appointments?days=14&wer=mich");
  const now = Date.now();
  for (const it of items) {
    if (it.source !== "termin" || it.item.status === "abgesagt" || it.item.status === "erledigt") continue;
    const at = new Date(it.item.starts_at).getTime() - min * 60000;
    if (at <= now + 30000) continue;
    const route = it.item.kind === "montage" ? `/montage/${it.item.id}` : `/termin/${it.item.id}`;
    await Notifications.scheduleNotificationAsync({
      identifier: `appt-${it.item.id}`,
      content: { title: `⏰ ${apptWho(it.item)} · ${localTime(it.item.starts_at)}`, body: it.item.title, data: { route }, sound: "default" },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
    });
  }
}

/** Desktop-Benachrichtigungen: Kategorien (wie in staff_notifications) und Anzeige-Namen */
export const PUSH_CATEGORIES = [
  { id: "projekt", label: "Aufgaben & Projekte", hint: "neue Aufgaben, Kommentare, Termine" },
  { id: "system", label: "Erinnerungen", hint: "Merkzettel, fällige Punkte" },
  { id: "datei", label: "Dateien", hint: "Uploads, Statuswechsel" },
  { id: "anfrage", label: "Anfragen", hint: "Kontaktformular" },
  { id: "shop", label: "Shop", hint: "neue Bestellungen" },
  { id: "dokument", label: "Dokumente", hint: "Angebote, Rechnungen" },
] as const;
export type PushCategory = (typeof PUSH_CATEGORIES)[number]["id"];
export const ALL_PUSH_CATEGORIES = PUSH_CATEGORIES.map((c) => c.id) as PushCategory[];

export type PushPrefs = { categories: PushCategory[]; quietFrom: number | null; quietTo: number | null; sound: boolean };
export const DEFAULT_PUSH_PREFS: PushPrefs = { categories: [...ALL_PUSH_CATEGORIES], quietFrom: null, quietTo: null, sound: true };

/** Liegt die Stunde (0–23) in der Ruhezeit? (über Mitternacht möglich, z. B. 20 → 7) */
export function inQuietHours(hour: number, from: number | null, to: number | null) {
  if (from === null || to === null || from === to) return false;
  return from < to ? hour >= from && hour < to : hour >= from || hour < to;
}

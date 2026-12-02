import * as ImagePicker from "expo-image-picker";
import { api } from "./api";

/** Aufmaß in der App: Typen, Foto aufnehmen/hochladen, Flächen */
export type MeasureItem = {
  id: string;
  position: number;
  label: string;
  width_cm: number | null;
  height_cm: number | null;
  quantity: number;
  material: string | null;
  notes: string | null;
  photo_url: string | null;
  photo_width: number | null;
  photo_height: number | null;
};
export type Measurement = { id: string; number: string; title: string; site_address: string | null; measured_at: string; status: "offen" | "fertig"; notes: string | null; customer_id: string | null };
export type MeasureDetail = {
  item: Measurement;
  customer: { id: string; name: string; company_name: string | null; phone: string | null; street: string | null; postal_code: string | null; city: string | null } | null;
  items: MeasureItem[];
};
export type MeasureRow = { id: string; number: string; title: string; status: string; measured_at: string; site_address: string | null; customer: { id: string; name: string; company_name: string | null } | null; count: number; photos: number };

export type LocalPhoto = { uri: string; width: number; height: number };

/** Foto mit Kamera oder aus der Mediathek (nur Bilder, leicht komprimiert) */
export async function takePhoto(source: "camera" | "library"): Promise<LocalPhoto | null> {
  if (source === "camera") {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.75, allowsEditing: false, exif: false };
  const r = source === "camera" ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  return { uri: a.uri, width: a.width || 1, height: a.height || 1 };
}

/** Foto direkt in den Speicher laden → { key, width, height } für die Position */
export async function uploadMeasurePhoto(measurementId: string, photo: LocalPhoto) {
  const start = await api<{ key: string; url: string; contentType: string }>(`/measurements/${measurementId}/photo`, { method: "POST" });
  const blob = await (await fetch(photo.uri)).blob();
  const put = await fetch(start.url, { method: "PUT", headers: { "Content-Type": start.contentType }, body: blob });
  if (!put.ok) throw new Error("upload");
  return { key: start.key, width: Math.round(photo.width), height: Math.round(photo.height) };
}

/** „120,5" → 120.5 */
export const parseCm = (v: string) => {
  const n = Number(v.replace(",", ".").replace(/[^\d.]/g, ""));
  return v.trim() && Number.isFinite(n) ? n : null;
};
export const cm = (n: number | null) => (n == null ? "–" : `${String(Number(n.toFixed(1))).replace(".", ",")}`);
/** Fläche in m² (inkl. Menge) */
export const area = (i: Pick<MeasureItem, "width_cm" | "height_cm" | "quantity">) => (i.width_cm && i.height_cm ? (i.width_cm * i.height_cm * (i.quantity || 1)) / 10000 : null);
export const m2 = (n: number | null) => (n == null ? "" : `${n.toFixed(2).replace(".", ",")} m²`);

import { sb, SUPABASE_URL } from "./supabase";

const KEY = "sb_publishable_fkdSehZL4KU5Z714d1kGsQ_DzrgRqIv";

const uuid = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

export type PickedVideo = { uri: string; name: string; mime: string; size: number; width: number | null; height: number | null; durationMs: number | null };

/** Lädt ein Video mit Fortschritt in den Speicher „media“ und legt den Medien-Eintrag an. Gibt die Medien-ID zurück. */
export async function uploadVideo(orgId: string, v: PickedVideo, onProgress: (p: number) => void): Promise<string> {
  const { data: s } = await sb.auth.getSession();
  const token = s.session?.access_token;
  if (!token) throw new Error("auth");
  const path = `${orgId}/videos/${uuid()}.mp4`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${SUPABASE_URL}/storage/v1/object/media/${path}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", KEY);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`upload ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("network"));
    const form = new FormData();
    // React Native: Datei direkt per URI anhängen (kein Laden in den Speicher)
    form.append("file", { uri: v.uri, name: "video.mp4", type: v.mime || "video/mp4" } as unknown as Blob);
    xhr.send(form);
  });

  const { data: u } = await sb.auth.getUser();
  const { data, error } = await sb
    .from("media")
    .insert({ path, kind: "video", mime: v.mime || "video/mp4", size: v.size, width: v.width, height: v.height, duration_ms: v.durationMs, poster_path: null, name: v.name.slice(0, 120), org_id: orgId, created_by: u.user?.id ?? null })
    .select("id")
    .single();
  if (error || !data) {
    await sb.storage.from("media").remove([path]);
    throw new Error("db");
  }
  return data.id as string;
}

"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings/server";
import { mailCompany } from "@/lib/admin/company";
import { logActivity } from "@/lib/admin/log";
import { sendMail } from "@/lib/email/send";
import { fileNotifyEmail } from "@/lib/email/project-templates";
import { deleteObject, headObject, isR2Configured, presignUpload } from "@/lib/files/r2";
import { JOBS_ROOT, JOB_SECTIONS, JOB_BOARDS, isJobBoardKey, jobBoardOf, type JobBoardKey, mapJobDir, PRINT_KINDS, isPrintKind, isHexColor, type MaterialColor, type PrintKind, printedFolderOf, datePrefix, fileStatusInfo, folderColors, formatBytes, isFileStatus, type FileStatus, joinFolder, MAX_FILE_SIZE, normalizeFolder, parentFolder, UPLOAD_CHUNK } from "@/lib/files/shared";
import { logProjectEvent } from "@/lib/projects/server";
import { trashFiles, trashFolder } from "@/lib/admin/delete";
import type { ActionState } from "./document-actions";

const uuid = z.uuid();

function paths(projectId?: string | null) {
  revalidatePath("/admin/dateien");
  if (projectId) revalidatePath(`/admin/projekte/${projectId}`);
}

/** Ordner (inkl. aller Elternordner) in file_folders anlegen */
async function ensureFolders(paths: string[], actor: string, extra?: { color?: string | null; customerId?: string | null }) {
  const set = new Set<string>();
  for (const p of paths) {
    const segs = normalizeFolder(p).split("/").filter(Boolean);
    for (let i = 1; i <= segs.length; i++) set.add(segs.slice(0, i).join("/"));
  }
  if (!set.size) return;
  await db()
    .from("file_folders")
    .upsert([...set].map((path) => ({ path, created_by: actor })), { onConflict: "path", ignoreDuplicates: true });
  if (extra && paths.length === 1) {
    const patch: Record<string, unknown> = {};
    if (extra.color !== undefined) patch.color = extra.color;
    if (extra.customerId !== undefined) patch.customer_id = extra.customerId;
    if (Object.keys(patch).length) await db().from("file_folders").update(patch).eq("path", normalizeFolder(paths[0]));
  }
}

/** Dateiname für den Speicherschlüssel: nur sichere Zeichen */
function safeName(name: string) {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(-120) || "datei";
}

const startSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(255),
        size: z.number().int().min(1, { error: "Leere Dateien können nicht hochgeladen werden." }).max(MAX_FILE_SIZE, { error: "Eine Datei ist größer als 5 GB." }),
        type: z.string().max(200),
        /** Unterordner relativ zum Zielordner (bei hochgeladenen Ordnern) */
        dir: z.string().max(500).optional(),
      }),
    )
    .min(1)
    .max(UPLOAD_CHUNK),
  folder: z.string().max(500).optional(),
  category: z.string().trim().max(60).nullable().optional(),
  projectId: uuid.nullable(),
  message: z.string().trim().max(4000).nullable(),
  assignedTo: z.email().max(254).nullable(),
});

/** Schritt 1: Upload-Links holen (die Dateien gehen direkt vom Browser zu R2) */
export async function startUpload(input: z.input<typeof startSchema>): Promise<{ error?: string; uploads?: { id: string; url: string; contentType: string }[] }> {
  const admin = await assertAdmin();
  if (!isR2Configured()) return { error: "Der Cloud-Speicher ist noch nicht eingerichtet (R2-Zugangsschlüssel fehlen)." };
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Dateien." };
  const { files, projectId, message, assignedTo } = parsed.data;
  const base = normalizeFolder(parsed.data.folder);

  let customerId: string | null = null;
  if (projectId) {
    const { data } = await db().from("projects").select("customer_id").eq("id", projectId).maybeSingle();
    if (!data) return { error: "Projekt nicht gefunden." };
    customerId = data.customer_id;
  }

  const now = new Date();
  const prefix = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const rows = files.map((f) => ({
    object_key: `${prefix}/${crypto.randomUUID()}/${safeName(f.name)}`,
    name: f.name,
    size: f.size,
    content_type: f.type || "application/octet-stream",
    folder: joinFolder(base, mapJobDir(base, f.dir ?? "")),
    category: parsed.data.category || null,
    project_id: projectId,
    customer_id: customerId,
    message: message || null,
    assigned_to: assignedTo?.toLowerCase() || null,
    uploaded_by: admin.name || admin.email,
    complete: false,
  }));
  await ensureFolders([...rows.map((r) => r.folder), ...jobSectionFolders(rows.map((r) => r.folder))], admin.email);
  // Kundenordner mit dem Kunden verknüpfen
  if (customerId && base.startsWith("Kunden/")) {
    const customerFolder = base.split("/").slice(0, 2).join("/");
    await db().from("file_folders").update({ customer_id: customerId }).eq("path", customerFolder).is("customer_id", null);
  }
  const { data, error } = await db().from("files").insert(rows).select("id, object_key, content_type");
  if (error || !data) return { error: "Upload konnte nicht vorbereitet werden." };
  const uploads = await Promise.all(
    data.map(async (r) => ({ id: r.id as string, contentType: r.content_type as string, url: await presignUpload(r.object_key as string, r.content_type as string, 6 * 3600) })),
  );
  return { uploads };
}

/** Schritt 2: Upload bestätigen (Größe in R2 prüfen) */
export async function finishUpload(ids: string[]): Promise<{ error?: string; done: number }> {
  await assertAdmin();
  const parsed = z.array(uuid).min(1).max(UPLOAD_CHUNK).safeParse(ids);
  if (!parsed.success) return { error: "Ungültige Dateien.", done: 0 };
  const client = db();
  const { data: rows } = await client.from("files").select("id, object_key, size").in("id", parsed.data);
  let done = 0;
  await Promise.all(
    (rows ?? []).map(async (r) => {
      const head = await headObject(r.object_key).catch(() => null);
      if (!head) {
        await client.from("files").delete().eq("id", r.id);
        return;
      }
      await client.from("files").update({ complete: true, size: head.size || r.size }).eq("id", r.id);
      done++;
    }),
  );
  return { done };
}

/** Schritt 3: einmal pro Vorgang protokollieren und ggf. Kollegen benachrichtigen */
export async function completeUploadBatch(input: { ids: string[]; notify: boolean }): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const ids = z.array(uuid).min(1).max(5000).safeParse(input.ids);
  if (!ids.success) return { error: "Ungültige Dateien." };
  const client = db();
  const { data: rows } = await client
    .from("files")
    .select("id, name, size, folder, project_id, message, assigned_to")
    .in("id", ids.data.slice(0, 300))
    .eq("complete", true);
  const list = rows ?? [];
  const total = ids.data.length;
  const first = list[0];
  if (!first) return { error: "Die Dateien sind nicht angekommen. Bitte erneut versuchen." };
  const folders = [...new Set(list.map((r) => r.folder).filter(Boolean))];
  const actor = admin.name || admin.email;
  const notifyTo = input.notify && first.assigned_to ? first.assigned_to : null;
  // Protokoll und E-Mail im Hintergrund – die Dateien sind sofort sichtbar
  after(async () => {
    await logFileEvents(ids.data, "hochgeladen", folders[0] ?? null, actor);
    await logActivity(admin.email, "hochgeladen", "datei", first.id, `${total} Datei(en)${folders[0] ? ` in „${folders[0]}“` : ""}: ${list.map((d) => d.name).join(", ").slice(0, 250)}`);
    if (first.project_id) await logProjectEvent(first.project_id, "datei", `${total} Datei(en) hochgeladen`, admin.email);
    if (!notifyTo) return;
    const s = await getSettings();
    let project: string | null = null;
    if (first.project_id) {
      const { data: p } = await client.from("projects").select("number, title, customer_name, company_name").eq("id", first.project_id).maybeSingle();
      if (p) project = `${p.number} · ${(p.company_name || p.customer_name || "").trim() ? `${p.company_name || p.customer_name} – ` : ""}${p.title}`;
    }
    const shown = list.slice(0, 25).map((d) => ({ name: d.folder ? `${d.folder}/${d.name}` : d.name, size: formatBytes(Number(d.size)) }));
    if (total > shown.length) shown.push({ name: `… und ${total - shown.length} weitere`, size: "" });
    const target = folders.length === 1 ? `/admin/dateien?ordner=${encodeURIComponent(folders[0])}` : `/admin/dateien?fuer=${encodeURIComponent(notifyTo)}`;
    await sendMail(
      notifyTo,
      fileNotifyEmail({ siteUrl: env.siteUrl, company: mailCompany(s), from: actor, files: shown, message: first.message, project, url: `${env.siteUrl}${target}` }),
      { kind: "datei", relatedId: first.id },
    );
  });
  const note = notifyTo ? ` ${notifyTo} wird per E-Mail informiert.` : "";
  paths(first.project_id);
  return { ok: `${total} Datei${total === 1 ? "" : "en"} hochgeladen.${note}` };
}

/** Ganzen Ordner (inkl. Unterordner) löschen → Papierkorb */
export async function deleteFolder(fd: FormData): Promise<{ ok?: string; error?: string; trashIds?: string[] }> {
  const admin = await assertAdmin();
  const folder = normalizeFolder(String(fd.get("folder") ?? ""));
  if (!folder) return { error: "Kein Ordner." };
  const r = await trashFolder(folder, admin.name || admin.email);
  after(() => logActivity(admin.email, "gelöscht", "ordner", null, `Ordner „${folder}“ (${r?.count ?? 0} Datei(en)) in den Papierkorb`));
  paths();
  return r ? { ok: `Ordner „${r.label}“ gelöscht.`, trashIds: [r.id] } : { error: "Ordner nicht gefunden." };
}

/** Abgebrochene Uploads aufräumen */
export async function abortUpload(ids: string[]) {
  await assertAdmin();
  const parsed = z.array(uuid).max(UPLOAD_CHUNK * 4).safeParse(ids);
  if (!parsed.success || !parsed.data.length) return;
  const { data } = await db().from("files").select("id, object_key").in("id", parsed.data).eq("complete", false);
  for (const r of data ?? []) await deleteObject(r.object_key).catch(() => {});
  await db().from("files").delete().in("id", parsed.data).eq("complete", false);
}

/** Verlauf einer Datei protokollieren (best effort) */
async function logFileEvents(ids: string[], type: string, note: string | null, actor: string) {
  if (!ids.length) return;
  try {
    await db()
      .from("file_events")
      .insert(ids.map((file_id) => ({ file_id, type, note: note?.slice(0, 1000) ?? null, actor })));
  } catch {
    /* ignore */
  }
}

async function changeStatus(ids: string[], status: FileStatus, actor: string) {
  const { data } = await db()
    .from("files")
    .update({ status, status_changed_at: new Date().toISOString() })
    .in("id", ids)
    .neq("status", status)
    .select("id, project_id");
  const changed = (data ?? []).map((r) => r.id as string);
  await logFileEvents(changed, "status", fileStatusInfo[status].label, actor);
  return data ?? [];
}

export async function setFileStatus(fd: FormData) {
  const admin = await assertAdmin();
  const id = uuid.safeParse(fd.get("id"));
  const status = fd.get("status");
  if (!id.success || !isFileStatus(status)) return;
  const rows = await changeStatus([id.data], status, admin.name || admin.email);
  paths(rows[0]?.project_id);
  revalidatePath(`/admin/dateien/${id.data}/ansicht`);
}

export async function updateFileNote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await assertAdmin();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { error: "Ungültige Datei." };
  const message = String(fd.get("message") ?? "").trim().slice(0, 4000) || null;
  const { data } = await db().from("files").update({ message }).eq("id", id.data).select("project_id").maybeSingle();
  paths(data?.project_id);
  return { ok: "Gespeichert." };
}

export async function deleteFile(fd: FormData) {
  const admin = await assertAdmin();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return;
  const { data } = await db().from("files").select("name, project_id").eq("id", id.data).maybeSingle();
  if (!data) return;
  await trashFiles([id.data], admin.name || admin.email);
  after(() => logActivity(admin.email, "gelöscht", "datei", id.data, `Datei „${data.name}“ in den Papierkorb`));
  paths(data.project_id);
}

/* ------------------------------ Vorschaubilder ------------------------------ */

const previewKeys = (id: string) => ({ thumb: `vorschau/${id}/thumb.jpg`, preview: `vorschau/${id}/preview.jpg` });

/** Upload-Links für Miniatur + Vorschau einer Datei */
export async function requestPreviewUpload(id: string): Promise<{ thumbUrl?: string; previewUrl?: string; error?: string }> {
  await assertAdmin();
  if (!uuid.safeParse(id).success || !isR2Configured()) return { error: "Ungültig." };
  const { data } = await db().from("files").select("id").eq("id", id).eq("complete", true).maybeSingle();
  if (!data) return { error: "Datei nicht gefunden." };
  const k = previewKeys(id);
  const [thumbUrl, previewUrl] = await Promise.all([presignUpload(k.thumb, "image/jpeg", 900), presignUpload(k.preview, "image/jpeg", 900)]);
  return { thumbUrl, previewUrl };
}

export async function confirmPreview(input: { id: string; width: number; height: number; pages?: number | null }) {
  await assertAdmin();
  if (!uuid.safeParse(input.id).success) return;
  const k = previewKeys(input.id);
  const [t, p] = await Promise.all([headObject(k.thumb).catch(() => null), headObject(k.preview).catch(() => null)]);
  if (!t || !p) return;
  const int = (n: unknown) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.min(2_000_000, Math.round(Number(n))) : null);
  await db().from("files").update({ thumb_key: k.thumb, preview_key: k.preview, width: int(input.width), height: int(input.height), pages: int(input.pages) }).eq("id", input.id);
}

/* ------------------------------ Ordner & Ordnung ------------------------------ */

const colorSchema = z.enum(folderColors).nullable().optional();

/** Neuen Ordner anlegen – optional für einen Kunden, mit Datum und Farbe */
export async function createFolder(input: { parent: string; name: string; withDate?: boolean; color?: string | null; customerId?: string | null }): Promise<{ path?: string; error?: string }> {
  const admin = await assertAdmin();
  let name = normalizeFolder(String(input.name ?? "").replace(/\//g, "-"));
  if (!name) return { error: "Bitte einen Ordnernamen eingeben." };
  if (input.withDate) name = `${datePrefix()} ${name}`;
  const color = colorSchema.safeParse(input.color ?? null);
  const customerId = input.customerId && uuid.safeParse(input.customerId).success ? input.customerId : null;
  const path = joinFolder(input.parent, name);
  await ensureFolders([path], admin.email, { color: color.success ? (color.data ?? null) : null, customerId });
  paths();
  return { path };
}

export async function renameFolder(input: { path: string; name: string }): Promise<{ path?: string; error?: string }> {
  const admin = await assertAdmin();
  const from = normalizeFolder(input.path);
  const name = normalizeFolder(String(input.name ?? "").replace(/\//g, "-"));
  if (!from || !name) return { error: "Ungültiger Name." };
  const to = joinFolder(parentFolder(from), name);
  if (to === from) return { path: from };
  const { error } = await db().rpc("rename_file_folder", { p_old: from, p_new: to });
  if (error) return { error: "Umbenennen fehlgeschlagen (gibt es den Namen schon?)." };
  await logActivity(admin.email, "umbenannt", "ordner", null, `„${from}“ → „${to}“`);
  paths();
  return { path: to };
}

export async function moveFolder(input: { path: string; target: string }): Promise<{ path?: string; error?: string }> {
  const admin = await assertAdmin();
  const from = normalizeFolder(input.path);
  const target = normalizeFolder(input.target);
  if (!from) return { error: "Ungültiger Ordner." };
  if (target === from || target.startsWith(`${from}/`)) return { error: "Ein Ordner kann nicht in sich selbst verschoben werden." };
  const to = joinFolder(target, from.split("/").pop());
  if (to === from) return { path: from };
  await ensureFolders([target].filter(Boolean), admin.email);
  const { error } = await db().rpc("rename_file_folder", { p_old: from, p_new: to });
  if (error) return { error: "Verschieben fehlgeschlagen." };
  await logActivity(admin.email, "verschoben", "ordner", null, `„${from}“ → „${to}“`);
  paths();
  return { path: to };
}

export async function setFolderColor(input: { path: string; color: string | null }) {
  await assertAdmin();
  const path = normalizeFolder(input.path);
  const color = colorSchema.safeParse(input.color);
  if (!path || !color.success) return;
  await db().from("file_folders").upsert({ path, color: color.data ?? null }, { onConflict: "path" });
  paths();
}

const idsSchema = z.array(uuid).min(1).max(2000);

export async function moveFiles(input: { ids: string[]; folder: string }): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const ids = idsSchema.safeParse(input.ids);
  if (!ids.success) return { error: "Keine Dateien gewählt." };
  const folder = normalizeFolder(input.folder);
  await ensureFolders([folder].filter(Boolean), admin.email);
  await db().from("files").update({ folder }).in("id", ids.data);
  after(() => logFileEvents(ids.data, "verschoben", folder || "Alle Dateien", admin.name || admin.email));
  paths();
  return { ok: `${ids.data.length} Datei${ids.data.length === 1 ? "" : "en"} verschoben.` };
}

export async function updateFiles(input: { ids: string[]; category?: string | null; status?: string }): Promise<{ ok?: string; error?: string }> {
  await assertAdmin();
  const ids = idsSchema.safeParse(input.ids);
  if (!ids.success) return { error: "Keine Dateien gewählt." };
  const patch: Record<string, unknown> = {};
  if (input.category !== undefined) patch.category = String(input.category ?? "").trim().slice(0, 60) || null;
  if (!Object.keys(patch).length && !(input.status !== undefined && isFileStatus(input.status))) return { error: "Nichts zu ändern." };
  const admin = await assertAdmin();
  if (Object.keys(patch).length) {
    await db().from("files").update(patch).in("id", ids.data);
    if ("category" in patch) await logFileEvents(ids.data, "kategorie", (patch.category as string) ?? "keine", admin.name || admin.email);
  }
  if (input.status !== undefined && isFileStatus(input.status)) await changeStatus(ids.data, input.status, admin.name || admin.email);
  paths();
  return { ok: "Gespeichert." };
}

export async function deleteFiles(ids: string[]): Promise<{ ok?: string; error?: string; trashIds?: string[] }> {
  const admin = await assertAdmin();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { error: "Keine Dateien gewählt." };
  const r = await trashFiles(parsed.data, admin.name || admin.email);
  after(() => logActivity(admin.email, "gelöscht", "datei", null, `${r?.count ?? 0} Datei(en) in den Papierkorb`));
  paths();
  return r ? { ok: `${r.count} Datei${r.count === 1 ? "" : "en"} gelöscht.`, trashIds: [r.id] } : { error: "Dateien nicht gefunden." };
}

/* ------------------------------ Herunterladen ------------------------------ */

export type DownloadItem = { path: string; size: number; url: string };

/**
 * Download-Liste für einen Ordner (inkl. Unterordner) oder ausgewählte Dateien:
 * relative Pfade + kurzlebige Download-Links. Der Browser speichert die Dateien
 * direkt in einen gewählten Ordner (oder packt sie als Fallback in ein ZIP).
 */
export async function downloadList(input: { folder?: string; ids?: string[] }): Promise<{ name?: string; items?: DownloadItem[]; error?: string }> {
  await assertAdmin();
  const { presignDownload, isR2Configured } = await import("@/lib/files/r2");
  if (!isR2Configured()) return { error: "Speicher nicht verbunden." };
  const client = db();
  let rows: { id: string; name: string; size: number; folder: string; object_key: string }[] = [];
  let base = "";
  let name = "Dateien";
  if (input.ids?.length) {
    const ids = z.array(uuid).min(1).max(5000).safeParse(input.ids);
    if (!ids.success) return { error: "Ungültige Auswahl." };
    const { data } = await client.from("files").select("id, name, size, folder, object_key").in("id", ids.data).eq("complete", true);
    rows = (data ?? []) as typeof rows;
    // gemeinsamer Elternordner → Struktur relativ dazu
    const dirs = [...new Set(rows.map((r) => String(r.folder ?? "")))];
    base = dirs.length === 1 ? dirs[0] : "";
    name = base ? base.split("/").pop()! : "Auswahl";
  } else {
    const folder = normalizeFolder(input.folder ?? "");
    let q = client.from("files").select("id, name, size, folder, object_key").eq("complete", true).limit(20000);
    if (folder) q = q.like("folder", `${folder.slice(0, 1)}%`);
    const { data } = await q;
    rows = ((data ?? []) as typeof rows).filter((r) => !folder || r.folder === folder || String(r.folder).startsWith(`${folder}/`));
    base = folder;
    name = folder ? folder.split("/").pop()! : "Alle Dateien";
  }
  if (!rows.length) return { error: "Keine Dateien zum Herunterladen." };
  const rel = (r: (typeof rows)[number]) => {
    const dir = String(r.folder ?? "");
    const sub = base && (dir === base || dir.startsWith(`${base}/`)) ? dir.slice(base.length).replace(/^\//, "") : dir;
    return sub ? `${sub}/${r.name}` : r.name;
  };
  const items = await Promise.all(
    rows.map(async (r) => ({ path: rel(r), size: Number(r.size ?? 0), url: await presignDownload(r.object_key, r.name, { seconds: 6 * 3600 }) })),
  );
  return { name, items };
}

/* ------------------------------ Druck ------------------------------ */

const revalidatePrint = () => {
  revalidatePath(PRINT_KINDS.druck.page);
  revalidatePath(PRINT_KINDS["3d"].page);
};

/** Als gedruckt markieren: Datei wandert in „<Druck|3D-Druck>/Gedruckt/<heute>“ und ist fertig */
export async function markPrinted(ids: string[], kind: PrintKind = "druck"): Promise<{ ok?: string; error?: string; folder?: string }> {
  const admin = await assertAdmin();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { error: "Keine Dateien gewählt." };
  if (!isPrintKind(kind)) return { error: "Ungültig." };
  const folder = printedFolderOf(kind, datePrefix());
  await ensureFolders([folder], admin.email);
  const actor = admin.name || admin.email;
  const { data } = await db()
    .from("files")
    .update({ folder, status: "erledigt", status_changed_at: new Date().toISOString() })
    .in("id", parsed.data)
    .select("id");
  const n = data?.length ?? 0;
  after(() => logFileEvents(parsed.data, "gedruckt", folder, actor));
  paths();
  revalidatePrint();
  return { ok: `${n} Datei${n === 1 ? "" : "en"} als gedruckt abgelegt.`, folder };
}

/** Zurück in die Warteschlange „Heute drucken“ (Papier oder 3D) */
export async function requeuePrint(ids: string[], kind: PrintKind = "druck"): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { error: "Keine Dateien gewählt." };
  if (!isPrintKind(kind)) return { error: "Ungültig." };
  const queue = PRINT_KINDS[kind].queue;
  await ensureFolders([queue], admin.email);
  await db().from("files").update({ folder: queue, status: "bearbeitung", status_changed_at: new Date().toISOString() }).in("id", parsed.data);
  after(() => logFileEvents(parsed.data, "verschoben", queue, admin.name || admin.email));
  paths();
  revalidatePrint();
  return { ok: `Zurück in „${PRINT_KINDS[kind].queueLabel}“.` };
}

/* ------------------------------ Druck-Material ------------------------------ */

const materialName = z.string().trim().min(1).max(80);

/** Materialien einer Druckart (id + Reihenfolge) – ohne Spalte „kind“ gelten alle als Papier-Druck */
async function printMaterialRows(kind: PrintKind) {
  const r = await db().from("print_materials").select("id, sort").eq("active", true).eq("kind", kind).order("sort");
  if (!r.error) return r.data ?? [];
  if (kind === "3d") return [];
  const { data } = await db().from("print_materials").select("id, sort").eq("active", true).order("sort");
  return data ?? [];
}

/** Material für Druckdateien festlegen (null = ohne Angabe) */
export async function setPrintMaterial(input: { ids: string[]; material: string | null; qty?: number }): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const ids = idsSchema.safeParse(input.ids);
  if (!ids.success) return { error: "Keine Dateien gewählt." };
  const m = input.material === null ? null : materialName.safeParse(input.material);
  if (m && !m.success) return { error: "Ungültiges Material." };
  const value = m ? m.data : null;
  const q = input.qty === undefined ? undefined : z.number().int().min(1).max(9999).safeParse(input.qty);
  if (q && !q.success) return { error: "Stückzahl 1 – 9999." };
  const qty = q?.data;
  await db().from("files").update(qty === undefined ? { print_material: value } : { print_material: value, print_qty: qty }).in("id", ids.data);
  await logFileEvents(ids.data, "material", `${value ?? "keine Angabe"}${qty ? ` · ${qty} Stk.` : ""}`, admin.name || admin.email);
  paths();
  revalidatePrint();
  return { ok: `${value ? `Material: ${value}` : "Ohne Material gespeichert."}${qty ? ` · ${qty} Stück` : ""}` };
}

/** Material anlegen oder ändern */
export async function savePrintMaterial(input: { id?: string; name: string; description?: string | null; kind?: PrintKind }): Promise<{ ok?: string; error?: string }> {
  await assertAdmin();
  const name = materialName.safeParse(input.name);
  if (!name.success) return { error: "Bitte einen Namen eingeben (max. 80 Zeichen)." };
  const description = String(input.description ?? "").trim().slice(0, 200) || null;
  const q = input.id
    ? db().from("print_materials").update({ name: name.data, description }).eq("id", input.id)
    : db().from("print_materials").insert(input.kind === "3d" ? { name: name.data, description, kind: "3d" } : { name: name.data, description });
  const { error } = await q;
  if (error) return { error: "Speichern fehlgeschlagen." };
  revalidatePrint();
  return { ok: input.id ? "Material geändert." : "Material hinzugefügt." };
}

const materialColorSchema = z.array(z.object({ name: z.string().trim().min(1).max(24), hex: z.string().trim() })).max(60);

/** Farben eines (3D-)Materials speichern */
export async function savePrintMaterialColors(input: { id: string; colors: MaterialColor[] }): Promise<{ ok?: string; error?: string }> {
  await assertAdmin();
  if (!z.string().uuid().safeParse(input.id).success) return { error: "Ungültig." };
  const c = materialColorSchema.safeParse(input.colors);
  if (!c.success) return { error: "Farbname fehlt oder ist zu lang (max. 24 Zeichen)." };
  const colors = c.data.map((x) => ({ name: x.name, hex: x.hex === "transparent" ? x.hex : x.hex.toUpperCase() }));
  if (colors.some((x) => !isHexColor(x.hex))) return { error: "Ungültiger HEX-Code – Format #RRGGBB." };
  if (new Set(colors.map((x) => x.name.toLowerCase())).size !== colors.length) return { error: "Diese Farbe gibt es schon." };
  const { error } = await db().from("print_materials").update({ colors }).eq("id", input.id);
  if (error) return { error: "Speichern fehlgeschlagen." };
  revalidatePrint();
  return { ok: "Farben gespeichert." };
}

/** Material aus der Auswahl entfernen (bestehende Dateien behalten ihre Angabe) */
export async function removePrintMaterial(id: string): Promise<{ ok?: string; error?: string }> {
  await assertAdmin();
  if (!z.string().uuid().safeParse(id).success) return { error: "Ungültig." };
  await db().from("print_materials").update({ active: false }).eq("id", id);
  revalidatePrint();
  return { ok: "Material entfernt." };
}

/** Reihenfolge der Materialien */
export async function movePrintMaterial(input: { id: string; dir: -1 | 1; kind?: PrintKind }): Promise<{ error?: string }> {
  await assertAdmin();
  const list = await printMaterialRows(input.kind ?? "druck");
  const i = list.findIndex((r) => r.id === input.id);
  const j = i + input.dir;
  if (i < 0 || j < 0 || j >= list.length) return {};
  await Promise.all([
    db().from("print_materials").update({ sort: list[j].sort }).eq("id", list[i].id),
    db().from("print_materials").update({ sort: list[i].sort }).eq("id", list[j].id),
  ]);
  revalidatePrint();
  return {};
}

/* ------------------------------ 3D-Druck: Kundenordner ------------------------------ */

/** zu jedem Kundenordner unter JOBS_ROOT die drei Abteilungsordner (3D, Laser, Hartschaum) */
function jobSectionFolders(folders: string[]): string[] {
  const out = new Set<string>();
  for (const f of folders) {
    if (!f.startsWith(`${JOBS_ROOT}/`)) continue;
    const job = f.split("/").slice(0, 3).join("/");
    if (job.split("/").length === 3 && !job.endsWith("/Ohne Kundenordner")) for (const s of JOB_SECTIONS) out.add(`${job}/${s}`);
  }
  return [...out];
}

const cleanSegment = (v: unknown) => normalizeFolder(String(v ?? "").replace(/\//g, "-")).slice(0, 60);

/** Neuen Kundenordner anlegen – 3D-Druck: immer 3D / Laser / Hartschaum; CNC: die gewählten Materialordner */
export async function createJobFolder(name: string, board: JobBoardKey = "3d", sections?: string[]): Promise<{ path?: string; sections?: string[]; error?: string }> {
  const admin = await assertAdmin();
  if (!isJobBoardKey(board)) return { error: "Ungültiger Bereich." };
  const b = JOB_BOARDS[board];
  const clean = cleanSegment(name);
  if (!clean) return { error: "Bitte den Kundennamen eingeben." };
  const subs = b.fixed ? [...b.sections] : [...new Set((sections ?? []).map(cleanSegment).filter(Boolean))].slice(0, 20);
  const path = joinFolder(b.jobs, clean);
  await ensureFolders([b.root, b.jobs, path, ...subs.map((s) => `${path}/${s}`)], admin.email);
  await logActivity(admin.email, "angelegt", "ordner", null, `${b.label}-Kundenordner „${clean}“`);
  paths();
  revalidatePath(b.page);
  return { path, sections: subs };
}

/** Weiteren Unterordner (z. B. Material) in einem Kundenordner anlegen */
export async function addJobSection(input: { path: string; name: string }): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const job = normalizeFolder(input.path);
  const board = jobBoardOf(job);
  if (!board || !job.startsWith(`${JOB_BOARDS[board].jobs}/`) || job.split("/").length !== 3) return { error: "Ungültiger Ordner." };
  const name = cleanSegment(input.name);
  if (!name) return { error: "Bitte einen Namen eingeben." };
  await ensureFolders([`${job}/${name}`], admin.email);
  paths();
  revalidatePath(JOB_BOARDS[board].page);
  return { ok: `Ordner „${name}“ angelegt.` };
}

/** Kundenordner fertig → <Bereich>/Erledigt/<Datum>/<Kunde>; zurück → <Bereich>/Kunden/<Kunde> */
export async function finishJobFolder(input: { path: string; reopen?: boolean }): Promise<{ ok?: string; error?: string }> {
  const admin = await assertAdmin();
  const from = normalizeFolder(input.path);
  const board = jobBoardOf(from);
  if (!board) return { error: "Ungültiger Ordner." };
  const { jobs, done, page } = JOB_BOARDS[board];
  const name = from.split("/").pop() ?? "";
  const valid = input.reopen ? from.startsWith(`${done}/`) && from.split("/").length === 4 : from.startsWith(`${jobs}/`) && from.split("/").length === 3;
  if (!valid || !name) return { error: "Ungültiger Ordner." };
  const target = input.reopen ? jobs : joinFolder(done, datePrefix());
  const to = joinFolder(target, name);
  const { data: exists } = await db().from("file_folders").select("path").eq("path", to).maybeSingle();
  if (exists) return { error: `„${name}“ gibt es dort schon – bitte zuerst umbenennen.` };
  await ensureFolders([target], admin.email);
  const { error } = await db().rpc("rename_file_folder", { p_old: from, p_new: to });
  if (error) return { error: "Verschieben fehlgeschlagen." };
  await logActivity(admin.email, "verschoben", "ordner", null, `„${from}“ → „${to}“`);
  paths();
  revalidatePath(page);
  return { ok: input.reopen ? `„${name}“ ist wieder offen.` : `„${name}“ ist fertig und liegt im Archiv.` };
}

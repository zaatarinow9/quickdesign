/** Dateien: Typen und Hilfsfunktionen (client- und serverseitig nutzbar). */

export type FileStatus = "neu" | "bearbeitung" | "erledigt";
/** Ablauf einer Datei in Reihenfolge: liegt vor → in Arbeit → fertig */
export const fileStatuses: FileStatus[] = ["neu", "bearbeitung", "erledigt"];
export const isFileStatus = (v: unknown): v is FileStatus => typeof v === "string" && (fileStatuses as string[]).includes(v);
export const fileStatusInfo: Record<FileStatus, { label: string; short: string; hint: string; action: string; dot: string; chip: string; bar: string }> = {
  neu: { label: "Neu", short: "Neu", hint: "Liegt vor – noch nicht begonnen", action: "Zurück auf Neu", dot: "bg-sky-500", chip: "bg-sky-500/12 text-sky-800", bar: "bg-sky-500" },
  bearbeitung: { label: "In Arbeit", short: "In Arbeit", hint: "Wird bearbeitet / gedruckt", action: "Arbeit beginnen", dot: "bg-amber-400", chip: "bg-amber-500/14 text-amber-800", bar: "bg-amber-400" },
  erledigt: { label: "Fertig", short: "Fertig", hint: "Abgeschlossen", action: "Als fertig markieren", dot: "bg-emerald-500", chip: "bg-emerald-500/14 text-emerald-800", bar: "bg-emerald-500" },
};
/** Fortschritt in Prozent (für Balken) */
export const fileProgress = (s: FileStatus) => Math.round((fileStatuses.indexOf(s) / (fileStatuses.length - 1)) * 100);
export const prevFileStatus = (s: FileStatus): FileStatus | null => fileStatuses[fileStatuses.indexOf(s) - 1] ?? null;
export const nextFileStatus = (s: FileStatus): FileStatus | null => fileStatuses[fileStatuses.indexOf(s) + 1] ?? null;

/** Ein Upload darf bis zu 5 GB groß sein (Grenze für einen einzelnen PUT bei R2) */
export const MAX_FILE_SIZE = 5 * 1024 ** 3;
/** Dateien pro Ablage-Vorgang (auch ganze Ordner) */
export const MAX_FILES_PER_UPLOAD = 2000;
/** Dateien pro Server-Aufruf beim Vorbereiten/Bestätigen */
export const UPLOAD_CHUNK = 25;

export type StoredFile = {
  id: string;
  name: string;
  size: number;
  content_type: string | null;
  project_id: string | null;
  message: string | null;
  status: FileStatus;
  assigned_to: string | null;
  uploaded_by: string | null;
  created_at: string;
  folder: string;
  category: string | null;
  status_changed_at?: string | null;
  /** Druck: gewünschtes Material / Ausführung */
  print_material?: string | null;
  /** Stückzahl für den Druck (1 = Standard) */
  print_qty?: number | null;
  project?: { id: string; number: string; title: string; customer_name: string; company_name: string | null } | null;
};

export function formatBytes(n: number): string {
  if (!n) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${new Intl.NumberFormat("de-DE", { maximumFractionDigits: i >= 2 ? 1 : 0 }).format(n / 1024 ** i)} ${u[i]}`;
}

export type FileKind = "bild" | "pdf" | "grafik" | "dokument" | "archiv" | "video" | "sonstiges";

export function fileKind(name: string, type?: string | null): FileKind {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "avif", "heic", "tif", "tiff", "bmp"].includes(ext) || type?.startsWith("image/")) return "bild";
  if (ext === "pdf") return "pdf";
  if (["ai", "eps", "svg", "psd", "indd", "cdr", "afdesign", "afphoto", "afpub", "dxf", "plt"].includes(ext)) return "grafik";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archiv";
  if (["mp4", "mov", "avi", "webm", "mkv"].includes(ext) || type?.startsWith("video/")) return "video";
  if (["doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "odt", "rtf"].includes(ext)) return "dokument";
  return "sonstiges";
}


/* ------------------------------ Ordner ------------------------------ */

/** Ordnerpfad bereinigen: "a//b/ " → "a/b", keine "..", max. 10 Ebenen */
export function normalizeFolder(path: string | null | undefined): string {
  return (path ?? "")
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.replace(/[\u0000-\u001f<>:"|?*]/g, "").trim().slice(0, 80))
    .filter((seg) => seg && seg !== "." && seg !== "..")
    .slice(0, 10)
    .join("/")
    .slice(0, 500);
}

export const joinFolder = (...parts: (string | null | undefined)[]) => normalizeFolder(parts.filter(Boolean).join("/"));
export const parentFolder = (path: string) => path.split("/").slice(0, -1).join("/");
export const folderName = (path: string) => path.split("/").pop() || "Alle Dateien";

/* ------------------------------ Jahr / Monat ------------------------------ */

export const MONTHS_DE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
/** Monatsordner: „11 November“ (sortiert sich richtig) */
export const monthFolderName = (m: number) => `${String(m).padStart(2, "0")} ${MONTHS_DE[m - 1]}`;
/** Jahr und Monat eines Zeitpunkts in Berliner Zeit */
export function berlinYearMonth(d: Date | string = new Date()) {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit" }).format(new Date(d)).split("-");
  return { year: Number(y), month: Number(m) };
}
/** Ordner eines Monats unterhalb des Kundenordners: Kunden/2026/11 November */
export const monthFolderPath = (root: string, d: Date | string = new Date()) => {
  const { year, month } = berlinYearMonth(d);
  return joinFolder(root, String(year), monthFolderName(month));
};

/** Dateitypen für die Suche */
export const fileTypeGroups: Record<string, { label: string; ext: string[] }> = {
  bilder: { label: "Bilder", ext: ["jpg", "jpeg", "png", "webp", "gif", "heic", "tif", "tiff", "bmp"] },
  pdf: { label: "PDF", ext: ["pdf"] },
  design: { label: "Design", ext: ["ai", "psd", "eps", "indd", "cdr", "svg", "afdesign", "sketch", "fig"] },
  office: { label: "Office", ext: ["doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "txt"] },
  video: { label: "Video", ext: ["mp4", "mov", "m4v", "avi", "webm"] },
  archiv: { label: "Archiv", ext: ["zip", "rar", "7z"] },
  modell3d: { label: "3D-Modelle", ext: ["stl", "3mf", "obj", "step", "stp", "gcode", "bgcode", "amf", "ply", "f3d", "blend"] },
};

/* ------------------------------ Vorschau ------------------------------ */

export type ViewerKind = "image" | "tiff" | "heic" | "psd" | "pdf" | "eps" | "video" | "audio" | "text" | "csv" | "office" | "zip" | "font" | "none";

const ext = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

export function viewerKind(name: string, type?: string | null): ViewerKind {
  const e = ext(name);
  if (["jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "bmp", "ico"].includes(e)) return "image";
  if (["tif", "tiff"].includes(e)) return "tiff";
  if (["heic", "heif"].includes(e)) return "heic";
  if (["psd", "psb"].includes(e)) return "psd";
  // Illustrator-Dateien sind (mit PDF-Kompatibilität, Standard) gleichzeitig PDFs
  if (["pdf", "ai"].includes(e)) return "pdf";
  if (["eps", "ps"].includes(e)) return "eps";
  if (["mp4", "webm", "mov", "m4v", "ogv"].includes(e)) return "video";
  if (["mp3", "wav", "ogg", "m4a", "aac", "flac"].includes(e)) return "audio";
  if (["csv", "tsv"].includes(e)) return "csv";
  if (["txt", "md", "json", "xml", "html", "htm", "css", "js", "ts", "log", "ini", "yml", "yaml", "plt", "dxf", "gcode", "nc", "rtf"].includes(e)) return "text";
  if (["doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp"].includes(e)) return "office";
  if (["zip"].includes(e)) return "zip";
  if (["ttf", "otf", "woff", "woff2"].includes(e)) return "font";
  if (type?.startsWith("image/")) return "image";
  if (type?.startsWith("video/")) return "video";
  if (type?.startsWith("audio/")) return "audio";
  if (type?.startsWith("text/")) return "text";
  return "none";
}

/** Bilder, die der Browser direkt als Vorschaubild anzeigen kann */
export const thumbnailable = (name: string) => ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "bmp"].includes(ext(name));

/* ------------------------------ Organisation ------------------------------ */

export const fileCategories = ["Druckdaten", "3D-Modell", "Entwurf", "Korrektur", "Logo", "Vektor", "Foto", "Schrift", "Dokument", "Sonstiges"] as const;

export const folderColors = ["#df1986", "#2fa7df", "#f2b705", "#16a34a", "#7c3aed", "#ea580c", "#64748b"] as const;

/** Heutiges Datum als Präfix: "2026-11-19" */
export const datePrefix = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());

export type FolderEntry = { path: string; name: string; fileCount: number; totalSize: number; lastUpload: string | null; color: string | null; customerId: string | null };

export type SortKey = "name" | "neu" | "alt" | "groesse" | "typ";
export const sortLabels: Record<SortKey, string> = { name: "Name A–Z", neu: "Neueste zuerst", alt: "Älteste zuerst", groesse: "Größte zuerst", typ: "Dateityp" };
export const isSortKey = (v: unknown): v is SortKey => typeof v === "string" && v in sortLabels;
export type ViewMode = "raster" | "liste";

/* ------------------------------ Druck-Tagesordner ------------------------------ */

export const PRINT_ROOT = "Druck";
/** Warteschlange: alles, was heute gedruckt werden soll (leert sich, sobald gedruckt) */
export const PRINT_QUEUE = "Druck/Heute drucken";
/** Archiv: gedruckte Dateien landen automatisch im Ordner des Drucktages */
export const PRINTED_ROOT = "Druck/Gedruckt";
export const printedFolderFor = (date: string) => `${PRINTED_ROOT}/${date}`;
/** alte Tagesordner (vor der Warteschlange): "Druck/2026-11-19" */
export const printFolderFor = (date: string) => `${PRINT_ROOT}/${date}`;
export const isPrintDayFolder = (path: string) => /^(3D-)?Druck\/(Gedruckt\/)?\d{4}-\d{2}-\d{2}$/.test(path);
export function printDayLabel(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  return new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(d);
}

/* ------------------------------ 3D-Druck ------------------------------ */

export const PRINT3D_ROOT = "3D-Druck";
/** Warteschlange für den 3D-Drucker */
export const PRINT3D_QUEUE = "3D-Druck/Heute drucken";
export const PRINTED3D_ROOT = "3D-Druck/Gedruckt";

/** Art des Drucks: Papier/Folie („druck“) oder 3D-Drucker („3d“) */
export type PrintKind = "druck" | "3d";
export const PRINT_KINDS: Record<PrintKind, { root: string; queue: string; printed: string; page: string; label: string; queueLabel: string; category: string }> = {
  druck: { root: PRINT_ROOT, queue: PRINT_QUEUE, printed: PRINTED_ROOT, page: "/admin/dateien/druck", label: "Druck", queueLabel: "Heute drucken", category: "Druckdaten" },
  "3d": { root: PRINT3D_ROOT, queue: PRINT3D_QUEUE, printed: PRINTED3D_ROOT, page: "/admin/dateien/3d-druck", label: "3D-Druck", queueLabel: "3D – heute drucken", category: "3D-Modell" },
};
export const isPrintKind = (v: unknown): v is PrintKind => v === "druck" || v === "3d";
export const printQueueKind = (folder: string): PrintKind | null => (folder === PRINT_QUEUE ? "druck" : folder === PRINT3D_QUEUE ? "3d" : null);
export const printedFolderOf = (kind: PrintKind, date: string) => `${PRINT_KINDS[kind].printed}/${date}`;
/** Typische 3D-Dateien (für Hinweise und Symbole) */
export const MODEL_EXT = ["stl", "3mf", "obj", "step", "stp", "gcode", "bgcode", "amf", "ply", "f3d", "blend"];
export const isModelFile = (name: string) => MODEL_EXT.includes((name.split(".").pop() ?? "").toLowerCase());

/** Druck-Material (frei erweiterbare Liste in der Verwaltung) */
export type MaterialColor = { name: string; hex: string };
export type PrintMaterial = { id: string; name: string; description: string | null; colors?: MaterialColor[] };
/** Trennzeichen zwischen Material und Farbe in der gespeicherten Angabe: „PLA oder PETG · Rot“ */
export const COLOR_SEP = " · ";
export const isHexColor = (v: string) => /^#[0-9a-f]{6}$/i.test(v) || v === "transparent";
/** Farbe zu einer gespeicherten Angabe finden (für den Farbpunkt in der Warteschlange) */
export function materialColorOf(materials: PrintMaterial[], value: string | null | undefined): MaterialColor | null {
  if (!value) return null;
  const i = value.lastIndexOf(COLOR_SEP);
  if (i < 0) return null;
  const mat = materials.find((m) => m.name === value.slice(0, i));
  return mat?.colors?.find((c) => c.name === value.slice(i + COLOR_SEP.length)) ?? null;
}

/* ------------------------------ 3D-Druck: Kundenordner ------------------------------ */

/** Offene Kundenordner: 3D-Druck/Kunden/<Kunde>/{3D,Laser,Hartschaum} */
export const JOBS_ROOT = "3D-Druck/Kunden";
/** Fertige Kundenordner: 3D-Druck/Erledigt/<Datum>/<Kunde> */
export const JOBS_DONE_ROOT = "3D-Druck/Erledigt";
export const JOB_SECTIONS = ["3D", "Laser", "Hartschaum"] as const;
export type JobSection = (typeof JOB_SECTIONS)[number];
/** Ordnername aus einem hochgeladenen Ordner der richtigen Abteilung zuordnen ("laser-dateien" → "Laser") */
export function canonicalSection(name: string): string {
  const n = name.toLowerCase().replace(/[\s_\-.]+/g, "");
  if (/^3d|^druck3d|^stl|^3ddruck/.test(n) || n === "3d") return "3D";
  if (/laser|gravur|lasern/.test(n)) return "Laser";
  if (/hartschaum|schaum|forex|pvc|kapa|dibond/.test(n)) return "Hartschaum";
  return name;
}
/* ------------------------------ CNC: Kundenordner ------------------------------ */

/** Offene CNC-Kundenordner: CNC/Kunden/<Kunde>/<Material> – Materialordner frei wählbar */
export const CNC_ROOT = "CNC";
export const CNC_JOBS_ROOT = "CNC/Kunden";
export const CNC_DONE_ROOT = "CNC/Erledigt";
/** Vorschläge beim Anlegen – jeder Kundenordner bekommt nur die gewählten */
export const CNC_SECTIONS = ["Acryl", "Holz", "Alu-Verbund", "Forex / PVC", "MDF", "Aluminium", "Hartschaum"] as const;
/** typische CNC-/Fräs-/Schneidedateien */
export const CNC_EXT = ["dxf", "dwg", "svg", "ai", "eps", "pdf", "nc", "tap", "gcode", "crv", "crv3d", "cdr", "plt", "hpgl"];

export function canonicalCncSection(name: string): string {
  // Namen mit Details (Stärke, Farbe …) bleiben wie sie sind: „Acryl 5 mm schwarz“
  if (/\d/.test(name) || name.trim().split(/\s+/).length > 2) return name;
  const n = name.toLowerCase().replace(/[\s_\-.]+/g, "");
  if (/acryl|plexi|pmma|acrylglas/.test(n)) return "Acryl";
  if (/^holz|sperrholz|multiplex|birke|eiche|buche|wood/.test(n)) return "Holz";
  if (/aluverbund|dibond|alucobond|alu?komposit|verbund|kompositt/.test(n)) return "Alu-Verbund";
  if (/forex|pvc|hartpvc/.test(n)) return "Forex / PVC";
  if (/^mdf/.test(n)) return "MDF";
  if (/^alu(minium)?$|aluminium|alublech/.test(n)) return "Aluminium";
  if (/hartschaum|schaum|kapa|depron/.test(n)) return "Hartschaum";
  return name;
}

/** Bereiche mit Kundenordnern (3D-Druck und CNC) */
export type JobBoardKey = "3d" | "cnc";
export const JOB_BOARDS: Record<JobBoardKey, { root: string; jobs: string; done: string; sections: readonly string[]; fixed: boolean; page: string; label: string }> = {
  "3d": { root: PRINT3D_ROOT, jobs: JOBS_ROOT, done: JOBS_DONE_ROOT, sections: JOB_SECTIONS, fixed: true, page: "/admin/dateien/3d-druck", label: "3D-Druck" },
  cnc: { root: CNC_ROOT, jobs: CNC_JOBS_ROOT, done: CNC_DONE_ROOT, sections: CNC_SECTIONS, fixed: false, page: "/admin/dateien/cnc", label: "CNC" },
};
export const isJobBoardKey = (v: unknown): v is JobBoardKey => v === "3d" || v === "cnc";
/** zu welchem Bereich gehört ein Pfad (Kunden- oder Erledigt-Ordner)? */
export function jobBoardOf(path: string): JobBoardKey | null {
  for (const k of Object.keys(JOB_BOARDS) as JobBoardKey[]) {
    const b = JOB_BOARDS[k];
    if (path === b.jobs || path.startsWith(`${b.jobs}/`) || path.startsWith(`${b.done}/`)) return k;
  }
  return null;
}

/** Hochgeladene Ordnerpfade unter dem Kundenordner-Bereich vereinheitlichen.
 *  base = Kunden-Wurzel: erstes Segment = Kunde, zweites = Abteilung; base = Kundenordner: erstes Segment = Abteilung */
export function mapJobDir(base: string, dir: string): string {
  const segs = dir.split("/").filter(Boolean);
  const key = jobBoardOf(base);
  if (!key) return segs.join("/");
  const b = JOB_BOARDS[key];
  const canon = key === "cnc" ? canonicalCncSection : canonicalSection;
  if (base === b.jobs) {
    if (!segs.length) return "Ohne Kundenordner";
    if (segs.length > 1) segs[1] = canon(segs[1]);
    return segs.join("/");
  }
  if (base.startsWith(`${b.jobs}/`) && base.split("/").length === 3 && segs.length) segs[0] = canon(segs[0]);
  return segs.join("/");
}

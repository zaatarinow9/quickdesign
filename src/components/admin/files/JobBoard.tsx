"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, CheckCircle2, ChevronRight, Cuboid, FolderOpen, FolderPlus, FolderUp, Layers, Loader2, Plus, RotateCcw, Upload, Zap } from "lucide-react";
import { createJobFolder, finishJobFolder } from "@/app/admin/file-actions";
import type { JobFolder } from "@/lib/files/server";
import { formatBytes, JOBS_ROOT, printDayLabel } from "@/lib/files/shared";
import { Notice } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

const href = (p: string) => `/admin/dateien?ordner=${encodeURIComponent(p)}`;
const uploadTo = (path: string, pick: "files" | "dir") => window.dispatchEvent(new CustomEvent("qd-upload-to", { detail: { path, pick } }));

const SECTION_STYLE: Record<string, { icon: typeof Cuboid; tone: string; hint: string }> = {
  "3D": { icon: Cuboid, tone: "bg-sky-500/10 text-sky-700", hint: "STL, 3MF, G-Code …" },
  Laser: { icon: Zap, tone: "bg-amber-500/12 text-amber-700", hint: "SVG, DXF, AI, PDF …" },
  Hartschaum: { icon: Layers, tone: "bg-emerald-500/10 text-emerald-700", hint: "Druck-/Fräsdaten" },
};

/** 3D-Druck: Kundenordner mit den Abteilungen 3D, Laser und Hartschaum */
export function JobBoard({ open, done }: { open: JobFolder[]; done: (JobFolder & { date: string })[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});

  const create = () =>
    start(async () => {
      const r = await createJobFolder(name);
      if (r.error) return setMsg({ error: r.error });
      setName("");
      setAdding(false);
      setMsg({ ok: `Kundenordner „${r.path?.split("/").pop()}“ mit 3D, Laser und Hartschaum angelegt.` });
      router.refresh();
    });
  const finish = (path: string, reopen = false) =>
    start(async () => {
      const r = await finishJobFolder({ path, reopen });
      setMsg(r);
      router.refresh();
    });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto flex items-center gap-2 text-lg font-semibold">
          <FolderOpen className="size-5 text-accent" aria-hidden /> Kundenordner
          {open.length ? <span className="rounded-full bg-accent px-2 text-xs text-white">{open.length}</span> : null}
        </h2>
        <button type="button" onClick={() => uploadTo(JOBS_ROOT, "dir")} className="adm-btn adm-btn-primary adm-btn-sm">
          <FolderUp className="size-4" aria-hidden /> Ganzen Kundenordner hochladen
        </button>
        <button type="button" onClick={() => setAdding((v) => !v)} className="adm-btn adm-btn-ghost adm-btn-sm">
          <FolderPlus className="size-4" aria-hidden /> Neuer Kundenordner
        </button>
      </div>
      <p className="text-sm text-stone-dark">
        Ordner einfach auf die Seite ziehen: <b>Kundenname</b> › <b>3D</b> / <b>Laser</b> / <b>Hartschaum</b>. Die Struktur bleibt erhalten, Unterordner wie „laser-dateien“ oder „Schaumplatten“ werden automatisch richtig zugeordnet. Fehlgeschlagene
        Dateien werden automatisch neu versucht.
      </p>

      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="flex flex-wrap gap-2 rounded-2xl bg-white p-3 ring-1 ring-ink/[0.08]"
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Kundenname, z. B. Bodrum Kebab" className="adm-input min-w-56 flex-1" maxLength={80} />
          <button type="submit" disabled={pending || !name.trim()} className="adm-btn adm-btn-primary">
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />} Anlegen
          </button>
        </form>
      ) : null}

      {msg.ok ? <Notice tone="success">{msg.ok}</Notice> : null}
      {msg.error ? <Notice tone="error">{msg.error}</Notice> : null}

      {open.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {open.map((j) => (
            <article key={j.path} className="flex flex-col rounded-3xl bg-white p-4 ring-1 ring-ink/[0.07]">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
                  <FolderOpen className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={href(j.path)} className="block truncate font-semibold hover:underline">
                    {j.name}
                  </Link>
                  <p className="text-xs text-stone-dark">
                    {j.total} Datei{j.total === 1 ? "" : "en"} · {formatBytes(j.size)}
                    {j.last ? ` · zuletzt ${new Date(j.last).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : ""}
                  </p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5">
                {j.sections.map((s) => {
                  const st = SECTION_STYLE[s.name];
                  const Icon = st?.icon ?? FolderOpen;
                  return (
                    <li key={s.path} className="flex items-center gap-2 rounded-xl bg-[#f7f5f1] px-2.5 py-2">
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", st?.tone ?? "bg-ink/[0.06] text-stone-dark")}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <Link href={href(s.path)} className="min-w-0 flex-1 hover:underline">
                        <span className="block truncate text-sm font-medium">{s.name}</span>
                        <span className="block text-xs text-stone-dark">{s.count ? `${s.count} Datei${s.count === 1 ? "" : "en"} · ${formatBytes(s.size)}` : (st?.hint ?? "leer")}</span>
                      </Link>
                      <button type="button" onClick={() => uploadTo(s.path, "files")} className="grid size-8 place-items-center rounded-lg text-stone-dark hover:bg-white hover:text-accent" title={`Dateien zu ${j.name} › ${s.name} hochladen`}>
                        <Upload className="size-4" aria-hidden />
                      </button>
                    </li>
                  );
                })}
                {j.loose ? (
                  <li>
                    <Link href={href(j.path)} className="block px-2.5 text-xs text-stone-dark hover:underline">
                      + {j.loose} Datei{j.loose === 1 ? "" : "en"} direkt im Kundenordner
                    </Link>
                  </li>
                ) : null}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <button type="button" onClick={() => uploadTo(j.path, "dir")} className="adm-btn adm-btn-ghost adm-btn-sm">
                  <FolderUp className="size-4" aria-hidden /> Ordner dazu
                </button>
                <button type="button" disabled={pending} onClick={() => finish(j.path)} className="adm-btn adm-btn-ghost adm-btn-sm ml-auto text-emerald-700">
                  <CheckCircle2 className="size-4" aria-hidden /> Fertig
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-dashed border-ink/10 px-6 py-10 text-center text-sm text-stone-dark">
          Noch keine Kundenordner. Ziehen Sie einen ganzen Kundenordner auf die Seite oder legen Sie oben einen neuen an.
        </div>
      )}

      {done.length ? (
        <details className="group rounded-3xl bg-white ring-1 ring-ink/[0.06]">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
            <Archive className="size-4 text-emerald-600" aria-hidden /> Fertige Kundenordner
            <span className="text-sm font-normal text-stone-dark">({done.length})</span>
            <ChevronRight className="ml-auto size-4 text-stone transition group-open:rotate-90" aria-hidden />
          </summary>
          <ul className="divide-y divide-ink/[0.05] border-t border-ink/[0.05]">
            {done.map((j) => (
              <li key={j.path} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                <Link href={href(j.path)} className="min-w-0 flex-1 hover:underline">
                  <span className="block truncate font-medium">{j.name}</span>
                  <span className="block text-xs text-stone-dark">
                    {/^\d{4}-\d{2}-\d{2}$/.test(j.date) ? printDayLabel(j.date) : j.date} · {j.total} Datei{j.total === 1 ? "" : "en"}
                  </span>
                </Link>
                <button type="button" disabled={pending} onClick={() => finish(j.path, true)} className="adm-btn adm-btn-ghost adm-btn-sm">
                  <RotateCcw className="size-4" aria-hidden /> Wieder öffnen
                </button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

/** Knopf: Dateien direkt in eine Warteschlange hochladen */
export function UploadHere({ path, label }: { path: string; label: string }) {
  return (
    <button type="button" onClick={() => uploadTo(path, "files")} className="adm-btn adm-btn-ghost adm-btn-sm">
      <Upload className="size-4" aria-hidden /> {label}
    </button>
  );
}

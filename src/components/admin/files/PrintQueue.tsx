"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, Download, Layers, Loader2, Printer, Trash2 } from "lucide-react";
import { deleteFiles, markPrinted, setPrintMaterial } from "@/app/admin/file-actions";
import { useFeedback } from "@/components/admin/feedback";
import { formatBytes, materialColorOf, PRINT_KINDS, type PrintKind, type PrintMaterial, type StoredFile } from "@/lib/files/shared";
import { MaterialPicker } from "./MaterialPicker";
import { ColorSwatch } from "./ColorSwatch";
import { cn } from "@/lib/utils";
import { FileIcon } from "./FileIcon";

const time = (iso: string) => new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }).format(new Date(iso));

/** Warteschlange „Heute drucken“: drucken, abhaken – die Datei wandert automatisch ins Archiv des Tages */
export function PrintQueue({ files, thumbs, materials = [], kind = "druck" }: { files: StoredFile[]; thumbs: Record<string, string>; materials?: PrintMaterial[]; kind?: PrintKind }) {
  const { toast, confirm } = useFeedback();
  const router = useRouter();
  const [picking, setPicking] = useState<{ ids: string[]; current: string | null; qty?: number } | null>(null);
  const [qtys, setQtys] = useState<Record<string, number>>({});
  const [material, setMaterial] = useState<Record<string, string | null>>({});
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const list = files.filter((f) => !gone.has(f.id));

  const done = (ids: string[]) => {
    setBusy(ids.length === 1 ? ids[0] : "alle");
    setGone((g) => new Set([...g, ...ids]));
    setSelected(new Set());
    start(async () => {
      const r = await markPrinted(ids, kind);
      setBusy(null);
      if (r.error) {
        setGone((g) => new Set([...g].filter((x) => !ids.includes(x))));
        toast(r.error, { tone: "error" });
      } else toast(r.ok ?? "Gedruckt.");
    });
  };

  const remove = async (ids: string[]) => {
    const one = ids.length === 1 ? list.find((f) => f.id === ids[0]) : null;
    const r0 = await confirm({
      title: one ? `„${one.name}“ löschen?` : `${ids.length} Dateien löschen?`,
      text: `Die Datei verschwindet aus „${PRINT_KINDS[kind].queueLabel}“.`,
      danger: true,
    });
    if (!r0.ok) return;
    setGone((g) => new Set([...g, ...ids]));
    setSelected(new Set());
    const r = await deleteFiles(ids);
    if (r.error) {
      setGone((g) => new Set([...g].filter((x) => !ids.includes(x))));
      toast(r.error, { tone: "error" });
    } else toast(r.ok ?? "Gelöscht.", { undo: r.trashIds });
  };

  const matOf = (f: StoredFile) => (f.id in material ? material[f.id] : f.print_material ?? null);
  const qtyOf = (f: StoredFile) => qtys[f.id] ?? f.print_qty ?? 1;

  const picker = picking ? (
    <MaterialPicker
      materials={materials}
      count={picking.ids.length}
      current={picking.current}
      currentQty={picking.qty}
      onClose={() => setPicking(null)}
      onPick={async (m, n) => {
        const ids = picking.ids;
        setPicking(null);
        setMaterial((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, m])) }));
        setQtys((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, n])) }));
        const r = await setPrintMaterial({ ids, material: m, qty: n });
        if (r.error) toast(r.error, { tone: "error" });
        else {
          toast(r.ok ?? "Gespeichert.");
          router.refresh();
        }
      }}
    />
  ) : null;

  if (!list.length)
    return (
      <div className="grid place-items-center px-6 py-14 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600">
          <CheckCheck className="size-7" aria-hidden />
        </span>
        <p className="mt-3 text-lg font-semibold">Alles gedruckt 🎉</p>
        <p className="mt-1 text-sm text-stone-dark">Neue Druckdaten hier hineinziehen – sie erscheinen sofort in der Liste.</p>
      </div>
    );

  const allOn = list.every((f) => selected.has(f.id));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-ink/[0.06] px-4 py-3 sm:px-5">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={allOn} onChange={() => setSelected(allOn ? new Set() : new Set(list.map((f) => f.id)))} className="size-4 accent-[var(--color-accent)]" /> Alle
        </label>
        <span className="text-sm text-stone-dark">
          {list.length} Datei{list.length === 1 ? "" : "en"} warten · {formatBytes(list.reduce((s, f) => s + f.size, 0))}
        </span>
        {materials.length ? (
          <button
            type="button"
            disabled={!selected.size || !!busy}
            onClick={() => setPicking({ ids: [...selected], current: null })}
            className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium ring-1 ring-ink/10 transition hover:bg-ink/[0.04] disabled:opacity-40"
          >
            <Layers className="size-4" aria-hidden /> Material
          </button>
        ) : null}
        <button
          type="button"
          disabled={!selected.size || !!busy}
          onClick={() => void remove([...selected])}
          className={cn("inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium text-red-600 ring-1 ring-red-600/20 transition hover:bg-red-50 disabled:opacity-40", !materials.length && "ml-auto")}
        >
          <Trash2 className="size-4" aria-hidden /> Löschen
        </button>
        <button
          type="button"
          disabled={!selected.size || !!busy}
          onClick={() => done([...selected])}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-40"
        >
          {busy === "alle" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <CheckCheck className="size-4" aria-hidden />} {selected.size ? `${selected.size} gedruckt` : "Markierte gedruckt"}
        </button>
      </div>
      <ul className="divide-y divide-ink/[0.05]">
        {list.map((f) => (
          <li key={f.id} className={cn("flex items-center gap-3 px-4 py-3 sm:px-5", selected.has(f.id) && "bg-accent/[0.04]")}>
            <input
              type="checkbox"
              checked={selected.has(f.id)}
              onChange={() =>
                setSelected((s) => {
                  const n = new Set(s);
                  if (n.has(f.id)) n.delete(f.id);
                  else n.add(f.id);
                  return n;
                })
              }
              className="size-4 accent-[var(--color-accent)]"
              aria-label={`${f.name} auswählen`}
            />
            <Link href={`/admin/dateien/${f.id}/ansicht`} className="flex min-w-0 flex-1 items-center gap-3">
              {thumbs[f.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbs[f.id]} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover ring-1 ring-ink/10" />
              ) : (
                <FileIcon name={f.name} type={f.content_type} className="size-14 rounded-xl [&_svg]:size-6" />
              )}
              <span className="min-w-0">
                <span className="block truncate font-semibold hover:text-accent">{f.name}</span>
                <span className="block truncate text-xs text-stone-dark">
                  {formatBytes(f.size)} · {time(f.created_at)}
                  {f.uploaded_by ? ` · ${f.uploaded_by}` : ""}
                </span>
                {f.message ? <span className="mt-0.5 block truncate text-xs text-ink/80">💬 {f.message}</span> : null}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setPicking({ ids: [f.id], current: matOf(f), qty: qtyOf(f) })}
              title="Stückzahl ändern"
              className={cn(
                "inline-flex h-10 shrink-0 items-center rounded-xl px-3 text-sm font-bold tabular-nums",
                qtyOf(f) > 1 ? "bg-ink text-white hover:bg-ink/85" : "text-stone-dark ring-1 ring-ink/10 hover:bg-ink/[0.04]",
              )}
            >
              {qtyOf(f)}×
            </button>
            {materials.length || matOf(f) ? (
              <button
                type="button"
                onClick={() => setPicking({ ids: [f.id], current: matOf(f), qty: qtyOf(f) })}
                title="Material ändern"
                className={cn(
                  "hidden h-10 max-w-[16rem] shrink-0 items-center gap-1.5 truncate rounded-xl px-3 text-xs font-semibold md:inline-flex",
                  matOf(f) ? "bg-accent/10 text-accent hover:bg-accent/15" : "text-stone-dark ring-1 ring-dashed ring-ink/20 hover:bg-ink/[0.04]",
                )}
              >
                {(() => {
                  const c = materialColorOf(materials, matOf(f));
                  return c ? <ColorSwatch color={c} className="size-3.5" /> : <Layers className="size-3.5 shrink-0" aria-hidden />;
                })()}{" "}
                <span className="truncate">{matOf(f) ?? "Material wählen"}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void remove([f.id])}
              className="grid size-10 shrink-0 place-items-center rounded-xl text-stone-dark ring-1 ring-ink/10 hover:bg-red-50 hover:text-red-600"
              title="Löschen"
              aria-label={`${f.name} löschen`}
            >
              <Trash2 className="size-4" />
            </button>
            <a href={`/admin/dateien/${f.id}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-stone-dark ring-1 ring-ink/10 hover:bg-ink/[0.04]" title="Herunterladen zum Drucken" aria-label="Herunterladen">
              <Download className="size-4" />
            </a>
            <button
              type="button"
              disabled={!!busy}
              onClick={() => done([f.id])}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {busy === f.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />} <span className="hidden sm:inline">Gedruckt</span>
            </button>
          </li>
        ))}
      </ul>
      {picker}
      <p className="flex items-center gap-2 border-t border-ink/[0.05] px-5 py-2.5 text-xs text-stone-dark">
        <Printer className="size-3.5" aria-hidden /> „Gedruckt“ verschiebt die Datei in den Ordner des heutigen Drucktages und markiert sie als fertig.
      </p>
    </div>
  );
}

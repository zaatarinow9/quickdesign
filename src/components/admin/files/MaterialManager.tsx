"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { movePrintMaterial, removePrintMaterial, savePrintMaterial } from "@/app/admin/file-actions";
import { useFeedback } from "@/components/admin/feedback";
import type { PrintKind, PrintMaterial } from "@/lib/files/shared";

/** Materialliste für „Heute drucken“ pflegen: hinzufügen, umbenennen, sortieren, entfernen */
export function MaterialManager({ materials, kind = "druck" }: { materials: PrintMaterial[]; kind?: PrintKind }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [edit, setEdit] = useState<{ id?: string; name: string; description: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () => {
    if (!edit) return;
    start(async () => {
      const r = await savePrintMaterial({ ...edit, kind });
      if (r.error) return toast(r.error, { tone: "error" });
      toast(r.ok ?? "Gespeichert.");
      setEdit(null);
      router.refresh();
    });
  };

  const form = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid gap-2 rounded-2xl bg-ink/[0.03] p-3 sm:grid-cols-[1fr_1.4fr_auto]"
    >
      <input autoFocus required maxLength={80} className="adm-input" placeholder={kind === "3d" ? "Name, z. B. PLA Silk Gold" : "Name, z. B. Lochfolie (One Way Vision)"} value={edit?.name ?? ""} onChange={(e) => setEdit((x) => x && { ...x, name: e.target.value })} />
      <input maxLength={200} className="adm-input" placeholder="Kurzbeschreibung (optional)" value={edit?.description ?? ""} onChange={(e) => setEdit((x) => x && { ...x, description: e.target.value })} />
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Check className="size-4" aria-hidden /> Speichern
        </button>
        <button type="button" onClick={() => setEdit(null)} className="grid size-10 place-items-center rounded-xl ring-1 ring-ink/10 hover:bg-ink/[0.04]" aria-label="Abbrechen">
          <X className="size-4" />
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-2 p-4 sm:p-5">
      <ul className="divide-y divide-ink/[0.05]">
        {materials.map((m, i) =>
          edit?.id === m.id ? (
            <li key={m.id} className="py-2">
              {form}
            </li>
          ) : (
            <li key={m.id} className="flex items-center gap-2 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{m.name}</span>
                {m.description ? <span className="block truncate text-xs text-stone-dark">{m.description}</span> : null}
              </span>
              <button type="button" disabled={!i || pending} onClick={() => start(async () => { await movePrintMaterial({ id: m.id, dir: -1, kind }); router.refresh(); })} className="grid size-8 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.05] disabled:opacity-25" aria-label="Nach oben">
                <ArrowUp className="size-4" />
              </button>
              <button type="button" disabled={i === materials.length - 1 || pending} onClick={() => start(async () => { await movePrintMaterial({ id: m.id, dir: 1, kind }); router.refresh(); })} className="grid size-8 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.05] disabled:opacity-25" aria-label="Nach unten">
                <ArrowDown className="size-4" />
              </button>
              <button type="button" onClick={() => setEdit({ id: m.id, name: m.name, description: m.description ?? "" })} className="grid size-8 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.05]" aria-label="Bearbeiten">
                <Pencil className="size-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  const c = await confirm({ title: `„${m.name}“ entfernen?`, text: "Es steht dann nicht mehr zur Auswahl. Bereits zugeordnete Dateien behalten die Angabe.", confirm: "Entfernen" });
                  if (!c.ok) return;
                  const r = await removePrintMaterial(m.id);
                  toast(r.error ?? r.ok ?? "Entfernt.", { tone: r.error ? "error" : "ok" });
                  router.refresh();
                }}
                className="grid size-8 place-items-center rounded-lg text-stone-dark hover:bg-red-50 hover:text-red-600"
                aria-label="Entfernen"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ),
        )}
      </ul>
      {edit && !edit.id ? (
        form
      ) : (
        <button type="button" onClick={() => setEdit({ name: "", description: "" })} className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-accent ring-1 ring-accent/25 hover:bg-accent/[0.05]">
          <Plus className="size-4" aria-hidden /> Material hinzufügen
        </button>
      )}
    </div>
  );
}

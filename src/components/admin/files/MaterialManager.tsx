"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Palette, Pencil, Plus, Trash2, X } from "lucide-react";
import { movePrintMaterial, removePrintMaterial, savePrintMaterial, savePrintMaterialColors } from "@/app/admin/file-actions";
import { ColorSwatch } from "./ColorSwatch";
import { useFeedback } from "@/components/admin/feedback";
import { isHexColor, type MaterialColor, type PrintKind, type PrintMaterial } from "@/lib/files/shared";

/** Materialliste für „Heute drucken“ pflegen: hinzufügen, umbenennen, sortieren, entfernen */
export function MaterialManager({ materials, kind = "druck" }: { materials: PrintMaterial[]; kind?: PrintKind }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [edit, setEdit] = useState<{ id?: string; name: string; description: string } | null>(null);
  const [pending, start] = useTransition();
  const [colorsOpen, setColorsOpen] = useState<string | null>(null);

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
            <li key={m.id} className="py-2.5">
              <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{m.name}</span>
                {m.description ? <span className="block truncate text-xs text-stone-dark">{m.description}</span> : null}
              </span>
              {(
                <button
                  type="button"
                  onClick={() => setColorsOpen((x) => (x === m.id ? null : m.id))}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-ink/[0.05] ${colorsOpen === m.id ? "bg-accent/10 text-accent" : "text-stone-dark"}`}
                  aria-label="Farben"
                >
                  {m.colors?.length ? (
                    <span className="flex -space-x-1">
                      {m.colors.slice(0, 6).map((c) => (
                        <ColorSwatch key={c.name} color={c} className="size-3.5 ring-2 ring-white" />
                      ))}
                    </span>
                  ) : (
                    <Palette className="size-4" aria-hidden />
                  )}
                  {m.colors?.length ? m.colors.length : "Farben"}
                </button>
              )}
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
              </div>
              {colorsOpen === m.id ? <ColorEditor material={m} /> : null}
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

const HEX_RE = /^#?[0-9a-f]{6}$/i;

/** Farben eines 3D-Materials: Liste mit Farbpunkt, hinzufügen per HEX-Code, entfernen */
function ColorEditor({ material }: { material: PrintMaterial }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [colors, setColors] = useState<MaterialColor[]>(material.colors ?? []);
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#");
  const [clear, setClear] = useState(false);
  const [pending, start] = useTransition();

  const norm = (h: string) => "#" + h.replace(/^#/, "").toUpperCase();
  const hexOk = clear || HEX_RE.test(hex.trim());
  const preview: MaterialColor = { name: name || "Neu", hex: clear ? "transparent" : hexOk ? norm(hex.trim()) : "#FFFFFF" };

  const store = (next: MaterialColor[], msg: string) =>
    start(async () => {
      const r = await savePrintMaterialColors({ id: material.id, colors: next });
      if (r.error) return toast(r.error, { tone: "error" });
      setColors(next);
      toast(msg);
      router.refresh();
    });

  const add = () => {
    const n = name.trim();
    if (!n) return toast("Bitte einen Farbnamen eingeben.", { tone: "error" });
    if (!hexOk) return toast("HEX-Code im Format #RRGGBB, z. B. #E53935.", { tone: "error" });
    const c: MaterialColor = { name: n, hex: clear ? "transparent" : norm(hex.trim()) };
    if (!isHexColor(c.hex)) return toast("Ungültiger HEX-Code.", { tone: "error" });
    store([...colors, c], `„${n}“ hinzugefügt.`);
    setName("");
    setHex("#");
    setClear(false);
  };

  return (
    <div className="mt-2.5 space-y-3 rounded-2xl bg-ink/[0.03] p-3">
      <div className="flex flex-wrap gap-1.5">
        {colors.length ? (
          colors.map((c, i) => (
            <span key={c.name} className="inline-flex items-center gap-1.5 rounded-full bg-white py-1 pl-1.5 pr-1 text-xs font-medium ring-1 ring-ink/10">
              <ColorSwatch color={c} className="size-4" />
              {c.name}
              <span className="font-mono text-[0.65rem] text-stone-dark">{c.hex === "transparent" ? "" : c.hex}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => store(colors.filter((_, j) => j !== i), `„${c.name}“ entfernt.`)}
                className="grid size-5 place-items-center rounded-full text-stone-dark hover:bg-red-50 hover:text-red-600"
                aria-label={`${c.name} entfernen`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))
        ) : (
          <span className="text-xs text-stone-dark">Noch keine Farben – unten per HEX-Code hinzufügen.</span>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="flex flex-wrap items-center gap-2"
      >
        <ColorSwatch color={preview} className="size-9" />
        <input
          type="color"
          disabled={clear}
          value={hexOk && !clear ? norm(hex.trim()).toLowerCase() : "#ffffff"}
          onChange={(e) => setHex(e.target.value.toUpperCase())}
          className="h-10 w-12 cursor-pointer rounded-xl border-0 bg-transparent p-0 disabled:opacity-30"
          aria-label="Farbe auswählen"
        />
        <input
          maxLength={7}
          disabled={clear}
          className="adm-input w-28 font-mono uppercase"
          placeholder="#RRGGBB"
          value={clear ? "" : hex}
          onChange={(e) => setHex(e.target.value)}
          aria-label="HEX-Code"
        />
        <input maxLength={24} className="adm-input min-w-0 flex-1" placeholder="Farbname, z. B. Grün" value={name} onChange={(e) => setName(e.target.value)} aria-label="Farbname" />
        <label className="inline-flex items-center gap-1.5 text-xs text-stone-dark">
          <input type="checkbox" checked={clear} onChange={(e) => setClear(e.target.checked)} /> transparent
        </label>
        <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Plus className="size-4" aria-hidden /> Farbe
        </button>
      </form>
    </div>
  );
}

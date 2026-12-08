"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Layers, Loader2 } from "lucide-react";
import type { PrintMaterial } from "@/lib/files/shared";
import { cn } from "@/lib/utils";

/**
 * Abfrage „Was soll gedruckt werden?“ – große Kacheln, Pfeiltasten wählen, Enter bestätigt, ESC = später.
 * Wird nach dem Hochladen in „Heute drucken“ und beim Ändern in der Warteschlange gezeigt.
 */
export function MaterialPicker({
  materials,
  count,
  current,
  onPick,
  onClose,
}: {
  materials: PrintMaterial[];
  count: number;
  current?: string | null;
  onPick: (material: string | null) => Promise<void> | void;
  onClose: () => void;
}) {
  const start = Math.max(0, materials.findIndex((m) => m.name === current));
  const [sel, setSel] = useState(start);
  const [busy, setBusy] = useState(false);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const pick = async (i: number) => {
    if (busy) return;
    setBusy(true);
    await onPick(i < 0 ? null : materials[i]?.name ?? null);
    setBusy(false);
  };

  useEffect(() => {
    refs.current[sel]?.focus();
  }, [sel]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        setSel((s) => Math.min(materials.length - 1, s + 1));
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        setSel((s) => Math.max(0, s - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        void pick(sel);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  return createPortal(
    <div className="qd-fade-in fixed inset-0 z-[100] grid place-items-end bg-ink/45 backdrop-blur-[3px] sm:place-items-center sm:p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Material wählen" onMouseDown={(e) => e.stopPropagation()} className="qd-pop-in w-full max-w-lg overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start gap-3 px-6 pb-3 pt-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
            <Layers className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-[1.1rem] font-semibold">Worauf soll gedruckt werden?</h2>
            <p className="mt-0.5 text-sm text-stone-dark">
              {count === 1 ? "Für die hochgeladene Datei" : `Für ${count} Dateien`} – Pfeiltasten wählen, <kbd className="rounded bg-ink/[0.06] px-1.5 text-xs">Enter</kbd> bestätigt.
            </p>
          </div>
        </div>
        <div className="max-h-[60vh] space-y-2 overflow-y-auto px-4 pb-4 pt-1 sm:px-6">
          {materials.map((m, i) => (
            <button
              key={m.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              disabled={busy}
              onClick={() => void pick(i)}
              onFocus={() => setSel(i)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left outline-none transition",
                sel === i ? "border-accent bg-accent/[0.06] ring-2 ring-accent/30" : "border-ink/10 hover:border-ink/25 hover:bg-ink/[0.02]",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{m.name}</span>
                {m.description ? <span className="block text-xs text-stone-dark">{m.description}</span> : null}
              </span>
              {busy && sel === i ? <Loader2 className="size-4 animate-spin text-accent" aria-hidden /> : current === m.name ? <Check className="size-4 text-accent" aria-hidden /> : null}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 border-t border-ink/[0.07]">
          <button type="button" onClick={onClose} className="h-12 text-[0.95rem] font-medium text-stone-dark hover:bg-ink/[0.03]">
            Später
          </button>
          <button type="button" disabled={busy} onClick={() => void pick(-1)} className="h-12 border-l border-ink/[0.07] text-[0.95rem] font-medium text-stone-dark hover:bg-ink/[0.03]">
            Ohne Angabe
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

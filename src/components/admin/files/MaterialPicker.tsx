"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, Layers, Loader2, Minus, Palette, Plus } from "lucide-react";
import { COLOR_SEP, type PrintMaterial } from "@/lib/files/shared";
import { ColorSwatch } from "./ColorSwatch";
import { cn } from "@/lib/utils";

/**
 * Abfrage „Was soll gedruckt werden?“ – große Kacheln, Pfeiltasten wählen, Enter bestätigt, ESC = später.
 * Wird nach dem Hochladen in „Heute drucken“ und beim Ändern in der Warteschlange gezeigt.
 */
export function MaterialPicker({
  materials,
  count,
  current,
  currentQty,
  onPick,
  onClose,
}: {
  materials: PrintMaterial[];
  count: number;
  current?: string | null;
  currentQty?: number | null;
  /** Material (null = ohne Angabe) und Stückzahl */
  onPick: (material: string | null, qty: number) => Promise<void> | void;
  onClose: () => void;
}) {
  const curMat = current?.includes(COLOR_SEP) ? current.slice(0, current.lastIndexOf(COLOR_SEP)) : current;
  const curColor = current?.includes(COLOR_SEP) ? current.slice(current.lastIndexOf(COLOR_SEP) + COLOR_SEP.length) : null;
  const start = Math.max(0, materials.findIndex((m) => m.name === curMat));
  const [sel, setSel] = useState(start);
  const [busy, setBusy] = useState(false);
  const [qty, setQty] = useState(String(Math.max(1, currentQty ?? 1)));
  const qtyNum = Math.min(9999, Math.max(1, Math.floor(Number(qty)) || 1));
  /** Zweiter Schritt: Farbe des gewählten Materials */
  const [colorStep, setColorStep] = useState<number | null>(null);
  const [csel, setCsel] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const crefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stepMat = colorStep === null ? null : materials[colorStep];
  const colors = stepMat?.colors ?? [];

  const finish = async (value: string | null) => {
    if (busy) return;
    setBusy(true);
    await onPick(value, qtyNum);
    setBusy(false);
  };

  const pick = async (i: number) => {
    if (i < 0) return finish(null);
    const m = materials[i];
    if (!m) return;
    if (m.colors?.length) {
      setColorStep(i);
      setCsel(Math.max(0, m.name === curMat ? m.colors.findIndex((c) => c.name === curColor) : 0));
      return;
    }
    return finish(m.name);
  };

  const pickColor = (j: number) => {
    if (!stepMat) return;
    const c = colors[j];
    return finish(c ? `${stepMat.name}${COLOR_SEP}${c.name}` : stepMat.name);
  };

  useEffect(() => {
    if (colorStep === null) refs.current[sel]?.focus();
    else crefs.current[csel]?.focus();
  }, [sel, csel, colorStep]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.tagName === "INPUT") {
        if (e.key === "Enter") {
          e.preventDefault();
          void (colorStep !== null ? pickColor(csel) : pick(sel));
        } else if (e.key === "Escape") {
          e.preventDefault();
          (e.target as HTMLElement).blur();
        }
        return;
      }
      if (colorStep !== null) {
        const cols = 5;
        const max = colors.length - 1;
        if (e.key === "Escape" || e.key === "Backspace") {
          e.preventDefault();
          setColorStep(null);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          setCsel((s) => Math.min(max, s + 1));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          setCsel((s) => Math.max(0, s - 1));
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setCsel((s) => Math.min(max, s + cols));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setCsel((s) => Math.max(0, s - cols));
        } else if (e.key === "Enter") {
          e.preventDefault();
          void pickColor(csel);
        }
        return;
      }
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
        <div className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-2xl bg-ink/[0.035] px-4 py-2.5 sm:mx-6">
          <span className="text-sm font-semibold">Stückzahl</span>
          <span className="flex items-center gap-1">
            <button type="button" tabIndex={-1} onClick={() => setQty(String(Math.max(1, qtyNum - 1)))} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-ink/10 hover:bg-ink/[0.03]" aria-label="Weniger">
              <Minus className="size-4" />
            </button>
            <input
              inputMode="numeric"
              value={qty}
              onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 4))}
              onBlur={() => setQty(String(qtyNum))}
              onFocus={(e) => e.target.select()}
              className="h-9 w-16 rounded-xl bg-white text-center text-base font-semibold tabular-nums ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-accent/40"
              aria-label="Stückzahl"
            />
            <button type="button" tabIndex={-1} onClick={() => setQty(String(Math.min(9999, qtyNum + 1)))} className="grid size-9 place-items-center rounded-xl bg-white ring-1 ring-ink/10 hover:bg-ink/[0.03]" aria-label="Mehr">
              <Plus className="size-4" />
            </button>
          </span>
        </div>
        {stepMat ? (
          <>
            <div className="px-4 pb-2 sm:px-6">
              <button type="button" onClick={() => setColorStep(null)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-stone-dark hover:bg-ink/[0.04]">
                <ArrowLeft className="size-4" aria-hidden /> {stepMat.name}
              </button>
              <p className="mt-1 flex items-center gap-1.5 px-2 text-sm font-semibold">
                <Palette className="size-4 text-accent" aria-hidden /> Welche Farbe?
              </p>
            </div>
            <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto px-4 pb-4 sm:grid-cols-5 sm:px-6">
              {colors.map((c, j) => (
                <button
                  key={c.name}
                  ref={(el) => {
                    crefs.current[j] = el;
                  }}
                  type="button"
                  disabled={busy}
                  onClick={() => void pickColor(j)}
                  onFocus={() => setCsel(j)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 text-xs font-medium outline-none transition",
                    csel === j ? "border-accent bg-accent/[0.06] ring-2 ring-accent/30" : "border-ink/10 hover:border-ink/25 hover:bg-ink/[0.02]",
                  )}
                >
                  <ColorSwatch color={c} className="size-9" />
                  <span className="max-w-full truncate">{c.name}</span>
                  {busy && csel === j ? <Loader2 className="size-3.5 animate-spin text-accent" aria-hidden /> : null}
                </button>
              ))}
            </div>
          </>
        ) : (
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
                {m.colors?.length ? (
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    {m.colors.map((c) => (
                      <ColorSwatch key={c.name} color={c} className="size-3.5" />
                    ))}
                  </span>
                ) : null}
              </span>
              {busy && sel === i ? <Loader2 className="size-4 animate-spin text-accent" aria-hidden /> : curMat === m.name ? <Check className="size-4 text-accent" aria-hidden /> : null}
            </button>
          ))}
        </div>
        )}
        <div className="grid grid-cols-2 border-t border-ink/[0.07]">
          <button type="button" onClick={onClose} className="h-12 text-[0.95rem] font-medium text-stone-dark hover:bg-ink/[0.03]">
            Später
          </button>
          <button type="button" disabled={busy} onClick={() => void (stepMat ? pickColor(-1) : pick(-1))} className="h-12 border-l border-ink/[0.07] text-[0.95rem] font-medium text-stone-dark hover:bg-ink/[0.03]">
            {stepMat ? "Ohne Farbe" : "Ohne Angabe"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

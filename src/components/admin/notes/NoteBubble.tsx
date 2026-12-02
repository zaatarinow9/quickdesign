"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { StickyNote, X } from "lucide-react";
import type { Note } from "@/lib/notes/server";
import { cn } from "@/lib/utils";
import { Notes } from "./Notes";

type Corner = "br" | "bl" | "tr" | "tl";
const KEY = "qd:note-bubble";
const listeners = new Set<() => void>();
const readCorner = (): Corner => {
  try {
    const v = localStorage.getItem(KEY);
    return v === "bl" || v === "tr" || v === "tl" ? v : "br";
  } catch {
    return "br";
  }
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const saveCorner = (c: Corner) => {
  try {
    localStorage.setItem(KEY, c);
  } catch {
    /* privat */
  }
  listeners.forEach((l) => l());
};

/**
 * Merkzettel als schwebende Blase – auf allen Seiten der Verwaltung.
 *  - Klick oder Taste N: Merkzettel öffnen, sofort tippen
 *  - Zähler offener Punkte; pulsiert, wenn etwas fällig/überfällig ist
 *  - in jede Ecke ziehbar (merkt sich die Position); weicht der laufenden Stoppuhr aus
 */
export function NoteBubble({ notes, timerRunning }: { notes: Note[]; timerRunning: boolean }) {
  const path = usePathname();
  const corner = useSyncExternalStore(subscribe, readCorner, () => "br" as Corner);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const openList = notes.filter((n) => !n.done);
  const due = openList.filter((n) => n.due_at && Date.parse(n.due_at) <= now + 30 * 60_000);
  const overdue = due.some((n) => Date.parse(n.due_at!) < now);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const focusInput = useCallback(() => {
    requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>("input:not([type=datetime-local])")?.focus());
  }, []);

  // Taste N (außer beim Tippen) öffnet den Merkzettel, Esc schließt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        return;
      }
      if (e.key.toLowerCase() !== "n" || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (document.querySelector("[role=dialog]")) return;
      e.preventDefault();
      setOpen(true);
      focusInput();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, focusInput]);

  // Klick außerhalb schließt
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || (t as HTMLElement).closest?.("[data-note-bubble]")) return;
      if ((t as HTMLElement).closest?.("[role=dialog]")) return;
      setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  // auf der Startseite ist der Merkzettel ohnehin sichtbar
  if (path === "/admin") return null;

  const right = corner === "br" || corner === "tr";
  const bottom = corner === "br" || corner === "bl";
  // der Stoppuhr unten rechts ausweichen
  const lift = timerRunning && corner === "br";
  const pos = drag
    ? { left: drag.x - 28, top: drag.y - 28 }
    : {
        [right ? "right" : "left"]: 16,
        [bottom ? "bottom" : "top"]: bottom ? (lift ? 84 : 16) : 84,
      };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 6) {
      s.moved = true;
      setOpen(false);
    }
    if (s.moved) setDrag({ x: e.clientX, y: e.clientY });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) {
      setOpen((o) => {
        if (!o) focusInput();
        return !o;
      });
      return;
    }
    // in die nächste Ecke einrasten
    const r = e.clientX > window.innerWidth / 2;
    const b = e.clientY > window.innerHeight / 2;
    saveCorner(`${b ? "b" : "t"}${r ? "r" : "l"}` as Corner);
    setDrag(null);
  };

  return (
    <>
      {open ? (
        <div
          ref={panel}
          className="qd-pop-in fixed z-[64] flex max-h-[min(70vh,560px)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(11,11,12,0.55)] ring-1 ring-amber-300/60 print:hidden"
          style={{
            [right ? "right" : "left"]: 16,
            [bottom ? "bottom" : "top"]: bottom ? (lift ? 84 : 16) + 68 : 84 + 68,
          }}
          role="dialog"
          aria-label="Merkzettel"
        >
          <div className="overflow-y-auto [&>section]:rounded-none [&>section]:ring-0">
            <Notes notes={notes} />
          </div>
          <p className="border-t border-amber-200/70 bg-[#fff6d6] px-4 py-1.5 text-[0.68rem] text-stone-dark">
            Taste <kbd className="rounded bg-white px-1 font-semibold ring-1 ring-amber-200">N</kbd> öffnet den Merkzettel überall · Blase in jede Ecke ziehbar
          </p>
        </div>
      ) : null}

      <button
        type="button"
        data-note-bubble
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
        }}
        style={pos}
        className={cn(
          "group fixed z-[66] grid size-14 touch-none select-none place-items-center rounded-full text-ink shadow-[0_12px_30px_-8px_rgba(180,120,0,0.55)] ring-1 ring-amber-300/80 transition-[transform,box-shadow] print:hidden",
          drag ? "scale-110 cursor-grabbing" : "cursor-pointer hover:scale-105 active:scale-95",
          open ? "bg-ink text-white ring-ink" : "bg-gradient-to-br from-[#ffe27a] via-[#ffd23f] to-[#ffb703]",
        )}
        aria-label={`Merkzettel${openList.length ? ` (${openList.length} offen)` : ""} – Taste N`}
        title="Merkzettel (Taste N)"
      >
        {due.length && !open ? <span className={cn("absolute inset-0 animate-ping rounded-full", overdue ? "bg-red-500/40" : "bg-amber-400/50")} /> : null}
        {open ? <X className="relative size-6" /> : <StickyNote className="relative size-6 transition group-hover:-rotate-6" />}
        {openList.length && !open ? (
          <span className={cn("absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold text-white ring-2 ring-white", overdue ? "bg-red-600" : due.length ? "bg-accent" : "bg-ink")}>
            {openList.length > 99 ? "99+" : openList.length}
          </span>
        ) : null}
      </button>
    </>
  );
}

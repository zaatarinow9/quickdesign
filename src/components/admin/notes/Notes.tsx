"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, BellRing, CalendarClock, Check, ChevronDown, StickyNote, Trash2, X } from "lucide-react";
import { addNote, clearDoneNotes, deleteNote, reorderNotes, updateNote } from "@/app/admin/note-actions";
import type { Note } from "@/lib/notes/server";
import { cn } from "@/lib/utils";

const fmtDue = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(Date.now() + 864e5);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  if (same(d, today)) return `Heute ${time}`;
  if (same(d, tomorrow)) return `Morgen ${time}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${time}`;
};
/** ISO → Wert für <input type="datetime-local"> (Ortszeit) */
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/**
 * Merkzettel: Titel eintippen + Enter – fertig. Abhaken, Reihenfolge, optional Frist.
 * Nur für die angemeldete Person; offene Punkte werden alle 3 Std. per Push erinnert.
 */
export function Notes({ notes }: { notes: Note[] }) {
  const [list, setList] = useState(notes);
  const [seen, setSeen] = useState(notes);
  if (notes !== seen) {
    setSeen(notes);
    setList(notes);
  }
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [dueFor, setDueFor] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [, start] = useTransition();
  const open = list.filter((n) => !n.done);
  const done = list.filter((n) => n.done);
  const [now] = useState(() => Date.now());

  const add = () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    const temp: Note = { id: `tmp-${Math.random()}`, title: t, done: false, done_at: null, due_at: null, sort: -1, created_at: new Date().toISOString() };
    setList((l) => [temp, ...l]);
    start(async () => void (await addNote(t)));
  };
  const patch = (id: string, p: Partial<Note>, server: Parameters<typeof updateNote>[1]) => {
    setList((l) => l.map((n) => (n.id === id ? { ...n, ...p } : n)));
    start(async () => void (await updateNote(id, server)));
  };
  const move = (id: string, dir: -1 | 1) => {
    const ids = open.map((n) => n.id);
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const byId = new Map(list.map((n) => [n.id, n]));
    setList([...ids.map((x) => byId.get(x)!), ...done]);
    start(async () => void (await reorderNotes(ids.filter((x) => !x.startsWith("tmp-")))));
  };

  return (
    <section id="merkzettel" className="scroll-mt-24 overflow-hidden rounded-2xl bg-[#fffbea] ring-1 ring-amber-200/70">
      <header className="flex items-center gap-2.5 px-4 pb-2 pt-3.5">
        <span className="grid size-8 place-items-center rounded-xl bg-amber-400/90 text-ink">
          <StickyNote className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[0.95rem] font-semibold">Merkzettel</h2>
          <p className="flex items-center gap-1 text-xs text-stone-dark">
            <BellRing className="size-3" aria-hidden /> nur für dich · Erinnerung alle 3 Std., solange etwas offen ist
          </p>
        </div>
        {open.length ? <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white tabular-nums">{open.length}</span> : null}
      </header>
      <form
        className="px-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Was darf ich nicht vergessen? + Enter"
          maxLength={300}
          className="h-11 w-full rounded-xl bg-white px-3.5 text-sm shadow-sm outline-none ring-1 ring-amber-200 placeholder:text-stone-dark/70 focus:ring-2 focus:ring-amber-400"
        />
      </form>
      <ul className="px-2 pb-2">
        {open.map((n, i) => {
          const overdue = !!n.due_at && Date.parse(n.due_at) < now;
          return (
            <li key={n.id} className="group rounded-xl px-1.5 py-1 hover:bg-white/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Erledigt"
                  onClick={() => patch(n.id, { done: true, done_at: new Date().toISOString() }, { done: true })}
                  className="grid size-6 shrink-0 place-items-center rounded-full ring-2 ring-ink/25 transition hover:bg-emerald-500 hover:ring-emerald-500"
                >
                  <Check className="size-3.5 text-white opacity-0 group-hover:opacity-100" aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  {editing === n.id ? (
                    <input
                      autoFocus
                      defaultValue={n.title}
                      onBlur={(e) => {
                        setEditing(null);
                        const v = e.target.value.trim();
                        if (v && v !== n.title) patch(n.id, { title: v }, { title: v });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.key === "Escape") setEditing(null);
                      }}
                      className="h-8 w-full rounded-lg bg-white px-2 text-sm outline-none ring-1 ring-amber-300"
                    />
                  ) : (
                    <button type="button" onClick={() => !n.id.startsWith("tmp-") && setEditing(n.id)} className="block w-full truncate py-1 text-left text-sm font-medium">
                      {n.title}
                    </button>
                  )}
                  {n.due_at ? (
                    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold", overdue ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800")}>
                      <CalendarClock className="size-3" aria-hidden />
                      {overdue ? "Überfällig · " : ""}
                      {fmtDue(n.due_at)}
                    </span>
                  ) : null}
                </div>
                <span className="flex shrink-0 items-center opacity-0 transition group-hover:opacity-100 max-sm:opacity-100">
                  <button type="button" disabled={i === 0} onClick={() => move(n.id, -1)} className="grid size-7 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.06] disabled:opacity-30" aria-label="Nach oben">
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button type="button" disabled={i === open.length - 1} onClick={() => move(n.id, 1)} className="grid size-7 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.06] disabled:opacity-30" aria-label="Nach unten">
                    <ArrowDown className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => setDueFor(dueFor === n.id ? null : n.id)} className={cn("grid size-7 place-items-center rounded-lg hover:bg-ink/[0.06]", n.due_at ? "text-amber-700" : "text-stone-dark")} aria-label="Frist">
                    <CalendarClock className="size-3.5" />
                  </button>
                  <button type="button" onClick={() => { setList((l) => l.filter((x) => x.id !== n.id)); start(() => deleteNote(n.id)); }} className="grid size-7 place-items-center rounded-lg text-stone-dark hover:bg-red-50 hover:text-red-600" aria-label="Löschen">
                    <Trash2 className="size-3.5" />
                  </button>
                </span>
              </div>
              {dueFor === n.id ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 pb-1 pl-8">
                  <input
                    type="datetime-local"
                    defaultValue={toLocalInput(n.due_at)}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (!v) return;
                      const iso = new Date(v).toISOString();
                      patch(n.id, { due_at: iso }, { dueAt: iso });
                    }}
                    className="h-8 rounded-lg bg-white px-2 text-sm ring-1 ring-amber-300"
                  />
                  {n.due_at ? (
                    <button type="button" onClick={() => patch(n.id, { due_at: null }, { dueAt: null })} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs text-stone-dark hover:bg-ink/[0.06]">
                      <X className="size-3" /> Frist entfernen
                    </button>
                  ) : null}
                  <button type="button" onClick={() => setDueFor(null)} className="h-8 rounded-lg bg-ink px-3 text-xs font-semibold text-white">
                    Fertig
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
        {!open.length ? <li className="px-3 py-3 text-center text-sm text-stone-dark">Alles erledigt 🎉</li> : null}
      </ul>
      {done.length ? (
        <div className="border-t border-amber-200/70 px-2 py-1.5">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setShowDone(!showDone)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-stone-dark hover:bg-ink/[0.05]">
              <ChevronDown className={cn("size-3.5 transition", showDone && "rotate-180")} /> Erledigt ({done.length})
            </button>
            {showDone ? (
              <button type="button" onClick={() => { setList((l) => l.filter((x) => !x.done)); start(() => clearDoneNotes()); }} className="rounded-lg px-2 py-1 text-xs text-stone-dark hover:bg-red-50 hover:text-red-600">
                Erledigte löschen
              </button>
            ) : null}
          </div>
          {showDone ? (
            <ul className="mt-1">
              {done.map((n) => (
                <li key={n.id} className="flex items-center gap-2 rounded-xl px-1.5 py-1">
                  <button type="button" aria-label="Wieder öffnen" onClick={() => patch(n.id, { done: false, done_at: null }, { done: false })} className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                    <Check className="size-3.5" aria-hidden />
                  </button>
                  <span className="min-w-0 flex-1 truncate text-sm text-stone-dark line-through">{n.title}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { BellRing, Download, Loader2, Monitor, Moon, Send, Volume2, X } from "lucide-react";
import { loadPushPrefs, savePushPrefs, sendTestPush } from "@/app/admin/push-actions";
import { useFeedback } from "@/components/admin/feedback";
import { PUSH_CATEGORIES, type PushPrefs } from "@/lib/push/shared";
import { cn } from "@/lib/utils";
import { disablePush, enablePush, pushActiveHere, pushSupported } from "./client";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferredInstall: InstallPrompt | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e as InstallPrompt;
  });
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

/** Einstellungen: Desktop-Benachrichtigungen auf diesem Gerät, Kategorien, Ruhezeit, Ton, als App installieren */
export function PushSettings({ onClose }: { onClose: () => void }) {
  const { toast } = useFeedback();
  const [here, setHere] = useState<boolean | null>(null);
  const [prefs, setPrefs] = useState<(PushPrefs & { devices: number }) | null>(null);
  const [busy, start] = useTransition();
  const [installable, setInstallable] = useState(false);
  const standalone = typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;
  const supported = typeof window !== "undefined" && pushSupported();
  const blocked = supported && Notification.permission === "denied";

  useEffect(() => {
    let alive = true;
    void pushActiveHere().then((v) => alive && setHere(v));
    void loadPushPrefs().then((p) => alive && setPrefs(p));
    const t = setTimeout(() => alive && setInstallable(!!deferredInstall), 0);
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => {
      alive = false;
      clearTimeout(t);
      window.removeEventListener("keydown", k);
    };
  }, [onClose]);

  const save = (next: PushPrefs & { devices: number }) => {
    setPrefs(next);
    start(async () => {
      const r = await savePushPrefs({ categories: next.categories, quietFrom: next.quietFrom, quietTo: next.quietTo, sound: next.sound });
      if (!r.ok) toast(r.error, { tone: "error" });
    });
  };

  const toggleHere = () =>
    start(async () => {
      if (here) {
        await disablePush();
        setHere(false);
        toast("Desktop-Benachrichtigungen auf diesem Gerät aus");
      } else {
        const r = await enablePush();
        if (!r.ok) return toast(r.error ?? "Fehler", { tone: "error" });
        setHere(true);
        setPrefs(await loadPushPrefs());
        toast("Aktiviert – Test wird gesendet …");
        await sendTestPush();
      }
    });

  const quiet = prefs && prefs.quietFrom !== null && prefs.quietTo !== null;

  return (
    <div className="qd-fade-in fixed inset-0 z-[100] grid place-items-end bg-ink/45 backdrop-blur-[3px] sm:place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="qd-pop-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" role="dialog" aria-modal="true" aria-label="Desktop-Benachrichtigungen">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#1b1b1f] via-[#2a1630] to-[#132a38] px-5 pb-5 pt-5 text-white">
          <button type="button" onClick={onClose} className="absolute right-3 top-3 grid size-9 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white" aria-label="Schließen">
            <X className="size-5" />
          </button>
          <span className="grid size-11 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
            <Monitor className="size-5" />
          </span>
          <h2 className="mt-3 text-lg font-semibold">Benachrichtigungen auf dem Computer</h2>
          <p className="mt-1 text-sm text-white/65">Neue Aufgaben, fällige Erinnerungen, Uploads und Anfragen erscheinen als Windows-/Mac-Hinweis – auch wenn die Verwaltung geschlossen ist.</p>
        </div>

        <div className="space-y-5 p-5">
          {!supported ? (
            <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Dieser Browser unterstützt keine Benachrichtigungen. Bitte Chrome, Edge, Opera oder Firefox verwenden.</p>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-ink/[0.035] p-4 ring-1 ring-ink/[0.06]">
              <span className={cn("grid size-10 place-items-center rounded-xl", here ? "bg-emerald-500 text-white" : "bg-ink/[0.07] text-stone-dark")}>
                <BellRing className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Auf diesem Gerät</p>
                <p className="text-xs text-stone-dark">{blocked ? "im Browser blockiert – über das Schloss neben der Adresse erlauben" : here ? `aktiv · ${prefs?.devices ?? 1} Gerät${(prefs?.devices ?? 1) === 1 ? "" : "e"} insgesamt` : "noch nicht aktiviert"}</p>
              </div>
              <button
                type="button"
                disabled={busy || here === null || blocked}
                onClick={toggleHere}
                className={cn("h-9 shrink-0 rounded-xl px-3.5 text-sm font-semibold transition disabled:opacity-50", here ? "bg-ink/[0.06] text-ink hover:bg-ink/10" : "bg-accent text-white hover:brightness-110")}
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : here ? "Ausschalten" : "Aktivieren"}
              </button>
            </div>
          )}

          {prefs ? (
            <>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-dark">Was soll ankommen?</p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {PUSH_CATEGORIES.map((c) => {
                    const on = prefs.categories.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => save({ ...prefs, categories: on ? prefs.categories.filter((x) => x !== c.id) : [...prefs.categories, c.id] })}
                        className={cn("flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left ring-1 transition", on ? "bg-accent/[0.06] ring-accent/40" : "bg-white ring-ink/10 hover:ring-ink/20")}
                      >
                        <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-[5px] ring-2", on ? "bg-accent ring-accent" : "ring-ink/25")}>
                          {on ? <svg viewBox="0 0 12 12" className="size-3 text-white"><path d="M2.5 6.5l2.2 2.2L9.5 3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{c.label}</span>
                          <span className="block text-[0.7rem] text-stone-dark">{c.hint}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="divide-y divide-ink/[0.06] rounded-2xl ring-1 ring-ink/[0.08]">
                <div className="flex items-center gap-3 px-4 py-3">
                  <Moon className="size-4 text-stone-dark" />
                  <span className="flex-1 text-sm font-medium">Ruhezeit</span>
                  {quiet ? (
                    <span className="flex items-center gap-1.5 text-sm">
                      <select value={prefs.quietFrom ?? 20} onChange={(e) => save({ ...prefs, quietFrom: Number(e.target.value) })} className="h-8 rounded-lg bg-ink/[0.04] px-2 text-sm">
                        {HOURS.map((h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                      bis
                      <select value={prefs.quietTo ?? 7} onChange={(e) => save({ ...prefs, quietTo: Number(e.target.value) })} className="h-8 rounded-lg bg-ink/[0.04] px-2 text-sm">
                        {HOURS.map((h) => (
                          <option key={h} value={h}>
                            {String(h).padStart(2, "0")}:00
                          </option>
                        ))}
                      </select>
                    </span>
                  ) : null}
                  <Toggle on={!!quiet} onChange={(v) => save({ ...prefs, quietFrom: v ? 20 : null, quietTo: v ? 7 : null })} label="Ruhezeit" />
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <Volume2 className="size-4 text-stone-dark" />
                  <span className="flex-1 text-sm font-medium">Ton bei geöffneter Verwaltung</span>
                  <Toggle on={prefs.sound} onChange={(v) => save({ ...prefs, sound: v })} label="Ton" />
                </div>
              </div>
            </>
          ) : (
            <div className="grid h-24 place-items-center">
              <Loader2 className="size-5 animate-spin text-stone" />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {here ? (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  start(async () => {
                    const r = await sendTestPush();
                    toast(r.ok ? "Test gesendet – erscheint gleich unten rechts" : r.error, r.ok ? undefined : { tone: "error" });
                  })
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink/[0.05] px-3.5 text-sm font-medium hover:bg-ink/10"
              >
                <Send className="size-4" /> Test senden
              </button>
            ) : null}
            {!standalone ? (
              <button
                type="button"
                onClick={async () => {
                  if (deferredInstall) {
                    await deferredInstall.prompt();
                    deferredInstall = null;
                    setInstallable(false);
                  } else toast("Im Browser-Menü „App installieren“ bzw. „Diese Seite als App installieren“ wählen.");
                }}
                className={cn("inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-medium", installable ? "bg-ink text-white hover:bg-ink/90" : "bg-ink/[0.05] hover:bg-ink/10")}
              >
                <Download className="size-4" /> Als App installieren
              </button>
            ) : (
              <span className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-50 px-3.5 text-sm font-medium text-emerald-800">✓ als App installiert</span>
            )}
          </div>
          <p className="text-[0.72rem] leading-relaxed text-stone-dark">Als App: eigenes Fenster, Symbol in der Taskleiste mit Zähler für neue Hinweise. Benachrichtigungen kommen, solange der Browser läuft (auch im Hintergrund).</p>
        </div>
      </div>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cn("relative h-6 w-10 shrink-0 rounded-full transition", on ? "bg-accent" : "bg-ink/15")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[1.125rem]" : "left-0.5")} />
    </button>
  );
}

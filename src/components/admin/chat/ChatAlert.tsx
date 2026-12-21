"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { BellOff, BellRing, MessageCircle, Siren, X } from "lucide-react";
import { chatIncoming } from "@/app/admin/chat-actions";
import { enablePush, pushActiveHere, pushSupported, swRegistration } from "@/components/admin/push/client";
import { preview, type ChatMessage } from "@/lib/chat/shared";
import { cn } from "@/lib/utils";

type Pop = { id: number; title: string; body: string; url: string; urgent: boolean };

/** lauter, gut hörbarer Ton (dringend: drei Mal) */
function ring(urgent: boolean) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    const notes = urgent ? [988, 1319, 988, 1319, 988, 1319] : [784, 1175];
    notes.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = ac.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.16);
    });
    setTimeout(() => void ac.close(), 1500);
  } catch {
    /* kein Ton möglich */
  }
}

/**
 * Läuft auf jeder Verwaltungsseite:
 *  - neue Chat-Nachricht → Hinweis-Karte oben rechts (bleibt, bis man sie schließt) + Ton + Windows-Hinweis + blinkender Tab-Titel
 *  - solange Desktop-Hinweise auf diesem Computer aus sind → feste Leiste oben (lässt sich nicht wegklicken)
 */
export function ChatAlert({ url, anonKey }: { url: string; anonKey: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const mit = params.get("mit");
  const here = useRef({ pathname, mit });
  useEffect(() => {
    here.current = { pathname, mit };
  }, [pathname, mit]);
  const lastId = useRef(0);
  const shown = useRef(new Set<number>());
  const [pops, setPops] = useState<Pop[]>([]);
  const [perm, setPerm] = useState<"ok" | "off" | "denied" | "unsupported" | null>(null);
  const [busy, setBusy] = useState(false);

  const checkPerm = useCallback(async () => {
    if (!pushSupported()) return setPerm("unsupported");
    if (Notification.permission === "denied") return setPerm("denied");
    setPerm((await pushActiveHere()) ? "ok" : "off");
  }, []);

  const check = useCallback(async () => {
    const r = await chatIncoming(lastId.current).catch(() => null);
    if (!r?.ok) return;
    const first = lastId.current === 0;
    lastId.current = Math.max(lastId.current, r.data.latest);
    if (first) return;
    const fresh = r.data.messages.filter((m: ChatMessage) => !shown.current.has(m.id));
    if (!fresh.length) return;
    const add: Pop[] = [];
    for (const m of fresh) {
      shown.current.add(m.id);
      const who = r.data.names[m.sender_email] ?? m.sender_email;
      const key = m.conv === "all" ? "alle" : m.sender_email;
      // Gespräch ist gerade offen und sichtbar → kein Hinweis nötig
      if (document.visibilityState === "visible" && here.current.pathname === "/admin/chat" && (here.current.mit ?? "alle") === key) continue;
      const p: Pop = { id: m.id, title: `${m.urgent ? "DRINGEND · " : ""}${m.conv === "all" ? `${who} → Alle` : who}`, body: preview(m), url: `/admin/chat?mit=${encodeURIComponent(key)}`, urgent: m.urgent };
      add.push(p);
      // Windows/macOS-Hinweis auch direkt aus der Seite (gleiches Etikett wie der Push → kein doppelter Hinweis)
      if (pushSupported() && Notification.permission === "granted") {
        const reg = await swRegistration()?.catch(() => null);
        await reg
          ?.showNotification(`${m.urgent ? "🔴 " : "💬 "}${p.title}`, { body: p.body, tag: `qd-chat-${m.id}`, requireInteraction: true, icon: "/admin-icon-192.png", badge: "/admin-badge-96.png", data: { url: p.url } })
          .catch(() => null);
      }
    }
    if (!add.length) return;
    ring(add.some((p) => p.urgent));
    setPops((cur) => [...add.reverse(), ...cur].slice(0, 5));
    router.refresh();
  }, [router]);

  useEffect(() => {
    const t0 = setTimeout(() => {
      void checkPerm();
      void check();
    }, 0);
    const iv = setInterval(() => void check(), 15_000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        void check();
        void checkPerm();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    const onMsg = (e: MessageEvent) => (e.data as { category?: string } | null)?.category === "chat" && void check();
    navigator.serviceWorker?.addEventListener("message", onMsg);
    let cleanup = () => {};
    if (url && anonKey) {
      const supabase = createBrowserClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const ch = supabase
        .channel("qd-admin-live")
        .on("broadcast", { event: "changed" }, (msg: { payload?: { t?: string } }) => msg.payload?.t === "staff_chat_messages" && void check())
        .subscribe();
      cleanup = () => void supabase.removeChannel(ch);
    }
    return () => {
      clearTimeout(t0);
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
      cleanup();
    };
  }, [check, checkPerm, url, anonKey]);

  // Tab-Titel blinkt, solange Hinweise offen sind
  useEffect(() => {
    if (!pops.length) return;
    const base = document.title.replace(/^\(\d+\) 💬 /, "");
    let on = false;
    const iv = setInterval(() => {
      on = !on;
      document.title = on ? `(${pops.length}) 💬 ${base}` : base;
    }, 1000);
    return () => {
      clearInterval(iv);
      document.title = base;
    };
  }, [pops.length]);

  return (
    <>
      {perm === "off" || perm === "denied" ? (
        <div className="fixed inset-x-0 top-0 z-[60] flex flex-wrap lg:left-[17rem] items-center gap-x-3 gap-y-1 bg-amber-400 px-4 py-2 text-sm font-medium text-amber-950 shadow print:hidden">
          <BellOff className="size-4 shrink-0" aria-hidden />
          {perm === "off" ? (
            <>
              <span className="flex-1">Desktop-Hinweise sind auf diesem Computer aus – dringende Chat-Nachrichten kommen sonst nicht an.</span>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await enablePush().catch(() => null);
                  setBusy(false);
                  void checkPerm();
                }}
                className="rounded-lg bg-amber-950 px-3 py-1.5 text-white hover:bg-black disabled:opacity-60"
              >
                <BellRing className="mr-1.5 inline size-4" aria-hidden />
                {busy ? "…" : "Jetzt aktivieren"}
              </button>
            </>
          ) : (
            <span className="flex-1">
              Hinweise sind im Browser <b>blockiert</b>: links neben der Adresse auf das Schloss-Symbol klicken → „Benachrichtigungen“ → <b>Zulassen</b> → Seite neu laden.
            </span>
          )}
        </div>
      ) : null}

      {pops.length ? (
        <div className={cn("fixed right-4 z-[70] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 print:hidden", perm === "off" || perm === "denied" ? "top-16" : "top-4")} role="alert" aria-live="assertive">
          {pops.map((p) => (
            <div key={p.id} className={cn("qd-pop flex gap-3 rounded-2xl bg-ink p-3.5 text-white shadow-2xl ring-1 ring-white/10", p.urgent && "ring-2 ring-red-500")}>
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", p.urgent ? "bg-red-500" : "bg-accent")}>
                {p.urgent ? <Siren className="size-5" aria-hidden /> : <MessageCircle className="size-5" aria-hidden />}
              </span>
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  setPops((c) => c.filter((x) => x.id !== p.id));
                  router.push(p.url);
                }}
              >
                <p className="truncate text-sm font-semibold">{p.title}</p>
                <p className="line-clamp-2 text-[0.85rem] text-white/75" dir="auto">
                  {p.body}
                </p>
                <p className="mt-1 text-[0.72rem] font-semibold text-accent">Antworten →</p>
              </button>
              <button type="button" aria-label="Schließen" onClick={() => setPops((c) => c.filter((x) => x.id !== p.id))} className="self-start rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white">
                <X className="size-4" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}

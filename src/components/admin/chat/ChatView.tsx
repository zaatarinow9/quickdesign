"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, Megaphone, Send, Siren, Users } from "lucide-react";
import { pollChat, sendChatMessage } from "@/app/admin/chat-actions";
import { enablePush, pushActiveHere, pushSupported } from "@/components/admin/push/client";
import { Avatar } from "@/components/admin/tasks/TaskBits";
import type { ChatConversation, ChatMessage } from "@/lib/chat/shared";
import type { TeamMember } from "@/lib/tasks/shared";
import { cn } from "@/lib/utils";

const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const day = (iso: string) => {
  const d = new Date(iso);
  const t = new Date();
  const y = new Date(Date.now() - 864e5);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return same(d, t) ? "Heute" : same(d, y) ? "Gestern" : d.toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
};
const short = (iso: string) => (new Date(iso).toDateString() === new Date().toDateString() ? time(iso) : new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }));
const dirOf = (s: string) => (/[\u0590-\u08ff]/.test(s) ? "rtl" : "auto");

export function ChatView({ me, team, conversations: initConvs, activeKey, initial, listFirst }: { me: string; team: TeamMember[]; conversations: ChatConversation[]; activeKey: string; initial: ChatMessage[]; listFirst: boolean }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState(initial);
  const [convs, setConvs] = useState(initConvs);
  const [text, setText] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const active = convs.find((c) => c.key === activeKey) ?? convs[0];
  const nameOf = (email: string) => (email === me ? "Du" : (team.find((m) => m.email === email)?.name ?? email));

  const poll = useCallback(async () => {
    const r = await pollChat(activeKey, lastId.current).catch(() => null);
    if (!r?.ok) return;
    const fresh = r.data.messages.filter((m) => m.id > lastId.current);
    if (fresh.length) {
      lastId.current = fresh.at(-1)!.id;
      setMsgs((cur) => [...cur.filter((m) => m.id > 0 || !fresh.some((f) => f.sender_email === me && f.body === m.body)), ...fresh].filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i));
    }
    setConvs(r.data.conversations.map((c) => (c.key === activeKey ? { ...c, unread: 0 } : c)));
  }, [activeKey, me]);

  // regelmäßig nachsehen (nur wenn sichtbar) + sofort bei einer Push-Nachricht
  useEffect(() => {
    const iv = setInterval(() => {
      if (document.visibilityState === "visible") void poll();
    }, 3000);
    const onVis = () => document.visibilityState === "visible" && void poll();
    document.addEventListener("visibilitychange", onVis);
    const onMsg = (e: MessageEvent) => (e.data as { category?: string } | null)?.category === "chat" && void poll();
    navigator.serviceWorker?.addEventListener("message", onMsg);
    return () => {
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
      navigator.serviceWorker?.removeEventListener("message", onMsg);
    };
  }, [poll]);

  useEffect(() => {
    void pushActiveHere().then(setPushOn);
    input.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setErr(null);
    const temp: ChatMessage = { id: -Date.now(), conv: active.conv, sender_email: me, body, urgent, created_at: new Date().toISOString() };
    setMsgs((m) => [...m, temp]);
    setText("");
    const r = await sendChatMessage({ to: activeKey, body, urgent }).catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      setMsgs((m) => m.filter((x) => x.id !== temp.id));
      setText(body);
      setErr(r && !r.ok ? r.error : "Senden fehlgeschlagen – Internet prüfen.");
      return;
    }
    lastId.current = Math.max(lastId.current, r.data.id);
    setMsgs((m) => m.map((x) => (x.id === temp.id ? r.data : x)));
    setUrgent(false);
    input.current?.focus();
    router.refresh();
  };

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[30rem] overflow-hidden rounded-2xl border border-ink/[0.08] bg-white shadow-sm lg:h-[calc(100dvh-3.5rem)]">
      {/* Gespräche */}
      <aside className={cn("w-full shrink-0 flex-col border-r border-ink/[0.07] bg-[#faf9f7] sm:flex sm:w-72 lg:w-80", listFirst ? "flex" : "hidden sm:flex")}>
        <div className="border-b border-ink/[0.07] px-4 py-4">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-medium tracking-tight">Chat</h1>
          <p className="text-xs text-stone-dark">Jede Nachricht kommt als Desktop-Hinweis an.</p>
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {convs.map((c) => (
            <li key={c.key}>
              <Link
                href={`/admin/chat?mit=${encodeURIComponent(c.key)}`}
                className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", c.key === activeKey ? "bg-ink text-white" : "hover:bg-ink/[0.05]")}
              >
                {c.email ? (
                  <Avatar email={c.email} team={team} size={40} />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white">
                    <Users className="size-5" aria-hidden />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[0.92rem] font-semibold">{c.title}</span>
                    {c.last ? <span className={cn("shrink-0 text-[0.7rem]", c.key === activeKey ? "text-white/60" : "text-stone-dark")}>{short(c.last.created_at)}</span> : null}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("truncate text-[0.8rem]", c.key === activeKey ? "text-white/70" : "text-stone-dark")} dir={c.last ? dirOf(c.last.body) : undefined}>
                      {c.last ? `${c.last.sender_email === me ? "Du: " : c.email ? "" : `${nameOf(c.last.sender_email).split(" ")[0]}: `}${c.last.body}` : c.email ? "Noch keine Nachricht" : "Nachricht an das ganze Team"}
                    </span>
                    {c.unread ? <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[0.7rem] font-bold text-white">{c.unread}</span> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>

      {/* Verlauf */}
      <section className={cn("min-w-0 flex-1 flex-col sm:flex", listFirst ? "hidden" : "flex")}>
        <header className="flex items-center gap-3 border-b border-ink/[0.07] px-4 py-3">
          <Link href="/admin/chat" className="px-1 text-xl text-stone-dark sm:hidden" aria-label="Zurück">
            ‹
          </Link>
          {active.email ? (
            <Avatar email={active.email} team={team} size={36} />
          ) : (
            <span className="grid size-9 place-items-center rounded-full bg-accent text-white">
              <Megaphone className="size-4" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{active.title}</p>
            <p className="truncate text-xs text-stone-dark">{active.email ? "Privates Gespräch" : `${team.length} Personen · alle bekommen jede Nachricht`}</p>
          </div>
        </header>

        {pushOn === false && pushSupported() ? (
          <button
            type="button"
            onClick={async () => {
              const r = await enablePush();
              setPushOn(r.ok);
              if (!r.ok) setErr(r.error ?? null);
            }}
            className="flex items-center gap-2 bg-amber-50 px-4 py-2.5 text-left text-sm text-amber-900 hover:bg-amber-100"
          >
            <BellRing className="size-4 shrink-0" aria-hidden />
            <span>
              <b>Auf diesem Computer sind Desktop-Hinweise aus.</b> Hier klicken und „Zulassen“ wählen – sonst siehst du dringende Nachrichten nicht.
            </span>
          </button>
        ) : null}

        <div ref={scroller} className="flex-1 space-y-1.5 overflow-y-auto bg-[#f4f2ee] px-3 py-4 sm:px-6">
          {!msgs.length ? <p className="py-16 text-center text-sm text-stone-dark">Noch keine Nachrichten. Schreib die erste!</p> : null}
          {msgs.map((m, i) => {
            const mine = m.sender_email === me;
            const d = day(m.created_at);
            const prev = msgs[i - 1];
            const showDay = !prev || day(prev.created_at) !== d;
            const grouped = prev && prev.sender_email === m.sender_email && !showDay && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
            return (
              <div key={m.id}>
                {showDay ? (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-full bg-white px-3 py-1 text-[0.72rem] font-medium text-stone-dark shadow-sm">{d}</span>
                  </div>
                ) : null}
                <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", !grouped && "mt-3")}>
                  {!mine && !active.email ? <span className="w-8 shrink-0">{!grouped ? <Avatar email={m.sender_email} team={team} size={32} /> : null}</span> : null}
                  <div
                    className={cn(
                      "max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm sm:max-w-[65%]",
                      mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-white text-ink",
                      m.urgent && "ring-2 ring-red-500",
                      m.id < 0 && "opacity-60",
                    )}
                  >
                    {!mine && !active.email && !grouped ? <p className="mb-0.5 text-[0.75rem] font-semibold text-accent">{nameOf(m.sender_email)}</p> : null}
                    {m.urgent ? (
                      <p className={cn("mb-1 flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-wide", mine ? "text-red-300" : "text-red-600")}>
                        <Siren className="size-3.5" aria-hidden /> Dringend
                      </p>
                    ) : null}
                    <p className="whitespace-pre-wrap break-words text-[0.93rem] leading-relaxed" dir={dirOf(m.body)}>
                      {m.body}
                    </p>
                    <p className={cn("mt-0.5 text-right text-[0.66rem]", mine ? "text-white/55" : "text-stone-dark")}>{m.id < 0 ? "wird gesendet …" : time(m.created_at)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="border-t border-ink/[0.07] bg-white p-3"
        >
          {err ? <p className="mb-2 text-sm text-red-600">{err}</p> : null}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setUrgent((u) => !u)}
              title="Als dringend markieren"
              aria-pressed={urgent}
              className={cn("grid size-11 shrink-0 place-items-center rounded-xl border transition", urgent ? "border-red-500 bg-red-500 text-white" : "border-ink/10 text-stone-dark hover:bg-ink/[0.04]")}
            >
              <Siren className="size-5" aria-hidden />
            </button>
            <textarea
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send();
                }
              }}
              rows={1}
              maxLength={4000}
              dir="auto"
              placeholder={active.email ? `Nachricht an ${active.title.split(" ")[0]} …` : "Nachricht an alle …"}
              className="max-h-40 min-h-11 flex-1 resize-none rounded-xl border border-ink/10 bg-[#faf9f7] px-3.5 py-2.5 text-[0.95rem] outline-none focus:border-accent focus:bg-white"
              style={{ fieldSizing: "content" } as React.CSSProperties}
            />
            <button type="submit" disabled={!text.trim() || busy} className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:bg-accent/90 disabled:opacity-40" aria-label="Senden">
              <Send className="size-5" aria-hidden />
            </button>
          </div>
          <p className="mt-1.5 px-1 text-[0.7rem] text-stone-dark">
            Enter = senden · Shift+Enter = neue Zeile{urgent ? " · wird als DRINGEND gesendet" : ""}
          </p>
        </form>
      </section>
    </div>
  );
}

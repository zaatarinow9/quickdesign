"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, Check, CheckCheck, CheckCircle2, Info, SmilePlus, Download, Eraser, FileText, FolderOpen, Loader2, Megaphone, MoreVertical, Paperclip, Search, Send, Siren, Trash2, Users, X } from "lucide-react";
import { clearChat, deleteChatMessage, pollChat, reactChat, searchChatFiles, sendChatMessage, sendTestPush, startChatUpload } from "@/app/admin/chat-actions";
import { enablePush, pushActiveHere, pushSupported } from "@/components/admin/push/client";
import { Avatar } from "@/components/admin/tasks/TaskBits";
import { fmtSize, isImage, preview, REACTIONS, type ChatAttachment, type ChatConversation, type ChatMessage, type ChatReaction, type ChatReadState } from "@/lib/chat/shared";
import type { TeamMember } from "@/lib/tasks/shared";
import { cn } from "@/lib/utils";

const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
const day = (iso: string) => {
  const d = new Date(iso);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return same(d, new Date()) ? "Heute" : same(d, new Date(Date.now() - 864e5)) ? "Gestern" : d.toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
};
const short = (iso: string) => (new Date(iso).toDateString() === new Date().toDateString() ? time(iso) : new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }));
const dirOf = (s: string) => (/[\u0590-\u08ff]/.test(s) ? "rtl" : "auto");

/** Anhang, der gerade vorbereitet wird */
type Draft = { id: string; name: string; size: number; type: string; progress: number; key?: string; fileId?: string; error?: string; preview?: string };
type Meta = { reads: ChatReadState[]; reactions: ChatReaction[]; members: string[] };
type SiteFile = { id: string; name: string; size: number; type: string; folder: string; created_at: string };

function putWithProgress(url: string, file: File, contentType: string, onProgress: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(file);
  });
}

export function ChatView({
  me,
  team,
  conversations: initConvs,
  activeKey,
  initial,
  initialMeta,
  listFirst,
  canModerate,
}: {
  me: string;
  team: TeamMember[];
  conversations: ChatConversation[];
  activeKey: string;
  initial: ChatMessage[];
  initialMeta: Meta;
  listFirst: boolean;
  canModerate: boolean;
}) {
  const router = useRouter();
  const [msgs, setMsgs] = useState(initial);
  const [convs, setConvs] = useState(initConvs);
  const [text, setText] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pushOn, setPushOn] = useState<boolean | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [dragging, setDragging] = useState(false);
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msgMenu, setMsgMenu] = useState<number | null>(null);
  const [meta, setMeta] = useState<Meta>(initialMeta);
  const [picking, setPicking] = useState<number | null>(null);
  const [infoFor, setInfoFor] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lastId = useRef(initial.at(-1)?.id ?? 0);
  const firstId = useRef(initial[0]?.id ?? 0);
  const since = useRef(new Date().toISOString());
  const active = convs.find((c) => c.key === activeKey) ?? convs[0];
  const nameOf = (email: string) => (email === me ? "Du" : (team.find((m) => m.email === email)?.name ?? email));

  /** Wer hat Nachricht m gesehen? */
  const seenBy = (id: number) => meta.members.filter((e) => (meta.reads.find((r) => r.email === e)?.last_read_id ?? 0) >= id);
  const reactionsOf = (id: number) => meta.reactions.filter((r) => r.message_id === id);

  const react = async (id: number, emoji: string) => {
    setPicking(null);
    const mine = meta.reactions.find((r) => r.message_id === id && r.user_email === me);
    const next = mine?.emoji === emoji ? null : emoji;
    // sofort anzeigen, Server bestätigt beim nächsten Abgleich
    setMeta((cur) => ({ ...cur, reactions: [...cur.reactions.filter((r) => !(r.message_id === id && r.user_email === me)), ...(next ? [{ message_id: id, user_email: me, emoji: next }] : [])] }));
    const r = await reactChat(id, next).catch(() => null);
    if (!r?.ok) setErr(r && !r.ok ? r.error : "Reaktion fehlgeschlagen.");
  };

  const poll = useCallback(async () => {
    const started = new Date().toISOString();
    const r = await pollChat(activeKey, lastId.current, since.current, firstId.current).catch(() => null);
    if (!r?.ok) return;
    setMeta(r.data.meta);
    since.current = started;
    const fresh = r.data.messages.filter((m) => m.id > lastId.current);
    if (fresh.length) lastId.current = fresh.at(-1)!.id;
    if (fresh.length || r.data.deleted.length) {
      const del = new Set(r.data.deleted);
      setMsgs((cur) => {
        const ids = new Set(cur.map((m) => m.id));
        return [...cur.map((m) => (del.has(m.id) ? { ...m, deleted_at: m.deleted_at ?? started, body: "", attachments: [] } : m)), ...fresh.filter((f) => !ids.has(f.id))];
      });
    }
    setConvs(r.data.conversations.map((c) => (c.key === activeKey ? { ...c, unread: 0 } : c)));
  }, [activeKey]);

  useEffect(() => {
    const iv = setInterval(() => document.visibilityState === "visible" && void poll(), 3000);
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

  /* ---------- Anhänge ---------- */
  const addFiles = async (list: File[]) => {
    if (!list.length) return;
    setErr(null);
    const room = 10 - drafts.length;
    const files = list.slice(0, Math.max(0, room));
    if (!files.length) return setErr("Höchstens 10 Anhänge pro Nachricht.");
    const items: Draft[] = files.map((f) => ({ id: crypto.randomUUID(), name: f.name, size: f.size, type: f.type || "application/octet-stream", progress: 0, preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined }));
    setDrafts((d) => [...d, ...items]);
    const r = await startChatUpload(files.map((f) => ({ name: f.name, size: f.size, type: f.type }))).catch(() => null);
    if (!r?.ok) {
      setDrafts((d) => d.filter((x) => !items.some((i) => i.id === x.id)));
      return setErr(r && !r.ok ? r.error : "Hochladen nicht möglich.");
    }
    await Promise.all(
      files.map(async (f, i) => {
        const it = items[i];
        const up = r.data[i];
        try {
          await putWithProgress(up.url, f, up.contentType, (p) => setDrafts((d) => d.map((x) => (x.id === it.id ? { ...x, progress: p } : x))));
          setDrafts((d) => d.map((x) => (x.id === it.id ? { ...x, progress: 1, key: up.key, type: up.contentType } : x)));
        } catch {
          setDrafts((d) => d.map((x) => (x.id === it.id ? { ...x, error: "Fehlgeschlagen" } : x)));
        }
      }),
    );
  };

  const uploading = drafts.some((d) => !d.error && !d.key && !d.fileId);

  const send = async () => {
    const body = text.trim();
    const ready = drafts.filter((d) => d.key || d.fileId);
    if ((!body && !ready.length) || busy || uploading) return;
    setBusy(true);
    setErr(null);
    const attachments = ready.map((d) => (d.fileId ? { kind: "file" as const, fileId: d.fileId } : { kind: "upload" as const, key: d.key!, name: d.name, type: d.type }));
    const temp: ChatMessage = {
      id: -Date.now(),
      conv: active.conv,
      sender_email: me,
      body,
      urgent,
      created_at: new Date().toISOString(),
      deleted_at: null,
      attachments: ready.map((d) => ({ kind: "file", fileId: "", name: d.name, size: d.size, type: d.type })),
    };
    setMsgs((m) => [...m, temp]);
    setText("");
    const keepDrafts = drafts;
    setDrafts([]);
    const r = await sendChatMessage({ to: activeKey, body, urgent, attachments }).catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      setMsgs((m) => m.filter((x) => x.id !== temp.id));
      setText(body);
      setDrafts(keepDrafts);
      setErr(r && !r.ok ? r.error : "Senden fehlgeschlagen – Internet prüfen.");
      return;
    }
    lastId.current = Math.max(lastId.current, r.data.id);
    setMsgs((m) => m.map((x) => (x.id === temp.id ? r.data : x)));
    setUrgent(false);
    input.current?.focus();
    router.refresh();
  };

  const removeMsg = async (id: number) => {
    setMsgMenu(null);
    if (!confirm("Diese Nachricht für alle löschen?")) return;
    const r = await deleteChatMessage(id).catch(() => null);
    if (!r?.ok) return setErr(r && !r.ok ? r.error : "Löschen fehlgeschlagen.");
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, deleted_at: new Date().toISOString(), body: "", attachments: [] } : x)));
  };

  const clearAll = async () => {
    setMenu(false);
    if (!confirm("Verlauf dieses Gesprächs für dich leeren? Die anderen sehen ihn weiterhin.")) return;
    const r = await clearChat(activeKey).catch(() => null);
    if (!r?.ok) return setErr("Leeren fehlgeschlagen.");
    setMsgs([]);
    router.refresh();
  };

  const testPush = async () => {
    setMenu(false);
    setInfo(null);
    if (!pushOn) {
      const r = await enablePush();
      setPushOn(r.ok);
      if (!r.ok) return setErr(r.error ?? "Hinweise konnten nicht aktiviert werden.");
    }
    const r = await sendTestPush().catch(() => null);
    setInfo(
      r?.ok && r.data.sent
        ? "Test gesendet. Erscheint unten rechts kein Hinweis? → Windows: Einstellungen › System › Benachrichtigungen › Chrome/Opera einschalten und „Nicht stören“ ausschalten."
        : "Dieses Gerät ist noch nicht angemeldet – bitte „Zulassen“ wählen und erneut testen.",
    );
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
              <Link href={`/admin/chat?mit=${encodeURIComponent(c.key)}`} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", c.key === activeKey ? "bg-ink text-white" : "hover:bg-ink/[0.05]")}>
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
                      {c.last ? `${c.last.sender_email === me ? "Du: " : c.email ? "" : `${nameOf(c.last.sender_email).split(" ")[0]}: `}${preview(c.last)}` : c.email ? "Noch keine Nachricht" : "Nachricht an das ganze Team"}
                    </span>
                    {c.unread ? <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[0.7rem] font-bold text-white">{c.unread}</span> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {/* Hinweis-Status dieses Computers */}
        <div className="border-t border-ink/[0.07] p-3">
          <button
            type="button"
            onClick={() => void testPush()}
            className={cn("flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[0.82rem] font-medium transition", pushOn ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "bg-amber-100 text-amber-900 hover:bg-amber-200")}
          >
            {pushOn ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : <BellRing className="size-4 shrink-0" aria-hidden />}
            <span className="flex-1">{pushOn ? "Desktop-Hinweise aktiv" : pushSupported() ? "Desktop-Hinweise aktivieren" : "Browser ohne Hinweise"}</span>
            <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[0.7rem]">Test</span>
          </button>
        </div>
      </aside>

      {/* Verlauf */}
      <section
        className={cn("relative min-w-0 flex-1 flex-col sm:flex", listFirst ? "hidden" : "flex")}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles([...e.dataTransfer.files]);
        }}
      >
        {dragging ? (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-accent/10 backdrop-blur-[1px]">
            <div className="rounded-2xl border-2 border-dashed border-accent bg-white px-8 py-6 text-center font-semibold text-accent shadow-lg">
              <Paperclip className="mx-auto mb-2 size-7" aria-hidden />
              Loslassen zum Anhängen
            </div>
          </div>
        ) : null}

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
          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} className="grid size-9 place-items-center rounded-lg text-stone-dark hover:bg-ink/[0.05]" aria-label="Mehr">
              <MoreVertical className="size-5" />
            </button>
            {menu ? (
              <div className="absolute right-0 top-10 z-30 w-60 overflow-hidden rounded-xl border border-ink/10 bg-white py-1 shadow-xl">
                <button type="button" onClick={() => void testPush()} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm hover:bg-ink/[0.04]">
                  <BellRing className="size-4 text-stone-dark" aria-hidden /> Desktop-Hinweis testen
                </button>
                <button type="button" onClick={() => void clearAll()} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">
                  <Eraser className="size-4" aria-hidden /> Verlauf für mich leeren
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {info ? (
          <div className="flex items-start gap-2 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
            <BellRing className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="flex-1">{info}</span>
            <button type="button" onClick={() => setInfo(null)} aria-label="Schließen">
              <X className="size-4" />
            </button>
          </div>
        ) : null}

        <div ref={scroller} className="flex-1 space-y-1.5 overflow-y-auto bg-[#f4f2ee] px-3 py-4 sm:px-6" onClick={() => (msgMenu !== null || picking !== null) && (setMsgMenu(null), setPicking(null))}>
          {!msgs.length ? <p className="py-16 text-center text-sm text-stone-dark">Noch keine Nachrichten. Schreib die erste – Dateien einfach hier hineinziehen.</p> : null}
          {msgs.map((m, i) => {
            const mine = m.sender_email === me;
            const d = day(m.created_at);
            const prev = msgs[i - 1];
            const showDay = !prev || day(prev.created_at) !== d;
            const grouped = prev && prev.sender_email === m.sender_email && !showDay && new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
            const canDel = m.id > 0 && !m.deleted_at && (mine || canModerate);
            return (
              <div key={m.id}>
                {showDay ? (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-full bg-white px-3 py-1 text-[0.72rem] font-medium text-stone-dark shadow-sm">{d}</span>
                  </div>
                ) : null}
                <div className={cn("group flex items-end gap-2", mine ? "justify-end" : "justify-start", !grouped && "mt-3", reactionsOf(m.id).length > 0 && "mb-4")}>
                  {!mine && !active.email ? <span className="w-8 shrink-0">{!grouped ? <Avatar email={m.sender_email} team={team} size={32} /> : null}</span> : null}
                  {mine && m.id > 0 && !m.deleted_at ? (
                    <MsgTools
                      side="left"
                      picking={picking === m.id}
                      menuOpen={msgMenu === m.id}
                      onPick={() => setPicking(picking === m.id ? null : m.id)}
                      onReact={(e) => void react(m.id, e)}
                      onMenu={() => setMsgMenu(msgMenu === m.id ? null : m.id)}
                      onInfo={() => setInfoFor(m.id)}
                      onDelete={canDel ? () => void removeMsg(m.id) : undefined}
                    />
                  ) : null}
                  <div
                    onDoubleClick={() => m.id > 0 && !m.deleted_at && void react(m.id, "❤️")}
                    className={cn(
                      "relative max-w-[80%] rounded-2xl px-3.5 py-2 shadow-sm sm:max-w-[65%]",
                      mine ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-white text-ink",
                      m.urgent && !m.deleted_at && "ring-2 ring-red-500",
                      m.id < 0 && "opacity-60",
                    )}
                  >
                    {!mine && !active.email && !grouped ? <p className="mb-0.5 text-[0.75rem] font-semibold text-accent">{nameOf(m.sender_email)}</p> : null}
                    {m.deleted_at ? (
                      <p className={cn("text-[0.88rem] italic", mine ? "text-white/60" : "text-stone-dark")}>🚫 Nachricht gelöscht</p>
                    ) : (
                      <>
                        {m.urgent ? (
                          <p className={cn("mb-1 flex items-center gap-1 text-[0.7rem] font-bold uppercase tracking-wide", mine ? "text-red-300" : "text-red-600")}>
                            <Siren className="size-3.5" aria-hidden /> Dringend
                          </p>
                        ) : null}
                        {m.attachments?.length ? <Attachments msg={m} mine={mine} /> : null}
                        {m.body ? (
                          <p className="whitespace-pre-wrap break-words text-[0.93rem] leading-relaxed" dir={dirOf(m.body)}>
                            {m.body}
                          </p>
                        ) : null}
                      </>
                    )}
                    <p className={cn("mt-0.5 flex items-center justify-end gap-1 text-[0.66rem]", mine ? "text-white/55" : "text-stone-dark")}>
                      {m.id < 0 ? "wird gesendet …" : time(m.created_at)}
                      {mine && m.id > 0 && !m.deleted_at ? <Ticks seen={seenBy(m.id).length} total={meta.members.length} onClick={() => setInfoFor(m.id)} /> : null}
                    </p>
                    {reactionsOf(m.id).length ? (
                      <ReactionChips list={reactionsOf(m.id)} me={me} nameOf={nameOf} mine={mine} onToggle={(e) => void react(m.id, e)} />
                    ) : null}
                  </div>
                  {!mine && m.id > 0 && !m.deleted_at ? (
                    <MsgTools
                      side="right"
                      picking={picking === m.id}
                      menuOpen={msgMenu === m.id}
                      onPick={() => setPicking(picking === m.id ? null : m.id)}
                      onReact={(e) => void react(m.id, e)}
                      onMenu={() => setMsgMenu(msgMenu === m.id ? null : m.id)}
                      onDelete={canDel ? () => void removeMsg(m.id) : undefined}
                    />
                  ) : null}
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
          {drafts.length ? (
            <div className="mb-2 flex flex-wrap gap-2">
              {drafts.map((d) => (
                <div key={d.id} className={cn("relative flex w-52 items-center gap-2 overflow-hidden rounded-xl border bg-[#faf9f7] p-2", d.error ? "border-red-300" : "border-ink/10")}>
                  {d.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.preview} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ink/[0.06]">{d.fileId ? <FolderOpen className="size-5 text-accent" /> : <FileText className="size-5 text-stone-dark" />}</span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8rem] font-medium">{d.name}</span>
                    <span className={cn("block text-[0.7rem]", d.error ? "text-red-600" : "text-stone-dark")}>
                      {d.error ?? (d.key || d.fileId ? fmtSize(d.size) : `${Math.round(d.progress * 100)} %`)}
                    </span>
                  </span>
                  <button type="button" onClick={() => setDrafts((x) => x.filter((y) => y.id !== d.id))} className="rounded-md p-1 text-stone-dark hover:bg-ink/[0.06]" aria-label="Entfernen">
                    <X className="size-4" />
                  </button>
                  {!d.key && !d.fileId && !d.error ? <span className="absolute bottom-0 left-0 h-0.5 bg-accent transition-all" style={{ width: `${d.progress * 100}%` }} /> : null}
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex items-end gap-2">
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                void addFiles([...(e.target.files ?? [])]);
                e.target.value = "";
              }}
            />
            <button type="button" onClick={() => fileInput.current?.click()} title="Datei vom Computer anhängen" className="grid size-11 shrink-0 place-items-center rounded-xl border border-ink/10 text-stone-dark hover:bg-ink/[0.04]">
              <Paperclip className="size-5" aria-hidden />
            </button>
            <button type="button" onClick={() => setPicker(true)} title="Datei aus „Dateien“ der Website anhängen" className="grid size-11 shrink-0 place-items-center rounded-xl border border-ink/10 text-stone-dark hover:bg-ink/[0.04]">
              <FolderOpen className="size-5" aria-hidden />
            </button>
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
              onPaste={(e) => {
                const files = [...e.clipboardData.files];
                if (files.length) {
                  e.preventDefault();
                  void addFiles(files);
                }
              }}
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
            <button
              type="submit"
              disabled={(!text.trim() && !drafts.some((d) => d.key || d.fileId)) || busy || uploading}
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white transition hover:bg-accent/90 disabled:opacity-40"
              aria-label="Senden"
            >
              {busy || uploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Send className="size-5" aria-hidden />}
            </button>
          </div>
          <p className="mt-1.5 px-1 text-[0.7rem] text-stone-dark">
            Enter = senden · Shift+Enter = neue Zeile · Dateien hineinziehen oder Bild einfügen (Strg+V){urgent ? " · wird als DRINGEND gesendet" : ""}
          </p>
        </form>
      </section>

      {infoFor !== null ? (
        <SeenInfo
          msg={msgs.find((x) => x.id === infoFor)}
          members={meta.members}
          reads={meta.reads}
          reactions={reactionsOf(infoFor)}
          nameOf={nameOf}
          team={team}
          onClose={() => setInfoFor(null)}
        />
      ) : null}

      {picker ? (
        <SitePicker
          onClose={() => setPicker(false)}
          onPick={(f) => {
            setPicker(false);
            if (drafts.length >= 10 || drafts.some((d) => d.fileId === f.id)) return;
            setDrafts((d) => [...d, { id: crypto.randomUUID(), name: f.name, size: f.size, type: f.type, progress: 1, fileId: f.id }]);
            input.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}

/** Häkchen wie bei WhatsApp: ✓ gesendet · ✓✓ grau = von manchen gesehen · ✓✓ blau = von allen gesehen */
function Ticks({ seen, total, onClick }: { seen: number; total: number; onClick: () => void }) {
  const all = total > 0 && seen >= total;
  const title = all ? (total === 1 ? "Gesehen" : "Von allen gesehen") : seen ? `Gesehen von ${seen} / ${total}` : "Gesendet";
  return (
    <button type="button" onClick={onClick} title={title} aria-label={title} className="inline-flex items-center">
      {seen ? <CheckCheck className={cn("size-3.5", all ? "text-sky-400" : "text-white/60")} strokeWidth={2.5} /> : <Check className="size-3.5" strokeWidth={2.5} />}
    </button>
  );
}

function ReactionChips({ list, me, nameOf, mine, onToggle }: { list: ChatReaction[]; me: string; nameOf: (e: string) => string; mine: boolean; onToggle: (e: string) => void }) {
  const groups = [...new Set(list.map((r) => r.emoji))].map((e) => ({ e, who: list.filter((r) => r.emoji === e) }));
  return (
    <div className={cn("absolute -bottom-4 flex gap-1", mine ? "right-2" : "left-2")}>
      {groups.map(({ e, who }) => {
        const minePick = who.some((r) => r.user_email === me);
        return (
          <button
            key={e}
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              onToggle(e);
            }}
            title={who.map((r) => nameOf(r.user_email)).join(", ")}
            className={cn("qd-pop flex h-6 items-center gap-0.5 rounded-full border bg-white px-1.5 text-[0.8rem] leading-none text-ink shadow-sm transition hover:scale-110", minePick ? "border-accent/50 bg-accent/10" : "border-ink/10")}
          >
            <span>{e}</span>
            {who.length > 1 ? <span className="text-[0.68rem] font-semibold text-stone-dark">{who.length}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function MsgTools({
  side,
  picking,
  menuOpen,
  onPick,
  onReact,
  onMenu,
  onInfo,
  onDelete,
}: {
  side: "left" | "right";
  picking: boolean;
  menuOpen: boolean;
  onPick: () => void;
  onReact: (e: string) => void;
  onMenu: () => void;
  onInfo?: () => void;
  onDelete?: () => void;
}) {
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };
  const visible = picking || menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100";
  return (
    <div className={cn("relative flex shrink-0 items-center gap-0.5 self-center transition", visible, side === "left" ? "flex-row-reverse" : "")}>
      <button type="button" onClick={stop(onPick)} className="grid size-7 place-items-center rounded-full text-stone-dark hover:bg-ink/10" aria-label="Reagieren" title="Reagieren">
        <SmilePlus className="size-4" />
      </button>
      {onInfo || onDelete ? (
        <button type="button" onClick={stop(onMenu)} className="grid size-7 place-items-center rounded-full text-stone-dark hover:bg-ink/10" aria-label="Nachricht-Optionen">
          <MoreVertical className="size-4" />
        </button>
      ) : null}
      {picking ? (
        <div className={cn("qd-pop absolute bottom-9 z-30 flex gap-0.5 rounded-full border border-ink/10 bg-white p-1 shadow-xl", side === "left" ? "right-0" : "left-0")}>
          {REACTIONS.map((e) => (
            <button key={e} type="button" onClick={stop(() => onReact(e))} className="grid size-9 place-items-center rounded-full text-xl transition hover:scale-125 hover:bg-ink/[0.05]">
              {e}
            </button>
          ))}
        </div>
      ) : null}
      {menuOpen ? (
        <div className={cn("absolute bottom-9 z-30 w-48 overflow-hidden rounded-xl border border-ink/10 bg-white py-1 shadow-xl", side === "left" ? "right-0" : "left-0")}>
          {onInfo ? (
            <button type="button" onClick={stop(onInfo)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-ink/[0.04]">
              <Info className="size-4 text-stone-dark" aria-hidden /> Info · Gesehen von
            </button>
          ) : null}
          {onDelete ? (
            <button type="button" onClick={stop(onDelete)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden /> Für alle löschen
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function SeenInfo({
  msg,
  members,
  reads,
  reactions,
  nameOf,
  team,
  onClose,
}: {
  msg?: ChatMessage;
  members: string[];
  reads: ChatReadState[];
  reactions: ChatReaction[];
  nameOf: (e: string) => string;
  team: TeamMember[];
  onClose: () => void;
}) {
  if (!msg) return null;
  const readOf = (e: string) => reads.find((r) => r.email === e);
  const seen = members.filter((e) => (readOf(e)?.last_read_id ?? 0) >= msg.id);
  const open = members.filter((e) => !seen.includes(e));
  const when = (iso?: string) => {
    if (!iso) return "";
    const t = new Date(Math.max(new Date(iso).getTime(), new Date(msg.created_at).getTime()));
    return `${day(t.toISOString())}, ${time(t.toISOString())}`;
  };
  const Row = ({ e, sub }: { e: string; sub?: string }) => (
    <li className="flex items-center gap-3 px-4 py-2">
      <Avatar email={e} team={team} size={34} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{nameOf(e)}</span>
        {sub ? <span className="block text-xs text-stone-dark">{sub}</span> : null}
      </span>
      {reactions.find((r) => r.user_email === e) ? <span className="text-lg">{reactions.find((r) => r.user_email === e)!.emoji}</span> : null}
    </li>
  );
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="qd-pop flex max-h-[80vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink/[0.07] px-4 py-3">
          <p className="font-semibold">Nachricht-Info</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-stone-dark hover:bg-ink/[0.05]" aria-label="Schließen">
            <X className="size-5" />
          </button>
        </div>
        <div className="bg-[#f4f2ee] px-4 py-3">
          <p className="line-clamp-3 rounded-xl bg-ink px-3 py-2 text-sm text-white" dir={dirOf(msg.body)}>
            {preview(msg) || "—"}
          </p>
          <p className="mt-1 text-right text-[0.7rem] text-stone-dark">Gesendet {when(msg.created_at)}</p>
        </div>
        <div className="overflow-y-auto pb-2">
          <p className="flex items-center gap-1.5 px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-sky-600">
            <CheckCheck className="size-4" /> Gesehen · {seen.length}
          </p>
          <ul>{seen.length ? seen.map((e) => <Row key={e} e={e} sub={`zuletzt aktiv im Chat ${when(readOf(e)?.read_at)}`} />) : <li className="px-4 py-2 text-sm text-stone-dark">Noch von niemandem.</li>}</ul>
          {open.length ? (
            <>
              <p className="flex items-center gap-1.5 px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-stone-dark">
                <Check className="size-4" /> Zugestellt, noch nicht gesehen · {open.length}
              </p>
              <ul>
                {open.map((e) => (
                  <Row key={e} e={e} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Attachments({ msg, mine }: { msg: ChatMessage; mine: boolean }) {
  const href = (i: number, view = false) => `/admin/chat/datei/${msg.id}/${i}${view ? "?ansicht=1" : ""}`;
  const pending = msg.id < 0;
  const imgs = msg.attachments.map((a, i) => ({ a, i })).filter(({ a }) => isImage(a));
  const others = msg.attachments.map((a, i) => ({ a, i })).filter(({ a }) => !isImage(a));
  return (
    <div className="mb-1.5 space-y-1.5">
      {imgs.length && !pending ? (
        <div className={cn("grid gap-1", imgs.length > 1 && "grid-cols-2")}>
          {imgs.map(({ a, i }) => (
            <a key={i} href={href(i, true)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-black/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={href(i, true)} alt={a.name} loading="lazy" className="max-h-72 w-full object-cover" />
            </a>
          ))}
        </div>
      ) : null}
      {[...others, ...(pending ? imgs : [])].map(({ a, i }) => (
        <FileChip key={i} a={a} href={pending ? undefined : href(i)} viewHref={pending ? undefined : href(i, true)} mine={mine} />
      ))}
    </div>
  );
}

function FileChip({ a, href, viewHref, mine }: { a: ChatAttachment; href?: string; viewHref?: string; mine: boolean }) {
  const ext = a.name.split(".").pop()?.toUpperCase().slice(0, 4) ?? "";
  return (
    <div className={cn("flex items-center gap-2.5 rounded-xl p-2", mine ? "bg-white/10" : "bg-ink/[0.05]")}>
      <a href={viewHref} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-[0.65rem] font-bold", mine ? "bg-white/15 text-white" : "bg-accent/10 text-accent")}>{ext || <FileText className="size-5" />}</span>
        <span className="min-w-0">
          <span className="block truncate text-[0.85rem] font-medium">{a.name}</span>
          <span className={cn("block text-[0.7rem]", mine ? "text-white/55" : "text-stone-dark")}>
            {fmtSize(a.size)}
            {a.kind === "file" ? " · aus Dateien" : ""}
          </span>
        </span>
      </a>
      {href ? (
        <a href={href} className={cn("grid size-8 shrink-0 place-items-center rounded-lg", mine ? "hover:bg-white/15" : "hover:bg-ink/10")} aria-label="Herunterladen">
          <Download className="size-4" />
        </a>
      ) : null}
    </div>
  );
}

function SitePicker({ onClose, onPick }: { onClose: () => void; onPick: (f: SiteFile) => void }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<SiteFile[] | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await searchChatFiles(q).catch(() => null);
      if (live) setList(r?.ok ? r.data : []);
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-ink/[0.07] p-3">
          <Search className="ml-1 size-4 text-stone-dark" aria-hidden />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Datei aus „Dateien“ suchen (Name, Kunde, Ordner …)" className="flex-1 bg-transparent py-1.5 text-[0.95rem] outline-none" />
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-stone-dark hover:bg-ink/[0.05]" aria-label="Schließen">
            <X className="size-5" />
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto p-2">
          {list === null ? <li className="p-6 text-center text-sm text-stone-dark">Lädt …</li> : null}
          {list?.length === 0 ? <li className="p-6 text-center text-sm text-stone-dark">Nichts gefunden.</li> : null}
          {list?.map((f) => (
            <li key={f.id}>
              <button type="button" onClick={() => onPick(f)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-ink/[0.04]">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/10 text-[0.62rem] font-bold text-accent">{f.name.split(".").pop()?.toUpperCase().slice(0, 4)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{f.name}</span>
                  <span className="block truncate text-xs text-stone-dark">
                    {f.folder || "Ohne Ordner"} · {fmtSize(f.size)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

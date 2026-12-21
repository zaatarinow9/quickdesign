"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { chime, enablePush, pushActiveHere, setBadge, swRegistration } from "./client";

/**
 * Läuft unsichtbar in der Verwaltung: hält das Browser-Abo frisch, spielt bei neuen Hinweisen einen Ton,
 * aktualisiert Glocke und App-Zähler, öffnet Links aus angeklickten Benachrichtigungen.
 */
export function PushRuntime({ unread, sound }: { unread: number; sound: boolean }) {
  const router = useRouter();

  useEffect(() => setBadge(unread), [unread]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void swRegistration()?.catch(() => null);
    // Abo still erneuern (z. B. neue Schlüssel, Browser-Update) – nur wenn bereits erlaubt
    void pushActiveHere().then((on) => {
      if (on) void enablePush().catch(() => null);
    });
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { type?: string; url?: string; category?: string } | null;
      if (d?.type === "qd-push") {
        // Chat hat einen eigenen, lauteren Ton (ChatAlert)
        if (sound && d.category !== "chat" && document.visibilityState === "visible") chime();
        router.refresh();
      } else if (d?.type === "qd-open" && d.url) router.push(d.url);
      else if (d?.type === "qd-resubscribe") void enablePush().catch(() => null);
    };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, [router, sound]);

  return null;
}

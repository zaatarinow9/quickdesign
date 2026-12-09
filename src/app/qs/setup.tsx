"use client";

import { useEffect, useState } from "react";

type Box = { s: string; p: string; t: string; h: string };

function read(): Box | null {
  const q = new URLSearchParams(window.location.hash.slice(1));
  const s = q.get("s") ?? "";
  const h = q.get("h") ?? "";
  if (!s || !/^[\d.]+(:\d+)?$/.test(h)) return null;
  return { s, p: q.get("p") ?? "", t: q.get("t") ?? "WPA", h };
}

function Copy({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => void navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      className="rounded-full bg-neutral-100 px-3 py-1.5 text-sm font-semibold text-neutral-800 active:scale-95"
    >
      {done ? "Kopiert ✓" : "Kopieren"}
    </button>
  );
}

export function Setup() {
  const [box, setBox] = useState<Box | null | undefined>(undefined);
  useEffect(() => {
    const id = setTimeout(() => setBox(read()), 0);
    return () => clearTimeout(id);
  }, []);

  const app = box ? `quickdesign-team://quickscreen?${new URLSearchParams(box).toString()}` : "";

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-10 text-neutral-900">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E0177F] text-xl font-bold text-white">Q</div>
          <div>
            <p className="text-sm text-neutral-500">QuickScreen</p>
            <h1 className="text-2xl font-bold">Box einrichten</h1>
          </div>
        </div>

        {box === null ? (
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <p className="font-semibold">Dieser Link ist unvollständig.</p>
            <p className="mt-1 text-neutral-600">Bitte den QR-Code auf dem Fernseher nochmal scannen.</p>
          </div>
        ) : box ? (
          <>
            <a href={app} className="block rounded-3xl bg-[#E0177F] p-5 text-center text-lg font-semibold text-white shadow-sm active:opacity-80">
              In der QuickDesign-App öffnen
            </a>
            <p className="text-center text-sm text-neutral-500">Die App verbindet das Handy automatisch mit der Box und zeigt die WLANs an.</p>

            <div className="rounded-3xl bg-white p-6 shadow-sm">
              <p className="font-semibold">Ohne App</p>
              <ol className="mt-4 space-y-5">
                <li>
                  <p className="text-neutral-700">1. In den WLAN-Einstellungen mit diesem Netzwerk verbinden:</p>
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-neutral-50 px-4 py-3">
                    <span className="truncate font-mono font-semibold">{box.s}</span>
                    <Copy value={box.s} />
                  </div>
                  {box.p ? (
                    <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-neutral-50 px-4 py-3">
                      <span className="truncate font-mono">{box.p}</span>
                      <Copy value={box.p} />
                    </div>
                  ) : null}
                </li>
                <li>
                  <p className="text-neutral-700">2. Danach diese Seite öffnen und das WLAN für die Box auswählen:</p>
                  <a href={`http://${box.h}`} className="mt-2 block rounded-2xl bg-neutral-900 px-4 py-3 text-center font-semibold text-white">
                    http://{box.h}
                  </a>
                </li>
              </ol>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

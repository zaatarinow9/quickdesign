"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Schematische Darstellung: Ein Preis wird am Handy geändert und erscheint sofort auf dem TV-Menüboard.
 * Keine echte Bildschirmaufnahme von QuickScreen.
 */
const ITEMS = [
  { name: "Döner Teller", note: "mit Pommes & Salat", prices: ["12,90", "11,90", "12,90", "12,50"] },
  { name: "Dürüm", note: "Kalb oder Hähnchen", prices: ["8,50", "8,50", "7,90", "7,90"] },
  { name: "Lahmacun", note: "mit Salat", prices: ["5,50", "5,50", "5,50", "4,90"] },
  { name: "Falafel Box", note: "vegetarisch", prices: ["7,90", "7,50", "7,50", "7,50"] },
];

const OFFERS = ["Mittagsangebot · nur 9,90 €", "Neu: Crispy Chicken Wrap", "Heute: Familienbox −20 %", "Frisch vom Grill"];

export default function ScreenMockup() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { amount: 0.35 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % 4), 3000);
    return () => window.clearInterval(id);
  }, [inView, reduce]);

  // welche Zeile sich in diesem Schritt geändert hat (für Hervorhebung + Handy)
  const changed = ITEMS.findIndex((it) => it.prices[step] !== it.prices[(step + 3) % 4]);
  const active = changed < 0 ? 0 : changed;

  return (
    <div ref={ref} className="relative pb-10 sm:pb-14">
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Fernseher */}
        <div className="relative rounded-[1.1rem] bg-[#050506] p-2 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.8)] ring-1 ring-paper/10 sm:rounded-[1.4rem] sm:p-3">
          <div className="relative aspect-video overflow-hidden rounded-lg bg-[radial-gradient(circle_at_20%_10%,#5b1235_0%,#1a0b14_45%,#0b0b0c_100%)] sm:rounded-xl">
            <div aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
            <div className="relative grid h-full grid-cols-[1.35fr_1fr] gap-3 p-3 text-paper sm:gap-5 sm:p-6">
              <div className="flex flex-col">
                <div className="flex items-center justify-between">
                  <p className="font-[family-name:var(--font-display)] text-[0.7rem] font-semibold uppercase tracking-[0.18em] sm:text-sm">Grill &amp; Döner</p>
                  <span className="flex items-center gap-1 rounded-full bg-paper/10 px-1.5 py-0.5 text-[0.45rem] font-semibold sm:px-2 sm:text-[0.6rem]">
                    <span className="h-1 w-1 animate-pulse rounded-full bg-[#21d07a] sm:h-1.5 sm:w-1.5" /> LIVE
                  </span>
                </div>
                <ul className="mt-2 flex flex-1 flex-col justify-around sm:mt-4">
                  {ITEMS.map((it, i) => (
                    <li
                      key={it.name}
                      className={`flex items-baseline justify-between gap-2 border-b border-paper/10 pb-1 transition-colors duration-500 ${i === active && step > 0 ? "text-paper" : "text-paper/85"}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[0.6rem] font-semibold sm:text-[0.95rem]">{it.name}</span>
                        <span className="hidden truncate text-[0.6rem] text-paper/45 sm:block">{it.note}</span>
                      </span>
                      <span className="relative font-[family-name:var(--font-display)] text-[0.7rem] font-semibold tabular-nums sm:text-lg">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={it.prices[step]}
                            initial={{ y: 14, opacity: 0, color: "#f6eb21" }}
                            animate={{ y: 0, opacity: 1, color: "#ffffff" }}
                            exit={{ y: -14, opacity: 0 }}
                            transition={{ duration: 0.5, color: { duration: 1.6 } }}
                            className="inline-block"
                          >
                            {it.prices[step]} €
                          </motion.span>
                        </AnimatePresence>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="relative flex flex-col overflow-hidden rounded-md bg-gradient-to-br from-accent to-[#6d1a8f] p-2 sm:rounded-lg sm:p-4">
                <div aria-hidden className="absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-accent-2/50 blur-2xl sm:h-32 sm:w-32" />
                <p className="relative text-[0.45rem] font-semibold uppercase tracking-[0.18em] text-paper/70 sm:text-[0.6rem]">Angebot</p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={step}
                    initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
                    transition={{ duration: 0.6 }}
                    className="relative mt-2 font-[family-name:var(--font-display)] text-[0.8rem] font-semibold leading-tight sm:mt-4 sm:text-2xl"
                  >
                    {OFFERS[step]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden className="mx-auto h-3 w-1/3 rounded-b-xl bg-gradient-to-b from-[#1a1a1c] to-transparent" />
      </motion.div>

      {/* Handy */}
      <motion.div
        initial={{ opacity: 0, y: 40, rotate: 6 }}
        whileInView={{ opacity: 1, y: 0, rotate: 4 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.2, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -bottom-2 right-2 w-[30%] max-w-[170px] sm:right-6"
      >
        <div className="rounded-[1.3rem] bg-[#050506] p-1.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-paper/15">
          <div className="overflow-hidden rounded-[1rem] bg-paper p-2 text-ink sm:p-3">
            <p className="text-[0.45rem] font-semibold text-ink/45 sm:text-[0.6rem]">Preise</p>
            <div className="mt-1.5 space-y-1 sm:mt-2 sm:space-y-1.5">
              {ITEMS.slice(0, 3).map((it, i) => (
                <div
                  key={it.name}
                  className={`flex items-center justify-between rounded-md px-1.5 py-1 text-[0.45rem] transition-all duration-500 sm:rounded-lg sm:px-2 sm:py-1.5 sm:text-[0.62rem] ${i === active && step > 0 ? "bg-accent/10 ring-1 ring-accent/60" : "bg-ink/[0.04]"}`}
                >
                  <span className="truncate font-medium">{it.name}</span>
                  <span className="font-semibold tabular-nums">{it.prices[step]}</span>
                </div>
              ))}
            </div>
            <motion.div
              key={step}
              initial={{ scale: 0.9 }}
              animate={{ scale: [0.9, 1.06, 1] }}
              transition={{ duration: 0.5 }}
              className="mt-2 rounded-md bg-ink py-1 text-center text-[0.45rem] font-semibold text-paper sm:mt-3 sm:rounded-lg sm:py-1.5 sm:text-[0.62rem]"
            >
              Speichern ✓
            </motion.div>
          </div>
        </div>
      </motion.div>
      <p className="mt-6 text-left text-xs font-medium text-paper/35 sm:text-center">Schematische Darstellung</p>
    </div>
  );
}

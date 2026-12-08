"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Schematische Darstellung eines QuickScreen-Menüboards: Preise werden am Handy geändert und erscheinen sofort
 * auf dem TV, Angebote wechseln, Artikel werden als ausverkauft markiert. Keine echte Bildschirmaufnahme.
 */
type Item = { name: string; note: string; prices: string[]; color: string; badge?: "Bestseller" | "Neu" | "Scharf"; soldOutAt?: number };

const ITEMS: Item[] = [
  { name: "Döner Teller", note: "mit Pommes & Salat", prices: ["12,90", "11,90", "12,90", "12,50"], color: "#e8a13a", badge: "Bestseller" },
  { name: "Dürüm", note: "Kalb oder Hähnchen", prices: ["8,50", "8,50", "7,90", "7,90"], color: "#d9773a" },
  { name: "Lahmacun", note: "mit Salat & Zitrone", prices: ["5,50", "5,50", "5,50", "4,90"], color: "#c8452f", badge: "Scharf" },
  { name: "Falafel Box", note: "vegetarisch", prices: ["7,90", "7,50", "7,50", "7,50"], color: "#7a9a3a", soldOutAt: 2 },
  { name: "Crispy Wrap", note: "Hähnchen, Cheddar", prices: ["9,50", "9,50", "9,50", "9,50"], color: "#f2c14e", badge: "Neu" },
];

const CATEGORIES = ["Döner", "Pizza", "Bowls", "Getränke"];

const OFFERS = [
  { tag: "Mittagsangebot", title: "Döner + Getränk", price: "9,90", until: "bis 14:00 Uhr", hue: "from-accent to-[#6d1a8f]" },
  { tag: "Neu", title: "Crispy Chicken Wrap", price: "9,50", until: "nur diese Woche", hue: "from-[#e8590c] to-[#a3164f]" },
  { tag: "Familienbox", title: "4 Personen −20 %", price: "34,90", until: "Fr – So", hue: "from-[#1f7fbf] to-[#6d1a8f]" },
  { tag: "Happy Hour", title: "Alle Getränke", price: "1,99", until: "17 – 19 Uhr", hue: "from-[#0f9f6e] to-[#1f5fbf]" },
];

const TICKER = ["Täglich frisch vom Grill", "Lieferung & Abholung", "Geöffnet 11 – 23 Uhr", "Jetzt neu: Crispy Chicken Wrap", "Halal · hausgemachte Soßen"];

function Plate({ color }: { color: string }) {
  return (
    <span aria-hidden className="relative block h-full w-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#e9e4da_55%,#bdb6a8_100%)] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]">
      <span className="absolute inset-[18%] rounded-full" style={{ background: `radial-gradient(circle at 40% 35%, ${color}, #6b2b12 85%)` }} />
      <span className="absolute left-[30%] top-[28%] h-[18%] w-[30%] rounded-full bg-[#7fb446]/90" />
      <span className="absolute bottom-[30%] right-[26%] h-[14%] w-[22%] rounded-full bg-[#f4f2ed]/85" />
    </span>
  );
}

export default function ScreenMockup() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { amount: 0.35 });
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % 4), 3200);
    return () => window.clearInterval(id);
  }, [inView, reduce]);

  const changed = ITEMS.findIndex((it) => it.prices[step] !== it.prices[(step + 3) % 4]);
  const active = changed < 0 ? 0 : changed;
  const offer = OFFERS[step];

  return (
    <div ref={ref} className="relative pb-10 pt-6 sm:pb-14 sm:pt-8">
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Fernseher */}
        <div className="relative rounded-[1.1rem] bg-[#050506] p-2 shadow-[0_60px_120px_-30px_rgba(0,0,0,0.8)] ring-1 ring-paper/10 sm:rounded-[1.4rem] sm:p-3">
          <div className="relative flex aspect-video flex-col overflow-hidden rounded-lg bg-[radial-gradient(circle_at_20%_10%,#5b1235_0%,#1a0b14_45%,#0b0b0c_100%)] text-paper sm:rounded-xl">
            <div aria-hidden className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />

            {/* Kopfzeile */}
            <div className="relative flex items-center justify-between gap-2 px-3 pt-2 sm:px-5 sm:pt-4">
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-[0.4rem] font-bold sm:h-7 sm:w-7 sm:text-[0.6rem]">G</span>
                <p className="font-[family-name:var(--font-display)] text-[0.55rem] font-semibold uppercase tracking-[0.18em] sm:text-sm">Grill &amp; Döner</p>
              </div>
              <div className="hidden gap-1 sm:flex">
                {CATEGORIES.map((c, i) => (
                  <span key={c} className={`rounded-full px-2 py-0.5 text-[0.55rem] font-semibold transition-colors duration-500 ${i === 0 ? "bg-paper text-ink" : "bg-paper/10 text-paper/60"}`}>
                    {c}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[0.45rem] text-paper/60 tabular-nums sm:text-[0.62rem]">12:0{step + 1}</span>
                <span className="flex items-center gap-1 rounded-full bg-paper/10 px-1.5 py-0.5 text-[0.4rem] font-semibold sm:px-2 sm:text-[0.55rem]">
                  <span className="h-1 w-1 animate-pulse rounded-full bg-[#21d07a] sm:h-1.5 sm:w-1.5" /> LIVE
                </span>
              </div>
            </div>

            <div className="relative grid min-h-0 flex-1 grid-cols-[1.35fr_1fr] gap-2 px-3 pb-1.5 pt-1.5 sm:gap-4 sm:px-5 sm:pb-3 sm:pt-3">
              {/* Menü */}
              <ul className="flex min-h-0 flex-col justify-between">
                {ITEMS.map((it, i) => {
                  const soldOut = it.soldOutAt !== undefined && step >= it.soldOutAt;
                  const flash = i === active && step > 0;
                  return (
                    <li
                      key={it.name}
                      className={`flex items-center gap-1.5 rounded-md px-1 py-[1px] transition-all duration-700 sm:gap-2.5 sm:px-1.5 sm:py-0.5 ${flash ? "bg-paper/[0.07]" : ""} ${soldOut ? "opacity-45" : ""}`}
                    >
                      <span className="h-3.5 w-3.5 shrink-0 sm:h-7 sm:w-7">
                        <Plate color={it.color} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1">
                          <span className={`truncate text-[0.5rem] font-semibold sm:text-[0.82rem] ${soldOut ? "line-through" : ""}`}>{it.name}</span>
                          {it.badge && !soldOut ? (
                            <span
                              className={`hidden rounded-full px-1.5 text-[0.5rem] font-bold uppercase tracking-wide sm:inline ${
                                it.badge === "Neu" ? "bg-accent-2 text-ink" : it.badge === "Scharf" ? "bg-[#e8590c] text-paper" : "bg-[#f6eb21] text-ink"
                              }`}
                            >
                              {it.badge}
                            </span>
                          ) : null}
                        </span>
                        <span className="hidden truncate text-[0.55rem] text-paper/45 sm:block">{it.note}</span>
                      </span>
                      {soldOut ? (
                        <motion.span
                          initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
                          animate={{ scale: 1, opacity: 1, rotate: -6 }}
                          className="rounded-sm border border-paper/60 px-1 text-[0.38rem] font-bold uppercase tracking-wider sm:text-[0.55rem]"
                        >
                          Ausverkauft
                        </motion.span>
                      ) : (
                        <span className="relative font-[family-name:var(--font-display)] text-[0.58rem] font-semibold tabular-nums sm:text-base">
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
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* Angebot */}
              <div className="relative min-h-0 overflow-hidden rounded-md sm:rounded-lg">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className={`absolute inset-0 flex flex-col bg-gradient-to-br p-2 sm:p-3.5 ${offer.hue}`}
                  >
                    <div aria-hidden className="absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-accent-2/40 blur-2xl sm:h-32 sm:w-32" />
                    <span className="relative w-fit rounded-full bg-paper/20 px-1.5 py-0.5 text-[0.38rem] font-bold uppercase tracking-[0.14em] sm:px-2 sm:text-[0.55rem]">
                      {offer.tag}
                    </span>
                    <motion.p
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.25, duration: 0.6 }}
                      className="relative mt-1 max-w-[70%] font-[family-name:var(--font-display)] text-[0.62rem] font-semibold leading-tight sm:mt-2 sm:text-xl"
                    >
                      {offer.title}
                    </motion.p>
                    <p className="relative mt-0.5 text-[0.4rem] text-paper/75 sm:mt-1 sm:text-[0.62rem]">{offer.until}</p>
                    {/* Teller dreht sich herein */}
                    <motion.span
                      initial={{ x: 40, rotate: 60, opacity: 0 }}
                      animate={{ x: 0, rotate: 0, opacity: 1 }}
                      transition={{ delay: 0.15, duration: 1, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute -right-[8%] top-[38%] h-[50%] aspect-square"
                    >
                      <Plate color={ITEMS[step % ITEMS.length].color} />
                    </motion.span>
                    {/* Preis-Sticker */}
                    <motion.span
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: -10 }}
                      transition={{ delay: 0.5, type: "spring", stiffness: 260, damping: 13 }}
                      className="relative mt-auto grid h-7 w-7 place-items-center rounded-full bg-[#f6eb21] font-[family-name:var(--font-display)] text-[0.45rem] font-bold leading-none text-ink shadow-lg sm:h-14 sm:w-14 sm:text-[0.85rem]"
                    >
                      {offer.price}
                      <span className="text-[0.3rem] sm:text-[0.5rem]">€</span>
                    </motion.span>
                  </motion.div>
                </AnimatePresence>
                {/* Fortschritt bis zum nächsten Angebot */}
                <motion.span
                  key={`bar-${step}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 3.2, ease: "linear" }}
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-paper/70"
                />
                <div className="absolute right-1.5 top-1.5 flex gap-0.5 sm:right-2.5 sm:top-2.5 sm:gap-1">
                  {OFFERS.map((o, i) => (
                    <span key={o.tag} className={`h-0.5 rounded-full transition-all duration-500 sm:h-1 ${i === step ? "w-2 bg-paper sm:w-3" : "w-0.5 bg-paper/40 sm:w-1"}`} />
                  ))}
                </div>
              </div>
            </div>

            {/* Laufband */}
            <div className="relative overflow-hidden border-t border-paper/10 bg-ink/60 py-0.5 sm:py-1.5">
              <div className="qs-ticker flex w-max gap-4 whitespace-nowrap text-[0.4rem] font-medium text-paper/70 sm:gap-8 sm:text-[0.62rem]">
                {[...TICKER, ...TICKER].map((t, i) => (
                  <span key={i} className="flex items-center gap-4 sm:gap-8">
                    {t}
                    <span className="h-0.5 w-0.5 rounded-full bg-accent sm:h-1 sm:w-1" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden className="mx-auto h-3 w-1/3 rounded-b-xl bg-gradient-to-b from-[#1a1a1c] to-transparent" />
      </motion.div>

      {/* Meldung: alle Bildschirme aktualisiert */}
      <div className="pointer-events-none absolute -top-1 left-2 sm:left-6">
        <AnimatePresence mode="wait">
          {step > 0 ? (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-2 rounded-full bg-paper px-2.5 py-1 text-[0.6rem] font-medium text-ink shadow-[0_14px_30px_-12px_rgba(0,0,0,0.7)] sm:px-3.5 sm:py-1.5 sm:text-xs"
            >
              <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-[#21d07a] text-[0.5rem] text-paper sm:h-4 sm:w-4">✓</span>
              3 Bildschirme aktualisiert · gerade eben
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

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

import type { Metadata } from "next";
import {
  CalendarClock, Check, Clapperboard, Hammer, LayoutGrid, MonitorSmartphone, Palette, Plug, ScanLine, Sparkles, Tag, Tv,
  Usb, WifiOff, Wrench, X,
} from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import SplitText from "@/components/motion/SplitText";
import ContactCTA from "@/components/sections/ContactCTA";
import ScreenFaq from "@/components/screen/ScreenFaq";
import ScreenMockup from "@/components/screen/ScreenMockup";
import Button from "@/components/ui/Button";
import CropMarks from "@/components/ui/CropMarks";
import SectionLabel from "@/components/ui/SectionLabel";
import { screen, site } from "@/content/site";

export const metadata: Metadata = {
  title: "Digitale Menüboards & Bildschirmwerbung – QuickScreen",
  description:
    "QuickScreen von QuickDesign: digitale Menüboards und Werbebildschirme für Gastronomie und Handel. Preise in Sekunden ändern, fertig eingerichtete TV-Box, Montage und Design aus einer Hand.",
  alternates: { canonical: screen.page },
};

const STEPS = [
  { icon: Plug, title: "Wir richten ein", text: "Fertig eingerichtete TV-Box, Montage der Bildschirme und Verkabelung – sauber und an einem Termin." },
  { icon: Palette, title: "Wir gestalten", text: "Ihr Menü in Ihrem Look: Logo, Farben, Produktfotos, Angebote und Werbevideos von unserem Design-Team." },
  { icon: Sparkles, title: "Sie ändern selbst", text: "Preis eintippen, speichern – in Sekunden auf allen Bildschirmen. Vom Handy, Tablet oder PC." },
];

const FEATURES = [
  { icon: Tag, title: "Live-Preise & Ausverkauft", text: "Preise ändern oder Artikel ausblenden – sofort auf allen Bildschirmen." },
  { icon: Clapperboard, title: "Videos & Playlists", text: "Werbevideos und Bilder im Wechsel, ruckelfrei vom Gerätespeicher." },
  { icon: CalendarClock, title: "Zeitpläne", text: "Frühstück, Mittag, Abend – Inhalte und Ein-/Ausschaltzeiten automatisch." },
  { icon: ScanLine, title: "KI-Import", text: "Foto oder PDF Ihrer Karte hochladen – daraus wird ein bearbeitbares Menü." },
  { icon: LayoutGrid, title: "Mehrere TVs & Videowand", text: "Ein Design über mehrere Bildschirme, quer oder hochkant." },
  { icon: WifiOff, title: "Läuft auch offline", text: "Fällt das Internet aus, läuft der letzte Stand einfach weiter." },
  { icon: MonitorSmartphone, title: "Von überall steuern", text: "Ohne Installation im Browser – mit Zugängen für Ihr Team." },
  { icon: Wrench, title: "Fernwartung inklusive", text: "Wir sehen, ob Ihre Bildschirme laufen, und helfen aus der Ferne." },
];

const COMPARE: [string, string, string][] = [
  ["Preis ändern", "Neue Datei, Stick, zu jedem TV laufen", "Am Handy – alle TVs in Sekunden"],
  ["Nach Stromausfall", "TV zeigt Antenne oder Startseite", "Startet von selbst mit Ihrem Inhalt"],
  ["Läuft der Bildschirm?", "Nur vor Ort sichtbar", "Live-Status und Fernwartung"],
  ["Animationen & Angebote", "Statisches Bild oder Video", "Animierte Preise, Zeitpläne, Aktionen"],
];

const SERVICE = [
  { icon: Tv, title: "TV-Box", text: "Vorinstalliert geliefert – startet beim Einschalten automatisch." },
  { icon: Hammer, title: "Montage", text: "Halterungen, Bildschirme, Kabel – unser Team montiert vor Ort." },
  { icon: Palette, title: "Design", text: "Menüboards, Werbevideos und animierte Szenen in Ihrem Look." },
  { icon: Wrench, title: "Betreuung", text: "Ein Ansprechpartner, Updates und Fernwartung inklusive." },
];

const BRANCHEN = ["Döner & Imbiss", "Pizzeria", "Burger", "Restaurant", "Café & Bäckerei", "Bar & Shisha", "Eiscafé", "Friseur & Beauty", "Einzelhandel", "Kiosk"];

const FAQ = [
  { q: "Brauche ich einen neuen Fernseher?", a: "Nein. Jeder Fernseher mit HDMI-Anschluss funktioniert mit unserer TV-Box. Auf Wunsch liefern und montieren wir auch passende Profi-Bildschirme." },
  { q: "Kann ich Preise selbst ändern?", a: "Ja – jederzeit vom Handy oder PC. Preis eintippen, speichern, fertig. Größere Änderungen am Design übernehmen wir gern für Sie." },
  { q: "Was passiert, wenn das Internet ausfällt?", a: "Die Bildschirme laufen weiter. Inhalte und Videos liegen direkt auf der Box; Änderungen kommen automatisch an, sobald das Internet wieder da ist." },
  { q: "Was kostet QuickScreen?", a: `Das Jahresabo startet bei ${screen.fromPerYear} € pro Bildschirm (netto). Box, Montage und Design gibt es einzeln oder als Komplettpaket – Sie testen vorher ${screen.trialDays} Tage kostenlos.` },
  { q: "Wie schnell ist alles eingerichtet?", a: "Meist innerhalb weniger Tage: kurzes Gespräch, Design-Entwurf, Montage-Termin – danach laufen Ihre Bildschirme." },
];

export default function DigitaleMenueboardsPage() {
  return (
    <>
      {/* Kopf */}
      <section className="grain relative isolate overflow-hidden bg-ink pb-20 pt-36 text-paper sm:pb-28 sm:pt-44">
        <div aria-hidden className="hairline-grid absolute inset-0 -z-10 text-paper/[0.04]" />
        <div
          aria-hidden
          className="absolute right-0 top-1/3 -z-10 h-[60vmax] w-[60vmax] translate-x-1/3 rounded-full bg-[radial-gradient(circle,rgba(223,25,134,0.2)_0%,transparent_55%)]"
        />
        <CropMarks className="border-paper/30 text-paper/30 [&>span]:border-paper/30" inset={20} />
        <div className="container-x grid items-center gap-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SectionLabel className="text-paper/60">Digitale Menüboards · {screen.name}</SectionLabel>
            <SplitText as="h1" lines={["Ihr Menü.", "Auf jedem", { text: "Bildschirm.", className: "text-paper/45" }]} immediate delay={0.15} className="display-lg mt-8" />
            <Reveal delay={0.5}>
              <p className="mt-10 max-w-xl text-lg leading-relaxed text-paper/65 sm:text-xl">
                Animierte Menüboards und Werbebildschirme für Gastronomie und Handel – Preise ändern Sie in Sekunden,
                um Technik, Montage und Design kümmern wir uns.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Button href="/kontakt" size="lg">
                  Beratung anfragen
                </Button>
                <Button href={screen.url} external variant="outline-light">
                  {screen.name} ansehen
                </Button>
              </div>
              <p className="mt-6 text-sm text-paper/45">
                {screen.trialDays} Tage kostenlos testen · ab {screen.fromPerYear} € pro Bildschirm im Jahr · zzgl. MwSt.
              </p>
            </Reveal>
          </div>
          <div className="lg:col-span-6">
            <ScreenMockup />
          </div>
        </div>
      </section>

      {/* So läuft's */}
      <section aria-labelledby="ablauf-title" className="bg-paper py-24 sm:py-36">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <SectionLabel className="text-stone-dark">So läuft’s</SectionLabel>
              <SplitText id="ablauf-title" lines={["Alles aus", "einer Hand."]} className="display-md mt-8" />
            </div>
            <Reveal className="lg:col-span-5 lg:col-start-8">
              <p className="text-lg leading-relaxed text-stone-dark">
                Als Werbetechnik-Betrieb kennen wir Ihre Fassade, Ihre Schilder und Ihre Marke. Ihre Bildschirme passen
                deshalb von Anfang an dazu.
              </p>
            </Reveal>
          </div>
          <ol className="mt-16 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <li className="relative h-full overflow-hidden rounded-[1.75rem] bg-paper-2 p-8 sm:p-10">
                  <span aria-hidden className="absolute -right-2 -top-6 font-[family-name:var(--font-display)] text-[8rem] font-semibold leading-none text-ink/[0.05]">
                    0{i + 1}
                  </span>
                  <span className="bg-brand-gradient relative grid h-14 w-14 place-items-center rounded-2xl text-paper">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <h3 className="relative mt-8 font-[family-name:var(--font-display)] text-2xl font-medium tracking-tight">{s.title}</h3>
                  <p className="relative mt-3 leading-relaxed text-stone-dark">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Funktionen */}
      <section aria-labelledby="funktionen-title" className="grain relative isolate overflow-hidden bg-ink py-24 text-paper sm:py-36">
        <div className="container-x">
          <SectionLabel className="text-paper/55">Funktionen</SectionLabel>
          <SplitText id="funktionen-title" lines={["Einfach zu bedienen.", { text: "Gebaut für den Dauerbetrieb.", className: "text-paper/45" }]} className="display-md mt-8 max-w-4xl" />
          <ul className="mt-16 grid gap-px overflow-hidden rounded-[1.75rem] bg-paper/10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="group bg-ink p-7 transition-colors duration-500 hover:bg-ink-3 sm:p-8">
                <f.icon className="h-6 w-6 text-accent-2 transition-transform duration-500 group-hover:-translate-y-1" />
                <h3 className="mt-6 font-[family-name:var(--font-display)] text-xl font-medium tracking-tight">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-paper/55">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* USB vs QuickScreen */}
      <section aria-labelledby="vergleich-title" className="bg-paper py-24 sm:py-36">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionLabel className="text-stone-dark">Schluss mit USB-Stick</SectionLabel>
            <SplitText id="vergleich-title" lines={["Eine Preisänderung:", { text: "1 Stunde – oder", className: "text-stone" }, { text: "30 Sekunden.", className: "text-stone" }]} className="display-md mt-8" />
            <Reveal delay={0.15}>
              <p className="mt-8 max-w-md text-lg leading-relaxed text-stone-dark">
                Viele Betriebe starten mit einem USB-Stick hinter dem Fernseher. Bis der Stick ausfällt, der TV nach
                einem Stromausfall das Fernsehprogramm zeigt oder für jede Änderung die Leiter raus muss.
              </p>
              <div className="mt-8">
                <Button href={screen.compareUrl} external variant="outline-dark">
                  Ausführlicher Vergleich & Kostenrechner
                </Button>
              </div>
            </Reveal>
          </div>
          <Reveal className="lg:col-span-7" delay={0.1}>
            <div className="overflow-hidden rounded-[1.75rem] bg-paper-2">
              <div className="grid grid-cols-[1fr_1fr] border-b border-ink/10 text-sm font-medium sm:grid-cols-[0.9fr_1fr_1fr]">
                <p className="hidden px-6 py-4 text-stone-dark sm:block">Im Alltag</p>
                <p className="flex items-center gap-2 px-6 py-4 text-stone-dark"><Usb className="h-4 w-4" /> USB-Stick</p>
                <p className="bg-ink px-6 py-4 text-paper">{screen.name}</p>
              </div>
              {COMPARE.map(([task, usb, qs]) => (
                <div key={task} className="grid grid-cols-[1fr_1fr] border-b border-ink/10 last:border-b-0 sm:grid-cols-[0.9fr_1fr_1fr]">
                  <p className="col-span-2 px-6 pt-5 font-medium sm:col-span-1 sm:py-5">{task}</p>
                  <p className="flex gap-2 px-6 py-4 text-sm text-stone-dark sm:py-5"><X className="mt-0.5 h-4 w-4 shrink-0 text-accent" />{usb}</p>
                  <p className="flex gap-2 bg-ink px-6 py-4 text-sm text-paper sm:py-5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#21d07a]" />{qs}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Rundum-Service + Preise */}
      <section aria-labelledby="service-title" className="bg-paper-2 py-24 sm:py-36">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionLabel className="text-stone-dark">Rundum-Service</SectionLabel>
            <SplitText id="service-title" lines={["Sie verkaufen.", { text: "Wir kümmern uns", className: "text-stone" }, { text: "um den Rest.", className: "text-stone" }]} className="display-md mt-8" />
            <Reveal delay={0.15}>
              <div className="mt-10 rounded-[1.5rem] bg-ink p-7 text-paper sm:p-8">
                <p className="eyebrow text-paper/50">Preise</p>
                <p className="mt-3 font-[family-name:var(--font-display)] text-4xl font-medium tracking-tight">
                  ab {screen.fromPerYear} €<span className="text-lg text-paper/50"> / Bildschirm & Jahr</span>
                </p>
                <p className="mt-3 text-paper/60">TV-Box, Montage und Design einzeln oder als Komplettpaket. Alle Preise netto zzgl. MwSt.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button href={screen.pricesUrl} external variant="paper">
                    Alle Preise
                  </Button>
                  <Button href={screen.registerUrl} external variant="outline-light">
                    {screen.trialDays} Tage testen
                  </Button>
                </div>
              </div>
            </Reveal>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:col-span-6 lg:col-start-7">
            {SERVICE.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.06}>
                <li className="h-full rounded-[1.5rem] bg-paper p-8">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-paper">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-6 font-[family-name:var(--font-display)] text-xl font-medium tracking-tight">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-stone-dark">{s.text}</p>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
        <div className="container-x mt-20">
          <p className="eyebrow text-stone-dark">Für Ihre Branche</p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {BRANCHEN.map((b) => (
              <li key={b} className="rounded-full bg-paper px-4 py-2 text-sm ring-1 ring-ink/10">
                {b}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Fragen */}
      <section aria-labelledby="fragen-title" className="bg-paper py-24 sm:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionLabel className="text-stone-dark">Häufige Fragen</SectionLabel>
            <SplitText id="fragen-title" lines={["Gut zu", "wissen."]} className="display-md mt-8" />
            <p className="mt-8 text-stone-dark">
              Noch Fragen? Rufen Sie uns an:{" "}
              <a href={site.contact.phoneHref} className="text-ink underline underline-offset-4 hover:text-accent">
                {site.contact.phone}
              </a>
            </p>
          </div>
          <Reveal className="lg:col-span-7 lg:col-start-6">
            <ScreenFaq items={FAQ} />
          </Reveal>
        </div>
      </section>

      <ContactCTA index="07" />
    </>
  );
}

import Reveal from "@/components/motion/Reveal";
import SplitText from "@/components/motion/SplitText";
import ScreenMockup from "@/components/screen/ScreenMockup";
import Button from "@/components/ui/Button";
import SectionLabel from "@/components/ui/SectionLabel";
import { screen } from "@/content/site";

const POINTS = [
  ["Preise in Sekunden ändern", "vom Handy oder PC – alle Bildschirme zeigen es sofort"],
  ["Fertig eingerichtet", "TV-Box, Montage und Design von uns – Sie schalten nur ein"],
  ["Läuft auch offline", "Inhalte und Videos liegen direkt auf der Box"],
];

/** Startseite: Vorstellung von QuickScreen (digitale Menüboards & Bildschirmwerbung). */
export default function ScreenShowcase({ index = "06" }: { index?: string }) {
  return (
    <section
      id="digitale-menueboards"
      aria-labelledby="screen-title"
      className="grain relative isolate overflow-hidden bg-ink-2 py-24 text-paper sm:py-36"
    >
      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 -z-10 h-[70vmax] w-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_30%_55%,rgba(223,25,134,0.18)_0%,transparent_45%),radial-gradient(circle_at_75%_35%,rgba(47,167,223,0.12)_0%,transparent_45%)]"
      />
      <div className="container-x grid items-center gap-16 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-7">
          <ScreenMockup />
        </div>
        <div className="order-1 lg:order-2 lg:col-span-5">
          <SectionLabel index={index} className="text-paper/55">
            Digitale Menüboards · {screen.name}
          </SectionLabel>
          <SplitText
            id="screen-title"
            lines={["Bildschirme,", { text: "die verkaufen.", className: "text-paper/45" }]}
            className="display-md mt-8"
          />
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-paper/65">
              Mit <strong className="font-medium text-paper">{screen.name}</strong> wird jeder Fernseher zum animierten
              Menüboard oder Werbebildschirm – für Imbiss, Restaurant, Café und Laden. Wir liefern alles aus einer Hand.
            </p>
            <ul className="mt-8 space-y-4">
              {POINTS.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="mt-1 font-mono text-xs text-accent-2">0{i + 1}</span>
                  <span>
                    <span className="block font-medium text-paper">{title}</span>
                    <span className="text-paper/55">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Button href={screen.page} size="lg">
                {screen.cta}
              </Button>
              <Button href={screen.url} external variant="outline-light">
                {screen.displayUrl}
              </Button>
            </div>
            <p className="mt-6 text-sm text-paper/45">
              {screen.trialDays} Tage kostenlos testen · ab {screen.fromPerYear} € pro Bildschirm im Jahr
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

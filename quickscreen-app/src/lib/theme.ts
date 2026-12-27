/**
 * QuickScreen im Designsystem von QuickDesign – „Ink & Paper“:
 * Tintenschwarz für Kopfbereiche und Navigation, helle Arbeitsfläche,
 * Logofarben (Magenta → Cyan) nur als feiner Akzent.
 */
export const c = {
  // Arbeitsfläche (hell)
  bg: "#f3f4f6",
  card: "#ffffff",
  card2: "#f8f9fb",
  card3: "#eef0f4",
  line: "rgba(15,17,21,0.08)",
  lineStrong: "rgba(15,17,21,0.14)",
  text: "#101216",
  text2: "#5a6170",
  text3: "#8c929d",
  // Tinte (dunkle Flächen)
  ink: "#0b0b0c",
  ink2: "#141416",
  ink3: "#1d1d20",
  ink4: "#2a2a2e",
  onInk: "#ffffff",
  onInk2: "rgba(255,255,255,0.58)",
  onInk3: "rgba(255,255,255,0.38)",
  inkLine: "rgba(255,255,255,0.07)",
  // Marke
  magenta: "#df1986",
  cyan: "#2fa7df",
  // Zustände
  green: "#0f9f5a",
  live: "#2ec27e",
  amber: "#c97d00",
  red: "#d6293e",
};

/** Logo-Verlauf – nur für Linien, Ränder und die Wortmarke */
export const brandGradient = [c.magenta, c.cyan] as const;

/** weicher Kartenschatten wie im Dashboard (.qs-card) */
export const cardShadow = { boxShadow: "0 1px 2px rgba(15,17,21,0.04), 0 8px 24px -18px rgba(15,17,21,0.22)" } as const;
export const darkShadow = { boxShadow: "0 12px 26px -12px rgba(11,11,12,0.6)" } as const;

/** Schriften: Inter (Text), Outfit (Überschriften/Zahlen), Arabisch „Thmanyah Sans“ */
export type Weight = "regular" | "medium" | "semibold" | "bold";
const latin: Record<Weight, string> = { regular: "Inter_400Regular", medium: "Inter_500Medium", semibold: "Inter_600SemiBold", bold: "Inter_700Bold" };
const arabic: Record<Weight, string> = { regular: "Thmanyah-Regular", medium: "Thmanyah-Medium", semibold: "Thmanyah-Bold", bold: "Thmanyah-Bold" };
export const OUTFIT = "Outfit_600SemiBold";

export const fontFor = (rtl: boolean, w: Weight = "regular") => (rtl ? arabic[w] : latin[w]);
export const displayFor = (rtl: boolean) => (rtl ? arabic.bold : OUTFIT);

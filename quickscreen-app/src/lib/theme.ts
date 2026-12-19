/** QuickScreen-Farben: dunkel, Magenta + Cyan wie die Marke */
export const c = {
  bg: "#09090b",
  card: "#18181b",
  card2: "#1f1f23",
  line: "#27272a",
  text: "#f4f4f5",
  text2: "#a1a1aa",
  text3: "#71717a",
  magenta: "#df1986",
  violet: "#8a1f9e",
  cyan: "#2fa7df",
  green: "#4ade80",
  amber: "#fbbf24",
  red: "#f87171",
};

export const brandGradient = ["#df1986", "#8a1f9e", "#2fa7df"] as const;

/** Schriften: lateinisch Inter / Space Grotesk, Arabisch „Thmanyah Sans“ */
export type Weight = "regular" | "medium" | "semibold" | "bold";
const latin: Record<Weight, string> = { regular: "Inter_400Regular", medium: "Inter_500Medium", semibold: "Inter_600SemiBold", bold: "Inter_700Bold" };
const display = "SpaceGrotesk_700Bold";
const arabic: Record<Weight, string> = { regular: "Thmanyah-Regular", medium: "Thmanyah-Medium", semibold: "Thmanyah-Medium", bold: "Thmanyah-Bold" };

export const fontFor = (rtl: boolean, w: Weight = "regular") => (rtl ? arabic[w] : latin[w]);
export const displayFor = (rtl: boolean) => (rtl ? arabic.bold : display);

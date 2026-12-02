import type { Metadata, Viewport } from "next";
import { arabicFont } from "./fonts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Verwaltung", template: "%s · Verwaltung" },
  robots: { index: false, follow: false },
  // als App installierbar (eigenes Fenster, Symbol mit Zähler)
  manifest: "/admin-manifest.json",
  appleWebApp: { capable: true, title: "QuickDesign", statusBarStyle: "black-translucent" },
  icons: { apple: "/admin-icon-192.png" },
};

export const viewport: Viewport = { themeColor: "#0b0b0c" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`adm ${arabicFont.variable}`}>{children}</div>;
}

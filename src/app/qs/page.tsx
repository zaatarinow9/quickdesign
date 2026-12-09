import type { Metadata } from "next";
import { Setup } from "./setup";

export const metadata: Metadata = {
  title: "QuickScreen einrichten",
  robots: { index: false, follow: false },
};

/** Ziel des QR-Codes auf der QuickScreen-Box (Daten stehen nur im #-Teil, gehen also nie an den Server). */
export default function Page() {
  return <Setup />;
}

import { requireOptionalNativeModule } from "expo-modules-core";

type QsWifi = { join(ssid: string, pass: string): Promise<boolean>; leave(ssid: string): void };

/** null in Expo Go / Web – dort verbindet man sich manuell. */
export const qsWifi = requireOptionalNativeModule<QsWifi>("QsWifi");

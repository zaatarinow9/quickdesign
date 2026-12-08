import { useEffect, useRef } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Stack, useRootNavigationState } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useFonts, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic";
import { LangProvider, useT } from "@/lib/i18n";
import { AuthProvider, useAuth } from "@/lib/auth";
import { listenForTaps, registerPush } from "@/lib/push";
import { scheduleReminders } from "@/lib/reminders";
import { useColors } from "@/lib/theme";
import { DEMO } from "@/lib/demo";
import { LoginScreen, MfaScreen } from "@/components/login";
import { installErrorHandler, reportError } from "@/lib/report";

installErrorHandler();

/** Fehler beim Anzeigen: Hinweis statt Absturz (expo-router) */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => {
    reportError(error, "render");
  }, [error]);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: "#0b0b0c" }}>
      <Text style={{ color: "#fff", fontSize: 20, fontWeight: "700", textAlign: "center" }}>Etwas ist schiefgelaufen · حدث خطأ</Text>
      <Text style={{ color: "#a1a1aa", fontSize: 13, marginTop: 10, textAlign: "center" }}>{error.message}</Text>
      <Pressable onPress={() => void retry()} style={{ marginTop: 22, backgroundColor: "#df1986", borderRadius: 14, paddingHorizontal: 22, paddingVertical: 12 }}>
        <Text style={{ color: "#fff", fontWeight: "700" }}>Erneut versuchen · إعادة المحاولة</Text>
      </Pressable>
    </View>
  );
}

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LangProvider>
        <AuthProvider>
          <StatusBar style="auto" />
          <Gate />
        </AuthProvider>
      </LangProvider>
    </GestureHandlerRootView>
  );
}

function Gate() {
  const { state } = useAuth();
  const { ready } = useT();
  const c = useColors();
  const [fonts] = useFonts({ IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold });
  useEffect(() => {
    if (state.status !== "loading" && ready && fonts) void SplashScreen.hideAsync();
  }, [state.status, ready, fonts]);
  if (state.status === "loading" || !ready || !fonts)
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}>
        <ActivityIndicator />
      </View>
    );
  if (state.status === "signedOut") return <LoginScreen notice={state.notice} />;
  if (state.status === "mfa") return <MfaScreen />;
  return <SignedIn />;
}

function SignedIn() {
  const { lang } = useT();
  // Push anmelden (bei Sprachwechsel neu, damit die Texte passen) und Tippen auf Hinweise verarbeiten
  useEffect(() => {
    if (!DEMO) void registerPush(lang).catch(() => {});
  }, [lang]);
  const nav = useRootNavigationState();
  const ready = useRef(false);
  const navReady = !!nav?.key;
  useEffect(() => {
    ready.current = navReady;
  }, [navReady]);
  useEffect(() => (DEMO ? undefined : listenForTaps(() => ready.current)), []);
  // Erinnerungen vor eigenen Terminen auf dem Gerät planen
  useEffect(() => {
    if (!DEMO) void scheduleReminders().catch(() => {});
  }, []);
  return (
    <Stack screenOptions={{ headerShown: false, animation: "default", gestureEnabled: true }}>
      <Stack.Screen name="montage/mitnehmen/[id]" options={{ presentation: "formSheet", sheetAllowedDetents: [0.92], sheetGrabberVisible: true, sheetCornerRadius: 28 }} />
    </Stack>
  );
}

import { useEffect } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { Outfit_600SemiBold } from "@expo-google-fonts/outfit";
import { LangProvider, useT } from "@/lib/i18n";
import { AuthProvider, useAuth } from "@/lib/auth";
import { DataProvider } from "@/lib/data";
import { c } from "@/lib/theme";
import { LoginScreen, Logo } from "@/components/login";
import { Btn, T, ToastProvider } from "@/components/ui";

void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: c.bg, gap: 12 }}>
      <T w="bold" size={20} center>
        Etwas ist schiefgelaufen · حدث خطأ
      </T>
      <T size={13} color={c.text2} center>
        {error.message}
      </T>
      <Pressable onPress={() => void retry()} style={{ marginTop: 10, backgroundColor: c.text, borderRadius: 14, paddingHorizontal: 22, paddingVertical: 12 }}>
        <T w="bold" color="#fff">Erneut versuchen · إعادة المحاولة</T>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <LangProvider>
          <AuthProvider>
            <StatusBar style="dark" />
            <ToastProvider>
              <Gate />
            </ToastProvider>
          </AuthProvider>
        </LangProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Gate() {
  const { state, signOut } = useAuth();
  const { ready, t } = useT();
  const [fonts] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Outfit_600SemiBold,
    "Thmanyah-Regular": require("../../assets/fonts/Thmanyah-Regular.otf"),
    "Thmanyah-Medium": require("../../assets/fonts/Thmanyah-Medium.otf"),
    "Thmanyah-Bold": require("../../assets/fonts/Thmanyah-Bold.otf"),
  });
  const loaded = state.status !== "loading" && ready && fonts;
  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded)
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}>
        <ActivityIndicator color={c.text2} />
      </View>
    );
  if (state.status === "signedOut") return <LoginScreen />;
  if (state.status === "noOrg")
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 18, backgroundColor: c.bg }}>
        <Logo size={64} />
        <T size={16} center color={c.text2}>
          {t.login.noAccess}
        </T>
        <Btn kind="secondary" label={t.settings.signOut} onPress={() => void signOut()} />
      </View>
    );
  if (state.status !== "ready") return null;
  return (
    <DataProvider key={state.org.id} orgId={state.org.id}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="box/[id]" />
        <Stack.Screen name="add" options={{ presentation: "modal" }} />
        <Stack.Screen name="settings" options={{ presentation: "modal" }} />
        <Stack.Screen name="walls" />
      </Stack>
    </DataProvider>
  );
}

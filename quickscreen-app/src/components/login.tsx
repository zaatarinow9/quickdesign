import { useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/lib/auth";
import { LANG_NAMES, LANGS, useT } from "@/lib/i18n";
import { c, fontFor } from "@/lib/theme";
import { Btn, Icon, T } from "./ui";

export function Logo({ size = 84 }: { size?: number }) {
  return (
    <LinearGradient colors={[c.magenta, c.violet, c.cyan]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.26, alignItems: "center", justifyContent: "center" }}>
      <Icon name="tv-outline" size={size * 0.52} color="#fff" />
    </LinearGradient>
  );
}

export function LoginScreen({ notice }: { notice?: string }) {
  const { signIn } = useAuth();
  const { t, rtl, lang, setLang } = useT();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(notice ?? null);

  const submit = async () => {
    if (!email || !password) return;
    setBusy(true);
    setErr(null);
    const r = await signIn(email, password);
    setBusy(false);
    if (r !== "ok") setErr(r === "wrong" ? t.login.wrong : t.login.offline);
  };

  const input = { height: 54, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, color: c.text, paddingHorizontal: 16, fontSize: 16, fontFamily: fontFor(rtl), textAlign: (rtl ? "right" : "left") as "right" | "left" };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <View pointerEvents="none" style={{ position: "absolute", left: -90, top: -120, width: 420, height: 420, borderRadius: 210, backgroundColor: `${c.magenta}30` }} />
      <View pointerEvents="none" style={{ position: "absolute", right: -140, top: 140, width: 380, height: 380, borderRadius: 190, backgroundColor: `${c.cyan}22` }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 60, paddingHorizontal: 28, paddingBottom: insets.bottom + 30, gap: 26 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -28, paddingHorizontal: 28, flexGrow: 0 }}>
          {LANGS.filter((l) => ["de", "ar", "tr", "en"].includes(l)).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" style={{ height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: "center", backgroundColor: l === lang ? c.text : "transparent", borderWidth: 1, borderColor: l === lang ? c.text : c.line }}>
              <T w="semibold" size={13} color={l === lang ? c.bg : c.text2}>
                {LANG_NAMES[l]}
              </T>
            </Pressable>
          ))}
        </ScrollView>
        <Logo />
        <View style={{ gap: 8 }}>
          <T display size={38}>
            QuickScreen
          </T>
          <T size={16} color={c.text2}>
            {t.login.tagline}
          </T>
        </View>
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <T w="medium" size={13} color="#d4d4d8">
              {t.login.email}
            </T>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" placeholder="name@firma.de" placeholderTextColor={c.text3} style={input} returnKeyType="next" />
          </View>
          <View style={{ gap: 6 }}>
            <T w="medium" size={13} color="#d4d4d8">
              {t.login.password}
            </T>
            <View>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry={!show} textContentType="password" autoComplete="password" placeholder="••••••••" placeholderTextColor={c.text3} style={[input, rtl ? { paddingLeft: 52 } : { paddingRight: 52 }]} returnKeyType="go" onSubmitEditing={() => void submit()} />
              <Pressable accessibilityRole="button" accessibilityLabel={show ? "Passwort verbergen" : "Passwort anzeigen"} onPress={() => setShow((s) => !s)} style={{ position: "absolute", [rtl ? "left" : "right"]: 6, top: 5, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <Icon name={show ? "eye-off-outline" : "eye-outline"} size={20} color={c.text2} />
              </Pressable>
            </View>
          </View>
          {err ? (
            <T size={14} color={c.red}>
              {err}
            </T>
          ) : null}
          <Btn label={t.login.signIn} onPress={() => void submit()} busy={busy} disabled={!email || !password} style={{ marginTop: 6 }} />
          <T size={13} color={c.text3} center>
            {t.login.help}
          </T>
        </View>
        <T size={12} color={c.text3} center style={{ marginTop: 20 }}>
          {t.login.by}
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

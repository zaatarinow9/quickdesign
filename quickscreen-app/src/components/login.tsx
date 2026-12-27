import { useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "@/lib/auth";
import { LANG_NAMES, LANGS, useT } from "@/lib/i18n";
import { c, cardShadow, fontFor } from "@/lib/theme";
import { Brand, LogoMark } from "./brand";
import { Btn, GradientLine, Icon, InkGrid, Row, T } from "./ui";

export { LogoMark as Logo };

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

  const input = [{ height: 54, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, color: c.text, paddingHorizontal: 16, fontSize: 16, fontFamily: fontFor(rtl), textAlign: (rtl ? "right" : "left") as "right" | "left" }, cardShadow];

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
        <View style={{ backgroundColor: c.ink, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, overflow: "hidden", paddingTop: insets.top + 18, paddingHorizontal: 22, paddingBottom: 30 }}>
          <InkGrid />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} style={{ flexGrow: 0, marginHorizontal: -22, paddingHorizontal: 22 }}>
            {LANGS.map((l) => (
              <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" accessibilityState={{ selected: l === lang }} style={{ height: 32, paddingHorizontal: 12, borderRadius: 10, justifyContent: "center", backgroundColor: l === lang ? "#fff" : c.ink3 }}>
                <T w="bold" size={12.5} color={l === lang ? c.text : c.onInk2}>
                  {LANG_NAMES[l]}
                </T>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ alignItems: "center", marginTop: 38, gap: 16 }}>
            <LogoMark size={76} light />
            <Brand light size={26} />
            <T size={15} color={c.onInk2} center>
              {t.login.tagline}
            </T>
          </View>
          <GradientLine style={{ position: "absolute", left: 0, right: 0, bottom: 0 }} />
        </View>

        <View style={{ paddingHorizontal: 22, paddingTop: 26, gap: 14 }}>
          <View style={{ gap: 6 }}>
            <T w="bold" size={13.5} color={c.text2}>
              {t.login.email}
            </T>
            <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" placeholder="name@firma.de" placeholderTextColor={c.text3} style={input} returnKeyType="next" />
          </View>
          <View style={{ gap: 6 }}>
            <T w="bold" size={13.5} color={c.text2}>
              {t.login.password}
            </T>
            <View>
              <TextInput value={password} onChangeText={setPassword} secureTextEntry={!show} textContentType="password" autoComplete="password" placeholder="••••••••" placeholderTextColor={c.text3} style={[...input, rtl ? { paddingLeft: 52 } : { paddingRight: 52 }]} returnKeyType="go" onSubmitEditing={() => void submit()} />
              <Pressable accessibilityRole="button" accessibilityLabel={show ? t.login.hide : t.login.show} onPress={() => setShow((s) => !s)} style={{ position: "absolute", [rtl ? "left" : "right"]: 6, top: 5, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                <Icon name={show ? "eye-off-outline" : "eye-outline"} size={20} color={c.text2} />
              </Pressable>
            </View>
          </View>
          {err ? (
            <Row gap={8}>
              <Icon name="alert-circle" size={17} color={c.red} />
              <T size={14} color={c.red} style={{ flex: 1 }}>
                {err}
              </T>
            </Row>
          ) : null}
          <Btn label={t.login.signIn} onPress={() => void submit()} busy={busy} disabled={!email || !password} style={{ marginTop: 6 }} />
          <T size={13} color={c.text3} center>
            {t.login.help}
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

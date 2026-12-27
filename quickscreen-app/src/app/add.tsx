import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useOrg } from "@/lib/auth";
import { useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { sb } from "@/lib/supabase";
import { c, cardShadow, fontFor } from "@/lib/theme";
import { Btn, Icon, InkHeader, Page, Row, RoundBtn, T, useToast } from "@/components/ui";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export default function AddBox() {
  const org = useOrg();
  const { refresh } = useData();
  const { t, rtl } = useT();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"code" | "name">("code");
  const [name, setName] = useState("");
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const press = (k: string) => {
    if (!k) return;
    void Haptics.selectionAsync();
    setErr(null);
    setCode((v) => (k === "del" ? v.slice(0, -1) : (v + k).slice(0, 6)));
  };

  const add = async () => {
    setBusy(true);
    setErr(null);
    const { error } = await sb.rpc("add_screen_with_code", { p_org: org.id, p_code: code, p_name: name.trim() || t.screens.title, p_orientation: orientation });
    setBusy(false);
    if (error) {
      setStep("code");
      return setErr(/pairing|code/i.test(error.message) ? t.add.badCode : t.add.failed);
    }
    toast(t.add.done);
    await refresh();
    router.back();
  };

  const header = (
    <InkHeader>
      <Row style={{ justifyContent: "space-between" }}>
        <RoundBtn onInk icon="close" label={t.common.close} onPress={() => router.back()} />
        <T w="bold" size={15} color={c.onInk2}>
          {t.add.title}
        </T>
        <View style={{ width: 40 }} />
      </Row>
      {/* Fernseher mit Code */}
      <View style={{ alignItems: "center", marginTop: 18 }}>
        <View style={{ width: 200, aspectRatio: 16 / 9, backgroundColor: c.ink2, borderRadius: 12, borderWidth: 4, borderColor: c.ink3, alignItems: "center", justifyContent: "center", direction: "ltr" }}>
          <T num size={26} color="#fff" style={{ letterSpacing: 4 }}>
            {code.padEnd(6, "·")}
          </T>
        </View>
        <View style={{ width: 54, height: 5, backgroundColor: c.ink3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
      </View>
    </InkHeader>
  );

  return (
    <Page tabs={false} header={header} gap={16}>
      {step === "code" ? (
        <>
          <View style={{ gap: 6, alignItems: "center" }}>
            <T display size={21} center>
              {t.add.lead}
            </T>
            <T size={14} color={c.text2} center>
              {t.add.sub}
            </T>
          </View>
          <View style={{ flexDirection: "row", gap: 8, justifyContent: "center", direction: "ltr" }}>
            {Array.from({ length: 6 }, (_, i) => {
              const focused = i === code.length;
              return (
                <View key={i} style={[{ width: 46, height: 58, borderRadius: 14, backgroundColor: c.card, borderWidth: focused ? 2 : 1, borderColor: err ? c.red : focused ? c.text : c.line, alignItems: "center", justifyContent: "center" }, cardShadow]}>
                  <T num size={26}>
                    {code[i] ?? ""}
                  </T>
                </View>
              );
            })}
          </View>
          {err ? (
            <Row gap={8} style={{ justifyContent: "center" }}>
              <Icon name="alert-circle" size={17} color={c.red} />
              <T size={13.5} color={c.red} style={{ flexShrink: 1 }}>
                {err}
              </T>
            </Row>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, direction: "ltr" }}>
            {KEYS.map((k, i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={k === "del" ? "⌫" : k} disabled={!k} onPress={() => press(k)} style={({ pressed }) => [{ width: "31.8%", height: 54, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: !k ? "transparent" : pressed ? c.card3 : c.card, borderWidth: k ? 1 : 0, borderColor: c.line }, k ? cardShadow : null]}>
                {k === "del" ? (
                  <Icon name="backspace-outline" size={22} />
                ) : (
                  <T num size={24}>
                    {k}
                  </T>
                )}
              </Pressable>
            ))}
          </View>
          <Btn icon="arrow-forward" label={t.add.next} disabled={code.length !== 6} onPress={() => setStep("name")} />
          <Pressable accessibilityRole="link" onPress={() => router.push("/guide")} hitSlop={8}>
            <T w="bold" size={14} color={c.text2} center>
              {t.add.noCode}
            </T>
          </Pressable>
        </>
      ) : (
        <>
          <View style={{ gap: 6 }}>
            <T w="bold" size={13.5} color={c.text2}>
              {t.add.name}
            </T>
            <TextInput value={name} onChangeText={setName} autoFocus placeholder={t.add.namePh} placeholderTextColor={c.text3} style={[{ height: 54, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, color: c.text, paddingHorizontal: 16, fontSize: 16, fontFamily: fontFor(rtl), textAlign: rtl ? "right" : "left" }, cardShadow]} />
          </View>
          <View style={{ gap: 6 }}>
            <T w="bold" size={13.5} color={c.text2}>
              {t.add.orientation}
            </T>
            <Row gap={10}>
              {(["landscape", "portrait"] as const).map((o) => {
                const sel = orientation === o;
                return (
                  <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => setOrientation(o)} style={[{ flex: 1, height: 104, borderRadius: 16, borderWidth: sel ? 2 : 1, borderColor: sel ? c.text : c.line, backgroundColor: c.card, alignItems: "center", justifyContent: "center", gap: 10 }, cardShadow]}>
                    <View style={{ width: o === "landscape" ? 48 : 27, height: o === "landscape" ? 27 : 48, borderRadius: 5, backgroundColor: sel ? c.text : c.card3 }} />
                    <T w="bold" size={14}>
                      {o === "landscape" ? t.box.landscape : t.box.portrait}
                    </T>
                  </Pressable>
                );
              })}
            </Row>
          </View>
          <Btn icon="add" label={t.add.add} busy={busy} onPress={() => void add()} />
          <Btn kind="secondary" label={t.common.back} onPress={() => setStep("code")} />
        </>
      )}
    </Page>
  );
}

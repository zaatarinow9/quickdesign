import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useOrg } from "@/lib/auth";
import { useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { sb } from "@/lib/supabase";
import { c, fontFor } from "@/lib/theme";
import { Btn, Icon, Page, Row, RoundBtn, T, useToast } from "@/components/ui";

export default function AddBox() {
  const org = useOrg();
  const { refresh } = useData();
  const { t, rtl } = useT();
  const toast = useToast();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const add = async () => {
    setBusy(true);
    setErr(null);
    const { error } = await sb.rpc("add_screen_with_code", { p_org: org.id, p_code: code, p_name: name.trim() || "Bildschirm", p_orientation: orientation });
    setBusy(false);
    if (error) return setErr(/pairing|code/i.test(error.message) ? t.add.badCode : t.add.failed);
    toast(t.add.done);
    await refresh();
    router.back();
  };

  return (
    <Page tabs={false} title={t.add.title} right={<RoundBtn icon="close" label={t.common.close} onPress={() => router.back()} />}>
      <T size={15} color={c.text2}>
        {t.add.lead}
      </T>
      <T w="medium" size={13} color="#d4d4d8">
        {t.add.code}
      </T>
      <TextInput
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoFocus
        placeholder="000000"
        placeholderTextColor={c.text3}
        style={{ height: 76, borderRadius: 18, borderWidth: 1, borderColor: code.length === 6 ? c.magenta : c.line, backgroundColor: c.card, color: c.text, fontSize: 40, letterSpacing: 12, textAlign: "center", fontFamily: "SpaceGrotesk_700Bold" }}
      />
      <T w="medium" size={13} color="#d4d4d8">
        {t.add.name}
      </T>
      <TextInput value={name} onChangeText={setName} placeholderTextColor={c.text3} placeholder="…" style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, color: c.text, paddingHorizontal: 16, fontSize: 16, fontFamily: fontFor(rtl), textAlign: rtl ? "right" : "left" }} />
      <T w="medium" size={13} color="#d4d4d8">
        {t.add.orientation}
      </T>
      <Row gap={10}>
        {(["landscape", "portrait"] as const).map((o) => (
          <Pressable key={o} onPress={() => setOrientation(o)} style={{ flex: 1, height: 96, borderRadius: 16, borderWidth: 2, borderColor: orientation === o ? c.magenta : c.line, backgroundColor: c.card, alignItems: "center", justifyContent: "center", gap: 8 }}>
            <View style={{ width: o === "landscape" ? 46 : 26, height: o === "landscape" ? 26 : 46, borderRadius: 4, borderWidth: 2, borderColor: orientation === o ? c.magenta : c.text2 }} />
            <T w="semibold" size={13}>
              {o === "landscape" ? t.walls.landscape : t.walls.portrait}
            </T>
          </Pressable>
        ))}
      </Row>
      {err ? (
        <Row gap={8}>
          <Icon name="alert-circle" size={18} color={c.red} />
          <T size={14} color={c.red} style={{ flex: 1 }}>
            {err}
          </T>
        </Row>
      ) : null}
      <Btn icon="add-circle-outline" label={t.add.add} busy={busy} disabled={code.length !== 6} onPress={() => void add()} />
    </Page>
  );
}

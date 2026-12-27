import { Linking, View } from "react-native";
import { router } from "expo-router";
import { LANG_NAMES, SUPPORT, useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Btn, Card, ListRow, Page, Row, Section, Sep, T } from "@/components/ui";

export default function Help() {
  const { t, lang } = useT();
  const steps = t.help.steps;
  return (
    <Page title={t.help.title}>
      <Row gap={10}>
        <Btn icon="logo-whatsapp" label={t.help.whatsapp} style={{ flex: 1 }} onPress={() => void Linking.openURL(SUPPORT.whatsapp)} />
        <Btn kind="secondary" icon="call-outline" label={t.help.call} style={{ flex: 1 }} onPress={() => void Linking.openURL(`tel:${SUPPORT.phone}`)} />
      </Row>

      <Section title={t.help.connect} />
      <T size={13.5} color={c.text2} style={{ marginTop: -8 }}>
        {t.help.duration}
      </T>
      <Card style={{ padding: 14 }}>
        {steps.map((s, i) => (
          <Row key={i} align="stretch" gap={14}>
            <View style={{ alignItems: "center", width: 32 }}>
              <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.text, alignItems: "center", justifyContent: "center" }}>
                <T num size={16} color="#fff">
                  {String(i + 1)}
                </T>
              </View>
              {i < steps.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: c.card3, marginVertical: 4 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: i < steps.length - 1 ? 18 : 0, paddingTop: 4, gap: 3 }}>
              <T w="bold" size={15.5}>
                {s.t}
              </T>
              <T size={13.5} color={c.text2} style={{ lineHeight: 20 }}>
                {s.d}
              </T>
            </View>
          </Row>
        ))}
      </Card>
      <Btn icon="add" label={t.help.cta} onPress={() => router.push("/add")} />

      <Card>
        <ListRow icon="language-outline" label={t.help.language} value={LANG_NAMES[lang]} onPress={() => router.push("/settings")} />
        <Sep />
        <ListRow icon="settings-outline" label={t.help.settings} onPress={() => router.push("/settings")} />
      </Card>
    </Page>
  );
}

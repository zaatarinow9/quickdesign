import { Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { GUIDE, LANG_NAMES, LANGS, useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Btn, Card, Icon, Page, Row, T, type IconName } from "@/components/ui";

const STEP_ICONS: IconName[] = ["git-network-outline", "tv-outline", "wifi-outline", "keypad-outline", "checkmark-done-circle-outline"];

export default function Guide() {
  const { lang, setLang, rtl } = useT();
  const g = GUIDE[lang];
  return (
    <Page title={g.title} eyebrow={g.sub}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {LANGS.map((l) => (
          <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: "center", backgroundColor: l === lang ? c.text : c.card, borderWidth: 1, borderColor: l === lang ? c.text : c.line }}>
            <T w="semibold" size={13} color={l === lang ? c.bg : c.text2}>
              {LANG_NAMES[l]}
            </T>
          </Pressable>
        ))}
      </ScrollView>
      <View>
        {g.steps.map((s, i) => (
          <Row key={i} align="stretch" gap={14}>
            <View style={{ alignItems: "center", width: 44 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: i === g.steps.length - 1 ? c.green : c.magenta, alignItems: "center", justifyContent: "center" }}>
                <T display size={18} color="#fff">
                  {i + 1}
                </T>
              </View>
              {i < g.steps.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: c.line, marginVertical: 4 }} /> : null}
            </View>
            <Card style={{ flex: 1, marginBottom: 12, gap: 8 }}>
              <Icon name={STEP_ICONS[i] ?? "ellipse-outline"} size={22} color={c.cyan} />
              <T size={15} style={{ lineHeight: rtl ? 26 : 22 }}>
                {s}
              </T>
            </Card>
          </Row>
        ))}
      </View>
      <Btn icon="add-circle-outline" label={g.cta} onPress={() => router.push("/add")} />
    </Page>
  );
}

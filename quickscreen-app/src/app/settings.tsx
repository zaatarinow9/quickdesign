import { Linking, Pressable, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { LANG_NAMES, LANGS, SUPPORT, useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Card, Icon, ListRow, Page, Row, RoundBtn, Section, Sep, T } from "@/components/ui";

export default function Settings() {
  const { state, signOut, pickOrg } = useAuth();
  const { t, lang, setLang, rtl } = useT();
  if (state.status !== "ready") return null;

  return (
    <Page tabs={false} title={t.settings.title} right={<RoundBtn icon="close" label={t.common.close} onPress={() => router.back()} />}>
      <Card>
        <Row gap={12} style={{ padding: 14 }}>
          <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: c.text, alignItems: "center", justifyContent: "center" }}>
            <T num size={20} color="#fff">
              {(state.org.name || state.email || "?").slice(0, 1).toUpperCase()}
            </T>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T w="bold" size={16} lines={1}>
              {state.org.name}
            </T>
            <T size={13} color={c.text2} lines={1}>
              {state.email}
            </T>
          </View>
        </Row>
      </Card>

      {state.orgs.length > 1 ? (
        <>
          <Section title={t.settings.customer} />
          <Card>
            {state.orgs.map((o, i) => (
              <View key={o.id}>
                {i ? <Sep /> : null}
                <ListRow
                  icon="business-outline"
                  label={o.name}
                  right={o.id === state.org.id ? <Icon name="checkmark" size={18} color={c.text} /> : <View />}
                  onPress={() => {
                    void pickOrg(o);
                    router.back();
                  }}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <Section title={t.settings.language} />
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 8 }}>
        {LANGS.map((l) => {
          const on = l === lang;
          return (
            <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setLang(l)} style={{ width: "31.6%", height: 46, borderRadius: 12, justifyContent: "center", alignItems: "center", backgroundColor: on ? c.text : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}>
              <T w="bold" size={14} color={on ? "#fff" : c.text} center>
                {LANG_NAMES[l]}
              </T>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ marginTop: 6 }}>
        <ListRow icon="logo-whatsapp" label={t.settings.support} onPress={() => void Linking.openURL(SUPPORT.whatsapp)} />
        <Sep />
        <ListRow icon="log-out-outline" label={t.settings.signOut} danger onPress={() => void signOut()} />
      </Card>
      <T size={12} color={c.text3} center>
        {`QuickScreen · ${t.settings.version} ${Constants.expoConfig?.version ?? ""}`}
      </T>
    </Page>
  );
}

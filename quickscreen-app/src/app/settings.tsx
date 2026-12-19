import { Linking, Pressable, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { LANG_NAMES, LANGS, useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Btn, Card, Icon, Page, Row, RoundBtn, T } from "@/components/ui";

export default function Settings() {
  const { state, signOut, pickOrg } = useAuth();
  const { t, lang, setLang } = useT();
  if (state.status !== "ready") return null;

  return (
    <Page tabs={false} title={t.settings.title} right={<RoundBtn icon="close" label={t.common.close} onPress={() => router.back()} />}>
      <Card style={{ gap: 6 }}>
        <T size={12.5} color={c.text2}>
          {t.settings.account}
        </T>
        <T w="semibold" size={16}>
          {state.email}
        </T>
      </Card>

      {state.orgs.length > 1 ? (
        <Card style={{ gap: 4, padding: 6 }}>
          <T size={12.5} color={c.text2} style={{ padding: 10 }}>
            {t.settings.customer}
          </T>
          {state.orgs.map((o) => (
            <Pressable key={o.id} onPress={() => { void pickOrg(o); router.back(); }} style={{ padding: 12, borderRadius: 12, backgroundColor: o.id === state.org.id ? `${c.magenta}22` : "transparent" }}>
              <Row>
                <T w="semibold" size={15} style={{ flex: 1 }}>
                  {o.name}
                </T>
                {o.id === state.org.id ? <Icon name="checkmark" size={18} color={c.magenta} /> : null}
              </Row>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <Card style={{ gap: 10 }}>
        <T size={12.5} color={c.text2}>
          {t.settings.language}
        </T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {LANGS.map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: "center", backgroundColor: l === lang ? c.text : c.card2, borderWidth: 1, borderColor: l === lang ? c.text : c.line }}>
              <T w="semibold" size={13} color={l === lang ? c.bg : c.text2}>
                {LANG_NAMES[l]}
              </T>
            </Pressable>
          ))}
        </View>
      </Card>

      <Btn kind="secondary" icon="help-buoy-outline" label={t.settings.support} onPress={() => void Linking.openURL("https://quickdesign24.de/kontakt")} />
      <Btn kind="danger" icon="log-out-outline" label={t.settings.signOut} onPress={() => void signOut()} />
      <T size={12} color={c.text3} center>
        {`${t.settings.version} ${Constants.expoConfig?.version ?? ""}`}
      </T>
    </Page>
  );
}

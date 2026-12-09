import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { brand, font, space, useColors } from "@/lib/theme";
import { REMINDER_OPTIONS, reminderMinutes, scheduleReminders, setReminderMinutes, type ReminderMin } from "@/lib/reminders";
import { Avatar, Icon, Item, List, Page, Section, shadow, Txt } from "@/components/ui";

/** Profil: Konto, Sprache, Erinnerungen, weitere Bereiche, Abmelden */
export default function Profil() {
  const { t, lang, setLang } = useT();
  const { state, signOut } = useAuth();
  const me = state.status === "ready" ? state.me : null;
  const unread = state.status === "ready" ? state.unread : 0;
  const c = useColors();
  const [rem, setRem] = useState<ReminderMin>(0);
  useEffect(() => {
    void reminderMinutes().then(setRem);
  }, []);
  const p = t.x.profil;
  const remLabel: Record<ReminderMin, string> = { 0: p.off, 15: p.min15, 30: p.min30, 1440: p.day1 };
  const changeRem = async (v: string) => {
    const n = Number(v) as ReminderMin;
    setRem(n);
    await setReminderMinutes(n);
    void scheduleReminders();
  };

  return (
    <Page back title={p.title}>
      <View style={{ alignItems: "center", marginTop: 10, paddingHorizontal: space.page }}>
        <Avatar name={me?.name || me?.email || "?"} url={me?.avatar} size={104} ring />
        <Txt v="title" center style={{ marginTop: 12 }}>{me?.name || me?.email}</Txt>
        <Txt v="meta" center style={{ fontSize: 14 }}>{me ? `${p.roles[me.role]} · QuickDesign` : ""}</Txt>
      </View>
      <Section title={p.account}>
        <List>
          <Item icon="mail" tone="blue" title={p.email} value={me?.email} chevron={false} />
          <Item icon="language" tone="violet" title={p.language} value={lang === "de" ? "Deutsch" : "العربية"} onPress={() => setLang(lang === "de" ? "ar" : "de")} />
          <Item icon="notifications" tone="red" title={p.notifications} value={unread ? String(unread) : undefined} onPress={() => router.push("/notifications")} />
          <Item icon="settings" tone="gray" title={t.more.settings} onPress={() => router.push("/more/settings")} />
        </List>
      </Section>
      <Section title={p.reminder}>
        <View style={{ flexDirection: "row", height: 46, borderRadius: 16, backgroundColor: c.fill, padding: 4, gap: 4 }}>
          {REMINDER_OPTIONS.map((o) => {
            const on = rem === o;
            return (
              <Pressable key={o} onPress={() => void changeRem(String(o))} style={{ flex: 1, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.card : "transparent", ...(on ? shadow(false) : {}) }}>
                <Text style={{ fontFamily: on ? font.semibold : font.regular, fontSize: 14, color: on ? c.text : c.text2 }}>{remLabel[o]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Txt v="caption" style={{ marginTop: 8 }}>{p.reminderHint}</Txt>
      </Section>
      {me?.full ? (
        <Section>
          <List>
            <Item icon="stats-chart" tone="green" title={p.overview} onPress={() => router.push("/uebersicht")} />
          </List>
        </Section>
      ) : null}
      <Section title={p.more}>
        <List>
          <Item icon="briefcase" tone="magenta" title={p.orders} onPress={() => router.push("/work")} />
          <Item icon="people" tone="blue" title={t.more.customers} onPress={() => router.push("/customers")} />
          <Item icon="mail-unread" tone="magenta" title={t.more.inquiries} onPress={() => router.push("/inquiries")} />
          <Item icon="folder" tone="amber" title={t.tabs.files} onPress={() => router.push("/files")} />
          <Item icon="bag-handle" tone="violet" title={t.more.shop} onPress={() => router.push("/more/shop")} />
          <Item icon="document-text" tone="amber" title={t.more.offers} onPress={() => router.push({ pathname: "/more/documents", params: { kind: "angebot" } })} />
          <Item icon="receipt" tone="green" title={t.more.invoices} onPress={() => router.push({ pathname: "/more/documents", params: { kind: "rechnung" } })} />
          <Item icon="checkmark-done-circle" tone="amber" title={t.more.notes} onPress={() => router.push("/notes")} />
          <Item icon="tv" tone="blue" title={lang === "ar" ? "إعداد QuickScreen" : "QuickScreen einrichten"} onPress={() => router.push("/quickscreen")} />
        </List>
      </Section>
      <View style={{ paddingHorizontal: space.page, marginTop: 26 }}>
        <Pressable
          onPress={() => Alert.alert(p.logoutAsk, me?.email, [{ text: t.common.cancel, style: "cancel" }, { text: p.logout, style: "destructive", onPress: () => void signOut() }])}
          style={({ pressed }) => ({ height: 52, borderRadius: 18, backgroundColor: c.card, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.7 : 1 })}
        >
          <Icon name="log-out-outline" size={19} color={brand.red} />
          <Text style={{ fontFamily: font.semibold, fontSize: 15, color: brand.red }}>{p.logout}</Text>
        </Pressable>
        <Txt v="caption" center color={c.text3} style={{ marginTop: 14 }}>{`QuickDesign Team ${Constants.expoConfig?.version ?? ""}`}</Txt>
      </View>
    </Page>
  );
}

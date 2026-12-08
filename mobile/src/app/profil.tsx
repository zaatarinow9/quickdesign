import { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { space } from "@/lib/theme";
import { REMINDER_OPTIONS, reminderMinutes, scheduleReminders, setReminderMinutes, type ReminderMin } from "@/lib/reminders";
import { Avatar, FadeIn, Item, List, Page, Section, Segments, Txt } from "@/components/ui";

/** Profil: Konto, Sprache, Erinnerungen, weitere Bereiche, Abmelden */
export default function Profil() {
  const { t, lang, setLang } = useT();
  const { state, signOut } = useAuth();
  const me = state.status === "ready" ? state.me : null;
  const unread = state.status === "ready" ? state.unread : 0;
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
      <FadeIn style={{ alignItems: "center", gap: 6, marginTop: 6, paddingHorizontal: space.page }}>
        <Avatar name={me?.name || me?.email || "?"} url={me?.avatar} size={96} ring />
        <Txt v="title" center style={{ marginTop: 8 }}>{me?.name || me?.email}</Txt>
        <Txt v="meta" center>{me ? p.roles[me.role] : ""}</Txt>
      </FadeIn>
      <Section title={p.account}>
        <List>
          <Item icon="mail" tone="blue" title={p.email} value={me?.email} chevron={false} />
          <Item icon="language" tone="violet" title={p.language} value={lang === "de" ? "Deutsch" : "العربية"} onPress={() => setLang(lang === "de" ? "ar" : "de")} />
          <Item icon="notifications" tone="red" title={p.notifications} value={unread ? String(unread) : undefined} onPress={() => router.push("/notifications")} />
          <Item icon="settings" tone="gray" title={t.more.settings} onPress={() => router.push("/more/settings")} />
        </List>
      </Section>
      <Section title={p.reminder}>
        <View style={{ marginHorizontal: -space.page }}>
          <Segments value={String(rem)} onChange={(v) => void changeRem(v)} options={REMINDER_OPTIONS.map((o) => ({ value: String(o), label: remLabel[o] }))} />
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
        </List>
      </Section>
      <Section>
        <List>
          <Item
            icon="log-out-outline"
            tone="red"
            title={p.logout}
            danger
            chevron={false}
            onPress={() => Alert.alert(p.logoutAsk, me?.email, [{ text: t.common.cancel, style: "cancel" }, { text: p.logout, style: "destructive", onPress: () => void signOut() }])}
          />
        </List>
      </Section>
    </Page>
  );
}

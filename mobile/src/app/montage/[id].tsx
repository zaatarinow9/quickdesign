import { useState } from "react";
import { Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { space, useColors } from "@/lib/theme";
import { localDate, localTime, todayLocal, type Appt, type Member, type PackItem } from "@/lib/appointments";
import { Avatar, Card, ErrorView, FadeIn, haptic, Icon, Info, List, Loading, Page, Press, Section, Txt } from "@/components/ui";
import { MontageHero, PackList, VIOLET } from "@/components/montage";

/** Montage-Einsatz: Ort, Team, Mitnehmen-Liste, Abschließen */
export default function MontageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const { data, error, loading, reload, setData } = useApi<{ item: Appt; team: Member[] }>(`/appointments/${id}`);
  const [saving, setSaving] = useState(false);

  if (loading) return <Page back><Loading /></Page>;
  if (error || !data) return <Page back><ErrorView code={error ?? "error"} onRetry={reload} /></Page>;
  const a = data.item;
  const pack = a.packlist ?? [];
  const day = localDate(a.starts_at);
  const done = a.status === "erledigt";

  const save = async (next: PackItem[]) => {
    setData({ ...data, item: { ...a, packlist: next } });
    setSaving(true);
    try {
      await api(`/appointments/${id}`, { method: "PATCH", body: { packlist: next } });
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
      reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page back actions={[{ icon: "create-outline", onPress: () => router.push({ pathname: "/termin-neu", params: { id: a.id } }) }]} refreshing={saving}>
      <FadeIn style={{ paddingHorizontal: space.page, marginTop: 8 }}>
        <MontageHero it={{ source: "termin", item: a }} label={day === todayLocal() ? t.x.montage.today : f.weekday(day)} onPress={() => {}} />
      </FadeIn>

      <FadeIn index={1}>
        <Section title={t.x.montage.pack} action={{ label: t.x.montage.add, onPress: () => router.push(`/montage/mitnehmen/${a.id}`) }}>
          {pack.length ? (
            <>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: "hidden", marginBottom: 6 }}>
                <View style={{ height: 6, width: `${Math.round((pack.filter((p) => p.done).length / pack.length) * 100)}%`, backgroundColor: VIOLET }} />
              </View>
              <Txt v="caption" color={VIOLET} style={{ marginBottom: 8 }}>{t.x.montage.packed(pack.filter((p) => p.done).length, pack.length)}</Txt>
              <PackList
                items={pack}
                onToggle={(pid) => {
                  haptic.success();
                  void save(pack.map((p) => (p.id === pid ? { ...p, done: !p.done } : p)));
                }}
              />
            </>
          ) : (
            <Card>
              <Txt v="meta">{t.x.montage.emptyPack}</Txt>
            </Card>
          )}
          <Press onPress={() => router.push(`/montage/mitnehmen/${a.id}`)} style={{ marginTop: 12, height: 52, borderRadius: 16, borderWidth: 2, borderStyle: "dashed", borderColor: `${VIOLET}66`, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Icon name="add" size={20} color={VIOLET} />
            <Txt v="bodyStrong" color={VIOLET}>{t.x.montage.add}</Txt>
          </Press>
        </Section>
      </FadeIn>

      <FadeIn index={2}>
        <Section title={t.x.montage.team}>
          <Card style={{ gap: 12 }}>
            {a.staff.length ? (
              a.staff.map((e) => {
                const m = data.team.find((x) => x.email === e);
                return (
                  <View key={e} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <Avatar name={m?.name ?? e} url={m?.avatar} size={36} color={VIOLET} />
                    <Txt v="bodyStrong">{m?.name ?? e}</Txt>
                  </View>
                );
              })
            ) : (
              <Txt v="meta">–</Txt>
            )}
          </Card>
        </Section>
      </FadeIn>

      <FadeIn index={3}>
        <Section title={t.x.montage.details}>
          <List>
            <Info icon="time-outline" label={t.appt.when} value={`${f.weekday(day)}, ${localTime(a.starts_at)}–${localTime(a.ends_at)}`} />
            {a.customer ? <Info icon="person-outline" label={t.appt.customer} value={a.customer.company_name || a.customer.name} onPress={() => router.push(`/customers/${a.customer!.id}`)} /> : null}
            {a.agenda ? <Info icon="list-outline" label={t.appt.agenda} value={a.agenda} /> : null}
            {a.notes ? <Info icon="document-text-outline" label={t.appt.notes} value={a.notes} last /> : null}
          </List>
        </Section>
      </FadeIn>

      <FadeIn index={4} style={{ paddingHorizontal: space.page, marginTop: 26 }}>
        {done ? (
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="checkmark-circle" size={22} color="#18794e" />
            <Txt v="bodyStrong" color="#18794e">{t.x.montage.finished}{a.completion?.at ? ` · ${f.dateTime(a.completion.at)}` : ""}</Txt>
          </Card>
        ) : (
          <Press onPress={() => router.push(`/montage/abschluss/${a.id}`)} style={{ height: 56, borderRadius: 18, backgroundColor: "#18794e", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Icon name="checkmark-done" size={20} color="#fff" />
            <Txt v="bodyStrong" color="#fff">{t.x.abschluss.title}</Txt>
          </Press>
        )}
      </FadeIn>
    </Page>
  );
}

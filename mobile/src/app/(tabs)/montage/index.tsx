import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { space, useColors } from "@/lib/theme";
import { apptWho, isMontage, localDate, localTime, todayLocal, type CalItem } from "@/lib/appointments";
import { Empty, ErrorView, FadeIn, Icon, Loading, Page, Press, Segments, Txt } from "@/components/ui";
import { MontageHero, VIOLET } from "@/components/montage";



/** Montage: heutiger Einsatz groß, dann die nächsten Tage */
export default function Montage() {
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const [tab, setTab] = useState<"offen" | "erledigt">("offen");
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ items: CalItem[] }>("/appointments?days=14&wer=alle");
  const all = (data?.items ?? []).filter(isMontage);
  const isDone = (it: CalItem) => (it.source === "termin" ? it.item.status === "erledigt" : ["fertig", "abgeschlossen"].includes(it.item.status));
  const items = all.filter((it) => (tab === "erledigt" ? isDone(it) : !isDone(it) && !(it.source === "termin" && it.item.status === "abgesagt")));
  const today = todayLocal();
  const [first, ...rest] = items;
  const open = (it: CalItem) => router.push(it.source === "termin" ? `/montage/${it.item.id}` : `/auftrag/${it.item.id}`);

  return (
    <Page title={t.x.montage.title} subtitle={t.x.montage.sub(all.filter((x) => !isDone(x)).length)} profile actions={[{ icon: "add", accent: true, onPress: () => router.push({ pathname: "/termin-neu", params: { kind: "montage" } }) }]} refreshing={refreshing} onRefresh={refresh}>
      <Segments
        value={tab}
        onChange={setTab}
        options={[
          { value: "offen", label: t.x.montage.open },
          { value: "erledigt", label: t.x.montage.done },
        ]}
      />
      {loading ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView code={error} onRetry={reload} />
      ) : !first ? (
        <Empty text={t.x.montage.none} icon="construct-outline" />
      ) : (
        <>
          <FadeIn index={0} style={{ paddingHorizontal: space.page, marginTop: 18 }}>
            <MontageHero it={first} label={localDate(first.item.starts_at) === today ? t.x.montage.today : f.weekday(localDate(first.item.starts_at))} onPress={() => open(first)} />
          </FadeIn>
          {rest.length ? (
            <View style={{ paddingHorizontal: space.page, marginTop: 26, gap: 10 }}>
              <Txt v="heading">{t.x.montage.next}</Txt>
              {rest.map((it, i) => {
                const d = new Date(it.item.starts_at);
                const pack = it.source === "termin" ? it.item.packlist ?? [] : [];
                return (
                  <FadeIn key={`${it.source}-${it.item.id}`} index={i + 1}>
                    <Press onPress={() => open(it)} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 20, backgroundColor: c.card }}>
                      <View style={{ width: 50, height: 54, borderRadius: 14, backgroundColor: `${VIOLET}18`, alignItems: "center", justifyContent: "center" }}>
                        <Txt v="caption" color={VIOLET}>{f.weekday(localDate(it.item.starts_at)).split(/[ ,]/)[0].slice(0, 2)}</Txt>
                        <Txt v="title" color={VIOLET} style={{ lineHeight: 26 }}>{String(d.getDate())}</Txt>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt v="bodyStrong" lines={1}>{it.item.title}</Txt>
                        <Txt v="meta" lines={1}>{it.source === "termin" ? [apptWho(it.item), it.item.location].filter(Boolean).join(" · ") : it.item.who}</Txt>
                        {pack.length ? (
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 }}>
                            <Icon name="cube-outline" size={13} color={c.text2} />
                            <Txt v="caption">{t.x.montage.packed(pack.filter((p) => p.done).length, pack.length)}</Txt>
                          </View>
                        ) : null}
                      </View>
                      <Txt v="label" color={c.text2}>{localTime(it.item.starts_at)}</Txt>
                    </Press>
                  </FadeIn>
                );
              })}
            </View>
          ) : null}
        </>
      )}
    </Page>
  );
}

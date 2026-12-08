import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { brand, font, space, useColors } from "@/lib/theme";
import { addDays, apptWho, isTermin, kindStyle, localDate, localTime, todayLocal, type CalItem } from "@/lib/appointments";
import { Chip, Empty, ErrorView, FadeIn, Icon, Loading, Page, Press, Segments, Txt } from "@/components/ui";

/** Termine mit Kunden: Wochenleiste oben, Tagesliste darunter */
export default function Termine() {
  const { t, lang, rtl } = useT();
  const f = fmt(lang);
  const c = useColors();
  const today = todayLocal();
  const [day, setDay] = useState(today);
  const [wer, setWer] = useState<"mich" | "alle">("alle");
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ items: CalItem[] }>(`/appointments?days=21&wer=${wer}`);
  const items = useMemo(() => (data?.items ?? []).filter(isTermin), [data]);
  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(today, i)), [today]);
  const busy = new Set(items.map((it) => localDate(it.item.starts_at)));
  const list = items.filter((it) => localDate(it.item.starts_at) === day);
  const month = safeMonth(lang, day);

  return (
    <Page title={t.x.termine.title} subtitle={month} profile actions={[{ icon: "add", accent: true, onPress: () => router.push("/termin-neu") }]} refreshing={refreshing} onRefresh={refresh}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingHorizontal: space.page, paddingTop: 14, direction: rtl ? "rtl" : "ltr" }}>
        {days.map((d) => {
          const on = d === day;
          const dt = new Date(`${d}T12:00:00`);
          return (
            <Press key={d} onPress={() => setDay(d)} style={{ width: 48, height: 70, borderRadius: 18, backgroundColor: on ? c.primary : c.card, alignItems: "center", justifyContent: "center", gap: 3 }}>
              <Text style={{ fontFamily: font.medium, fontSize: 12, color: on ? c.onPrimary : c.text2 }}>{safeWeekday(lang, dt)}</Text>
              <Text style={{ fontFamily: font.bold, fontSize: 18, color: on ? c.onPrimary : c.text }}>{dt.getDate()}</Text>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: busy.has(d) ? (on ? "#ff6fb5" : brand.magenta) : "transparent" }} />
            </Press>
          );
        })}
      </ScrollView>
      <Segments
        value={wer}
        onChange={setWer}
        options={[
          { value: "alle", label: t.appt.all },
          { value: "mich", label: t.appt.mine },
        ]}
      />
      <View style={{ paddingHorizontal: space.page, marginTop: 18 }}>
        <Txt v="heading">{day === today ? `${t.common.today} · ${f.weekday(day)}` : f.weekday(day)}</Txt>
      </View>
      {loading ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView code={error} onRetry={reload} />
      ) : !list.length ? (
        <Empty text={t.x.termine.empty} icon="calendar-clear-outline" />
      ) : (
        <View style={{ paddingHorizontal: space.page, gap: 10, marginTop: 10 }}>
          {list.map((it, i) => {
            const termin = it.source === "termin" ? it.item : null;
            const k = termin ? kindStyle[termin.kind] ?? kindStyle.sonstiges : kindStyle.besprechung;
            const off = termin?.status === "abgesagt";
            return (
              <FadeIn key={`${it.source}-${it.item.id}`} index={i}>
                <Press
                  onPress={() => router.push(termin ? `/termin/${it.item.id}` : `/auftrag/${it.item.id}`)}
                  style={{ flexDirection: "row", gap: 12, padding: 14, borderRadius: 20, backgroundColor: c.card, opacity: off ? 0.55 : 1, borderCurve: "continuous" }}
                >
                  <View style={{ width: 52 }}>
                    <Txt v="bodyStrong">{localTime(it.item.starts_at)}</Txt>
                    <Txt v="meta">{localTime(it.item.ends_at)}</Txt>
                  </View>
                  <View style={{ width: 4, borderRadius: 2, backgroundColor: k.color }} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt v="bodyStrong" lines={1} style={{ textDecorationLine: off ? "line-through" : "none" }}>{termin ? termin.title || t.appt.kinds[termin.kind] : it.item.title}</Txt>
                    <Txt v="meta" lines={1}>{[termin ? apptWho(termin) : it.source === "auftrag" ? it.item.who : "", termin?.location].filter(Boolean).join(" · ")}</Txt>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                      <Icon name={k.icon} size={13} color={k.color} />
                      <Txt v="caption" color={k.color}>{termin ? t.appt.kinds[termin.kind] : t.x.termine.order}</Txt>
                      {termin && termin.status !== "geplant" ? <Chip label={t.appt.status[termin.status]} tone={termin.status === "erledigt" ? "green" : termin.status === "abgesagt" ? "red" : "blue"} /> : null}
                    </View>
                  </View>
                </Press>
              </FadeIn>
            );
          })}
        </View>
      )}
    </Page>
  );
}

function safeMonth(lang: string, d: string) {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "de-DE", { month: "long", year: "numeric" }).format(new Date(`${d}T12:00:00`));
  } catch {
    return d.slice(0, 7);
  }
}
function safeWeekday(lang: string, d: Date) {
  try {
    return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "de-DE", { weekday: "short" }).format(d).replace(".", "");
  } catch {
    return "";
  }
}

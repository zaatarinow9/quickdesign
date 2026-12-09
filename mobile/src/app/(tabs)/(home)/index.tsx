import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { api, useApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmt, useT } from "@/lib/i18n";
import { brand, font, radius, space, useColors } from "@/lib/theme";
import { apptPhone, apptWho, kindStyle, localDate, localTime, mapsUrl, todayLocal, type CalItem } from "@/lib/appointments";
import { Card, FadeIn, haptic, Icon, Item, List, Page, Press, ProfileButton, Section, Txt, type IconName } from "@/components/ui";
import { Notes } from "@/components/notes";
import { call, openUrl } from "@/components/contact";

type TimeEntry = { id: string; started_at: string; paused_at: string | null; paused_seconds: number | null } | null;
type Stats = { week: { total: number; done: number } };
type Dash = { counts: { newInquiries: number } };

const hm = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;

/** Heute: nächster Termin groß, Schnellzugriffe, Rest des Tages, Stempeluhr, Merkzettel */
export default function Home() {
  const { t, lang, rtl } = useT();
  const f = fmt(lang);
  const c = useColors();
  const { state, refreshMe } = useAuth();
  const me = state.status === "ready" ? state.me : null;
  const unread = state.status === "ready" ? state.unread : 0;
  const first = (me?.name || me?.email || "").split(/[\s@]/)[0];
  const appts = useApi<{ items: CalItem[] }>("/appointments?days=7&wer=mich");
  const stats = useApi<Stats>(me?.full ? "/stats" : null);
  const dash = useApi<Dash>("/dashboard");
  const clock = useApi<{ entry: TimeEntry }>("/time");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);

  const today = todayLocal();
  const upcoming = (appts.data?.items ?? []).filter((it) => new Date(it.item.ends_at).getTime() > now && !(it.source === "termin" && ["abgesagt", "erledigt"].includes(it.item.status)));
  const next = upcoming[0];
  const laterToday = upcoming.slice(1).filter((it) => localDate(it.item.starts_at) === today);

  const openItem = (it: CalItem) => {
    if (it.source === "auftrag") return router.push(`/auftrag/${it.item.id}`);
    router.push(it.item.kind === "montage" ? `/montage/${it.item.id}` : `/termin/${it.item.id}`);
  };

  const entry = clock.data?.entry ?? null;
  const worked = entry ? Math.max(0, Math.floor((now - Date.parse(entry.started_at)) / 1000) - (entry.paused_seconds ?? 0) - (entry.paused_at ? Math.floor((now - Date.parse(entry.paused_at)) / 1000) : 0)) : 0;
  const stamp = async (action: "start" | "pause" | "resume" | "stop") => {
    try {
      const r = await api<{ entry: TimeEntry; seconds?: number }>("/time", { method: "POST", body: { action } });
      clock.setData({ entry: r.entry });
      haptic.success();
      if (action === "stop" && r.seconds != null) Alert.alert(t.x.home.stopped(hm(r.seconds)));
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    }
  };

  const tiles: { icon: IconName; label: string; color: string; onPress: () => void }[] = [
    { icon: "pencil", label: t.x.tabs.aufmass, color: brand.magenta, onPress: () => router.push("/aufmass/new") },
    { icon: "calendar", label: t.x.tabs.termine, color: "#1572a8", onPress: () => router.navigate("/termine") },
    { icon: "build", label: t.x.tabs.montage, color: "#6741c9", onPress: () => router.navigate("/montage") },
    { icon: "people", label: t.x.home.customers, color: "#18794e", onPress: () => router.push("/customers") },
  ];

  const n = next ? Math.round((new Date(next.item.starts_at).getTime() - now) / 60000) : 0;
  const nextTermin = next?.source === "termin" ? next.item : null;
  const phone = nextTermin ? apptPhone(nextTermin) : null;
  const place = nextTermin?.location ?? null;

  return (
    <Page
      title={`${t.x.home.hello}${first ? ` ${first}` : ""}`}
      subtitle={f.weekday(today)}
      small
      lead={<ProfileButton size={44} />}
      actions={[{ icon: "notifications-outline", onPress: () => router.push("/notifications"), badge: unread }]}
      refreshing={appts.refreshing}
      onRefresh={() => {
        void appts.refresh();
        void clock.reload();
        void stats.reload();
        void dash.reload();
        void refreshMe();
      }}
    >
      {/* Stempeluhr */}
      <FadeIn index={0} style={{ paddingHorizontal: space.page, marginTop: 12 }}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 14 }}>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: `${entry ? (entry.paused_at ? brand.amber : brand.green) : c.text3}33`, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: entry ? (entry.paused_at ? brand.amber : brand.green) : c.text3 }} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="bodyStrong">{entry ? (entry.paused_at ? t.x.home.onPause : t.x.home.clockedIn) : t.x.home.notIn}</Txt>
            {entry ? <Txt v="meta">{`${t.x.home.since} ${localTime(entry.started_at)} · ${hm(worked)} Std.`}</Txt> : null}
          </View>
          {entry ? (
            <>
              <Press onPress={() => void stamp(entry.paused_at ? "resume" : "pause")} style={{ height: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.fill, justifyContent: "center" }}>
                <Txt v="label">{entry.paused_at ? t.x.home.resume : t.x.home.pause}</Txt>
              </Press>
              <Press onPress={() => Alert.alert(t.x.home.stop, undefined, [{ text: t.common.cancel, style: "cancel" }, { text: t.x.home.stop, onPress: () => void stamp("stop") }])} style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${brand.red}18`, alignItems: "center", justifyContent: "center" }}>
                <Icon name="stop" size={16} color={brand.red} />
              </Press>
            </>
          ) : (
            <Press onPress={() => void stamp("start")} style={{ height: 36, paddingHorizontal: 14, borderRadius: 12, backgroundColor: brand.green, justifyContent: "center" }}>
              <Txt v="label" color="#fff">{t.x.home.clockIn}</Txt>
            </Press>
          )}
        </Card>
      </FadeIn>

      {/* Als Nächstes */}
      <FadeIn index={1} style={{ paddingHorizontal: space.page, marginTop: 22 }}>
        <Txt v="heading" style={{ marginBottom: 10 }}>{t.x.home.next}</Txt>
        {next ? (
          <Press onPress={() => openItem(next)}>
            <LinearGradient colors={["#1C1D22", "#111113"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 20, overflow: "hidden", borderCurve: "continuous" }}>
              <View style={{ position: "absolute", top: -50, [rtl ? "left" : "right"]: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: `${brand.magenta}30` }} />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View style={{ backgroundColor: brand.magenta, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Text style={{ color: "#fff", fontFamily: font.semibold, fontSize: 12 }}>{localDate(next.item.starts_at) === today ? t.x.home.inMin(n) : f.weekday(localDate(next.item.starts_at))}</Text>
                </View>
                <Txt v="meta" color="#ffffffbb">{`${localTime(next.item.starts_at)} – ${localTime(next.item.ends_at)}`}</Txt>
                <View style={{ flex: 1 }} />
                <Icon name="notifications-outline" size={14} color="#ffffffaa" />
                <Txt v="caption" color="#ffffffaa">{t.x.home.remind}</Txt>
              </View>
              <Txt v="title" color="#fff" lines={2} style={{ marginTop: 12 }}>{next.source === "termin" ? next.item.title || t.appt.kinds[next.item.kind] : next.item.title}</Txt>
              <Txt v="body" color="#ffffffbb" lines={1}>{[next.source === "termin" ? apptWho(next.item) : next.item.who, place].filter(Boolean).join(" · ")}</Txt>
              {phone || place ? (
                <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
                  {place ? (
                    <Press onPress={() => openUrl(mapsUrl(place))} style={{ flex: 1, height: 48, borderRadius: 15, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      <Icon name="navigate" size={18} color="#111113" />
                      <Txt v="bodyStrong" color="#111113">{t.x.home.drive}</Txt>
                    </Press>
                  ) : null}
                  {phone ? (
                    <Press onPress={() => call(phone)} style={{ flex: 1, height: 48, borderRadius: 15, backgroundColor: "rgba(255,255,255,.14)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      <Icon name="call" size={18} color="#fff" />
                      <Txt v="bodyStrong" color="#fff">{t.x.home.call}</Txt>
                    </Press>
                  ) : null}
                </View>
              ) : null}
            </LinearGradient>
          </Press>
        ) : (
          <Card style={{ alignItems: "center", paddingVertical: 26, gap: 6 }}>
            <Icon name="sunny-outline" size={28} color={brand.amber} />
            <Txt v="bodyStrong">{t.x.home.nothing}</Txt>
            <Txt v="meta" center>{t.x.home.nothingHint}</Txt>
          </Card>
        )}
      </FadeIn>

      {/* Schnellzugriffe */}
      <FadeIn index={2} style={{ flexDirection: "row", gap: 9, paddingHorizontal: space.page, marginTop: 14 }}>
        {tiles.map((x) => (
          <Press key={x.label} onPress={x.onPress} style={{ flex: 1, height: 92, borderRadius: radius.lg, backgroundColor: c.card, alignItems: "center", justifyContent: "center", gap: 8, borderCurve: "continuous" }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: `${x.color}18`, alignItems: "center", justifyContent: "center" }}>
              <Icon name={x.icon} size={21} color={x.color} />
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: font.semibold, fontSize: 13, color: c.text }}>{x.label}</Text>
          </Press>
        ))}
      </FadeIn>

      {/* Später heute */}
      {laterToday.length ? (
        <FadeIn index={3}>
          <Section title={t.x.home.later} action={{ label: t.common.seeAll, onPress: () => router.navigate("/termine") }}>
            <Card padded={false}>
              {laterToday.map((it, i) => {
                const kind = it.source === "termin" ? it.item.kind : "montage";
                const k = kindStyle[kind as keyof typeof kindStyle] ?? kindStyle.sonstiges;
                return (
                  <Press key={`${it.source}-${it.item.id}`} onPress={() => openItem(it)} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                    <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: k.color }} />
                    <Txt v="bodyStrong" style={{ width: 48, fontVariant: ["tabular-nums"] }}>{localTime(it.item.starts_at)}</Txt>
                    <View style={{ flex: 1 }}>
                      <Txt v="bodyStrong" lines={1}>{it.item.title}</Txt>
                      <Txt v="meta" lines={1}>{it.source === "termin" ? [apptWho(it.item), it.item.location].filter(Boolean).join(" · ") : it.item.who}</Txt>
                    </View>
                  </Press>
                );
              })}
            </Card>
          </Section>
        </FadeIn>
      ) : null}

      {/* Neue Anfragen */}
      {dash.data?.counts.newInquiries ? (
        <FadeIn index={4}>
          <Section>
            <List>
              <Item icon="mail-unread" tone="magenta" title={`${dash.data.counts.newInquiries} ${t.home.newInquiries}`} onPress={() => router.push("/inquiries")} />
            </List>
          </Section>
        </FadeIn>
      ) : null}

      {/* Übersicht (Chef/Admin) */}
      {me?.full && stats.data?.week ? (
        <FadeIn index={5}>
          <Section>
            <List>
              <Item icon="stats-chart" tone="magenta" title={t.x.home.week} subtitle={t.x.home.weekText(stats.data.week.total, stats.data.week.done)} onPress={() => router.push("/uebersicht")} />
            </List>
          </Section>
        </FadeIn>
      ) : null}

      {/* Merkzettel */}
      <FadeIn index={6} style={{ paddingHorizontal: space.page, marginTop: 26 }}>
        <Notes compact />
      </FadeIn>
    </Page>
  );
}

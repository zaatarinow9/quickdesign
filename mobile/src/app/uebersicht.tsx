import { View } from "react-native";
import { router } from "expo-router";
import { useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { brand, space, useColors } from "@/lib/theme";
import { Avatar, ErrorView, FadeIn, Icon, Loading, Page, Press, Txt, type IconName } from "@/components/ui";

type Stats = {
  months: { key: string; cents: number }[];
  month: { cents: number; change: number | null };
  week: { appointments: number; montage: number; measurements: number; pickups: number; done: number; total: number };
  team: { email: string; name: string; avatar: string | null; done: number; total: number }[];
  invoices: { count: number; cents: number; overdue: number };
};

/** Übersicht für Inhaber/Admin: Umsatz, Woche, Team, offene Rechnungen */
export default function Uebersicht() {
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const o = t.x.overview;
  const { data, error, loading, refreshing, refresh, reload } = useApi<Stats>("/stats");
  if (loading) return <Page back title={o.title}><Loading /></Page>;
  if (error || !data) return <Page back title={o.title}><ErrorView code={error ?? "error"} onRetry={reload} /></Page>;
  const max = Math.max(1, ...data.months.map((m) => m.cents));
  const monthName = (key: string) => {
    try {
      return new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "de-DE", { month: "short" }).format(new Date(`${key}-15T12:00:00Z`)).replace(".", "");
    } catch {
      return key.slice(5);
    }
  };
  const kpis: { label: string; value: number; icon: IconName; color: string; to: "/termine" | "/montage" | "/aufmass" | "/abholung" }[] = [
    { label: o.appts, value: data.week.appointments, icon: "calendar", color: brand.cyan, to: "/termine" },
    { label: o.montage, value: data.week.montage, icon: "construct", color: brand.violet, to: "/montage" },
    { label: o.measures, value: data.week.measurements, icon: "resize", color: brand.amber, to: "/aufmass" },
    { label: o.pickups, value: data.week.pickups, icon: "cube", color: brand.green, to: "/abholung" },
  ];

  return (
    <Page back title={o.title} refreshing={refreshing} onRefresh={refresh}>
      <FadeIn style={{ marginHorizontal: space.page, marginTop: 8, padding: 18, borderRadius: 26, backgroundColor: c.card, gap: 4 }}>
        <Txt v="meta">{o.revenue}</Txt>
        <Txt v="display">{f.centsShort(data.month.cents)}</Txt>
        {data.month.change !== null ? (
          <Txt v="label" color={data.month.change >= 0 ? brand.green : brand.red}>{o.vsPrev(data.month.change)}</Txt>
        ) : null}
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8, height: 120, marginTop: 16 }}>
          {data.months.map((m, i) => {
            const last = i === data.months.length - 1;
            return (
              <View key={m.key} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                <View style={{ width: "100%", height: Math.max(4, (m.cents / max) * 96), borderRadius: 8, backgroundColor: last ? brand.magenta : c.fill }} />
                <Txt v="caption" color={last ? c.text : c.text3}>{monthName(m.key)}</Txt>
              </View>
            );
          })}
        </View>
      </FadeIn>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: space.page, marginTop: 14 }}>
        {kpis.map((k, i) => (
          <FadeIn key={k.label} index={i + 1} style={{ width: "48%", flexGrow: 1 }}>
            <Press onPress={() => router.push(k.to)} style={{ padding: 16, borderRadius: 22, backgroundColor: c.card, gap: 10 }}>
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${k.color}1c`, alignItems: "center", justifyContent: "center" }}>
                <Icon name={k.icon} size={18} color={k.color} />
              </View>
              <Txt v="title">{String(k.value)}</Txt>
              <Txt v="meta" lines={1}>{k.label}</Txt>
            </Press>
          </FadeIn>
        ))}
      </View>
      <FadeIn index={5} style={{ marginHorizontal: space.page, marginTop: 24, gap: 10 }}>
        <Txt v="heading">{o.team}</Txt>
        <View style={{ padding: 14, borderRadius: 22, backgroundColor: c.card, gap: 14 }}>
          {!data.team.length ? <Txt v="meta">{o.noTeam}</Txt> : null}
          {data.team.map((p) => (
            <View key={p.email} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Avatar name={p.name} url={p.avatar} size={38} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Txt v="bodyStrong" lines={1}>{p.name}</Txt>
                  <Txt v="label" color={c.text2}>{`${p.done}/${p.total}`}</Txt>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: c.fill, overflow: "hidden" }}>
                  <View style={{ width: `${p.total ? Math.round((p.done / p.total) * 100) : 0}%`, height: 6, borderRadius: 3, backgroundColor: brand.green }} />
                </View>
              </View>
            </View>
          ))}
        </View>
      </FadeIn>
      <FadeIn index={6} style={{ marginHorizontal: space.page, marginTop: 24, gap: 10 }}>
        <Txt v="heading">{o.invoices}</Txt>
        <Press onPress={() => router.push({ pathname: "/more/documents", params: { kind: "rechnung" } })} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 22, backgroundColor: c.card }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: `${data.invoices.overdue ? brand.red : brand.green}1c`, alignItems: "center", justifyContent: "center" }}>
            <Icon name="receipt" size={20} color={data.invoices.overdue ? brand.red : brand.green} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="bodyStrong">{o.invoicesText(data.invoices.count, f.centsShort(data.invoices.cents))}</Txt>
            <Txt v="meta" color={data.invoices.overdue ? brand.red : undefined}>{o.overdue(data.invoices.overdue)}</Txt>
          </View>
          <Icon name="chevron-forward" size={18} color={c.text3} />
        </Press>
      </FadeIn>
    </Page>
  );
}

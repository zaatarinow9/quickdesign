import { useState } from "react";
import { Alert, Linking, View } from "react-native";
import { router } from "expo-router";
import { api, useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { brand, space, useColors } from "@/lib/theme";
import { addDays, apptPhone, apptWho, isPickup, kindStyle, localDate, localTime, todayLocal, type Appt, type CalItem } from "@/lib/appointments";
import { Empty, ErrorView, FadeIn, haptic, Icon, Loading, Page, Press, Segments, Txt } from "@/components/ui";

type Shop = { id: string; number: string | null; name: string | null; amount_total: number; status: string };

/** Abholung & Abgabe: offene Abholungen beim Kunden und Lieferungen an den Kunden */
export default function Abholung() {
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const [tab, setTab] = useState<"abholung" | "lieferung">("abholung");
  const from = addDays(todayLocal(), -14);
  const { data, error, loading, refreshing, refresh, reload, setData } = useApi<{ items: CalItem[] }>(`/appointments?from=${from}&days=45&wer=alle`);
  const shop = useApi<{ items: Shop[] }>("/shop?status=abholbereit");
  const [busy, setBusy] = useState<string | null>(null);
  const all = (data?.items ?? []).filter((it): it is { source: "termin"; item: Appt } => it.source === "termin" && isPickup(it) && it.item.status !== "abgesagt");
  const ofKind = all.filter((it) => it.item.kind === tab);
  const open = ofKind.filter((it) => it.item.status !== "erledigt");
  const done = ofKind.filter((it) => it.item.status === "erledigt").reverse().slice(0, 10);
  const openPick = all.filter((it) => it.item.kind === "abholung" && it.item.status !== "erledigt").length;
  const openDeliver = all.filter((it) => it.item.kind === "lieferung" && it.item.status !== "erledigt").length;
  const accent = kindStyle[tab].color;

  const finish = async (a: Appt) => {
    setBusy(a.id);
    try {
      await api(`/appointments/${a.id}`, { method: "PATCH", body: { status: "erledigt" } });
      haptic.success();
      if (data) setData({ ...data, items: data.items.map((x) => (x.source === "termin" && x.item.id === a.id ? { ...x, item: { ...x.item, status: "erledigt" } } : x)) });
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    } finally {
      setBusy(null);
    }
  };

  const day = (iso: string) => {
    const d = localDate(iso);
    return d === todayLocal() ? t.x.montage.today : f.weekday(d).split(",")[0];
  };

  return (
    <Page title={t.x.abholung.title} subtitle={t.x.abholung.sub(openPick, openDeliver)} profile actions={[{ icon: "add", accent: true, onPress: () => router.push({ pathname: "/termin-neu", params: { kind: tab } }) }]} refreshing={refreshing} onRefresh={() => { refresh(); shop.reload(); }}>
      <Segments
        value={tab}
        onChange={setTab}
        options={[
          { value: "abholung", label: t.x.abholung.pickup, count: openPick },
          { value: "lieferung", label: t.x.abholung.deliver, count: openDeliver },
        ]}
      />
      {loading ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView code={error} onRetry={reload} />
      ) : (
        <View style={{ paddingHorizontal: space.page, marginTop: 18, gap: 10 }}>
          <Txt v="heading">{t.x.abholung.open}</Txt>
          {!open.length ? <Empty text={t.x.abholung.empty} icon={kindStyle[tab].icon} /> : null}
          {open.map((it, i) => {
            const a = it.item;
            const phone = apptPhone(a);
            return (
              <FadeIn key={a.id} index={i}>
                <Press onPress={() => router.push(`/termin/${a.id}`)} style={{ padding: 14, borderRadius: 22, backgroundColor: c.card, gap: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: `${accent}1c`, alignItems: "center", justifyContent: "center" }}>
                      <Icon name={kindStyle[tab].icon} size={22} color={accent} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt v="bodyStrong" lines={1}>{apptWho(a)}</Txt>
                      <Txt v="meta" lines={1}>{[a.title !== apptWho(a) ? a.title : null, a.location].filter(Boolean).join(" · ") || "–"}</Txt>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Txt v="caption">{day(a.starts_at)}</Txt>
                      <Txt v="label" color={c.text2}>{localTime(a.starts_at)}</Txt>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Press onPress={() => void finish(a)} disabled={busy === a.id} style={{ flex: 1, height: 42, borderRadius: 14, backgroundColor: brand.green, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", opacity: busy === a.id ? 0.6 : 1 }}>
                      <Icon name="checkmark" size={18} color="#fff" />
                      <Txt v="label" color="#fff">{tab === "abholung" ? t.x.abholung.picked : t.x.abholung.handedOver}</Txt>
                    </Press>
                    {phone ? (
                      <Press onPress={() => void Linking.openURL(`tel:${phone.replace(/\s/g, "")}`)} style={{ width: 52, height: 42, borderRadius: 14, backgroundColor: c.fill, alignItems: "center", justifyContent: "center" }}>
                        <Icon name="call" size={18} color={c.text} />
                      </Press>
                    ) : null}
                  </View>
                </Press>
              </FadeIn>
            );
          })}
          {tab === "abholung" && shop.data?.items.length ? (
            <>
              <Txt v="heading" style={{ marginTop: 16 }}>{t.x.abholung.shop}</Txt>
              {shop.data.items.map((o) => (
                <Press key={o.id} onPress={() => router.push(`/more/shop/${o.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: c.card }}>
                  <Icon name="bag-handle" size={20} color={brand.violet} />
                  <View style={{ flex: 1 }}>
                    <Txt v="bodyStrong" lines={1}>{o.name || o.number || "–"}</Txt>
                    <Txt v="meta">{o.number ?? ""}</Txt>
                  </View>
                  <Txt v="label" color={c.text2}>{f.cents(o.amount_total)}</Txt>
                </Press>
              ))}
            </>
          ) : null}
          {done.length ? (
            <>
              <Txt v="heading" style={{ marginTop: 16 }}>{t.x.abholung.done}</Txt>
              {done.map((it) => (
                <Press key={it.item.id} onPress={() => router.push(`/termin/${it.item.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.card, opacity: 0.75 }}>
                  <Icon name="checkmark-circle" size={20} color={brand.green} />
                  <Txt v="body" lines={1} style={{ flex: 1 }}>{apptWho(it.item)}</Txt>
                  <Txt v="caption">{f.date(localDate(it.item.starts_at))}</Txt>
                </Press>
              ))}
            </>
          ) : null}
        </View>
      )}
    </Page>
  );
}

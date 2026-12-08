import { useEffect, useRef } from "react";
import { Alert, Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { area, cm, m2, type MeasureDetail } from "@/lib/measure";
import { radius, space, tone, useColors } from "@/lib/theme";
import { Actions, Button, Card, Chip, Empty, ErrorView, haptic, Hero, Icon, Loading, Page, Section, Txt } from "@/components/ui";
import { openUrl } from "@/components/contact";

/** Aufmaß: Positionen mit Foto, Breite × Höhe, Menge – Foto aufnehmen und Maße eintragen */
export default function Measurement() {
  const { id, add } = useLocalSearchParams<{ id: string; add?: string }>();
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const { data, error, loading, refreshing, refresh, reload } = useApi<MeasureDetail>(`/measurements/${id}`);
  const opened = useRef(false);

  // direkt nach dem Anlegen: erste Position öffnen
  useEffect(() => {
    if (add === "1" && !opened.current) {
      opened.current = true;
      router.push({ pathname: "/aufmass/item", params: { m: id } });
    }
  }, [add, id]);

  if (loading) return <Page back><Loading /></Page>;
  if (error || !data) return <Page back><ErrorView code={error ?? "error"} onRetry={reload} /></Page>;
  const m = data.item;
  const cust = data.customer;
  const total = data.items.reduce((s, i) => s + (area(i) ?? 0), 0);
  const address = m.site_address || (cust ? [cust.street, [cust.postal_code, cust.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "");
  const done = m.status === "fertig";

  const setStatus = async (status: "offen" | "fertig") => {
    try {
      await api(`/measurements/${id}`, { method: "PATCH", body: { status } });
      haptic.success();
      void refresh();
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    }
  };

  return (
    <Page back refreshing={refreshing} onRefresh={refresh}>
      <Hero
        eyebrow={`${m.number} · ${f.date(m.measured_at)}`}
        title={m.title}
        subtitle={cust ? cust.company_name || cust.name : t.measure.noCustomer}
        chips={
          <>
            <Chip label={t.measure.status[m.status] ?? m.status} tone={done ? "green" : "amber"} />
            {total ? <Chip label={`${t.measure.area} ${m2(total)}`} tone="blue" /> : null}
          </>
        }
      />
      <Actions
        items={[
          { icon: "camera", label: t.measure.addItem, onPress: () => router.push({ pathname: "/aufmass/item", params: { m: id } }), tone: "magenta" },
          ...(cust ? [{ icon: "person" as const, label: t.customer.title, onPress: () => router.push(`/customers/${cust.id}`), tone: "blue" as const }] : []),
          ...(address ? [{ icon: "map" as const, label: t.common.navigate, onPress: () => openUrl(`https://maps.apple.com/?q=${encodeURIComponent(address)}`), tone: "violet" as const }] : []),
        ]}
      />

      <Section title={`${t.measure.items} (${data.items.length})`}>
        {data.items.length ? (
          <View style={{ gap: 12 }}>
            {data.items.map((i) => (
              <Pressable key={i.id} onPress={() => router.push({ pathname: "/aufmass/item", params: { m: id, item: i.id } })} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
                <Card padded={false} style={{ flexDirection: "row", overflow: "hidden" }}>
                  {i.photo_url ? (
                    <Image source={{ uri: i.photo_url }} style={{ width: 104, height: 104 }} contentFit="cover" transition={150} />
                  ) : (
                    <View style={{ width: 104, height: 104, alignItems: "center", justifyContent: "center", backgroundColor: c.fill }}>
                      <Icon name="image-outline" size={26} color={c.text3} />
                    </View>
                  )}
                  <View style={{ flex: 1, padding: 12, gap: 3, justifyContent: "center" }}>
                    <Txt v="caption" color={c.text3}>
                      #{i.position}
                    </Txt>
                    <Txt v="bodyStrong" lines={1}>{i.label || t.measure.editItem}</Txt>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                        <Icon name="swap-horizontal" size={15} color={c.text2} />
                        <Txt v="heading" style={{ fontVariant: ["tabular-nums"] }}>{cm(i.width_cm)}</Txt>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                        <Icon name="swap-vertical" size={15} color={c.text2} />
                        <Txt v="heading" style={{ fontVariant: ["tabular-nums"] }}>{cm(i.height_cm)}</Txt>
                      </View>
                      <Txt v="meta">cm{i.quantity > 1 ? `  ·  ${i.quantity}×` : ""}</Txt>
                    </View>
                    <Txt v="meta" lines={1}>{[m2(area(i)), i.material].filter(Boolean).join(" · ") || " "}</Txt>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        ) : (
          <Card>
            <Empty text={t.measure.empty} icon="camera-outline" />
          </Card>
        )}
      </Section>

      {m.notes ? (
        <Section title={t.common.notes}>
          <Card>
            <Txt v="body" selectable>{m.notes}</Txt>
          </Card>
        </Section>
      ) : null}

      <View style={{ paddingHorizontal: space.page, marginTop: 26, gap: 10 }}>
        <Button label={t.measure.addItem} icon="camera" kind="accent" onPress={() => router.push({ pathname: "/aufmass/item", params: { m: id } })} />
        <Button label={done ? t.measure.reopen : t.measure.markDone} icon={done ? "refresh" : "checkmark-done"} kind="secondary" onPress={() => void setStatus(done ? "offen" : "fertig")} />
      </View>
      <View style={{ height: radius.lg }} />
      <Txt v="caption" center color={tone.gray} style={{ marginTop: 8 }}>
        {m.number}
      </Txt>
    </Page>
  );
}

import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useT } from "@/lib/i18n";
import { tone as tones, useColors } from "@/lib/theme";
import { loadBoxes, status, type QsBox, type QsStatus } from "@/lib/quickscreen";
import { Badge, Button, Card, Empty, Item, List, Page, Section, Txt } from "@/components/ui";

const L = {
  de: {
    title: "QuickScreen",
    sub: "Deine Bildschirm-Boxen",
    add: "Box hinzufügen",
    addHint: "QR-Code auf dem Fernseher scannen",
    wifi: "Neue Box einrichten",
    wifiHint: "Box ohne Internet: WLAN per Handy verbinden",
    empty: "Noch keine Box gekoppelt. Drücke auf der Fernbedienung der Box 2× „1“ und scanne den Code.",
    online: "Online",
    offline: "Offline",
    standby: "Bildschirm aus",
    loading: "lädt neues Video",
    how: "So koppelst du eine Box",
    step1: "Auf der Fernbedienung der Box 2× „1“ drücken",
    step2: "„Box hinzufügen“ tippen und den QR-Code scannen",
    step3: "Fertig – WLAN, Neustart, Bildschirm aus/an direkt vom Handy",
  },
  ar: {
    title: "QuickScreen",
    sub: "أجهزة الشاشات الخاصة بك",
    add: "إضافة جهاز",
    addHint: "امسح رمز QR على الشاشة",
    wifi: "إعداد جهاز جديد",
    wifiHint: "جهاز بدون إنترنت: وصّل الواي فاي من الهاتف",
    empty: "لا يوجد جهاز مربوط بعد. اضغط 1 مرتين على ريموت الجهاز وامسح الرمز.",
    online: "متصل",
    offline: "غير متصل",
    standby: "الشاشة مطفأة",
    loading: "يحمّل فيديو جديد",
    how: "طريقة ربط الجهاز",
    step1: "اضغط 1 مرتين على ريموت الجهاز",
    step2: "اضغط «إضافة جهاز» وامسح الرمز",
    step3: "تم – الواي فاي وإعادة التشغيل وإطفاء الشاشة من الهاتف",
  },
};

export default function QuickScreenHome() {
  const { lang } = useT();
  const s = L[lang === "ar" ? "ar" : "de"];
  const c = useColors();
  const params = useLocalSearchParams<{ s?: string; p?: string; t?: string; h?: string; c?: string; r?: string; b?: string; k?: string; n?: string }>();
  const [boxes, setBoxes] = useState<QsBox[] | null>(null);
  const [info, setInfo] = useState<Record<string, QsStatus | "error">>({});
  const [refreshing, setRefreshing] = useState(false);

  // Link aus dem QR-Code (Website) → direkt zum Scannen/Einrichten
  useEffect(() => {
    if ((params.s && params.h) || (params.c && params.r) || (params.b && params.k)) router.replace({ pathname: "/quickscreen/scan", params });
  }, [params]);

  const load = useCallback(async () => {
    const list = await loadBoxes();
    setBoxes(list);
    const res = await Promise.all(list.map((b) => status(b).then((x) => [b.code, x] as const).catch(() => [b.code, "error" as const] as const)));
    setInfo(Object.fromEntries(res));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      const t = setInterval(() => void load(), 10_000);
      return () => clearInterval(t);
    }, [load]),
  );

  return (
    <Page
      back
      title={s.title}
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
      actions={[{ icon: "qr-code", onPress: () => router.push("/quickscreen/scan") }]}
    >
      <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        <Txt v="display">{s.title}</Txt>
        <Txt v="meta">{s.sub}</Txt>
      </View>

      <Section>
        {boxes === null ? null : boxes.length ? (
          <View style={{ gap: 12 }}>
            {boxes.map((b) => {
              const st = info[b.code];
              const ok = st && st !== "error" ? st : null;
              const on = ok?.online ?? false;
              const sub = ok
                ? [ok.screen ?? ok.org, ok.status?.standby ? s.standby : ok.status?.loading ? `${s.loading}${ok.status.pct != null ? ` · ${ok.status.pct} %` : ""}` : null].filter(Boolean).join(" · ")
                : "";
              const name = ok?.label || (ok?.serial ? `QS-${String(ok.serial).padStart(4, "0")}` : b.name);
              return (
                <Card key={b.code} padded={false} style={{ overflow: "hidden" }}>
                  <Item
                    leading={
                      <View>
                        <Badge icon="tv" tone={on ? "magenta" : "gray"} size={48} />
                        <View style={{ position: "absolute", right: -2, bottom: -2, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.card, backgroundColor: on ? tones.green : c.text3 }} />
                      </View>
                    }
                    title={name}
                    subtitle={sub || (on ? s.online : s.offline)}
                    meta={ok ? `${on ? s.online : s.offline}${ok.model ? ` · ${ok.model}` : ""}` : null}
                    onPress={() => router.push({ pathname: "/quickscreen/[code]", params: { code: b.code } })}
                  />
                </Card>
              );
            })}
          </View>
        ) : (
          <Card>
            <Empty icon="tv-outline" text={s.empty} />
          </Card>
        )}
      </Section>

      <View style={{ paddingHorizontal: 20, marginTop: 20, gap: 10 }}>
        <Button kind="accent" icon="qr-code" label={s.add} onPress={() => router.push("/quickscreen/scan")} />
      </View>

      <Section title={s.how}>
        <List>
          <Item icon="keypad" tone="magenta" title={s.step1} lines={2} />
          <Item icon="scan" tone="blue" title={s.step2} lines={2} />
          <Item icon="checkmark-circle" tone="green" title={s.step3} lines={2} />
        </List>
      </Section>

      <Section>
        <List>
          <Item icon="wifi" tone="amber" title={s.wifi} subtitle={s.wifiHint} onPress={() => router.push("/quickscreen/scan")} />
        </List>
      </Section>
      <View style={{ height: 40 }} />
    </Page>
  );
}

import { View } from "react-native";
import { router } from "expo-router";
import { isOnline, useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { NumberCard } from "@/components/boxcard";
import { Btn, Page, RoundBtn, T, useToast } from "@/components/ui";
import { c } from "@/lib/theme";

export default function Screens() {
  const { devices, refresh, send } = useData();
  const { t } = useT();
  const toast = useToast();
  const sorted = [...devices].sort((a, b) => (a.serial ?? 1e9) - (b.serial ?? 1e9));
  const rows: (typeof sorted)[] = [];
  for (let i = 0; i < sorted.length; i += 2) rows.push(sorted.slice(i, i + 2));

  return (
    <Page title={t.screens.title} onRefresh={refresh} right={<RoundBtn icon="add" filled label={t.add.title} onPress={() => router.push("/add")} />}>
      <Btn
        kind="secondary"
        icon="keypad-outline"
        label={t.screens.showNumbers}
        onPress={async () => {
          const ids = devices.filter((d) => isOnline(d)).map((d) => d.id);
          const ok = await send(ids, "identify");
          toast(ok ? t.screens.numbersSent : t.common.error);
        }}
      />
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12 }}>
          {r.map((d) => (
            <NumberCard key={d.id} d={d} />
          ))}
          {r.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
      {!devices.length ? (
        <T size={14} color={c.text2} center style={{ paddingVertical: 30 }}>
          {t.home.empty}
        </T>
      ) : null}
    </Page>
  );
}

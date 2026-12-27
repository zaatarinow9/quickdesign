import { useMemo, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { boxState, isOnline, useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { BoxList } from "@/components/boxcard";
import { Btn, Card, Chips, Empty, ListRow, Page, RoundBtn, useToast } from "@/components/ui";

type F = "all" | "on" | "off" | "offline";

export default function Screens() {
  const { devices, walls, latest, refresh, send } = useData();
  const { t } = useT();
  const toast = useToast();
  const [f, setF] = useState<F>("all");
  const list = useMemo(() => {
    const s = [...devices].sort((a, b) => (a.serial ?? 1e9) - (b.serial ?? 1e9));
    if (f === "all") return s;
    return s.filter((d) => {
      const st = boxState(d, latest);
      return f === "on" ? st === "on" || st === "update" : st === f;
    });
  }, [devices, f, latest]);

  return (
    <Page title={t.screens.title} onRefresh={refresh} right={<RoundBtn filled icon="add" label={t.screens.add} onPress={() => router.push("/add")} />}>
      <Chips<F> items={[{ key: "all", label: t.content.all }, { key: "on", label: t.state.on }, { key: "off", label: t.state.off }, { key: "offline", label: t.state.offline }]} value={f} onChange={setF} scroll />
      {list.length ? <BoxList list={list} /> : <Empty icon="tv-outline" text={devices.length ? t.box.nothing : t.home.empty} />}

      <Card>
        <ListRow
          icon="keypad-outline"
          label={t.screens.showNumbers}
          onPress={async () => {
            const ids = devices.filter((d) => isOnline(d)).map((d) => d.id);
            if (!ids.length) return toast(t.box.unavailable);
            toast((await send(ids, "identify")) ? t.screens.numbersSent : t.common.error);
          }}
        />
        <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 14 }} />
        <ListRow icon="grid-outline" label={t.screens.walls} value={walls.length ? t.screens.wallsSub(walls.length) : undefined} onPress={() => router.push("/walls")} />
      </Card>
      {!devices.length ? <Btn icon="add" label={t.screens.add} onPress={() => router.push("/add")} /> : null}
    </Page>
  );
}

import { View } from "react-native";
import { router } from "expo-router";
import { boxNo, isOnline, useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { sb } from "@/lib/supabase";
import { c } from "@/lib/theme";
import { Btn, Card, Empty, Page, Row, RoundBtn, Status, T, useToast } from "@/components/ui";

export default function Walls() {
  const { walls, slots, devices, refresh, send } = useData();
  const { t, rtl } = useT();
  const toast = useToast();

  return (
    <Page tabs={false} title={t.walls.title} onRefresh={refresh} right={<RoundBtn icon={rtl ? "chevron-forward" : "chevron-back"} label={t.common.back} onPress={() => router.back()} />}>
      {!walls.length ? <Empty icon="grid-outline" text={t.walls.empty} /> : null}
      {walls.map((w) => {
        const ws = slots.filter((s) => s.wall_id === w.id);
        const devs = ws.map((s) => devices.find((d) => d.screen_id === s.screen_id)).filter((d): d is NonNullable<typeof d> => !!d);
        const ids = devs.filter((d) => isOnline(d)).map((d) => d.id);
        const cell = (col: number, row: number) => {
          const s = ws.find((x) => x.col === col && x.row === row);
          return s ? devices.find((x) => x.screen_id === s.screen_id) : undefined;
        };
        const portrait = w.orientation === "portrait";
        return (
          <Card key={w.id} style={{ padding: 14, gap: 14 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <View style={{ flex: 1, gap: 3 }}>
                <T w="bold" size={17} lines={1}>
                  {w.name}
                </T>
                <T size={13} color={c.text2}>
                  {`${devs.length} ${t.walls.boxes} · ${w.cols}×${w.rows} · ${portrait ? t.box.portrait : t.box.landscape}`}
                </T>
              </View>
              <Status label={w.active ? t.walls.running : t.walls.paused} color={w.active ? c.green : c.text3} />
            </Row>
            <View style={{ backgroundColor: c.ink, borderRadius: 14, padding: 10, gap: 4 }}>
              {Array.from({ length: w.rows }, (_, r) => (
                <View key={r} style={{ flexDirection: "row", gap: 4 }}>
                  {Array.from({ length: w.cols }, (_, col) => {
                    const d = cell(col, r);
                    return (
                      <View key={col} style={{ flex: 1, aspectRatio: portrait ? 9 / 16 : 16 / 9, borderRadius: 6, backgroundColor: d ? c.ink3 : c.ink2, borderWidth: 1, borderColor: d && isOnline(d) ? "rgba(46,194,126,0.5)" : c.inkLine, alignItems: "center", justifyContent: "center" }}>
                        <T num size={17} color={d ? "#fff" : c.onInk3}>
                          {d ? boxNo(d) : "–"}
                        </T>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
            <Btn
              icon="sync"
              label={t.walls.sync}
              onPress={async () => {
                const { error } = await sb.from("walls").update({ epoch: new Date().toISOString() }).eq("id", w.id);
                toast(error ? t.common.error : t.walls.synced);
              }}
            />
            <Row gap={10}>
              <Btn small kind="secondary" icon="power" label={t.walls.on} style={{ flex: 1 }} onPress={async () => toast((await send(ids, "power", { on: true })) ? t.box.sent : t.common.error)} />
              <Btn small kind="secondary" icon="moon-outline" label={t.walls.off} style={{ flex: 1 }} onPress={async () => toast((await send(ids, "power", { on: false })) ? t.box.sent : t.common.error)} />
            </Row>
          </Card>
        );
      })}
    </Page>
  );
}

import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { boxState, isOnline, useData } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { BoxRow } from "@/components/boxcard";
import { GradientCard, Icon, Page, Row, RoundBtn, T, Tile, useToast } from "@/components/ui";

export default function Home() {
  const { devices, latest, refresh, send } = useData();
  const { state } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | "on" | "off" | "offline">("all");
  const h = new Date().getHours();
  const greet = h < 11 ? t.greet.morning : h < 18 ? t.greet.day : t.greet.evening;
  const online = devices.filter((d) => isOnline(d));
  const live = devices.filter((d) => boxState(d, latest) === "on" || boxState(d, latest) === "update").length;
  const outdated = online.filter((d) => boxState(d, latest) === "update");
  const list = useMemo(() => (filter === "all" ? devices : devices.filter((d) => { const s = boxState(d, latest); return filter === "on" ? s === "on" || s === "update" : s === filter; })), [devices, filter, latest]);

  const all = async (cmd: "power" | "update", payload?: Record<string, unknown>) => {
    const ids = (cmd === "update" ? outdated : online).map((d) => d.id);
    if (!ids.length) return;
    const ok = await send(ids, cmd, payload);
    toast(ok ? t.home.sentAll(ids.length) : t.common.error);
    void refresh();
  };

  return (
    <Page eyebrow={greet} title={state.status === "ready" ? state.org.name : t.home.title} onRefresh={refresh} right={<RoundBtn icon="settings-outline" label={t.settings.title} onPress={() => router.push("/settings")} />}>
      <GradientCard>
        <Row style={{ justifyContent: "space-between" }} align="flex-end">
          <View>
            <T display size={52} color="#fff">
              {live}
              <T size={20} color="#ffffffb0">{` ${t.home.of} ${devices.length}`}</T>
            </T>
            <T w="medium" size={14} color="#ffffffd0">
              {t.home.live}
            </T>
          </View>
          <Icon name="tv" size={40} color="#ffffff90" />
        </Row>
        <View style={{ backgroundColor: "#00000033", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }}>
          <T size={13} color="#fff">
            {outdated.length ? `⚠︎ ${t.home.needUpdate(outdated.length)}` : `✓ ${t.home.allCurrent}`}
          </T>
        </View>
      </GradientCard>

      <Row gap={10}>
        <Tile icon="power" label={t.home.allOn} color={c.green} onPress={() => void all("power", { on: true })} />
        <Tile icon="moon-outline" label={t.home.allOff} color={c.text2} onPress={() => void all("power", { on: false })} />
        <Tile icon="cloud-download-outline" label={t.home.update} color={c.amber} onPress={() => void all("update")} />
      </Row>
      <Row gap={10}>
        <Tile icon="film-outline" label={t.home.video} color={c.cyan} onPress={() => router.push("/content")} />
        <Tile icon="add-circle-outline" label={t.home.addBox} color={c.magenta} onPress={() => router.push("/add")} />
      </Row>

      <Row style={{ justifyContent: "space-between", marginTop: 6 }}>
        <T w="bold" size={19}>
          {t.home.screens}
        </T>
      </Row>
      <Row gap={8} style={{ flexWrap: "wrap" }}>
        {(["all", "on", "off", "offline"] as const).map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)} style={{ paddingHorizontal: 14, height: 32, justifyContent: "center", borderRadius: 16, backgroundColor: filter === f ? c.text : c.card, borderWidth: 1, borderColor: filter === f ? c.text : c.line }}>
            <T w="semibold" size={12.5} color={filter === f ? c.bg : c.text2}>
              {f === "all" ? t.home.all : t.state[f]}
            </T>
          </Pressable>
        ))}
      </Row>
      {list.length ? list.map((d) => <BoxRow key={d.id} d={d} />) : (
        <T size={14} color={c.text2} center style={{ paddingVertical: 30 }}>
          {t.home.empty}
        </T>
      )}
    </Page>
  );
}

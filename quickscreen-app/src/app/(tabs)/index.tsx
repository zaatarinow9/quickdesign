import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { boxState, isOnline, useData } from "@/lib/data";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Brand } from "@/components/brand";
import { BoxList } from "@/components/boxcard";
import { Btn, Empty, Icon, InkHeader, Page, Row, RoundBtn, Section, T, Tile, useToast } from "@/components/ui";

function Kpi({ value, label, dot }: { value: string; label: string; dot?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.ink2, borderRadius: 16, borderWidth: 1, borderColor: c.inkLine, paddingVertical: 12, paddingHorizontal: 12, gap: 4 }}>
      <Row gap={7}>
        {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot, boxShadow: `0 0 0 3px ${dot}33` }} /> : null}
        <T num size={24} color="#fff">
          {value}
        </T>
      </Row>
      <T w="medium" size={12} color={c.onInk2} lines={1}>
        {label}
      </T>
    </View>
  );
}

export default function Home() {
  const { devices, media, latest, refresh, send } = useData();
  const { state } = useAuth();
  const { t } = useT();
  const toast = useToast();
  const h = new Date().getHours();
  const greet = h < 11 ? t.greet.morning : h < 18 ? t.greet.day : t.greet.evening;
  const online = devices.filter((d) => isOnline(d));
  const live = devices.filter((d) => ["on", "update"].includes(boxState(d, latest))).length;
  const outdated = online.filter((d) => boxState(d, latest) === "update");
  const videos = media.filter((m) => m.kind === "video").length;
  const sorted = [...devices].sort((a, b) => (a.serial ?? 1e9) - (b.serial ?? 1e9));

  const all = async (cmd: "power" | "update", payload?: Record<string, unknown>) => {
    const ids = (cmd === "update" ? outdated : online).map((d) => d.id);
    if (!ids.length) return toast(t.box.unavailable);
    const ok = await send(ids, cmd, payload);
    toast(ok ? t.home.sentAll(ids.length) : t.common.error);
    void refresh();
  };

  const header = (
    <InkHeader>
      <Row style={{ justifyContent: "space-between" }}>
        <Brand light size={17} />
        <RoundBtn onInk icon="person-outline" label={t.settings.title} onPress={() => router.push("/settings")} />
      </Row>
      <View style={{ marginTop: 22, gap: 2 }}>
        <T size={14} color={c.onInk2}>
          {greet}
        </T>
        <T display size={28} color="#fff" lines={1}>
          {state.status === "ready" ? state.org.name : ""}
        </T>
      </View>
      <Row gap={8} style={{ marginTop: 16 }}>
        <Kpi value={`${live}/${devices.length}`} label={t.home.live} dot={live ? c.live : c.onInk3} />
        <Kpi value={String(videos)} label={t.home.videos} />
        <Kpi value={outdated.length ? String(outdated.length) : "✓"} label={outdated.length ? t.home.needUpdate : t.home.upToDate} dot={outdated.length ? "#f5a524" : undefined} />
      </Row>
    </InkHeader>
  );

  return (
    <Page header={header} onRefresh={refresh}>
      <Row gap={10}>
        <Tile primary icon="film-outline" label={t.home.change} onPress={() => router.push("/content")} />
        <Tile icon="power" color={c.green} label={t.home.allOn} onPress={() => void all("power", { on: true })} />
        <Tile icon="moon-outline" label={t.home.allOff} onPress={() => void all("power", { on: false })} />
      </Row>

      {outdated.length ? (
        <Pressable accessibilityRole="button" onPress={() => void all("update")}>
          <Row gap={12} style={{ backgroundColor: "#fff7e6", borderRadius: 16, borderWidth: 1, borderColor: "#f5d38a", paddingHorizontal: 14, paddingVertical: 12 }}>
            <Icon name="cloud-download-outline" size={20} color={c.amber} />
            <T w="bold" size={14} color="#7a4b00" style={{ flex: 1 }}>
              {t.home.updateBanner(outdated.length)}
            </T>
            <T w="bold" size={13.5} color={c.amber}>
              {t.home.updateNow}
            </T>
          </Row>
        </Pressable>
      ) : null}

      <Section title={t.home.screens} action={devices.length ? t.home.seeAll : undefined} onAction={() => router.push("/screens")} />
      {sorted.length ? (
        <BoxList list={sorted.slice(0, 6)} />
      ) : (
        <>
          <Empty icon="tv-outline" text={t.home.empty} />
          <Btn icon="add" label={t.home.addFirst} onPress={() => router.push("/add")} />
        </>
      )}
    </Page>
  );
}

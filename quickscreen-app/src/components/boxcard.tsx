import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { boxNo, boxState, useData, type Device } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mediaUrl } from "@/lib/supabase";
import { c } from "@/lib/theme";
import { Icon, Pill, Row, STATE_COLOR, T } from "./ui";

/** Großes Nummern-Kärtchen (Raster) */
export function NumberCard({ d }: { d: Device }) {
  const { latest, nameOf, screenOf, media } = useData();
  const { t } = useT();
  const st = boxState(d, latest);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  const poster = mediaUrl(vid?.poster_path);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${nameOf(d)} ${boxNo(d)}`} onPress={() => router.push(`/box/${d.id}`)} style={({ pressed }) => ({ flex: 1, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, overflow: "hidden", opacity: pressed ? 0.85 : 1 })}>
      <View style={{ aspectRatio: 16 / 10, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
        {poster ? <Image source={{ uri: poster }} style={{ position: "absolute", inset: 0, opacity: st === "on" ? 0.55 : 0.2 }} contentFit="cover" /> : null}
        <T display size={44} color={st === "offline" ? c.text3 : "#fff"}>
          {boxNo(d)}
        </T>
      </View>
      <View style={{ padding: 12, gap: 6 }}>
        <T w="semibold" size={14} lines={1}>
          {nameOf(d)}
        </T>
        <Pill label={t.state[st]} color={STATE_COLOR[st]} />
      </View>
    </Pressable>
  );
}

/** Zeile in Listen */
export function BoxRow({ d }: { d: Device }) {
  const { latest, nameOf, screenOf, media } = useData();
  const { t } = useT();
  const st = boxState(d, latest);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/box/${d.id}`)} style={({ pressed }) => ({ borderRadius: 18, backgroundColor: pressed ? c.card2 : c.card, borderWidth: 1, borderColor: c.line, padding: 12 })}>
      <Row>
        <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: "#000", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line }}>
          <T display size={22} color={st === "offline" ? c.text3 : "#fff"}>
            {boxNo(d)}
          </T>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <T w="semibold" size={15} lines={1}>
            {nameOf(d)}
          </T>
          <T size={12.5} color={c.text2} lines={1}>
            {vid ? `${t.box.playing}: ${vid.name}` : t.box.nothing}
          </T>
        </View>
        <Pill label={t.state[st]} color={STATE_COLOR[st]} />
        <Icon name="chevron-forward" size={18} color={c.text3} />
      </Row>
    </Pressable>
  );
}

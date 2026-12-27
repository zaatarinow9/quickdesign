import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { boxNo, boxState, useData, type Device } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mediaUrl } from "@/lib/supabase";
import { c, cardShadow } from "@/lib/theme";
import { Chevron, Icon, Row, STATE_COLOR, Status, T } from "./ui";

/** kleines TV-Vorschaubild mit Nummer */
export function Thumb({ d, w = 78, h = 46, num = 14, fill }: { d: Device; w?: number; h?: number; num?: number; fill?: boolean }) {
  const { latest, screenOf, media } = useData();
  const st = boxState(d, latest);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  const poster = mediaUrl(vid?.poster_path);
  return (
    <View style={{ ...(fill ? { width: "100%", aspectRatio: 16 / 10 } : { width: w, height: h }), borderRadius: fill ? 12 : 10, backgroundColor: c.ink2, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
      {poster ? <Image source={{ uri: poster }} style={{ position: "absolute", inset: 0, opacity: st === "on" ? 1 : 0.35 }} contentFit="cover" /> : <Icon name="tv-outline" size={fill ? 28 : h * 0.42} color="rgba(255,255,255,0.3)" />}
      <View style={{ position: "absolute", left: 4, bottom: 4, minWidth: 20, height: 18, paddingHorizontal: 5, borderRadius: 6, backgroundColor: c.ink, alignItems: "center", justifyContent: "center" }}>
        <T num size={num * 0.78} color="#fff">
          {boxNo(d)}
        </T>
      </View>
    </View>
  );
}

/** Zeile in Listen: Vorschau · Name · Inhalt · Zustand */
export function BoxRow({ d, last }: { d: Device; last?: boolean }) {
  const { latest, nameOf, screenOf, media } = useData();
  const { t } = useT();
  const st = boxState(d, latest);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={nameOf(d)} onPress={() => router.push(`/box/${d.id}`)} style={({ pressed }) => ({ backgroundColor: pressed ? c.card2 : c.card, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line })}>
      <Row gap={12} style={{ paddingHorizontal: 12, paddingVertical: 11 }}>
        <Thumb d={d} />
        <View style={{ flex: 1, gap: 3 }}>
          <T w="bold" size={15.5} lines={1}>
            {nameOf(d)}
          </T>
          <T size={13} color={c.text2} lines={1}>
            {vid?.name || t.box.nothing}
          </T>
          <Status label={t.state[st]} color={STATE_COLOR[st]} size={12} />
        </View>
        <Chevron />
      </Row>
    </Pressable>
  );
}

/** Liste in einer Karte */
export function BoxList({ list }: { list: Device[] }) {
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, overflow: "hidden" }, cardShadow]}>
      {list.map((d, i) => (
        <BoxRow key={d.id} d={d} last={i === list.length - 1} />
      ))}
    </View>
  );
}

/** große Kachel im Raster (Bildschirme) */
export function ScreenCard({ d }: { d: Device }) {
  const { latest, nameOf } = useData();
  const { t } = useT();
  const st = boxState(d, latest);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={nameOf(d)} onPress={() => router.push(`/box/${d.id}`)} style={({ pressed }) => [{ flex: 1, borderRadius: 18, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, overflow: "hidden", padding: 8, gap: 9, opacity: pressed ? 0.88 : 1 }, cardShadow]}>
      <Thumb d={d} fill num={18} />
      <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 4 }}>
        <T w="bold" size={14.5} lines={1}>
          {nameOf(d)}
        </T>
        <Status label={t.state[st]} color={STATE_COLOR[st]} size={12} />
      </View>
    </Pressable>
  );
}

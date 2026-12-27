import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useOrg } from "@/lib/auth";
import { useData, type Media } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mediaUrl, sb } from "@/lib/supabase";
import { uploadVideo } from "@/lib/upload";
import { brandGradient, c, darkShadow } from "@/lib/theme";
import { LinearGradient } from "expo-linear-gradient";
import { Thumb } from "@/components/boxcard";
import { Btn, Chips, Empty, GradientLine, Icon, InkGrid, Page, Row, T, useToast } from "@/components/ui";

const fmtDur = (ms: number | null) => (ms ? `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000) % 60).padStart(2, "0")}` : "");
type F = "all" | "live" | "unused";

export default function Content() {
  const org = useOrg();
  const { media, devices, screens, refresh, nameOf } = useData();
  const { t, rtl } = useT();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [progress, setProgress] = useState<number | null>(null);
  const [f, setF] = useState<F>("all");
  const [picked, setPicked] = useState<Media | null>(null);
  const [targets, setTargets] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const paired = devices.filter((d) => d.screen_id).sort((a, b) => (a.serial ?? 1e9) - (b.serial ?? 1e9));
  const usage = (id: string) => screens.filter((s) => s.video_media_id === id).length;
  const videos = useMemo(() => media.filter((m) => m.kind === "video" && (f === "all" || (f === "live" ? usage(m.id) > 0 : usage(m.id) === 0))), [media, screens, f]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (m: Media) => {
    setPicked(m);
    setTargets(new Set(screens.filter((s) => s.video_media_id === m.id).map((s) => s.id)));
  };

  const upload = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], allowsEditing: false, quality: 1, videoExportPreset: ImagePicker.VideoExportPreset.H264_1920x1080, preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible });
    const a = r.canceled ? null : r.assets[0];
    if (!a) return;
    setProgress(0);
    try {
      const name = a.fileName?.replace(/\.[^.]+$/, "") || "iPhone-Video";
      const durationMs = a.duration ? Math.round(a.duration) : null;
      const id = await uploadVideo(org.id, { uri: a.uri, name, mime: a.mimeType ?? "video/mp4", size: a.fileSize ?? 0, width: a.width || null, height: a.height || null, durationMs }, setProgress);
      toast(t.content.done);
      await refresh();
      open({ id, name, kind: "video", path: "", poster_path: null, duration_ms: durationMs, created_at: new Date().toISOString() });
    } catch {
      toast(t.content.failed);
    } finally {
      setProgress(null);
    }
  };

  const sendTo = async () => {
    if (!picked || !targets.size) return;
    setBusy(true);
    const { error } = await sb.from("screens").update({ content: "video", video_media_id: picked.id, board_id: null, scene_id: null, playlist_id: null }).in("id", [...targets]);
    setBusy(false);
    toast(error ? t.common.error : t.content.sent);
    if (!error) {
      setPicked(null);
      void refresh();
    }
  };

  return (
    <Page title={t.content.title} onRefresh={refresh}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.content.upload} onPress={() => void upload()} disabled={progress !== null} style={({ pressed }) => [{ borderRadius: 20, overflow: "hidden", backgroundColor: c.ink, opacity: pressed ? 0.92 : 1 }, darkShadow]}>
        <InkGrid />
        <View style={{ padding: 16, gap: 12 }}>
          <Row gap={14}>
            <LinearGradient colors={[...brandGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 50, height: 50, borderRadius: 15, alignItems: "center", justifyContent: "center" }}>
              <Icon name="cloud-upload-outline" size={25} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1, gap: 3 }}>
              <T w="bold" size={17} color="#fff">
                {progress === null ? t.content.upload : `${t.content.uploading} · ${Math.round(progress * 100)}%`}
              </T>
              <T size={12.5} color={c.onInk2}>
                {t.content.uploadHint}
              </T>
            </View>
          </Row>
          {progress !== null ? (
            <View style={{ height: 5, borderRadius: 3, backgroundColor: c.ink4, overflow: "hidden" }}>
              <View style={{ width: `${Math.max(3, progress * 100)}%`, height: 5, overflow: "hidden", borderRadius: 3 }}>
                <GradientLine style={{ height: 5 }} />
              </View>
            </View>
          ) : null}
        </View>
      </Pressable>

      <Chips<F> items={[{ key: "all", label: t.content.all }, { key: "live", label: t.content.live }, { key: "unused", label: t.content.unused }]} value={f} onChange={setF} scroll />

      {!videos.length ? (
        <Empty icon="film-outline" text={t.content.empty} />
      ) : (
        <>
          <T size={13} color={c.text2}>
            {t.content.pick}
          </T>
          <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 10 }}>
            {videos.map((m) => {
              const poster = mediaUrl(m.poster_path);
              const n = usage(m.id);
              return (
                <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.name} onPress={() => open(m)} style={({ pressed }) => ({ width: "48.4%", opacity: pressed ? 0.85 : 1, gap: 7 })}>
                  <View style={{ aspectRatio: 16 / 10, borderRadius: 14, backgroundColor: c.ink2, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
                    {poster ? <Image source={{ uri: poster }} style={{ position: "absolute", inset: 0 }} contentFit="cover" /> : <Icon name="film-outline" size={26} color="rgba(255,255,255,0.3)" />}
                    {m.duration_ms ? (
                      <View style={{ position: "absolute", bottom: 6, [rtl ? "left" : "right"]: 6, backgroundColor: "rgba(11,11,12,0.75)", borderRadius: 7, paddingHorizontal: 6, paddingVertical: 2 }}>
                        <T num size={11} color="#fff">
                          {fmtDur(m.duration_ms)}
                        </T>
                      </View>
                    ) : null}
                    {n ? (
                      <Row gap={5} style={{ position: "absolute", top: 6, [rtl ? "right" : "left"]: 6, backgroundColor: "rgba(11,11,12,0.75)", borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 }}>
                        <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.live }} />
                        <T num size={11} color="#fff">
                          {String(n)}
                        </T>
                      </Row>
                    ) : null}
                  </View>
                  <View style={{ paddingHorizontal: 2, gap: 1 }}>
                    <T w="bold" size={14} lines={1}>
                      {m.name || "Video"}
                    </T>
                    <T size={12} color={n ? c.green : c.text3} lines={1}>
                      {n ? t.content.onScreens(n) : t.content.notUsed}
                    </T>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      {/* Auswahl: Wo anzeigen? */}
      <Modal visible={!!picked} transparent animationType="slide" onRequestClose={() => setPicked(null)}>
        <Pressable accessibilityLabel={t.common.close} onPress={() => setPicked(null)} style={{ flex: 1, backgroundColor: "rgba(11,11,12,0.45)" }} />
        <View style={{ backgroundColor: c.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 10, paddingHorizontal: 16, paddingBottom: insets.bottom + 16, gap: 14, maxHeight: "82%" }}>
          <View style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: c.lineStrong }} />
          {picked ? (
            <Row gap={12}>
              <View style={{ width: 72, height: 45, borderRadius: 10, backgroundColor: c.ink2, overflow: "hidden" }}>
                {mediaUrl(picked.poster_path) ? <Image source={{ uri: mediaUrl(picked.poster_path)! }} style={{ position: "absolute", inset: 0 }} contentFit="cover" /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T display size={19} lines={1}>
                  {t.content.where}
                </T>
                <T size={13} color={c.text2} lines={1}>
                  {picked.name}
                </T>
              </View>
            </Row>
          ) : null}
          {!paired.length ? (
            <Empty icon="tv-outline" text={t.content.noScreens} />
          ) : (
            <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, overflow: "hidden" }}>
              {paired.map((d, i) => {
                const sid = d.screen_id!;
                const on = targets.has(sid);
                return (
                  <Pressable
                    key={d.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() =>
                      setTargets((s) => {
                        const n = new Set(s);
                        if (on) n.delete(sid);
                        else n.add(sid);
                        return n;
                      })
                    }
                    style={({ pressed }) => ({ backgroundColor: pressed ? c.card2 : c.card, borderBottomWidth: i === paired.length - 1 ? 0 : 1, borderBottomColor: c.line })}
                  >
                    <Row gap={12} style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
                      <Thumb d={d} w={60} h={36} />
                      <T w="bold" size={15} lines={1} style={{ flex: 1 }}>
                        {nameOf(d)}
                      </T>
                      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: on ? 0 : 1.5, borderColor: c.lineStrong, backgroundColor: on ? c.text : "transparent", alignItems: "center", justifyContent: "center" }}>
                        {on ? <Icon name="checkmark" size={16} color="#fff" /> : null}
                      </View>
                    </Row>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          {paired.length ? <T size={12.5} color={c.text2}>{t.content.pickHint}</T> : null}
          <Btn icon="play" label={t.content.send(targets.size)} busy={busy} disabled={!targets.size} onPress={() => void sendTo()} />
        </View>
      </Modal>
    </Page>
  );
}

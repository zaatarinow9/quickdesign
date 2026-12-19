import { useState } from "react";
import { Pressable, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useOrg } from "@/lib/auth";
import { boxNo, useData } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mediaUrl, sb } from "@/lib/supabase";
import { uploadVideo } from "@/lib/upload";
import { c } from "@/lib/theme";
import { Btn, Card, GradientCard, Icon, Page, Row, T, useToast } from "@/components/ui";

const fmtDur = (ms: number | null) => (ms ? `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, "0")}` : "");

export default function Content() {
  const org = useOrg();
  const { media, devices, screens, refresh, nameOf } = useData();
  const { t } = useT();
  const toast = useToast();
  const [progress, setProgress] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [targets, setTargets] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const videos = media.filter((m) => m.kind === "video");
  const paired = devices.filter((d) => d.screen_id);

  const upload = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], allowsEditing: false, quality: 1, videoExportPreset: ImagePicker.VideoExportPreset.H264_1920x1080, preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible });
    const a = r.canceled ? null : r.assets[0];
    if (!a) return;
    setProgress(0);
    try {
      const id = await uploadVideo(org.id, { uri: a.uri, name: a.fileName?.replace(/\.[^.]+$/, "") || "iPhone-Video", mime: a.mimeType ?? "video/mp4", size: a.fileSize ?? 0, width: a.width || null, height: a.height || null, durationMs: a.duration ? Math.round(a.duration) : null }, setProgress);
      toast(t.content.done);
      await refresh();
      setPicked(id);
    } catch {
      toast(t.content.failed);
    } finally {
      setProgress(null);
    }
  };

  const sendTo = async () => {
    if (!picked || !targets.size) return;
    setBusy(true);
    const ids = [...targets];
    const { error } = await sb.from("screens").update({ content: "video", video_media_id: picked, board_id: null, scene_id: null, playlist_id: null }).in("id", ids);
    setBusy(false);
    toast(error ? t.common.error : t.content.sent);
    if (!error) {
      setTargets(new Set());
      void refresh();
    }
  };

  return (
    <Page title={t.content.title} onRefresh={refresh}>
      <Pressable accessibilityRole="button" onPress={() => void upload()} disabled={progress !== null}>
        <GradientCard>
          <Row>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: "#ffffff30", alignItems: "center", justifyContent: "center" }}>
              <Icon name="cloud-upload-outline" size={28} color="#fff" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T w="bold" size={17} color="#fff">
                {progress === null ? t.content.upload : `${t.content.uploading} ${Math.round(progress * 100)} %`}
              </T>
              <T size={12.5} color="#ffffffc0">
                {t.content.uploadHint}
              </T>
            </View>
          </Row>
          {progress !== null ? (
            <View style={{ height: 6, borderRadius: 3, backgroundColor: "#ffffff40", overflow: "hidden" }}>
              <View style={{ width: `${Math.max(3, progress * 100)}%`, height: 6, backgroundColor: "#fff" }} />
            </View>
          ) : null}
        </GradientCard>
      </Pressable>

      <T w="bold" size={19}>
        {t.content.videos}
      </T>
      {!videos.length ? (
        <T size={14} color={c.text2}>
          {t.content.empty}
        </T>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {videos.map((m) => {
            const sel = picked === m.id;
            const poster = mediaUrl(m.poster_path);
            const usedOn = screens.filter((s) => s.video_media_id === m.id).length;
            return (
              <Pressable key={m.id} onPress={() => setPicked(sel ? null : m.id)} style={{ width: "48%", borderRadius: 16, overflow: "hidden", borderWidth: 2, borderColor: sel ? c.magenta : c.line, backgroundColor: c.card }}>
                <View style={{ aspectRatio: 16 / 9, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
                  {poster ? <Image source={{ uri: poster }} style={{ position: "absolute", inset: 0 }} contentFit="cover" /> : <Icon name="film-outline" size={26} color={c.text3} />}
                  {sel ? (
                    <View style={{ position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: c.magenta, alignItems: "center", justifyContent: "center" }}>
                      <Icon name="checkmark" size={16} color="#fff" />
                    </View>
                  ) : null}
                </View>
                <View style={{ padding: 9, gap: 2 }}>
                  <T w="semibold" size={13} lines={1}>
                    {m.name || "Video"}
                  </T>
                  <T size={11.5} color={c.text2}>
                    {[fmtDur(m.duration_ms), usedOn ? `▶ ${usedOn}` : ""].filter(Boolean).join(" · ")}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <Card style={{ gap: 12 }}>
        <T w="bold" size={16}>
          {t.content.pickScreens}
        </T>
        {!picked ? (
          <T size={13} color={c.text2}>
            {t.content.pickVideo}
          </T>
        ) : null}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {paired.map((d) => {
            const sid = d.screen_id!;
            const on = targets.has(sid);
            return (
              <Pressable
                key={d.id}
                onPress={() => setTargets((s) => { const n = new Set(s); if (on) n.delete(sid); else n.add(sid); return n; })}
                style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, height: 40, borderRadius: 20, backgroundColor: on ? `${c.magenta}30` : c.card2, borderWidth: 1, borderColor: on ? c.magenta : c.line }}
              >
                <T display size={15}>{boxNo(d)}</T>
                <T size={13} lines={1}>{nameOf(d)}</T>
              </Pressable>
            );
          })}
        </View>
        <Btn icon="send" label={t.content.sendTo} onPress={() => void sendTo()} busy={busy} disabled={!picked || !targets.size} />
      </Card>
    </Page>
  );
}

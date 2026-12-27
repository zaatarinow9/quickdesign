import { useEffect, useState } from "react";
import { Pressable, Switch, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { boxNo, boxState, isOnline, useData, type PowerEvent, type Schedule } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { mediaUrl, sb } from "@/lib/supabase";
import { c, fontFor, OUTFIT } from "@/lib/theme";
import { Btn, Card, Empty, GradientLine, Icon, InkHeader, ListRow, Page, Row, RoundBtn, Section, Sep, STATE_COLOR, Status, T, useToast } from "@/components/ui";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (s: string) => (TIME.test(s) ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : 0);

/** Balken 00–24 mit Betriebszeit */
function Timeline({ on, off }: { on: string; off: string }) {
  const a = toMin(on) / 1440;
  const b = toMin(off) / 1440;
  const parts = b > a ? [[a, b]] : [[0, b], [a, 1]];
  return (
    <View style={{ gap: 5 }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.card3, overflow: "hidden", direction: "ltr" }}>
        {parts.map(([x, y], i) => (
          <View key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${x * 100}%`, width: `${(y - x) * 100}%`, backgroundColor: c.text, borderRadius: 4 }} />
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", direction: "ltr" }}>
        {["00", "06", "12", "18", "24"].map((h) => (
          <T key={h} num size={11} color={c.text3}>
            {h}
          </T>
        ))}
      </View>
    </View>
  );
}

export default function BoxDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { devices, latest, nameOf, send, refresh, screenOf, media } = useData();
  const { t, rtl, locale } = useT();
  const toast = useToast();
  const d = devices.find((x) => x.id === id);
  const [log, setLog] = useState<PowerEvent[]>([]);
  const sch = d?.status?.schedule ?? null;
  const first = sch?.week?.find(Boolean) ?? (sch?.on && sch?.off ? { on: sch.on, off: sch.off } : null);
  const [auto, setAuto] = useState(!!sch?.enabled);
  const [on, setOn] = useState(first?.on ?? "08:00");
  const [off, setOff] = useState(first?.off ?? "22:00");
  const [name, setName] = useState(d?.label ?? "");
  const [editName, setEditName] = useState(false);
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    if (!id) return;
    void sb.from("device_power_log").select("at, is_on, src").eq("device_id", id).order("at", { ascending: false }).limit(15).then(({ data }) => setLog((data as PowerEvent[]) ?? []));
  }, [id, d?.status?.power]);

  const back = <RoundBtn onInk icon={rtl ? "chevron-forward" : "chevron-back"} label={t.common.back} onPress={() => router.back()} />;

  if (!d)
    return (
      <Page tabs={false} header={<InkHeader>{back}</InkHeader>}>
        <Empty icon="tv-outline" text={t.common.error} />
      </Page>
    );

  const st = boxState(d, latest);
  const online = isOnline(d);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  const poster = mediaUrl(vid?.poster_path);
  const powerOn = online && d.status?.power !== false && !d.status?.standby;
  const portrait = scr?.orientation === "portrait";
  const fmt = (iso: string) => new Date(iso).toLocaleString(locale, { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  const cmd = async (c2: Parameters<typeof send>[1], payload?: Record<string, unknown>) => {
    if (!online) return toast(t.box.unavailable);
    const ok = await send([d.id], c2, payload);
    toast(ok ? t.box.sent : t.common.error);
    setTimeout(() => void refresh(), 4000);
  };
  const saveSchedule = async () => {
    if (auto && (!TIME.test(on) || !TIME.test(off))) return toast(t.box.badTime);
    const payload: Schedule = { ...(sch ?? {}), enabled: auto, tz: sch?.tz ?? "Europe/Berlin", week: Array.from({ length: 7 }, () => ({ on, off })) };
    await cmd("schedule", payload as unknown as Record<string, unknown>);
  };
  const setOrientation = async (o: "landscape" | "portrait") => {
    if (!scr) return;
    const { error } = await sb.from("screens").update({ orientation: o }).eq("id", scr.id);
    toast(error ? t.common.error : t.box.saved);
    void refresh();
  };
  const timeInput = { height: 44, minWidth: 82, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card2, color: c.text, paddingHorizontal: 10, fontSize: 18, fontFamily: OUTFIT, textAlign: "center" as const };

  const header = (
    <InkHeader style={{ paddingBottom: 22 }}>
      <Row style={{ justifyContent: "space-between" }}>
        {back}
        <T w="bold" size={15} color={c.onInk2}>
          {t.box.title}
        </T>
        <RoundBtn onInk icon="create-outline" label={t.box.rename} onPress={() => setEditName((v) => !v)} />
      </Row>
      <View style={{ marginTop: 16, backgroundColor: c.ink2, borderRadius: 18, padding: 8, borderWidth: 1, borderColor: c.inkLine }}>
        <View style={{ aspectRatio: 16 / 9, borderRadius: 12, overflow: "hidden", backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
          {poster ? <Image source={{ uri: poster }} style={{ position: "absolute", inset: 0, opacity: powerOn ? 1 : 0.3 }} contentFit="cover" /> : <Icon name="tv-outline" size={40} color="rgba(255,255,255,0.25)" />}
          {powerOn && vid ? (
            <Row gap={6} style={{ position: "absolute", top: 10, [rtl ? "right" : "left"]: 10, backgroundColor: "rgba(11,11,12,0.72)", borderRadius: 9, paddingHorizontal: 9, paddingVertical: 5 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.live }} />
              <T w="bold" size={11.5} color="#fff">
                {t.box.live}
              </T>
            </Row>
          ) : null}
        </View>
      </View>
      <Row style={{ marginTop: 16, justifyContent: "space-between" }} align="flex-end">
        <View style={{ flex: 1, gap: 4 }}>
          {editName ? (
            <Row gap={8}>
              <TextInput value={name} onChangeText={setName} autoFocus placeholder={nameOf(d)} placeholderTextColor={c.onInk3} style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: c.ink3, color: "#fff", paddingHorizontal: 12, fontSize: 17, fontFamily: fontFor(rtl, "bold"), textAlign: rtl ? "right" : "left" }} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.box.saved}
                onPress={async () => {
                  const { error } = await sb.from("devices").update({ label: name.trim() || null }).eq("id", d.id);
                  toast(error ? t.common.error : t.box.saved);
                  setEditName(false);
                  void refresh();
                }}
                style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}
              >
                <Icon name="checkmark" size={20} color={c.text} />
              </Pressable>
            </Row>
          ) : (
            <T display size={24} color="#fff" lines={1}>
              {nameOf(d)}
            </T>
          )}
          <T size={13} color={c.onInk2} lines={1}>
            {[online ? t.box.online : `${t.box.lastSeen}: ${d.last_seen_at ? fmt(d.last_seen_at) : "–"}`, d.status?.ssid ? `${t.box.wifi}: ${d.status.ssid}` : ""].filter(Boolean).join(" · ")}
          </T>
        </View>
        <View style={{ minWidth: 48, height: 48, paddingHorizontal: 10, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <T num size={24} color={c.text}>
            {boxNo(d)}
          </T>
        </View>
      </Row>
    </InkHeader>
  );

  return (
    <Page tabs={false} header={header} onRefresh={refresh}>
      {/* Ein / Aus */}
      <View style={{ flexDirection: rtl ? "row-reverse" : "row", backgroundColor: c.card3, borderRadius: 16, padding: 4, gap: 4, opacity: online ? 1 : 0.5 }}>
        {[true, false].map((v) => {
          const sel = powerOn === v;
          return (
            <Pressable key={String(v)} disabled={!online || sel} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => void cmd("power", { on: v })} style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: sel ? (v ? c.text : c.card) : "transparent", alignItems: "center", justifyContent: "center", flexDirection: rtl ? "row-reverse" : "row", gap: 8 }}>
              <Icon name={v ? "power" : "moon-outline"} size={18} color={sel ? (v ? "#fff" : c.text) : c.text2} />
              <T w="bold" size={15} color={sel ? (v ? "#fff" : c.text) : c.text2}>
                {v ? (sel ? t.box.running : t.box.turnOn) : sel ? t.box.stopped : t.box.turnOff}
              </T>
            </Pressable>
          );
        })}
      </View>
      {!online ? <Status label={t.box.unavailable} color={STATE_COLOR[st]} /> : null}

      <Card>
        <ListRow icon="play-circle-outline" label={t.box.current} value={vid?.name || t.box.nothing} onPress={() => router.push("/content")} />
        <Sep />
        <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 12 }}>
          <Row gap={12}>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.card3, alignItems: "center", justifyContent: "center" }}>
              <Icon name="time-outline" size={17} color={c.text} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="bold" size={15.5}>
                {t.box.hours}
              </T>
              <T size={12.5} color={c.text2}>
                {auto ? t.box.everyDay : t.box.auto}
              </T>
            </View>
            <Switch value={auto} onValueChange={setAuto} trackColor={{ true: c.text, false: c.card3 }} ios_backgroundColor={c.card3} />
          </Row>
          {auto ? (
            <>
              <Row gap={10} style={{ justifyContent: "space-between" }}>
                <View style={{ gap: 5, flex: 1 }}>
                  <T size={12.5} color={c.text2}>
                    {t.box.on}
                  </T>
                  <TextInput value={on} onChangeText={setOn} keyboardType="numbers-and-punctuation" maxLength={5} style={timeInput} />
                </View>
                <View style={{ gap: 5, flex: 1 }}>
                  <T size={12.5} color={c.text2}>
                    {t.box.off}
                  </T>
                  <TextInput value={off} onChangeText={setOff} keyboardType="numbers-and-punctuation" maxLength={5} style={timeInput} />
                </View>
              </Row>
              <Timeline on={on} off={off} />
            </>
          ) : null}
          <Btn small kind="secondary" icon="checkmark" label={t.box.save} onPress={() => void saveSchedule()} disabled={!online} />
        </View>
        <Sep />
        <View style={{ paddingHorizontal: 14, paddingVertical: 12, gap: 10 }}>
          <Row gap={12}>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.card3, alignItems: "center", justifyContent: "center" }}>
              <Icon name="phone-landscape-outline" size={17} color={c.text} />
            </View>
            <T w="bold" size={15.5} style={{ flex: 1 }}>
              {t.box.orientation}
            </T>
          </Row>
          <Row gap={8}>
            {(["landscape", "portrait"] as const).map((o) => {
              const sel = (o === "portrait") === portrait;
              return (
                <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => void setOrientation(o)} style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: sel ? 0 : 1, borderColor: c.line, backgroundColor: sel ? c.text : c.card, alignItems: "center", justifyContent: "center", flexDirection: rtl ? "row-reverse" : "row", gap: 8 }}>
                  <View style={{ width: o === "landscape" ? 20 : 12, height: o === "landscape" ? 12 : 20, borderRadius: 3, borderWidth: 2, borderColor: sel ? "#fff" : c.text2 }} />
                  <T w="bold" size={14} color={sel ? "#fff" : c.text}>
                    {o === "landscape" ? t.box.landscape : t.box.portrait}
                  </T>
                </Pressable>
              );
            })}
          </Row>
        </View>
      </Card>

      <Section title={t.box.device} />
      <Card>
        <ListRow icon="keypad-outline" label={t.box.identify} onPress={() => void cmd("identify")} disabled={!online} />
        <Sep />
        <ListRow icon="tv-outline" label={t.box.hdmi} onPress={() => void cmd("hdmi")} disabled={!online} />
        <Sep />
        <ListRow icon="cloud-download-outline" label={t.box.update} value={st === "update" ? t.state.update : undefined} onPress={() => void cmd("update")} disabled={!online} />
        <Sep />
        <ListRow icon="refresh" label={t.box.restart} onPress={() => void cmd("restart")} disabled={!online} />
        <Sep />
        <ListRow icon="trash-outline" label={t.box.clearCache} onPress={() => void cmd("clear_cache")} disabled={!online} />
      </Card>

      <Card>
        <ListRow icon="list-outline" label={t.box.log} right={<Icon name={showLog ? "chevron-up" : "chevron-down"} size={16} color={c.text3} />} onPress={() => setShowLog((v) => !v)} />
        {showLog ? (
          <View style={{ paddingHorizontal: 14, paddingBottom: 12, gap: 9 }}>
            <GradientLine style={{ opacity: 0.25, height: 1 }} />
            {!log.length ? (
              <T size={13.5} color={c.text2}>
                {t.box.noLog}
              </T>
            ) : (
              log.map((e, i) => (
                <Row key={i} gap={10}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: e.is_on ? c.green : c.text3 }} />
                  <T size={14} style={{ flex: 1 }}>
                    {e.is_on ? t.box.screenOn : t.box.screenOff}
                  </T>
                  <T size={12.5} color={c.text2}>
                    {fmt(e.at)}
                  </T>
                </Row>
              ))
            )}
          </View>
        ) : null}
      </Card>
    </Page>
  );
}

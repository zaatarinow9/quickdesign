import { useEffect, useState } from "react";
import { Pressable, Switch, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { boxNo, boxState, isOnline, useData, type PowerEvent, type Schedule } from "@/lib/data";
import { useT } from "@/lib/i18n";
import { sb } from "@/lib/supabase";
import { c, fontFor } from "@/lib/theme";
import { Btn, Card, Icon, Page, Pill, Row, RoundBtn, STATE_COLOR, T, Tile, useToast } from "@/components/ui";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export default function BoxDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { devices, latest, nameOf, send, refresh, screenOf, media } = useData();
  const { t, rtl, lang } = useT();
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

  useEffect(() => {
    if (!id) return;
    void sb.from("device_power_log").select("at, is_on, src").eq("device_id", id).order("at", { ascending: false }).limit(15).then(({ data }) => setLog((data as PowerEvent[]) ?? []));
  }, [id, d?.status?.power]);

  if (!d)
    return (
      <Page tabs={false} title="–">
        <Btn kind="secondary" label={t.common.close} onPress={() => router.back()} />
      </Page>
    );

  const st = boxState(d, latest);
  const online = isOnline(d);
  const scr = screenOf(d);
  const vid = scr?.video_media_id ? media.find((m) => m.id === scr.video_media_id) : undefined;
  const cmd = async (c2: Parameters<typeof send>[1], payload?: Record<string, unknown>) => {
    const ok = await send([d.id], c2, payload);
    toast(ok ? t.box.sent : t.common.error);
    setTimeout(() => void refresh(), 4000);
  };
  const powerOn = d.status?.power !== false && !d.status?.standby;
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === "ar" ? "ar" : lang, { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const input = { height: 48, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card2, color: c.text, paddingHorizontal: 14, fontSize: 18, fontFamily: fontFor(false, "semibold"), textAlign: "center" as const, flex: 1 };

  const saveSchedule = async () => {
    if (auto && (!TIME.test(on) || !TIME.test(off))) return toast("HH:MM");
    const payload: Schedule = { ...(sch ?? {}), enabled: auto, tz: sch?.tz ?? "Europe/Berlin", week: Array.from({ length: 7 }, () => ({ on, off })) };
    await cmd("schedule", payload as unknown as Record<string, unknown>);
  };

  return (
    <Page tabs={false} eyebrow={`Box ${boxNo(d)}`} title={nameOf(d)} right={<RoundBtn icon="close" label={t.common.close} onPress={() => router.back()} />} onRefresh={refresh}>
      <Card style={{ gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Pill label={t.state[st]} color={STATE_COLOR[st]} />
          <T size={12.5} color={c.text2}>
            {online ? t.box.online : `${t.box.lastSeen}: ${d.last_seen_at ? fmt(d.last_seen_at) : "–"}`}
          </T>
        </Row>
        <Row gap={10}>
          <Icon name="play-circle-outline" size={18} color={c.text2} />
          <T size={14} color={c.text2} lines={1} style={{ flex: 1 }}>
            {vid ? `${t.box.playing}: ${vid.name}` : t.box.nothing}
          </T>
        </Row>
        {d.status?.ssid ? (
          <Row gap={10}>
            <Icon name="wifi" size={18} color={c.text2} />
            <T size={14} color={c.text2}>{`${t.box.wifi}: ${d.status.ssid}`}</T>
          </Row>
        ) : null}
        {editName ? (
          <Row gap={8}>
            <TextInput value={name} onChangeText={setName} autoFocus placeholder={nameOf(d)} placeholderTextColor={c.text3} style={[input, { fontSize: 15, fontFamily: fontFor(rtl), textAlign: rtl ? "right" : "left" }]} />
            <RoundBtn
              icon="checkmark"
              filled
              label={t.box.saved}
              onPress={async () => {
                const { error } = await sb.from("devices").update({ label: name.trim() || null }).eq("id", d.id);
                toast(error ? t.common.error : t.box.saved);
                setEditName(false);
                void refresh();
              }}
            />
          </Row>
        ) : (
          <Pressable onPress={() => setEditName(true)}>
            <Row gap={8}>
              <Icon name="create-outline" size={16} color={c.cyan} />
              <T size={13.5} color={c.cyan}>{t.box.rename}</T>
            </Row>
          </Pressable>
        )}
      </Card>

      <Pressable disabled={!online} onPress={() => void cmd("power", { on: !powerOn })} style={{ opacity: online ? 1 : 0.5 }}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, borderColor: powerOn ? `${c.green}80` : c.line }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: powerOn ? c.green : c.card2, alignItems: "center", justifyContent: "center" }}>
            <Icon name="power" size={28} color={powerOn ? "#052e16" : c.text2} />
          </View>
          <T w="bold" size={18} style={{ flex: 1 }}>
            {powerOn ? t.box.screenOn : t.box.screenOff}
          </T>
        </Card>
      </Pressable>

      <Row gap={10}>
        <Tile icon="tv-outline" label="HDMI" color={c.cyan} onPress={() => void cmd("hdmi")} />
        <Tile icon="keypad-outline" label={t.box.identify} color={c.magenta} onPress={() => void cmd("identify")} />
        <Tile icon="cloud-download-outline" label={t.box.update} color={c.amber} onPress={() => void cmd("update")} />
      </Row>
      <Row gap={10}>
        <Tile icon="refresh" label={t.box.restart} color={c.text} onPress={() => void cmd("restart")} />
        <Tile icon="trash-outline" label={t.box.clearCache} color={c.text2} onPress={() => void cmd("clear_cache")} />
      </Row>

      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <T w="bold" size={16}>
              {t.plan.title}
            </T>
            <T size={12.5} color={c.text2}>
              {t.plan.auto}
            </T>
          </View>
          <Switch value={auto} onValueChange={setAuto} trackColor={{ true: c.magenta, false: c.line }} />
        </Row>
        {auto ? (
          <>
            <Row gap={10}>
              <View style={{ flex: 1, gap: 6 }}>
                <T size={12.5} color={c.text2}>{t.plan.on}</T>
                <TextInput value={on} onChangeText={setOn} keyboardType="numbers-and-punctuation" maxLength={5} style={input} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <T size={12.5} color={c.text2}>{t.plan.off}</T>
                <TextInput value={off} onChangeText={setOff} keyboardType="numbers-and-punctuation" maxLength={5} style={input} />
              </View>
            </Row>
            <T size={12} color={c.text3}>{t.plan.everyDay}</T>
          </>
        ) : null}
        <Btn kind="secondary" icon="save-outline" label={t.plan.save} onPress={() => void saveSchedule()} disabled={!online} />
      </Card>

      <Card style={{ gap: 10 }}>
        <T w="bold" size={16}>
          {t.box.log}
        </T>
        {!log.length ? (
          <T size={13} color={c.text2}>
            {t.box.noLog}
          </T>
        ) : (
          log.map((e, i) => (
            <Row key={i} gap={10}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: e.is_on ? c.green : c.text3 }} />
              <T size={13.5} style={{ flex: 1 }}>
                {e.is_on ? t.box.screenOn : t.box.screenOff}
              </T>
              <T size={12} color={c.text2}>
                {fmt(e.at)}
              </T>
            </Row>
          ))
        )}
      </Card>
    </Page>
  );
}

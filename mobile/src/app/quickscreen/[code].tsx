import { useCallback, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useT } from "@/lib/i18n";
import { tone as tones, useColors, type Tone } from "@/lib/theme";
import { command, loadBoxes, QsError, removeBox, status, type QsBox, type QsCommand, type QsStatus } from "@/lib/quickscreen";
import { Badge, Button, Card, haptic, Icon, Info, Page, Section, shadow, Txt, type IconName } from "@/components/ui";

const L = {
  de: {
    online: "Online",
    offline: "Offline",
    seen: "Zuletzt online",
    showing: "Zeigt",
    noScreen: "Noch kein Inhalt zugewiesen",
    loading: "Neues Video wird geladen",
    actions: "Steuerung",
    screenOff: "Bildschirm aus",
    screenOn: "Bildschirm an",
    identify: "Box zeigen",
    restart: "Neu starten",
    reload: "Neu laden",
    wifi: "WLAN ändern",
    update: "Update",
    cache: "Speicher leeren",
    addPhone: "Weiteres Handy",
    details: "Gerät",
    device: "Gerätenummer",
    model: "Modell",
    version: "Version",
    ip: "IP-Adresse",
    network: "WLAN",
    unlink: "Box von diesem Handy entfernen",
    unlinkQ: "Box entfernen?",
    unlinkT: "Das Handy kann die Box danach nicht mehr steuern. Die Box zeigt weiter ihre Inhalte.",
    cancel: "Abbrechen",
    remove: "Entfernen",
    sure: "Sicher?",
    restartT: "Die Box startet neu und ist ca. 30 Sekunden nicht zu sehen.",
    cacheT: "Gespeicherte Inhalte werden neu geladen. Das kann bei Videos etwas dauern.",
    go: "Ja",
    sent: "Gesendet ✓",
    sentOffline: "Gespeichert – die Box führt es aus, sobald sie online ist.",
    wifiSent: "Die Box zeigt jetzt den QR-Code für das WLAN.",
    scanNow: "Jetzt scannen",
    lost: "Die Kopplung ist nicht mehr gültig. Bitte neu koppeln.",
    error: "Keine Verbindung. Bitte erneut versuchen.",
    limit: "Zu viele Befehle – bitte kurz warten.",
    content: "Inhalte ändert das QuickDesign-Team im Studio.",
  },
  ar: {
    online: "متصل",
    offline: "غير متصل",
    seen: "آخر اتصال",
    showing: "يعرض",
    noScreen: "لم يُحدد محتوى بعد",
    loading: "جارٍ تحميل فيديو جديد",
    actions: "التحكم",
    screenOff: "إطفاء الشاشة",
    screenOn: "تشغيل الشاشة",
    identify: "إظهار الجهاز",
    restart: "إعادة تشغيل",
    reload: "تحديث",
    wifi: "تغيير الواي فاي",
    update: "تحديث التطبيق",
    cache: "مسح الذاكرة",
    addPhone: "هاتف إضافي",
    details: "الجهاز",
    device: "رقم الجهاز",
    model: "الموديل",
    version: "النسخة",
    ip: "عنوان IP",
    network: "الواي فاي",
    unlink: "إزالة الجهاز من هذا الهاتف",
    unlinkQ: "إزالة الجهاز؟",
    unlinkT: "لن يتمكن الهاتف من التحكم بالجهاز بعد الآن. يستمر الجهاز بعرض المحتوى.",
    cancel: "إلغاء",
    remove: "إزالة",
    sure: "متأكد؟",
    restartT: "سيُعاد تشغيل الجهاز ويختفي العرض حوالي 30 ثانية.",
    cacheT: "سيُعاد تحميل المحتوى المحفوظ. قد يأخذ وقتاً مع الفيديوهات.",
    go: "نعم",
    sent: "تم الإرسال ✓",
    sentOffline: "تم الحفظ – سينفذه الجهاز عند اتصاله.",
    wifiSent: "الجهاز يعرض الآن رمز QR للواي فاي.",
    scanNow: "امسح الآن",
    lost: "الربط لم يعد صالحاً. اربط الجهاز من جديد.",
    error: "لا يوجد اتصال. حاول مرة أخرى.",
    limit: "أوامر كثيرة – انتظر قليلاً.",
    content: "يغيّر فريق QuickDesign المحتوى من الاستوديو.",
  },
};

function Tile({ icon, label, tone, onPress, active, busy }: { icon: IconName; label: string; tone: Tone; onPress: () => void; active?: boolean; busy?: boolean }) {
  const c = useColors();
  const col = tones[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => ({
        flexBasis: "47%",
        flexGrow: 1,
        minHeight: 104,
        borderRadius: 22,
        padding: 16,
        justifyContent: "space-between",
        backgroundColor: active ? col : c.card,
        opacity: busy ? 0.5 : pressed ? 0.8 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        borderCurve: "continuous",
        ...shadow(c.dark),
      })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: active ? "rgba(255,255,255,0.22)" : `${col}17`, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={21} color={active ? "#fff" : col} />
      </View>
      <Txt v="bodyStrong" color={active ? "#fff" : undefined} lines={2}>{label}</Txt>
    </Pressable>
  );
}

export default function QuickScreenBox() {
  const { lang } = useT();
  const s = L[lang === "ar" ? "ar" : "de"];
  const c = useColors();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [box, setBox] = useState<QsBox | null>(null);
  const [st, setSt] = useState<QsStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; scan?: boolean } | null>(null);
  const [busy, setBusy] = useState<QsCommand | null>(null);

  const load = useCallback(async () => {
    const b = (await loadBoxes()).find((x) => x.code === code) ?? null;
    setBox(b);
    if (!b) return;
    try {
      setSt(await status(b));
      setErr(null);
    } catch (e) {
      setErr(e instanceof QsError && e.code === "auth" ? s.lost : s.error);
    }
  }, [code, s]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const t = setInterval(() => void load(), 4000);
      return () => clearInterval(t);
    }, [load]),
  );

  const send = async (cmd: QsCommand, payload: Record<string, unknown> = {}) => {
    if (!box) return;
    setBusy(cmd);
    try {
      await command(box, cmd, payload);
      haptic.success();
      setNote(cmd === "wifi_setup" ? { text: s.wifiSent, scan: true } : { text: st?.online ? s.sent : s.sentOffline });
      setTimeout(() => void load(), 1500);
    } catch (e) {
      haptic.error();
      setNote({ text: e instanceof QsError ? (e.code === "limit" ? s.limit : e.code === "auth" ? s.lost : s.error) : s.error });
    } finally {
      setBusy(null);
    }
  };

  const confirm = (title: string, text: string, run: () => void) =>
    Alert.alert(title, text, [
      { text: s.cancel, style: "cancel" },
      { text: s.go, style: "destructive", onPress: run },
    ]);

  const on = st?.online ?? false;
  const standby = st?.status?.standby === true;
  const name = st?.label || (st?.serial ? `QS-${String(st.serial).padStart(4, "0")}` : box?.name ?? "QuickScreen");
  const serial = st?.serial ? `QS-${String(st.serial).padStart(4, "0")}` : null;
  const pct = st?.status?.loading ? st.status.pct ?? null : null;
  const seen = st?.last_seen ? new Date(st.last_seen).toLocaleString(lang === "ar" ? "ar" : "de-DE", { dateStyle: "short", timeStyle: "short" }) : null;

  return (
    <Page back title={name}>
      {/* Kopf: Zustand der Box */}
      <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
        <Card style={{ padding: 20, gap: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <View>
              <Badge icon="tv" tone={on ? "magenta" : "gray"} size={60} />
              <View style={{ position: "absolute", right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: c.card, backgroundColor: on ? tones.green : c.text3 }} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="title" lines={1}>{name}</Txt>
              <Txt v="meta" lines={2}>
                {on ? s.online : `${s.offline}${seen ? ` · ${s.seen} ${seen}` : ""}`}
                {standby ? ` · ${s.screenOff}` : ""}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.fill, borderRadius: 14, padding: 12 }}>
            <Icon name="albums" size={18} color={c.text2} />
            <Txt v="meta" style={{ flex: 1 }} lines={2}>{st?.screen ? `${s.showing}: ${st.screen}${st.org ? ` · ${st.org}` : ""}` : s.noScreen}</Txt>
          </View>
          {st?.status?.loading ? (
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Txt v="label">{s.loading}</Txt>
                <Txt v="label" color={tones.magenta}>{pct != null ? `${pct} %` : "…"}</Txt>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: c.fill, overflow: "hidden" }}>
                <View style={{ height: 8, borderRadius: 4, width: `${Math.max(pct ?? 5, 3)}%`, backgroundColor: tones.magenta }} />
              </View>
              {st.status.total_mb ? <Txt v="caption">{`${st.status.mb ?? 0} MB / ${st.status.total_mb} MB`}</Txt> : null}
            </View>
          ) : null}
        </Card>
        {err ? (
          <Card style={{ marginTop: 12, flexDirection: "row", gap: 10, alignItems: "center" }}>
            <Icon name="alert-circle" size={20} color={tones.red} />
            <Txt v="meta" style={{ flex: 1 }}>{err}</Txt>
          </Card>
        ) : null}
        {note ? (
          <Card style={{ marginTop: 12, gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <Icon name="checkmark-circle" size={20} color={tones.green} />
              <Txt v="meta" style={{ flex: 1 }}>{note.text}</Txt>
              <Pressable hitSlop={10} onPress={() => setNote(null)}>
                <Icon name="close" size={18} color={c.text3} />
              </Pressable>
            </View>
            {note.scan ? <Button kind="accent" icon="qr-code" label={s.scanNow} onPress={() => router.push("/quickscreen/scan")} /> : null}
          </Card>
        ) : null}
      </View>

      <Section title={s.actions}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Tile icon={standby ? "sunny" : "moon"} tone="violet" label={standby ? s.screenOn : s.screenOff} active={standby} busy={busy === "standby"} onPress={() => void send("standby", { on: !standby })} />
          <Tile icon="scan" tone="magenta" label={s.identify} busy={busy === "identify"} onPress={() => void send("identify")} />
          <Tile icon="wifi" tone="blue" label={s.wifi} busy={busy === "wifi_setup"} onPress={() => void send("wifi_setup")} />
          <Tile icon="refresh" tone="green" label={s.reload} busy={busy === "reload"} onPress={() => void send("reload")} />
          <Tile icon="power" tone="amber" label={s.restart} busy={busy === "restart"} onPress={() => confirm(s.sure, s.restartT, () => void send("restart"))} />
          <Tile icon="cloud-download" tone="blue" label={s.update} busy={busy === "update"} onPress={() => void send("update")} />
          <Tile icon="trash" tone="red" label={s.cache} busy={busy === "clear_cache"} onPress={() => confirm(s.sure, s.cacheT, () => void send("clear_cache"))} />
          <Tile icon="phone-portrait" tone="gray" label={s.addPhone} busy={busy === "remote_qr"} onPress={() => void send("remote_qr")} />
        </View>
        <Txt v="caption" color={c.text3} style={{ marginTop: 12 }}>{s.content}</Txt>
      </Section>

      <Section title={s.details}>
        <Card padded={false} style={{ overflow: "hidden" }}>
          {serial ? <Info icon="pricetag" label={s.device} value={serial} /> : null}
          {st?.model ? <Info icon="hardware-chip" label={s.model} value={st.model} /> : null}
          {st?.version ? <Info icon="code-slash" label={s.version} value={st.version} /> : null}
          {st?.status?.ssid ? <Info icon="wifi" label={s.network} value={st.status.ssid} /> : null}
          <Info icon="globe" label={s.ip} value={st?.ip ?? "–"} last />
        </Card>
      </Section>

      <View style={{ paddingHorizontal: 20, marginTop: 24, marginBottom: 48 }}>
        <Button
          kind="secondary"
          label={s.unlink}
          onPress={() =>
            Alert.alert(s.unlinkQ, s.unlinkT, [
              { text: s.cancel, style: "cancel" },
              {
                text: s.remove,
                style: "destructive",
                onPress: async () => {
                  await removeBox(String(code));
                  router.back();
                },
              },
            ])
          }
        />
      </View>
    </Page>
  );
}

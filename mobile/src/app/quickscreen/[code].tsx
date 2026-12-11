import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Platform, Pressable, Switch, View } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useT } from "@/lib/i18n";
import { brand, tone as tones, useColors, type Tone } from "@/lib/theme";
import {
  command,
  joinBox,
  loadBoxes,
  local,
  LOCAL_COMMANDS,
  localCommand,
  QsError,
  removeBox,
  status,
  type QsBox,
  type QsCommand,
  type QsLocalInfo,
  type QsSchedule,
  type QsStatus,
} from "@/lib/quickscreen";
import { qsWifi } from "../../../modules/qs-wifi";
import {
  Badge,
  Button,
  Card,
  haptic,
  Icon,
  Info,
  Page,
  Section,
  shadow,
  Txt,
  type IconName,
} from "@/components/ui";

const L = {
  de: {
    online: "Online",
    wlan: "WLAN",
    noWlan: "Kein WLAN verbunden",
    wlanFail: "hat nicht geklappt – Passwort prüfen",
    wlanTry: "verbindet mit",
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
    unlinkT:
      "Das Handy kann die Box danach nicht mehr steuern. Die Box zeigt weiter ihre Inhalte.",
    cancel: "Abbrechen",
    remove: "Entfernen",
    sure: "Sicher?",
    restartT: "Die Box startet neu und ist ca. 30 Sekunden nicht zu sehen.",
    cacheT:
      "Gespeicherte Inhalte werden neu geladen. Das kann bei Videos etwas dauern.",
    go: "Ja",
    sent: "Gesendet ✓",
    sentOffline: "Gespeichert – die Box führt es aus, sobald sie online ist.",
    wifiSent: "Die Box zeigt jetzt den QR-Code für das WLAN.",
    scanNow: "Jetzt scannen",
    lost: "Die Kopplung ist nicht mehr gültig. Bitte neu koppeln.",
    error: "Keine Verbindung. Bitte erneut versuchen.",
    limit: "Zu viele Befehle – bitte kurz warten.",
    content: "Inhalte ändert das QuickDesign-Team im Studio.",
    hdmi: "TV auf Box umschalten",
    direct: "Direkt verbunden",
    directQ: "Box nicht online?",
    directT:
      "Stell dich in die Nähe der Box – das Handy verbindet sich direkt mit ihr, ganz ohne Internet.",
    directGo: "Direkt verbinden",
    directFail:
      "Die Box antwortet nicht. Ist sie eingeschaltet und in der Nähe?",
    notDirect: "Geht nur, wenn die Box online ist.",
    plan: "Zeitplan",
    planOn: "Automatisch ein- und ausschalten",
    planOnHint: "Der Bildschirm geht zur Startzeit an und zur Endzeit aus.",
    from: "Ein um",
    to: "Aus um",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    save: "Zeitplan speichern",
    cec: "Der Fernseher schaltet sich über HDMI-CEC mit ein und aus (bei den meisten TVs ab Werk aktiv).",
  },
  ar: {
    online: "متصل",
    wlan: "الواي فاي",
    noWlan: "مش متصل بأي واي فاي",
    wlanFail: "ما زبط – تأكد من كلمة السر",
    wlanTry: "عم يتصل بـ",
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
    unlinkT:
      "لن يتمكن الهاتف من التحكم بالجهاز بعد الآن. يستمر الجهاز بعرض المحتوى.",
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
    hdmi: "تحويل الشاشة للجهاز",
    direct: "متصل مباشرة",
    directQ: "الجهاز مش متصل بالإنترنت؟",
    directT: "قرّب من الجهاز – الهاتف بيتصل فيه مباشرة بدون إنترنت.",
    directGo: "اتصال مباشر",
    directFail: "الجهاز ما عم يرد. هل هو شغّال وقريب؟",
    notDirect: "بيشتغل بس لما يكون الجهاز متصل بالإنترنت.",
    plan: "الجدولة",
    planOn: "تشغيل وإطفاء تلقائي",
    planOnHint: "الشاشة بتشتغل بوقت البداية وبتطفي بوقت النهاية.",
    from: "تشغيل الساعة",
    to: "إطفاء الساعة",
    days: ["إث", "ثل", "أر", "خم", "جم", "سب", "أح"],
    save: "حفظ الجدولة",
    cec: "الشاشة بتشتغل وبتطفي مع الجهاز عبر HDMI‑CEC (مفعّل من المصنع بأغلب الشاشات).",
  },
};

function Tile({
  icon,
  label,
  tone,
  onPress,
  active,
  busy,
}: {
  icon: IconName;
  label: string;
  tone: Tone;
  onPress: () => void;
  active?: boolean;
  busy?: boolean;
}) {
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
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: active ? "rgba(255,255,255,0.22)" : `${col}17`,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={21} color={active ? "#fff" : col} />
      </View>
      <Txt v="bodyStrong" color={active ? "#fff" : undefined} lines={2}>
        {label}
      </Txt>
    </Pressable>
  );
}

const DEFAULT_PLAN: QsSchedule = {
  enabled: false,
  on: "09:00",
  off: "22:00",
  days: [1, 2, 3, 4, 5, 6, 7],
};
const toDate = (hm: string) => {
  const d = new Date();
  d.setHours(Number(hm.slice(0, 2)), Number(hm.slice(3, 5)), 0, 0);
  return d;
};
const toHm = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Txt v="caption">{label}</Txt>
      {Platform.OS === "ios" ? (
        <View style={{ alignItems: "flex-start" }}>
          <DateTimePicker
            value={toDate(value)}
            mode="time"
            display="compact"
            locale="de-DE"
            onChange={(_, d) => d && onChange(toHm(d))}
            accentColor={brand.magenta}
          />
        </View>
      ) : (
        <Pressable
          onPress={() =>
            DateTimePickerAndroid.open({
              value: toDate(value),
              mode: "time",
              is24Hour: true,
              onChange: (e, d) => e.type === "set" && d && onChange(toHm(d)),
            })
          }
          style={{
            backgroundColor: c.fill,
            borderRadius: 12,
            paddingVertical: 10,
            paddingHorizontal: 14,
            alignSelf: "flex-start",
          }}
        >
          <Txt v="bodyStrong">{value}</Txt>
        </Pressable>
      )}
    </View>
  );
}

/** Zeitplan: Bildschirm automatisch ein/aus an gewählten Tagen */
function PlanCard({
  value,
  onSave,
  busy,
  s,
}: {
  value: QsSchedule;
  onSave: (p: QsSchedule) => void;
  busy: boolean;
  s: (typeof L)["de"];
}) {
  const c = useColors();
  const [p, setP] = useState(value);
  const dirty = JSON.stringify(p) !== JSON.stringify(value);
  const key = JSON.stringify(value);
  const last = useRef(key);
  useEffect(() => {
    // neue Werte von der Box übernehmen, solange nichts geändert wurde
    if (last.current !== key && !dirty) setP(value);
    last.current = key;
  }, [key, value, dirty]);
  return (
    <Card style={{ gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Badge icon="time" tone="violet" />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="bodyStrong">{s.planOn}</Txt>
          <Txt v="caption">{s.planOnHint}</Txt>
        </View>
        <Switch
          value={p.enabled}
          onValueChange={(v) => setP({ ...p, enabled: v })}
          trackColor={{ true: brand.magenta, false: c.fill }}
        />
      </View>
      {p.enabled ? (
        <>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TimeField
              label={s.from}
              value={p.on}
              onChange={(v) => setP({ ...p, on: v })}
            />
            <TimeField
              label={s.to}
              value={p.off}
              onChange={(v) => setP({ ...p, off: v })}
            />
          </View>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {s.days.map((d, i) => {
              const on = p.days.includes(i + 1);
              return (
                <Pressable
                  key={d}
                  onPress={() => {
                    setP({
                      ...p,
                      days: on
                        ? p.days.filter((x) => x !== i + 1)
                        : [...p.days, i + 1].sort(),
                    });
                  }}
                  style={{
                    flex: 1,
                    height: 40,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: on ? tones.violet : c.fill,
                  }}
                >
                  <Txt v="label" color={on ? "#fff" : c.text2}>
                    {d}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
          <Txt v="caption" color={c.text3}>
            {s.cec}
          </Txt>
        </>
      ) : null}
      {dirty ? (
        <Button
          kind="accent"
          icon="checkmark"
          label={s.save}
          loading={busy}
          onPress={() => onSave(p)}
        />
      ) : null}
    </Card>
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
  const [note, setNote] = useState<{ text: string; scan?: boolean } | null>(
    null,
  );
  const [busy, setBusy] = useState<QsCommand | null>(null);
  /** Box direkt über ihr WLAN erreichbar (ohne Internet) */
  const [li, setLi] = useState<QsLocalInfo | null>(null);
  const [joining, setJoining] = useState(false);

  const load = useCallback(async () => {
    const b = (await loadBoxes()).find((x) => x.code === code) ?? null;
    setBox(b);
    if (!b) return;
    let cloudOnline = false;
    if (b.token) {
      try {
        const r = await status(b);
        setSt(r);
        cloudOnline = r.online;
        setErr(null);
      } catch (e) {
        if (!b.secret)
          setErr(e instanceof QsError && e.code === "auth" ? s.lost : s.error);
      }
    }
    // ohne Internet: direkt an der Box nachsehen (nur wenn das Handy schon im Box-WLAN ist)
    if (b.secret && !cloudOnline)
      setLi(
        await local<QsLocalInfo>(b, "/api/info", undefined, 1500).catch(
          () => null,
        ),
      );
    else setLi(null);
  }, [code, s]);

  const goDirect = async () => {
    if (!box) return;
    setJoining(true);
    try {
      const info = await joinBox(box, qsWifi?.join);
      if (info) {
        haptic.success();
        setLi(info);
        setNote(null);
      } else setNote({ text: s.directFail });
    } catch {
      setNote({ text: s.directFail });
    } finally {
      setJoining(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void load();
      const t = setInterval(() => void load(), 4000);
      return () => clearInterval(t);
    }, [load]),
  );

  const send = async (
    cmd: QsCommand,
    payload: Record<string, unknown> = {},
  ) => {
    if (!box) return;
    setBusy(cmd);
    try {
      if (li && LOCAL_COMMANDS.includes(cmd))
        await localCommand(box, cmd, payload);
      else if (!box.token || (li && !st?.online))
        throw new QsError(li ? "network" : "auth");
      else await command(box, cmd, payload);
      haptic.success();
      setNote(
        cmd === "wifi_setup"
          ? { text: s.wifiSent, scan: true }
          : { text: st?.online || li ? s.sent : s.sentOffline },
      );
      setTimeout(() => void load(), 1500);
    } catch (e) {
      haptic.error();
      setNote({
        text:
          li && !LOCAL_COMMANDS.includes(cmd)
            ? s.notDirect
            : e instanceof QsError
              ? e.code === "limit"
                ? s.limit
                : e.code === "auth"
                  ? s.lost
                  : s.error
              : s.error,
      });
    } finally {
      setBusy(null);
    }
  };

  const confirm = (title: string, text: string, run: () => void) =>
    Alert.alert(title, text, [
      { text: s.cancel, style: "cancel" },
      { text: s.go, style: "destructive", onPress: run },
    ]);

  const on = (st?.online ?? false) || !!li;
  const power = li
    ? li.power
    : (st?.status?.power ?? st?.status?.standby !== true);
  const standby = !power;
  const plan: QsSchedule =
    (li?.schedule && "on" in li.schedule
      ? (li.schedule as QsSchedule)
      : st?.status?.schedule) ?? DEFAULT_PLAN;
  const name =
    st?.label ||
    (st?.serial
      ? `QS-${String(st.serial).padStart(4, "0")}`
      : (box?.name ?? "QuickScreen"));
  const serial = st?.serial ? `QS-${String(st.serial).padStart(4, "0")}` : null;
  const pct = st?.status?.loading ? (st.status.pct ?? null) : null;
  const seen = st?.last_seen
    ? new Date(st.last_seen).toLocaleString(lang === "ar" ? "ar" : "de-DE", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : null;

  return (
    <Page back title={name}>
      {/* Kopf: Zustand der Box */}
      <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
        <Card style={{ padding: 20, gap: 16 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <View>
              <Badge icon="tv" tone={on ? "magenta" : "gray"} size={60} />
              <View
                style={{
                  position: "absolute",
                  right: -2,
                  bottom: -2,
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  borderWidth: 3,
                  borderColor: c.card,
                  backgroundColor: on ? tones.green : c.text3,
                }}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="title" lines={1}>
                {name}
              </Txt>
              <Txt v="meta" lines={2}>
                {li && !st?.online
                  ? s.direct
                  : on
                    ? s.online
                    : `${s.offline}${seen ? ` · ${s.seen} ${seen}` : ""}`}
                {standby ? ` · ${s.screenOff}` : ""}
              </Txt>
              {(() => {
                const ssid =
                  (st?.status as { ssid?: string | null } | null)?.ssid ??
                  li?.ssid ??
                  null;
                const t =
                  li?.wifi_try ??
                  (
                    st?.status as {
                      wifi_try?: { ssid?: string; ok?: boolean | null } | null;
                    } | null
                  )?.wifi_try ??
                  null;
                return (
                  <>
                    <Txt
                      v="meta"
                      lines={2}
                      color={ssid ? tones.green : c.text3}
                    >
                      {ssid ? `${s.wlan}: ${ssid}` : s.noWlan}
                      {t?.ssid && t.ssid !== ssid
                        ? t.ok === false
                          ? ` · „${t.ssid}“ ${s.wlanFail}`
                          : ` · ${s.wlanTry} „${t.ssid}“ …`
                        : ""}
                    </Txt>
                    {(() => {
                      const v =
                        li?.version ??
                        (st?.status as { app?: string | null } | null)?.app ??
                        null;
                      return v ? (
                        <Txt v="caption" color={c.text3}>
                          App {String(v).replace(/-direct$/, "")}
                        </Txt>
                      ) : null;
                    })()}
                  </>
                );
              })()}
            </View>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              backgroundColor: c.fill,
              borderRadius: 14,
              padding: 12,
            }}
          >
            <Icon name="albums" size={18} color={c.text2} />
            <Txt v="meta" style={{ flex: 1 }} lines={2}>
              {st?.screen
                ? `${s.showing}: ${st.screen}${st.org ? ` · ${st.org}` : ""}`
                : s.noScreen}
            </Txt>
          </View>
          {st?.status?.loading ? (
            <View style={{ gap: 8 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <Txt v="label">{s.loading}</Txt>
                <Txt v="label" color={tones.magenta}>
                  {pct != null ? `${pct} %` : "…"}
                </Txt>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: c.fill,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    width: `${Math.max(pct ?? 5, 3)}%`,
                    backgroundColor: tones.magenta,
                  }}
                />
              </View>
              {st.status.total_mb ? (
                <Txt v="caption">{`${st.status.mb ?? 0} MB / ${st.status.total_mb} MB`}</Txt>
              ) : null}
            </View>
          ) : null}
        </Card>
        {!on && box?.secret ? (
          <Card style={{ marginTop: 12, gap: 12 }}>
            <View
              style={{ flexDirection: "row", gap: 12, alignItems: "center" }}
            >
              <Badge icon="radio" tone="violet" />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="bodyStrong">{s.directQ}</Txt>
                <Txt v="caption">{s.directT}</Txt>
              </View>
            </View>
            <Button
              kind="accent"
              icon="link"
              label={s.directGo}
              loading={joining}
              onPress={() => void goDirect()}
            />
          </Card>
        ) : null}
        {err ? (
          <Card
            style={{
              marginTop: 12,
              flexDirection: "row",
              gap: 10,
              alignItems: "center",
            }}
          >
            <Icon name="alert-circle" size={20} color={tones.red} />
            <Txt v="meta" style={{ flex: 1 }}>
              {err}
            </Txt>
          </Card>
        ) : null}
        {note ? (
          <Card style={{ marginTop: 12, gap: 12 }}>
            <View
              style={{ flexDirection: "row", gap: 10, alignItems: "center" }}
            >
              <Icon name="checkmark-circle" size={20} color={tones.green} />
              <Txt v="meta" style={{ flex: 1 }}>
                {note.text}
              </Txt>
              <Pressable hitSlop={10} onPress={() => setNote(null)}>
                <Icon name="close" size={18} color={c.text3} />
              </Pressable>
            </View>
            {note.scan ? (
              <Button
                kind="accent"
                icon="qr-code"
                label={s.scanNow}
                onPress={() => router.push("/quickscreen/scan")}
              />
            ) : null}
          </Card>
        ) : null}
      </View>

      <Section title={s.actions}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Tile
            icon="power"
            tone="violet"
            label={standby ? s.screenOn : s.screenOff}
            active={standby}
            busy={busy === "power"}
            onPress={() => void send("power", { on: standby })}
          />
          <Tile
            icon="tv"
            tone="magenta"
            label={s.hdmi}
            busy={busy === "hdmi"}
            onPress={() => void send("hdmi")}
          />
          <Tile
            icon="scan"
            tone="magenta"
            label={s.identify}
            busy={busy === "identify"}
            onPress={() => void send("identify")}
          />
          <Tile
            icon="wifi"
            tone="blue"
            label={s.wifi}
            busy={busy === "wifi_setup"}
            onPress={() =>
              box?.secret
                ? router.push({
                    pathname: "/quickscreen/net",
                    params: { code: String(code) },
                  })
                : void send("wifi_setup")
            }
          />
          <Tile
            icon="refresh"
            tone="green"
            label={s.reload}
            busy={busy === "reload"}
            onPress={() => void send("reload")}
          />
          <Tile
            icon="reload-circle"
            tone="amber"
            label={s.restart}
            busy={busy === "restart"}
            onPress={() =>
              confirm(s.sure, s.restartT, () => void send("restart"))
            }
          />
          <Tile
            icon="cloud-download"
            tone="blue"
            label={s.update}
            busy={busy === "update"}
            onPress={() => void send("update")}
          />
          <Tile
            icon="trash"
            tone="red"
            label={s.cache}
            busy={busy === "clear_cache"}
            onPress={() =>
              confirm(s.sure, s.cacheT, () => void send("clear_cache"))
            }
          />
          <Tile
            icon="phone-portrait"
            tone="gray"
            label={s.addPhone}
            busy={busy === "remote_qr"}
            onPress={() => void send("remote_qr")}
          />
        </View>
        <Txt v="caption" color={c.text3} style={{ marginTop: 12 }}>
          {s.content}
        </Txt>
      </Section>

      <Section title={s.plan}>
        <PlanCard
          value={plan}
          busy={busy === "schedule"}
          onSave={(p) => void send("schedule", p)}
          s={s}
        />
      </Section>

      <Section title={s.details}>
        <Card padded={false} style={{ overflow: "hidden" }}>
          {serial ? (
            <Info icon="pricetag" label={s.device} value={serial} />
          ) : null}
          {st?.model ? (
            <Info icon="hardware-chip" label={s.model} value={st.model} />
          ) : null}
          {st?.version ? (
            <Info icon="code-slash" label={s.version} value={st.version} />
          ) : null}
          {st?.status?.ssid ? (
            <Info icon="wifi" label={s.network} value={st.status.ssid} />
          ) : null}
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

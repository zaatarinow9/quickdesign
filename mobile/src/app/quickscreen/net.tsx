import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Linking, Pressable, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useT } from "@/lib/i18n";
import { tone as tones, useColors, type Tone } from "@/lib/theme";
import { Badge, Button, Card, Field, haptic, Icon, Item, List, Page, Section, shadow, Txt, type IconName } from "@/components/ui";
import { joinBox, loadBoxes, local, QsError, sleep, status, type QsBox, type QsLocalInfo } from "@/lib/quickscreen";
import { qsWifi } from "../../../modules/qs-wifi";

/** Box-Sticker gescannt: Internet ja/nein → Handy verbindet sich mit dem Box-WLAN → WLAN des Ladens wählen */
type Net = { ssid: string; level: number; secure: boolean };
type Step = "ask" | "join" | "manual" | "list" | "pass" | "send" | "done" | "offline" | "error";

const L = {
  de: {
    title: "Box einrichten",
    paired: "Box verbunden",
    ask: "Soll der Bildschirm ins Internet?",
    askHint: "Beides geht – und du kannst es jederzeit ändern.",
    yes: "Ja, mit dem WLAN verbinden",
    yesHint: "Inhalte kommen automatisch, Steuerung von überall.",
    no: "Nein, ohne Internet",
    noHint: "Zeigt die gespeicherten Inhalte. Steuerung direkt an der Box.",
    join: "Verbinde mit der Box …",
    joinHint: "Das iPhone fragt gleich, ob es sich mit dem WLAN der Box verbinden darf – tippe auf „Verbinden“.",
    mTitle: "Mit der Box verbinden",
    mHint: "Einmal in den Einstellungen das WLAN der Box wählen, dann zurück in die App. Das Passwort ist schon kopiert.",
    mNet: "WLAN der Box",
    mPass: "Passwort",
    copy: "Kopieren",
    copied: "Kopiert ✓",
    settings: "Einstellungen öffnen",
    waiting: "Warte auf die Box …",
    choose: "WLAN des Ladens wählen",
    chooseHint: "Diese Netze sieht die Box.",
    other: "Anderes WLAN",
    none: "Keine Netze gefunden.",
    refresh: "Neu suchen",
    pass: "Passwort",
    passHint: "Groß- und Kleinschreibung beachten.",
    connect: "Verbinden",
    send: "Die Box verbindet sich …",
    sendHint: "Das dauert bis zu zwei Minuten. Das Box-WLAN ist währenddessen kurz weg – das ist normal.",
    done: "Fertig – die Box ist online",
    doneHint: "Neue Inhalte kommen ab jetzt automatisch. Du kannst die Box von überall steuern.",
    offline: "Fertig",
    offlineHint: "Die Box zeigt ihre gespeicherten Inhalte – ganz ohne Internet. Zum Steuern einfach in der Nähe der Box die App öffnen.",
    control: "Zur Steuerung",
    failJoin: "Die Box antwortet nicht. Ist sie eingeschaltet? Bitte näher an die Box gehen und erneut versuchen.",
    failNet: "Die Box konnte sich nicht verbinden. Bitte das Passwort prüfen.",
    denied: "Bitte in den Einstellungen erlauben, dass die App sich mit WLAN-Netzen verbinden darf.",
    again: "Erneut versuchen",
    wrong: "Dieser Sticker gehört zu einer anderen Box oder wurde ersetzt.",
  },
  ar: {
    title: "إعداد الجهاز",
    paired: "تم ربط الجهاز",
    ask: "بدك الشاشة تتصل بالإنترنت؟",
    askHint: "الاثنين ممكن – وفيك تغيّر بأي وقت.",
    yes: "نعم، اتصل بالواي فاي",
    yesHint: "المحتوى بيوصل تلقائياً، والتحكم من أي مكان.",
    no: "لا، بدون إنترنت",
    noHint: "بيعرض المحتوى المحفوظ. التحكم بيكون جنب الجهاز.",
    join: "جارٍ الاتصال بالجهاز …",
    joinHint: "الآيفون رح يسألك إذا بدك تتصل بشبكة الجهاز – اضغط «اتصال».",
    mTitle: "الاتصال بالجهاز",
    mHint: "اختر شبكة الجهاز مرة واحدة من الإعدادات وارجع للتطبيق. كلمة السر منسوخة.",
    mNet: "شبكة الجهاز",
    mPass: "كلمة السر",
    copy: "نسخ",
    copied: "تم النسخ ✓",
    settings: "فتح الإعدادات",
    waiting: "بانتظار الجهاز …",
    choose: "اختر واي فاي المحل",
    chooseHint: "هذه الشبكات اللي بيشوفها الجهاز.",
    other: "شبكة أخرى",
    none: "ما في شبكات.",
    refresh: "بحث من جديد",
    pass: "كلمة السر",
    passHint: "انتبه للأحرف الكبيرة والصغيرة.",
    connect: "اتصال",
    send: "الجهاز عم يتصل …",
    sendHint: "ممكن ياخد لحد دقيقتين. شبكة البوكس بتختفي شوي خلالها، وهاد طبيعي.",
    done: "تمام – الجهاز متصل بالإنترنت",
    doneHint: "المحتوى الجديد بيوصل تلقائياً. فيك تتحكم بالجهاز من أي مكان.",
    offline: "تمام",
    offlineHint: "الجهاز بيعرض المحتوى المحفوظ بدون إنترنت. للتحكم افتح التطبيق جنب الجهاز.",
    control: "إلى التحكم",
    failJoin: "الجهاز ما عم يرد. هل هو شغّال؟ قرّب من الجهاز وحاول مرة تانية.",
    failNet: "الجهاز ما قدر يتصل. تأكد من كلمة السر.",
    denied: "اسمح للتطبيق بالاتصال بشبكات الواي فاي من الإعدادات.",
    again: "حاول مرة أخرى",
    wrong: "هالستيكر لجهاز تاني أو تم استبداله.",
  },
};

function Choice({ icon, tone, title, hint, onPress }: { icon: IconName; tone: Tone; title: string; hint: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 14, padding: 18, borderRadius: 22, backgroundColor: c.card, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }], borderCurve: "continuous", ...shadow(c.dark) })}
    >
      <Badge icon={icon} tone={tone} size={52} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt v="bodyStrong">{title}</Txt>
        <Txt v="meta">{hint}</Txt>
      </View>
      <Icon name="chevron-forward" size={18} color={c.text3} />
    </Pressable>
  );
}

function CopyRow({ label, value, copy, copied }: { label: string; value: string; copy: string; copied: string }) {
  const [ok, setOk] = useState(false);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="caption">{label}</Txt>
        <Txt v="bodyStrong" selectable>{value}</Txt>
      </View>
      <Button kind="secondary" label={ok ? copied : copy} onPress={() => void Clipboard.setStringAsync(value).then(() => setOk(true))} />
    </View>
  );
}

const bars = (level: number) => (level > -55 ? "wifi" : level > -70 ? "wifi" : "wifi-outline");

export default function QuickScreenNet() {
  const { lang } = useT();
  const s = L[lang === "ar" ? "ar" : "de"];
  const c = useColors();
  const { code, first } = useLocalSearchParams<{ code: string; first?: string }>();
  const [box, setBox] = useState<QsBox | null>(null);
  const [step, setStep] = useState<Step>(first ? "ask" : "join");
  const [nets, setNets] = useState<Net[]>([]);
  const [chosen, setChosen] = useState<Net | null>(null);
  const [manual, setManual] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    void loadBoxes().then((l) => setBox(l.find((b) => b.code === code) ?? null));
  }, [code]);

  const loadNets = useCallback(async (b: QsBox) => {
    setLoading(true);
    try {
      const r = await local<{ networks: Net[] }>(b, "/api/networks", undefined, 8000);
      setNets(r.networks ?? []);
      return true;
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const connectBox = useCallback(
    async (b: QsBox) => {
      setStep("join");
      setMsg("");
      try {
        const info = await joinBox(b, qsWifi?.join);
        if (info) {
          haptic.success();
          await loadNets(b);
          setStep("list");
        } else if (qsWifi) {
          setMsg(s.failJoin);
          setStep("error");
        } else setStep("manual");
      } catch (e) {
        setMsg(e instanceof QsError && e.code === "auth" ? (qsWifi ? s.denied : s.wrong) : s.failJoin);
        setStep("error");
      }
    },
    [loadNets, s],
  );

  // ohne Rückfrage direkt verbinden (Aufruf aus der Steuerung)
  useEffect(() => {
    if (!box || first || started.current) return;
    started.current = true;
    const t = setTimeout(() => void connectBox(box), 0);
    return () => clearTimeout(t);
  }, [box, first, connectBox]);

  // Anleitung offen: prüfen, ob das Handy inzwischen im Box-WLAN ist
  useEffect(() => {
    if (step !== "manual" || !box) return;
    let live = true;
    const check = async () => {
      const ok = await local<QsLocalInfo>(box, "/api/info", undefined, 1500).catch(() => null);
      if (ok && live) {
        live = false;
        haptic.success();
        await loadNets(box);
        setStep("list");
      }
    };
    const t = setInterval(() => void check(), 2000);
    const sub = AppState.addEventListener("change", (a) => a === "active" && void check());
    return () => {
      live = false;
      clearInterval(t);
      sub.remove();
    };
  }, [step, box, loadNets]);

  // beim Verlassen das Box-WLAN wieder freigeben
  useEffect(() => () => {
    if (box?.ssid) qsWifi?.leave(box.ssid);
  }, [box]);

  const send = async (n: Net, p: string) => {
    if (!box) return;
    setChosen(n);
    setStep("send");
    setMsg("");
    try {
      await local(box, "/api/connect", { ssid: n.ssid, pass: p }, 12000);
      // Box pausiert jetzt kurz ihr eigenes WLAN (bis ~1 Min.) – Erfolg über die Cloud oder danach lokal prüfen
      const t0 = Date.now();
      for (let i = 0; i < 40; i++) {
        await sleep(3000);
        if (box.token) {
          const st = await status(box).catch(() => null);
          const seen = st?.last_seen ? Date.parse(st.last_seen) : 0;
          if (st?.online && seen > t0 - 5000) {
            haptic.success();
            setStep("done");
            return;
          }
        }
        const info = await local<QsLocalInfo>(box, "/api/info", undefined, 2500).catch(() => null);
        if (info?.online) {
          haptic.success();
          setStep("done");
          return;
        }
      }
      setMsg(s.failNet);
      setStep("pass");
    } catch {
      setMsg(s.failNet);
      setStep("pass");
    }
  };

  const toControl = () => router.replace({ pathname: "/quickscreen/[code]", params: { code: String(code) } });

  if (step === "ask") {
    return (
      <Page back title={s.title}>
        <View style={{ paddingHorizontal: 20, paddingTop: 24, gap: 14 }}>
          <View style={{ alignItems: "center", gap: 10, paddingBottom: 10 }}>
            <Badge icon="checkmark" tone="green" size={76} />
            <Txt v="caption" color={tones.green}>{s.paired}{box?.name ? ` · ${box.name}` : ""}</Txt>
            <Txt v="title" center>{s.ask}</Txt>
            <Txt v="meta" center>{s.askHint}</Txt>
          </View>
          <Choice icon="wifi" tone="magenta" title={s.yes} hint={s.yesHint} onPress={() => box && void connectBox(box)} />
          <Choice icon="cloud-offline" tone="violet" title={s.no} hint={s.noHint} onPress={() => setStep("offline")} />
        </View>
      </Page>
    );
  }

  if (step === "join" || step === "send") {
    return (
      <Page back title={s.title}>
        <View style={{ alignItems: "center", paddingHorizontal: 32, paddingTop: 80, gap: 16 }}>
          <View style={{ width: 88, height: 88, borderRadius: 28, backgroundColor: `${tones.magenta}17`, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator size="large" color={tones.magenta} />
          </View>
          <Txt v="title" center>{step === "join" ? s.join : s.send}</Txt>
          <Txt v="meta" center>{step === "join" ? s.joinHint : s.sendHint}</Txt>
        </View>
      </Page>
    );
  }

  if (step === "manual" && box) {
    return (
      <Page back title={s.title}>
        <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 14 }}>
          <View style={{ alignItems: "center", gap: 10, paddingVertical: 8 }}>
            <Badge icon="wifi" tone="magenta" size={72} />
            <Txt v="title" center>{s.mTitle}</Txt>
            <Txt v="meta" center>{s.mHint}</Txt>
          </View>
          <Card padded={false} style={{ overflow: "hidden" }}>
            <CopyRow label={s.mNet} value={box.ssid ?? ""} copy={s.copy} copied={s.copied} />
            <View style={{ height: 1, backgroundColor: c.line, marginStart: 16 }} />
            <CopyRow label={s.mPass} value={box.pass ?? ""} copy={s.copy} copied={s.copied} />
          </Card>
          <Button kind="accent" icon="settings" label={s.settings} onPress={() => void Clipboard.setStringAsync(box.pass ?? "").then(() => Linking.openSettings())} />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 10 }}>
            <ActivityIndicator color={tones.magenta} />
            <Txt v="meta">{s.waiting}</Txt>
          </View>
        </View>
      </Page>
    );
  }

  if (step === "error") {
    return (
      <Page back title={s.title}>
        <View style={{ alignItems: "center", paddingHorizontal: 28, paddingTop: 70, gap: 16 }}>
          <Badge icon="wifi" tone="red" size={88} />
          <Txt v="body" center>{msg}</Txt>
          <Button kind="accent" label={s.again} icon="refresh" onPress={() => box && void connectBox(box)} style={{ alignSelf: "stretch", marginTop: 8 }} />
          <Button kind="plain" label={s.control} onPress={toControl} />
        </View>
      </Page>
    );
  }

  if (step === "done" || step === "offline") {
    const on = step === "done";
    return (
      <Page back title={s.title}>
        <View style={{ alignItems: "center", paddingHorizontal: 28, paddingTop: 70, gap: 16 }}>
          <Badge icon={on ? "checkmark" : "cloud-offline"} tone={on ? "green" : "violet"} size={96} />
          <Txt v="title" center>{on ? s.done : s.offline}</Txt>
          <Txt v="body" center color={c.text2}>{on ? s.doneHint : s.offlineHint}</Txt>
          <Button kind="accent" icon="tv" label={s.control} onPress={toControl} style={{ alignSelf: "stretch", marginTop: 12 }} />
        </View>
      </Page>
    );
  }

  if (step === "pass") {
    const n = chosen;
    return (
      <Page back title={s.title}>
        <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 14 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Badge icon="wifi" tone="magenta" />
            {n ? (
              <Txt v="bodyStrong" style={{ flex: 1 }} lines={1}>{n.ssid}</Txt>
            ) : (
              <Field value={manual} onChangeText={setManual} placeholder={s.other} autoFocus style={{ flex: 1, shadowOpacity: 0, backgroundColor: c.fill }} />
            )}
          </Card>
          <Field value={pass} onChangeText={setPass} placeholder={s.pass} secure autoFocus={!!n} />
          <Txt v="meta">{s.passHint}</Txt>
          {msg ? <Txt v="meta" color={tones.red}>{msg}</Txt> : null}
          <Button kind="accent" icon="link" label={s.connect} disabled={!n && !manual.trim()} onPress={() => void send(n ?? { ssid: manual.trim(), level: 0, secure: pass.length > 0 }, pass)} />
          <Button kind="plain" label={s.choose} onPress={() => setStep("list")} />
        </View>
      </Page>
    );
  }

  // step === "list"
  return (
    <Page back title={s.title}>
      <Section title={s.choose} action={{ label: s.refresh, onPress: () => box && void loadNets(box) }}>
        <Txt v="meta" style={{ marginBottom: 10 }}>{s.chooseHint}</Txt>
        <List>
          {loading && nets.length === 0 ? (
            <View style={{ padding: 24, alignItems: "center" }}>
              <ActivityIndicator color={tones.magenta} />
            </View>
          ) : null}
          {!loading && nets.length === 0 ? <Item icon="wifi-outline" tone="gray" title={s.none} /> : null}
          {nets.map((n) => (
            <Item
              key={n.ssid}
              icon={bars(n.level)}
              tone="magenta"
              title={n.ssid}
              trailing={n.secure ? <Icon name="lock-closed" size={15} color={c.text3} /> : undefined}
              onPress={() => {
                setChosen(n);
                setPass("");
                setMsg("");
                if (n.secure) setStep("pass");
                else void send(n, "");
              }}
            />
          ))}
          <Item
            icon="add"
            tone="gray"
            title={s.other}
            onPress={() => {
              setChosen(null);
              setManual("");
              setPass("");
              setStep("pass");
            }}
          />
        </List>
      </Section>
    </Page>
  );
}

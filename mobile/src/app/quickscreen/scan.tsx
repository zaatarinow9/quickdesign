import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Linking, Pressable, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { useT } from "@/lib/i18n";
import { tone as tones, useColors } from "@/lib/theme";
import { Badge, Button, Card, Field, haptic, Icon, Item, List, Page, Section, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { claim, claimSticker, fromParams, newToken, parseQr, QsError, saveBox, status, type QsQr } from "@/lib/quickscreen";
import { qsWifi } from "../../../modules/qs-wifi";

/** WLAN-Einrichtung über den Box-Hotspot: quickdesign24.de/qs#s=<ssid>&p=<pass>&t=<typ>&h=<ip:port> */
type Box = { s: string; p: string; t: string; h: string };
type Net = { ssid: string; level: number; secure: boolean };
type Step = "scan" | "join" | "manual" | "list" | "pass" | "send" | "claim" | "done" | "error";

const L = {
  de: {
    title: "QuickScreen einrichten",
    scanTitle: "QR-Code der Box scannen",
    scanHint: "WLAN-Einrichtung oder Kopplungs-Code – halte das Handy auf den QR-Code auf dem Fernseher.",
    camNeeded: "Für das Scannen braucht die App Zugriff auf die Kamera.",
    camAllow: "Kamera erlauben",
    badQr: "Das ist kein QuickScreen-Code.",
    claim: "Box wird gekoppelt …",
    mTitle: "Mit dem WLAN der Box verbinden",
    mHint: "Nur einmal nötig: iPhone-Einstellungen → WLAN → dieses Netzwerk wählen. Danach zurück in die App – es geht automatisch weiter.",
    mNet: "WLAN-Name",
    mPass: "Passwort",
    copy: "Kopieren",
    copied: "Kopiert ✓",
    settings: "Einstellungen öffnen",
    waiting: "Warte auf Verbindung zur Box …",
    expired: "Der Code ist abgelaufen. Bitte auf der Fernbedienung 2× „1“ drücken und den neuen Code scannen.",
    control: "Box steuern",
    join: "Verbinde mit der Box …",
    joinHint: "iOS fragt gleich, ob du dich mit dem WLAN der Box verbinden willst – tippe auf „Verbinden“.",
    choose: "WLAN für die Box auswählen",
    chooseHint: "Mit welchem Netzwerk soll sich die Box verbinden?",
    reload: "Neu laden",
    other: "Anderes Netzwerk …",
    otherName: "Name des WLANs",
    open: "offen",
    locked: "Passwort",
    pass: "WLAN-Passwort",
    passHint: "Das Passwort wird nur an die Box geschickt.",
    connect: "Box verbinden",
    short: "Das Passwort ist zu kurz (mindestens 8 Zeichen).",
    send: "Sende an die Box …",
    done: "Fertig!",
    doneHint: "Die Box verbindet sich jetzt mit „{n}“. In ein paar Sekunden erscheint der Inhalt auf dem Fernseher. Falls das Passwort falsch war, zeigt die Box wieder den QR-Code.",
    finish: "Schließen",
    again: "Nochmal versuchen",
    failJoin: "Keine Verbindung zur Box. Steht das Handy nah genug an der Box?",
    denied: "Verbindung abgelehnt. Bitte erneut versuchen und „Verbinden“ wählen.",
    noNative: "Bitte einmal in den iPhone-Einstellungen → WLAN mit „{n}“ verbinden (Passwort: {p}), dann zurück in die App und „Nochmal versuchen“ tippen.",
    failSend: "Die Box hat nicht geantwortet. Bitte nochmal versuchen.",
    none: "Die Box hat keine WLANs gefunden. Tippe auf „Anderes Netzwerk …“.",
  },
  ar: {
    title: "إعداد QuickScreen",
    scanTitle: "امسح رمز QR الخاص بالجهاز",
    scanHint: "وجّه الهاتف نحو رمز QR الظاهر على الشاشة.",
    camNeeded: "يحتاج التطبيق إلى الكاميرا لمسح الرمز.",
    camAllow: "السماح بالكاميرا",
    badQr: "هذا ليس رمز QuickScreen.",
    claim: "جارٍ ربط الجهاز …",
    mTitle: "اتصل بشبكة واي فاي الجهاز",
    mHint: "مرة واحدة فقط: إعدادات الآيفون ← واي فاي ← اختر هذه الشبكة. ثم ارجع للتطبيق – يكمل تلقائياً.",
    mNet: "اسم الشبكة",
    mPass: "كلمة المرور",
    copy: "نسخ",
    copied: "تم النسخ ✓",
    settings: "فتح الإعدادات",
    waiting: "بانتظار الاتصال بالجهاز …",
    expired: "انتهت صلاحية الرمز. اضغط 1 مرتين على الريموت وامسح الرمز الجديد.",
    control: "التحكم بالجهاز",
    join: "جارٍ الاتصال بالجهاز …",
    joinHint: "سيسألك الآيفون إن كنت تريد الاتصال بشبكة الجهاز – اضغط «اتصال».",
    choose: "اختر شبكة الواي فاي للجهاز",
    chooseHint: "بأي شبكة يجب أن يتصل الجهاز؟",
    reload: "تحديث",
    other: "شبكة أخرى …",
    otherName: "اسم الشبكة",
    open: "مفتوحة",
    locked: "كلمة مرور",
    pass: "كلمة مرور الواي فاي",
    passHint: "تُرسل كلمة المرور إلى الجهاز فقط.",
    connect: "توصيل الجهاز",
    short: "كلمة المرور قصيرة (8 أحرف على الأقل).",
    send: "جارٍ الإرسال إلى الجهاز …",
    done: "تم!",
    doneHint: "الجهاز يتصل الآن بـ «{n}». بعد ثوانٍ يظهر المحتوى على الشاشة. إذا كانت كلمة المرور خاطئة سيعرض الجهاز رمز QR من جديد.",
    finish: "إغلاق",
    again: "حاول مرة أخرى",
    failJoin: "لا يوجد اتصال بالجهاز. هل الهاتف قريب بما يكفي؟",
    denied: "تم رفض الاتصال. حاول مرة أخرى واختر «اتصال».",
    noNative: "اتصل مرة من إعدادات الآيفون ← واي فاي بشبكة «{n}» (كلمة المرور: {p}) ثم ارجع للتطبيق واضغط «حاول مرة أخرى».",
    failSend: "الجهاز لم يرد. حاول مرة أخرى.",
    none: "لم يجد الجهاز أي شبكة. اضغط «شبكة أخرى …».",
  },
};

async function call<T>(box: Box, path: string, body?: unknown, ms = 4000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(`http://${box.h}${path}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error(String(r.status));
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Signalstärke als 4 Balken */
function Bars({ level }: { level: number }) {
  const c = useColors();
  const n = level >= -55 ? 4 : level >= -67 ? 3 : level >= -78 ? 2 : 1;
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2, height: 16 }}>
      {[1, 2, 3, 4].map((b) => (
        <View key={b} style={{ width: 4, height: 4 + b * 3, borderRadius: 1.5, backgroundColor: b <= n ? tones.magenta : c.line }} />
      ))}
    </View>
  );
}

/** Zeile mit Wert und Kopieren-Knopf */
function CopyRow({ label, value, copy, copied }: { label: string; value: string; copy: string; copied: string }) {
  const c = useColors();
  const [done, setDone] = useState(false);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="caption">{label}</Txt>
        <Txt v="bodyStrong" selectable style={{ fontVariant: ["tabular-nums"] }}>{value}</Txt>
      </View>
      <Pressable
        hitSlop={8}
        onPress={() => {
          void Clipboard.setStringAsync(value);
          haptic.success();
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
        style={({ pressed }) => ({ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: done ? `${tones.green}22` : c.fill, opacity: pressed ? 0.7 : 1 })}
      >
        <Txt v="label" color={done ? tones.green : tones.magenta}>{done ? copied : copy}</Txt>
      </Pressable>
    </View>
  );
}

export default function QuickScreenSetup() {
  const { lang } = useT();
  const s = L[lang === "ar" ? "ar" : "de"];
  const c = useColors();
  const params = useLocalSearchParams<{ s?: string; p?: string; t?: string; h?: string; c?: string; r?: string; b?: string; k?: string; n?: string }>();
  const { state: auth } = useAuth();
  const me = auth.status === "ready" ? auth.me : null;
  const phone = `${me?.name?.split(" ")[0] ?? "iPhone"} · QuickDesign`;
  const [boxCode, setBoxCode] = useState<string | null>(null);
  const [perm, askPerm] = useCameraPermissions();
  const [step, setStep] = useState<Step>("scan");
  const [box, setBox] = useState<Box | null>(null);
  const [nets, setNets] = useState<Net[]>([]);
  const [chosen, setChosen] = useState<Net | null>(null);
  const [manual, setManual] = useState("");
  const [pass, setPass] = useState("");
  const [msg, setMsg] = useState("");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  // Beim Verlassen das Box-WLAN wieder vergessen
  useEffect(() => () => {
    if (box) qsWifi?.leave(box.s);
  }, [box]);

  const loadNets = useCallback(async (b: Box) => {
    setLoading(true);
    try {
      const info = await call<{ networks?: Net[] }>(b, "/api/info");
      const list = (info.networks ?? []).filter((n) => n.ssid).sort((a, z) => z.level - a.level);
      setNets(list);
      return true;
    } catch {
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const start = useCallback(
    async (b: Box) => {
      setBox(b);
      setStep("join");
      setMsg("");
      // automatisch verbinden, wo iOS es erlaubt – sonst verbindet man sich einmal selbst in den Einstellungen
      let auto = false;
      if (qsWifi) {
        try {
          await qsWifi.join(b.s, b.t === "nopass" ? "" : b.p);
          auto = true;
        } catch (e) {
          if ((e as { code?: string }).code === "E_DENIED") {
            setMsg(s.denied);
            setStep("error");
            return;
          }
        }
      }
      // Das WLAN braucht ein paar Sekunden, bis die Box erreichbar ist
      for (let i = 0; i < (auto ? 12 : 2); i++) {
        if (await loadNets(b)) {
          haptic.success();
          setStep("list");
          return;
        }
        await sleep(1500);
      }
      if (auto) {
        setMsg(s.failJoin);
        setStep("error");
      } else {
        // ohne automatische Verbindung: Anleitung zeigen und im Hintergrund weiter auf die Box warten
        setStep("manual");
      }
    },
    [loadNets, s],
  );

  // Anleitung offen: alle 2 s (und sofort beim Zurückkehren in die App) prüfen, ob die Box erreichbar ist
  useEffect(() => {
    if (step !== "manual" || !box) return;
    let live = true;
    const check = async () => {
      if (live && (await loadNets(box)) && live) {
        live = false;
        haptic.success();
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

  // Kopplungs-Code der Box → Handy darf die Box steuern
  const pair = useCallback(
    async (c: string, r: string) => {
      setStep("claim");
      setMsg("");
      try {
        const res = await claim(c, r, phone);
        await saveBox({ code: res.code, token: res.token, name: "QuickScreen" });
        haptic.success();
        router.replace({ pathname: "/quickscreen/[code]", params: { code: res.code } });
      } catch (e) {
        setMsg(e instanceof QsError && (e.code === "expired" || e.code === "auth") ? s.expired : s.failSend);
        setStep("error");
      }
    },
    [phone, s],
  );

  // Box-Sticker: koppeln (online) und Box-WLAN merken – danach geht alles auch ohne Internet
  const sticker = useCallback(
    async (q: Extract<QsQr, { kind: "sticker" }>) => {
      setStep("claim");
      setMsg("");
      let token = "";
      try {
        token = (await claimSticker(q.b, q.k, phone)).token;
      } catch (e) {
        // kein Internet am Handy? → trotzdem weiter, die Box wird direkt über ihr WLAN gesteuert
        if (e instanceof QsError && e.code !== "network") {
          setMsg(s.expired);
          setStep("error");
          return;
        }
      }
      await saveBox({ code: q.b, token, name: q.n ? `QS-${String(q.n).padStart(4, "0")}` : "QuickScreen", secret: q.k, ssid: q.s, pass: q.p, serial: q.n || undefined });
      haptic.success();
      // Box schon online (z. B. QR aus dem Studio)? → direkt zur Steuerung, sonst WLAN-Frage
      const online = token ? await status({ code: q.b, token, name: "" }).then((r) => r.online).catch(() => false) : false;
      if (online) router.replace({ pathname: "/quickscreen/[code]", params: { code: q.b } });
      else router.replace({ pathname: "/quickscreen/net", params: { code: q.b, first: "1" } });
    },
    [phone, s],
  );
  const run = useCallback((q: QsQr) => (q.kind === "sticker" ? sticker(q) : q.kind === "pair" ? pair(q.c, q.r) : start(q)), [sticker, pair, start]);

  // Aufruf per Link (z. B. von quickdesign24.de/qs)
  const linked = useRef(false);
  useEffect(() => {
    if (linked.current) return;
    const q = fromParams(params);
    if (!q) return;
    linked.current = true;
    const id = setTimeout(() => void run(q), 0);
    return () => clearTimeout(id);
  }, [params, run]);

  const onScan = ({ data }: { data: string }) => {
    if (busy.current || step !== "scan") return;
    const q = parseQr(data);
    if (!q) {
      setHint(s.badQr);
      return;
    }
    busy.current = true;
    haptic.success();
    void run(q).finally(() => (busy.current = false));
  };

  const pick = (n: Net | null) => {
    setChosen(n);
    setPass("");
    setManual("");
    setMsg("");
    if (n && !n.secure) void send(n, "");
    else setStep("pass");
  };

  const send = async (n: Net, pw: string) => {
    if (!box) return;
    if (n.secure && pw.length < 8) {
      setMsg(s.short);
      return;
    }
    setStep("send");
    try {
      // eigener Kopplungs-Schlüssel geht über den Box-Hotspot direkt an die Box – danach kann das Handy die Box steuern
      const token = newToken();
      const body = { ssid: n.ssid, pass: pw, pair: token, name: phone };
      // einmal wiederholen – iOS braucht nach dem Tippen manchmal einen Moment, bis das Box-WLAN wieder benutzt wird
      const res = await call<{ ok?: boolean; code?: string }>(box, "/api/connect", body, 12000).catch(async () => {
        await sleep(1500);
        return call<{ ok?: boolean; code?: string }>(box, "/api/connect", body, 12000);
      });
      if (res.code) {
        await saveBox({ code: res.code, token, name: "QuickScreen" });
        setBoxCode(res.code);
      }
      haptic.success();
      setChosen(n);
      setStep("done");
      qsWifi?.leave(box.s);
    } catch {
      setMsg(s.failSend);
      setStep("pass");
    }
  };

  /* ---------------------------------------------------------------- Ansichten */

  if (step === "scan") {
    return (
      <Page back title={s.title}>
        <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 14 }}>
          <View>
            <Txt v="title">{s.scanTitle}</Txt>
            <Txt v="meta" style={{ marginTop: 4 }}>{s.scanHint}</Txt>
          </View>
          <View style={{ aspectRatio: 1, borderRadius: 28, overflow: "hidden", backgroundColor: "#0B0B0F", borderCurve: "continuous" }}>
            {perm?.granted ? (
              <>
                <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={onScan} />
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
                  <View style={{ width: "62%", aspectRatio: 1, borderRadius: 24, borderWidth: 3, borderColor: "#fff", opacity: 0.9 }} />
                </View>
              </>
            ) : (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 16 }}>
                <Icon name="camera" size={40} color="#fff" />
                <Txt v="body" color="#fff" center>{s.camNeeded}</Txt>
                <Button kind="accent" label={s.camAllow} onPress={() => void askPerm()} />
              </View>
            )}
          </View>
          {hint ? (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Icon name="alert-circle" size={20} color={tones.amber} />
              <Txt v="meta" style={{ flex: 1 }}>{hint}</Txt>
            </Card>
          ) : null}
          <Card style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Badge icon="tv" tone="magenta" />
            <Txt v="meta" style={{ flex: 1 }}>
              {lang === "ar" ? "شغّل الجهاز. إذا لم يكن متصلاً بالإنترنت يظهر رمز QR على الشاشة تلقائياً." : "Box einschalten. Ohne Internet zeigt sie den QR-Code automatisch auf dem Fernseher."}
            </Txt>
          </Card>
        </View>
      </Page>
    );
  }

  if (step === "join" || step === "send" || step === "claim") {
    return (
      <Page back title={s.title}>
        <View style={{ alignItems: "center", paddingHorizontal: 32, paddingTop: 80, gap: 18 }}>
          <View style={{ width: 88, height: 88, borderRadius: 28, backgroundColor: `${tones.magenta}17`, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator size="large" color={tones.magenta} />
          </View>
          <Txt v="title" center>{step === "join" ? s.join : step === "claim" ? s.claim : s.send}</Txt>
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
            <CopyRow label={s.mNet} value={box.s} copy={s.copy} copied={s.copied} />
            {box.p ? <View style={{ height: 1, backgroundColor: c.line, marginStart: 16 }} /> : null}
            {box.p ? <CopyRow label={s.mPass} value={box.p} copy={s.copy} copied={s.copied} /> : null}
          </Card>
          <Button kind="accent" icon="settings" label={s.settings} onPress={() => void Clipboard.setStringAsync(box.p).then(() => Linking.openSettings())} />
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
          <Button kind="accent" label={s.again} icon="refresh" onPress={() => (box ? void start(box) : setStep("scan"))} style={{ alignSelf: "stretch", marginTop: 8 }} />
          <Button kind="plain" label={s.scanTitle} onPress={() => { setBox(null); setHint(""); linked.current = true; setStep("scan"); }} />
        </View>
      </Page>
    );
  }

  if (step === "done") {
    return (
      <Page back title={s.title}>
        <View style={{ alignItems: "center", paddingHorizontal: 28, paddingTop: 70, gap: 16 }}>
          <Badge icon="checkmark" tone="green" size={96} />
          <Txt v="title" center>{s.done}</Txt>
          <Txt v="body" center color={c.text2}>{s.doneHint.replace("{n}", chosen?.ssid ?? "")}</Txt>
          {boxCode ? (
            <Button kind="accent" icon="tv" label={s.control} onPress={() => router.replace({ pathname: "/quickscreen/[code]", params: { code: boxCode } })} style={{ alignSelf: "stretch", marginTop: 12 }} />
          ) : null}
          <Button kind={boxCode ? "plain" : "primary"} label={s.finish} onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} style={{ alignSelf: boxCode ? "center" : "stretch", marginTop: boxCode ? 0 : 12 }} />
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
              <Field value={manual} onChangeText={setManual} placeholder={s.otherName} autoFocus style={{ flex: 1, shadowOpacity: 0, backgroundColor: c.fill }} />
            )}
          </Card>
          <Field value={pass} onChangeText={setPass} placeholder={s.pass} secure autoFocus={!!n} />
          <Txt v="meta">{s.passHint}</Txt>
          {msg ? <Txt v="meta" color={tones.red}>{msg}</Txt> : null}
          <Button
            kind="accent"
            icon="link"
            label={s.connect}
            disabled={!n && !manual.trim()}
            onPress={() => void send(n ?? { ssid: manual.trim(), level: 0, secure: pass.length > 0 }, pass)}
          />
          <Button kind="plain" label={s.choose} onPress={() => setStep("list")} />
        </View>
      </Page>
    );
  }

  // step === "list"
  return (
    <Page back title={s.title} actions={[{ icon: "refresh", onPress: () => box && void loadNets(box), loading }]}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
        <Txt v="title">{s.choose}</Txt>
        <Txt v="meta" style={{ marginTop: 4 }}>{s.chooseHint}</Txt>
      </View>
      <Section>
        <List>
          {nets.map((n) => (
            <Item
              key={n.ssid}
              leading={<View style={{ width: 40, alignItems: "center" }}><Bars level={n.level} /></View>}
              title={n.ssid}
              subtitle={n.secure ? s.locked : s.open}
              trailing={n.secure ? <Icon name="lock-closed" size={15} color={c.text3} /> : null}
              onPress={() => pick(n)}
            />
          ))}
          <Item icon="add" tone="gray" title={s.other} onPress={() => pick(null)} />
        </List>
        {!nets.length && !loading ? <Txt v="meta" style={{ marginTop: 12 }}>{s.none}</Txt> : null}
      </Section>
      <View style={{ height: 40 }} />
    </Page>
  );
}

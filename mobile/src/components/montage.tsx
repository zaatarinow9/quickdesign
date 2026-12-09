import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Path } from "react-native-svg";
import { useT } from "@/lib/i18n";
import { font, useColors } from "@/lib/theme";
import { apptPhone, apptWho, localTime, mapsUrl, packColor, packIcon, type CalItem, type PackItem } from "@/lib/appointments";
import { Icon, Press, Txt } from "./ui";
import { call, openUrl } from "./contact";

export const VIOLET = "#6741c9";

/** Großer violetter Einsatz-Block (Montage-Reiter) */
export function MontageHero({ it, label, onPress }: { it: CalItem; label: string; onPress: () => void }) {
  const { t } = useT();
  const termin = it.source === "termin" ? it.item : null;
  const pack = termin?.packlist ?? [];
  const place = termin?.location ?? null;
  const phone = termin ? apptPhone(termin) : null;
  return (
    <Press onPress={onPress}>
      <LinearGradient colors={["#7550dc", "#5b36bd"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 18, borderCurve: "continuous" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Txt v="label" color="#ffffffd9">{`${label} · ${localTime(it.item.starts_at)} – ${localTime(it.item.ends_at)}`}</Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,255,255,.18)", borderRadius: 12, paddingHorizontal: 9, height: 26 }}>
            <Icon name="notifications-outline" size={12} color="#fff" />
            <Txt v="caption" color="#fff">{t.x.home.remind}</Txt>
          </View>
        </View>
        <Txt v="title" color="#fff" lines={2} style={{ marginTop: 10 }}>{it.item.title}</Txt>
        <Txt v="meta" color="#ffffffd0" lines={1}>{termin ? [apptWho(termin), place].filter(Boolean).join(" · ") : it.source === "auftrag" ? it.item.who : ""}</Txt>
        {pack.length ? (
          <View style={{ marginTop: 14, gap: 6 }}>
            <Txt v="caption" color="#ffffffd0">{t.x.montage.packed(pack.filter((p) => p.done).length, pack.length)}</Txt>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,.22)", overflow: "hidden" }}>
              <View style={{ height: 6, width: `${Math.round((pack.filter((p) => p.done).length / pack.length) * 100)}%`, backgroundColor: "#fff", borderRadius: 3 }} />
            </View>
          </View>
        ) : null}
        {place || phone ? (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            {place ? (
              <Press onPress={() => openUrl(mapsUrl(place))} style={{ flex: 1, height: 46, borderRadius: 14, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <Icon name="navigate" size={17} color={VIOLET} />
                <Txt v="bodyStrong" color={VIOLET}>{t.x.home.drive}</Txt>
              </Press>
            ) : null}
            {phone ? (
              <Press onPress={() => call(phone)} style={{ flex: 1, height: 46, borderRadius: 14, backgroundColor: "rgba(255,255,255,.18)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <Icon name="call" size={17} color="#fff" />
                <Txt v="bodyStrong" color="#fff">{t.x.home.call}</Txt>
              </Press>
            ) : null}
          </View>
        ) : null}
      </LinearGradient>
    </Press>
  );
}

/** Mitnehmen: Kunden-Sachen als Kacheln, Werkzeug als Chips – antippen = eingepackt */
export function PackList({ items, onToggle }: { items: PackItem[]; onToggle: (id: string) => void }) {
  const { t } = useT();
  const c = useColors();
  const kunde = items.filter((p) => p.group === "kunde");
  const tools = items.filter((p) => p.group === "werkzeug");
  return (
    <View style={{ gap: 10 }}>
      {kunde.length ? (
        <>
          <Txt v="label" color={c.text2}>{t.x.montage.forCustomer}</Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {kunde.map((p) => {
              const col = packColor(p);
              return (
                <Press key={p.id} onPress={() => onToggle(p.id)} style={{ width: "48%", flexGrow: 1, gap: 10, padding: 12, borderRadius: 18, backgroundColor: c.card, borderWidth: 2, borderColor: p.done ? VIOLET : "transparent" }}>
                  <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${col}18`, alignItems: "center", justifyContent: "center" }}>
                      <Icon name={packIcon(p)} size={20} color={col} />
                    </View>
                    <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: p.done ? VIOLET : c.text3, backgroundColor: p.done ? VIOLET : "transparent", alignItems: "center", justifyContent: "center" }}>
                      {p.done ? <Icon name="checkmark" size={14} color="#fff" /> : null}
                    </View>
                  </View>
                  <View>
                    <Txt v="bodyStrong" lines={2}>{p.name}</Txt>
                    {p.qty ? <Txt v="meta" lines={1}>{p.qty}</Txt> : null}
                  </View>
                </Press>
              );
            })}
          </View>
        </>
      ) : null}
      {tools.length ? (
        <>
          <Txt v="label" color={c.text2} style={{ marginTop: kunde.length ? 8 : 0 }}>{t.x.montage.tools}</Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {tools.map((p) => (
              <Press key={p.id} onPress={() => onToggle(p.id)} style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingHorizontal: 13, borderRadius: 19, backgroundColor: p.done ? VIOLET : c.card }}>
                {p.done ? <Icon name="checkmark" size={14} color="#fff" /> : null}
                <Text style={{ fontFamily: font.medium, fontSize: 14, color: p.done ? "#fff" : c.text }}>{p.qty ? `${p.name} · ${p.qty}` : p.name}</Text>
              </Press>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Unterschrift mit dem Finger – liefert SVG-Pfad (M x y L x y …) */
export function SignaturePad({ value, onChange, height = 160 }: { value: string; onChange: (d: string) => void; height?: number }) {
  const c = useColors();
  const { t } = useT();
  const [d, setD] = useState(value);
  const [strokes, setStrokes] = useState(0);
  const add = (cmd: string) => setD((prev) => `${prev}${prev ? " " : ""}${cmd}`);
  // nach jedem Strich den fertigen Pfad melden
  useEffect(() => {
    if (strokes) onChange(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes]);
  const pan = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onBegin((e) => add(`M${e.x.toFixed(1)} ${e.y.toFixed(1)}`))
    .onUpdate((e) => add(`L${e.x.toFixed(1)} ${e.y.toFixed(1)}`))
    .onFinalize(() => setStrokes((n) => n + 1));
  return (
    <View style={{ height, borderRadius: 20, backgroundColor: c.card, overflow: "hidden" }}>
      <GestureDetector gesture={pan}>
        <View style={{ flex: 1 }}>
          <Svg width="100%" height="100%">
            <Path d={d || "M0 0"} stroke={c.text} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          {!d ? (
            <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
              <Txt v="meta">{t.x.abschluss.signHere}</Txt>
            </View>
          ) : null}
          <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, bottom: 26, borderTopWidth: 1, borderStyle: "dashed", borderColor: c.text3 }} />
        </View>
      </GestureDetector>
      {d ? (
        <Press
          onPress={() => {
            setD("");
            onChange("");
          }}
          style={{ position: "absolute", top: 10, right: 12, paddingHorizontal: 10, height: 28, borderRadius: 14, backgroundColor: c.fill, justifyContent: "center" }}
        >
          <Txt v="caption">{t.x.abschluss.clear}</Txt>
        </Press>
      ) : null}
    </View>
  );
}

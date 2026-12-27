import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useT } from "@/lib/i18n";
import { brandGradient, c, cardShadow, darkShadow, displayFor, fontFor, OUTFIT, type Weight } from "@/lib/theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export const Icon = ({ name, size = 22, color = c.text }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

const tap = () => void Haptics.selectionAsync();

/** Text mit passender Schrift (Arabisch → Thmanyah). `num` = Zahlen in Outfit */
export function T({ children, w = "regular", size = 15, color = c.text, display, num, style, lines, center }: { children: ReactNode; w?: Weight; size?: number; color?: string; display?: boolean; num?: boolean; style?: StyleProp<TextStyle>; lines?: number; center?: boolean }) {
  const { rtl } = useT();
  const family = num ? OUTFIT : display ? displayFor(rtl) : fontFor(rtl, w);
  return (
    <Text
      numberOfLines={lines}
      style={[{ fontFamily: family, fontSize: size, color, textAlign: center ? "center" : rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr", letterSpacing: num || (display && !rtl) ? -0.4 : 0 }, style]}
    >
      {children}
    </Text>
  );
}

/** Zeile, die bei Arabisch gespiegelt wird */
export function Row({ children, gap = 12, style, align = "center" }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; align?: ViewStyle["alignItems"] }) {
  const { rtl } = useT();
  return <View style={[{ flexDirection: rtl ? "row-reverse" : "row", alignItems: align, gap }, style]}>{children}</View>;
}

/** Pfeil in Leserichtung */
export function Chevron({ color = c.text3, size = 16 }: { color?: string; size?: number }) {
  const { rtl } = useT();
  return <Icon name={rtl ? "chevron-back" : "chevron-forward"} size={size} color={color} />;
}

/** weiße Karte wie .qs-card */
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, borderCurve: "continuous", overflow: "hidden" }, cardShadow, style]}>{children}</View>
);

/** Trennlinie innerhalb einer Karte */
export const Sep = () => <View style={{ height: 1, backgroundColor: c.line }} />;

/** feine Verlaufslinie (Logo-Farben) */
export const GradientLine = ({ style }: { style?: StyleProp<ViewStyle> }) => <LinearGradient colors={[...brandGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[{ height: 2 }, style]} />;

export function Btn({ label, onPress, icon, kind = "primary", busy, disabled, style, small }: { label: string; onPress: () => void; icon?: IconName; kind?: "primary" | "secondary" | "danger" | "ink"; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const dark = kind === "primary" || kind === "ink";
  const fg = dark ? "#fff" : kind === "danger" ? c.red : c.text;
  const bg = kind === "primary" ? c.text : kind === "ink" ? c.ink3 : kind === "danger" ? "#fdecee" : c.card;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || busy}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        { borderRadius: 16, borderCurve: "continuous", backgroundColor: bg, borderWidth: kind === "secondary" ? 1 : 0, borderColor: c.line, opacity: disabled ? 0.38 : pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] },
        kind === "primary" && !disabled ? darkShadow : kind === "secondary" ? cardShadow : null,
        style,
      ]}
    >
      <Row gap={10} style={{ justifyContent: "center", height: small ? 46 : 56, paddingHorizontal: 18 }}>
        {busy ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 18 : 20} color={fg} /> : null}
        <T w="bold" size={small ? 15 : 16.5} color={fg}>
          {label}
        </T>
      </Row>
    </Pressable>
  );
}

/** Schnellaktion: Kachel mit Symbol und Beschriftung */
export function Tile({ icon, label, color = c.text, onPress, primary, style, disabled }: { icon: IconName; label: string; color?: string; onPress: () => void; primary?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        { flex: 1, minHeight: 80, borderRadius: 16, borderCurve: "continuous", backgroundColor: primary ? c.text : c.card, borderWidth: primary ? 0 : 1, borderColor: c.line, alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 4, opacity: disabled ? 0.4 : pressed ? 0.86 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        primary ? darkShadow : cardShadow,
        style,
      ]}
    >
      <Icon name={icon} size={22} color={primary ? "#fff" : color} />
      <T w="bold" size={13} center lines={1} color={primary ? "#fff" : c.text}>
        {label}
      </T>
    </Pressable>
  );
}

/** Punkt + Text (Zustand) */
export function Status({ label, color, dot = true, size = 12.5 }: { label: string; color: string; dot?: boolean; size?: number }) {
  return (
    <Row gap={6}>
      {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color, boxShadow: `0 0 0 3px ${color}33` }} /> : null}
      <T w="bold" size={size} color={color}>
        {label}
      </T>
    </Row>
  );
}

export const STATE_COLOR = { on: c.green, off: c.text3, offline: c.text3, update: c.amber } as const;

/** Auswahl-Chips (Filter, Sprachen) */
export function Chips<K extends string>({ items, value, onChange, scroll }: { items: { key: K; label: string }[]; value: K; onChange: (k: K) => void; scroll?: boolean }) {
  const { rtl } = useT();
  const list = items.map((it) => {
    const on = it.key === value;
    return (
      <Pressable
        key={it.key}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => {
          tap();
          onChange(it.key);
        }}
        style={{ height: 36, paddingHorizontal: 14, borderRadius: 11, justifyContent: "center", backgroundColor: on ? c.text : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
      >
        <T w="bold" size={13.5} color={on ? "#fff" : c.text2}>
          {it.label}
        </T>
      </Pressable>
    );
  });
  if (scroll)
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, flexDirection: rtl ? "row-reverse" : "row" }}>
        {list}
      </ScrollView>
    );
  return <View style={{ flexDirection: rtl ? "row-reverse" : "row", flexWrap: "wrap", gap: 8 }}>{list}</View>;
}

/** Zeile in einer Einstellungs-Karte */
export function ListRow({ icon, label, value, onPress, danger, right, disabled }: { icon: IconName; label: string; value?: string; onPress?: () => void; danger?: boolean; right?: ReactNode; disabled?: boolean }) {
  const body = (
    <Row gap={12} style={{ minHeight: 56, paddingHorizontal: 14, opacity: disabled ? 0.45 : 1 }}>
      <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: danger ? "#fdecee" : c.card3, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={17} color={danger ? c.red : c.text} />
      </View>
      <T w="bold" size={15.5} color={danger ? c.red : c.text} style={{ flex: 1 }} lines={1}>
        {label}
      </T>
      {value ? (
        <T size={14.5} color={c.text2} lines={1} style={{ maxWidth: "45%" }}>
          {value}
        </T>
      ) : null}
      {right ?? (onPress ? <Chevron /> : null)}
    </Row>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ backgroundColor: pressed ? c.card2 : "transparent" })}
    >
      {body}
    </Pressable>
  );
}

/** runder Knopf (hell oder auf Tinte) */
export function RoundBtn({ icon, onPress, label, onInk, filled }: { icon: IconName; onPress: () => void; label: string; onInk?: boolean; filled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      hitSlop={6}
      style={({ pressed }) => [
        { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", borderCurve: "continuous", backgroundColor: onInk ? c.ink3 : filled ? c.text : c.card, borderWidth: onInk || filled ? 0 : 1, borderColor: onInk ? c.inkLine : c.line, opacity: pressed ? 0.8 : 1 },
        !onInk && !filled ? cardShadow : null,
      ]}
    >
      <Icon name={icon} size={19} color={onInk || filled ? "#fff" : c.text} />
    </Pressable>
  );
}

/** feines Raster wie auf den dunklen Flächen des Dashboards */
export function InkGrid({ size = 32 }: { size?: number }) {
  const cols = Array.from({ length: 16 }, (_, i) => i);
  const rows = Array.from({ length: 14 }, (_, i) => i);
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {cols.map((i) => (
        <View key={`c${i}`} style={{ position: "absolute", top: 0, bottom: 0, left: i * size, width: 1, backgroundColor: "rgba(255,255,255,0.045)" }} />
      ))}
      {rows.map((i) => (
        <View key={`r${i}`} style={{ position: "absolute", left: 0, right: 0, top: i * size, height: 1, backgroundColor: "rgba(255,255,255,0.045)" }} />
      ))}
      <View style={{ position: "absolute", width: 260, height: 260, borderRadius: 130, top: -130, left: -110, backgroundColor: c.magenta, opacity: 0.16, filter: "blur(60px)" }} />
      <View style={{ position: "absolute", width: 260, height: 260, borderRadius: 130, bottom: -150, right: -80, backgroundColor: c.cyan, opacity: 0.16, filter: "blur(60px)" }} />
    </View>
  );
}

/** Tinten-Kopfbereich (oben, mit Raster, runder Unterkante und Verlaufslinie) */
export function InkHeader({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ backgroundColor: c.ink, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: "hidden", paddingTop: insets.top + 6, paddingHorizontal: 18, paddingBottom: 20, borderCurve: "continuous" }, style]}>
      <InkGrid />
      {children}
      <GradientLine style={{ position: "absolute", left: 0, right: 0, bottom: 0, opacity: 0.9 }} />
    </View>
  );
}

/**
 * Seite: optional mit Tinten-Kopf (`header`) oder großem Titel.
 * Scrollen + „Ziehen zum Aktualisieren“; Abstand für die Tab-Leiste.
 */
export function Page({ title, eyebrow, right, header, children, onRefresh, tabs = true, gap = 14 }: { title?: string; eyebrow?: string; right?: ReactNode; header?: ReactNode; children: ReactNode; onRefresh?: () => Promise<void>; tabs?: boolean; gap?: number }) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={header ? "light" : "dark"} />
      {header ? <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 300, backgroundColor: c.ink }} /> : null}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: (tabs ? 112 : 36) + insets.bottom, backgroundColor: c.bg, flexGrow: 1 }}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              tintColor={header ? "#ffffff" : c.text2}
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void onRefresh().finally(() => setRefreshing(false));
              }}
            />
          ) : undefined
        }
      >
        {header}
        <View style={{ paddingHorizontal: 16, paddingTop: header ? 16 : insets.top + 12, gap }}>
          {title ? (
            <Row style={{ justifyContent: "space-between", marginBottom: 2 }}>
              <View style={{ flex: 1, gap: 2 }}>
                {eyebrow ? (
                  <T size={13.5} color={c.text2}>
                    {eyebrow}
                  </T>
                ) : null}
                <T display size={30}>
                  {title}
                </T>
              </View>
              {right}
            </Row>
          ) : null}
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

/** Abschnittsüberschrift mit optionalem Link */
export function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: "space-between", marginTop: 8 }}>
      <T display size={19}>
        {title}
      </T>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <Row gap={2}>
            <T w="bold" size={14} color={c.text2}>
              {action}
            </T>
            <Chevron size={14} color={c.text2} />
          </Row>
        </Pressable>
      ) : null}
    </Row>
  );
}

/** leerer Zustand */
export function Empty({ icon, text }: { icon: IconName; text: string }) {
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 20, gap: 10 }}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.card3, alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={22} color={c.text2} />
      </View>
      <T size={14.5} color={c.text2} center>
        {text}
      </T>
    </Card>
  );
}

/* ---------------- kleine Meldung oben ---------------- */
const ToastCtx = createContext<(msg: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const [op] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const show = useCallback(
    (m: string) => {
      setMsg(m);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setMsg(null)), 2600);
    },
    [op],
  );
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: insets.top + 8, opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }}>
          <View style={[{ backgroundColor: c.ink, borderRadius: 16, paddingVertical: 13, paddingHorizontal: 16, borderWidth: 1, borderColor: c.inkLine }, darkShadow]}>
            <T w="bold" size={14} center color="#fff">
              {msg}
            </T>
          </View>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

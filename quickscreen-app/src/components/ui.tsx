import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useT } from "@/lib/i18n";
import { brandGradient, c, displayFor, fontFor, type Weight } from "@/lib/theme";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export const Icon = ({ name, size = 22, color = c.text }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

/** Text mit passender Schrift (Arabisch → Thmanyah) */
export function T({ children, w = "regular", size = 15, color = c.text, display, style, lines, center }: { children: ReactNode; w?: Weight; size?: number; color?: string; display?: boolean; style?: StyleProp<TextStyle>; lines?: number; center?: boolean }) {
  const { rtl } = useT();
  return (
    <Text
      numberOfLines={lines}
      style={[{ fontFamily: display ? displayFor(rtl) : fontFor(rtl, w), fontSize: size, color, textAlign: center ? "center" : rtl ? "right" : "left", writingDirection: rtl ? "rtl" : "ltr" }, style]}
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

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.line, borderCurve: "continuous" }, style]}>{children}</View>
);

export function Btn({ label, onPress, icon, kind = "primary", busy, disabled, style }: { label: string; onPress: () => void; icon?: IconName; kind?: "primary" | "secondary" | "ghost" | "danger"; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const inner = (
    <Row gap={10} style={{ justifyContent: "center", height: 54, paddingHorizontal: 18 }}>
      {busy ? <ActivityIndicator color="#fff" /> : icon ? <Icon name={icon} size={20} color={kind === "secondary" || kind === "ghost" ? c.text : "#fff"} /> : null}
      <T w="semibold" size={16} color={kind === "danger" ? "#fff" : c.text}>
        {label}
      </T>
    </Row>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || busy}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [{ borderRadius: 16, overflow: "hidden", opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      {kind === "primary" ? (
        <LinearGradient colors={[c.magenta, "#b0189a"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          {inner}
        </LinearGradient>
      ) : (
        <View style={{ backgroundColor: kind === "danger" ? "#7f1d1d" : kind === "secondary" ? c.card : "transparent", borderWidth: kind === "secondary" ? 1 : 0, borderColor: c.line, borderRadius: 16 }}>{inner}</View>
      )}
    </Pressable>
  );
}

/** Kachel-Knopf (Schnellaktionen) */
export function Tile({ icon, label, color = c.magenta, onPress, style }: { icon: IconName; label: string; color?: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [{ flex: 1, minHeight: 78, borderRadius: 18, backgroundColor: pressed ? c.card2 : c.card, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 4 }, style]}
    >
      <Icon name={icon} size={22} color={color} />
      <T w="medium" size={11.5} center lines={1}>
        {label}
      </T>
    </Pressable>
  );
}

export function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, backgroundColor: `${color}22` }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <T w="semibold" size={11.5} color={color}>
        {label}
      </T>
    </View>
  );
}

export const STATE_COLOR = { on: c.green, off: c.text2, offline: c.text3, update: c.amber } as const;

/** Seite mit großem Titel, Scrollen und „Ziehen zum Aktualisieren“ */
export function Page({ title, eyebrow, right, children, onRefresh, tabs = true }: { title?: string; eyebrow?: string; right?: ReactNode; children: ReactNode; onRefresh?: () => Promise<void>; tabs?: boolean }) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: (tabs ? 110 : 40) + insets.bottom, gap: 16 }}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            tintColor={c.text2}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void onRefresh().finally(() => setRefreshing(false));
            }}
          />
        ) : undefined
      }
    >
      {title ? (
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1, gap: 2 }}>
            {eyebrow ? (
              <T size={13} color={c.text2}>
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
    </ScrollView>
  );
}

export function RoundBtn({ icon, onPress, label, filled }: { icon: IconName; onPress: () => void; label: string; filled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: filled ? c.magenta : c.card, borderWidth: filled ? 0 : 1, borderColor: c.line, opacity: pressed ? 0.8 : 1 })}>
      <Icon name={icon} size={filled ? 24 : 20} color="#fff" />
    </Pressable>
  );
}

export const GradientCard = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <LinearGradient colors={[...brandGradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 22, padding: 18, gap: 14 }, style]}>
    {children}
  </LinearGradient>
);

/* ---------------- kleine Meldung unten ---------------- */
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
          <View style={{ backgroundColor: "#27272a", borderRadius: 16, paddingVertical: 13, paddingHorizontal: 16, borderWidth: 1, borderColor: "#3f3f46" }}>
            <T w="medium" size={14} center>
              {msg}
            </T>
          </View>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

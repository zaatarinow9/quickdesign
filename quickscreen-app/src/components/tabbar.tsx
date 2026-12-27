import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import * as Haptics from "expo-haptics";
import { useT } from "@/lib/i18n";
import { c, darkShadow } from "@/lib/theme";
import { GradientLine, Icon, T, type IconName } from "./ui";

const ICONS: Record<string, [IconName, IconName]> = {
  index: ["home-outline", "home"],
  screens: ["tv-outline", "tv"],
  content: ["play-circle-outline", "play-circle"],
  guide: ["help-buoy-outline", "help-buoy"],
};

/** Schwebende schwarze Tab-Leiste – aktiver Reiter weiß mit Verlaufsstrich */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t, rtl } = useT();
  const insets = useSafeAreaInsets();
  const labels: Record<string, string> = { index: t.tabs.home, screens: t.tabs.screens, content: t.tabs.content, guide: t.tabs.help };
  const current = state.routes[state.index]?.name ?? "";
  const visible = state.routes.filter((r) => r.name in ICONS);
  const routes = rtl ? [...visible].reverse() : visible;

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom - 8, 12) }}>
      <View style={[{ borderRadius: 22, borderCurve: "continuous", backgroundColor: c.ink, borderWidth: 1, borderColor: c.inkLine, flexDirection: "row", paddingVertical: 8, paddingHorizontal: 4 }, darkShadow]}>
        {routes.map((route) => {
          const focused = route.name === current;
          const [off, on] = ICONS[route.name]!;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={labels[route.name]}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                void Haptics.selectionAsync();
                const e = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!e.defaultPrevented) navigateToTab(route.key);
              }}
              style={{ flex: 1, alignItems: "center", gap: 4, paddingVertical: 3 }}
            >
              <Icon name={focused ? on : off} size={22} color={focused ? "#fff" : c.onInk3} />
              <T w="bold" size={10.5} color={focused ? "#fff" : c.onInk3} lines={1} center>
                {labels[route.name]}
              </T>
              <View style={{ height: 2, width: 18, borderRadius: 1, overflow: "hidden", opacity: focused ? 1 : 0 }}>
                <GradientLine />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

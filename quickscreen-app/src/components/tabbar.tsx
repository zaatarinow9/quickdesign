import { Pressable, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "expo-router/tabs";
import * as Haptics from "expo-haptics";
import { useT } from "@/lib/i18n";
import { c } from "@/lib/theme";
import { Icon, T, type IconName } from "./ui";

const ICONS: Record<string, [IconName, IconName]> = {
  index: ["home-outline", "home"],
  screens: ["tv-outline", "tv"],
  content: ["play-circle-outline", "play-circle"],
  walls: ["grid-outline", "grid"],
  guide: ["help-circle-outline", "help-circle"],
};

/** Schwebende Tab-Leiste mit Glas-Effekt */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t, rtl } = useT();
  const insets = useSafeAreaInsets();
  const labels: Record<string, string> = { index: t.tabs.home, screens: t.tabs.screens, content: t.tabs.content, walls: t.tabs.walls, guide: t.tabs.guide };
  const current = state.routes[state.index]?.name ?? "";
  const visible = state.routes.filter((r) => r.name in ICONS);
  const routes = rtl ? [...visible].reverse() : visible;

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingBottom: Math.max(insets.bottom - 6, 12) }}>
      <View style={{ borderRadius: 28, overflow: "hidden", borderWidth: 1, borderColor: c.line }}>
        <BlurView intensity={80} tint="systemChromeMaterialDark" style={{ flexDirection: "row", paddingVertical: 7, paddingHorizontal: 2 }}>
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
                style={{ flex: 1, alignItems: "center", gap: 3, paddingVertical: 4 }}
              >
                <View style={{ width: 46, height: 30, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: focused ? `${c.magenta}22` : "transparent" }}>
                  <Icon name={focused ? on : off} size={22} color={focused ? c.magenta : c.text2} />
                </View>
                <T w={focused ? "semibold" : "medium"} size={10} color={focused ? c.magenta : c.text2} lines={1} center>
                  {labels[route.name]}
                </T>
              </Pressable>
            );
          })}
        </BlurView>
      </View>
    </View>
  );
}

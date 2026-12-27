import { Tabs } from "expo-router/tabs";
import { TabBar } from "@/components/tabbar";

/** Reiter: Übersicht · Bildschirme · Inhalte · Hilfe (Videowände liegen unter „Bildschirme“) */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: "shift" }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="screens" />
      <Tabs.Screen name="content" />
      <Tabs.Screen name="guide" />
    </Tabs>
  );
}

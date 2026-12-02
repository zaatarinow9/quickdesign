import { Tabs } from "expo-router/tabs";
import { TabBar } from "@/components/tabbar";

/** Reiter: Start · Kunden · Termine · Dateien · Mehr (Anfragen über Start und Mehr erreichbar) */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="customers" />
      <Tabs.Screen name="work" />
      <Tabs.Screen name="files" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="inquiries" />
    </Tabs>
  );
}

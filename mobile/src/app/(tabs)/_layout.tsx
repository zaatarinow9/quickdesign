import { Tabs } from "expo-router/tabs";
import { TabBar } from "@/components/tabbar";

/** Reiter: Heute · Termine · Montage · Aufmaß · Abholung
 *  (Kunden, Aufträge, Dateien, Mehr, Anfragen bleiben als Seiten erreichbar – über Heute und Profil) */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: "shift" }}>
      <Tabs.Screen name="(home)" />
      <Tabs.Screen name="termine" />
      <Tabs.Screen name="montage" />
      <Tabs.Screen name="aufmass" />
      <Tabs.Screen name="abholung" />
      <Tabs.Screen name="customers" />
      <Tabs.Screen name="work" />
      <Tabs.Screen name="files" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="inquiries" />
    </Tabs>
  );
}

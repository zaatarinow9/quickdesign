import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { font, space, useColors } from "@/lib/theme";
import { packCatalog, toolCatalog, type Appt, type PackItem } from "@/lib/appointments";
import { haptic, Icon, Loading, Press, Txt } from "@/components/ui";
import { VIOLET } from "@/components/montage";

const rid = () => Math.random().toString(36).slice(2, 10);

/** Blatt von unten: Sachen für den Kunden oder Werkzeug antippen, Menge mit +/− */
export default function Mitnehmen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, rtl } = useT();
  const c = useColors();
  const { data, loading } = useApi<{ item: Appt }>(`/appointments/${id}`, { refocus: false });
  const [list, setList] = useState<PackItem[] | null>(null);
  const [group, setGroup] = useState<"kunde" | "werkzeug">("kunde");
  const [own, setOwn] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Liste einmal aus dem Termin übernehmen
    if (data && !list) setList(data.item.packlist ?? []);
  }, [data, list]);

  if (loading || !list) return <View style={{ flex: 1, backgroundColor: c.bg }}><Loading /></View>;

  const label = (key: string) => (t.x.montage.items as Record<string, string>)[key] ?? (t.x.montage.toolItems as Record<string, string>)[key] ?? key;
  const byKey = (key: string) => list.find((p) => p.icon === key && p.group === group);
  const qtyNum = (p?: PackItem) => Number(p?.qty?.replace(/\D/g, "")) || 0;

  const tapTile = (key: string, defQty: number) => {
    haptic.success();
    const ex = byKey(key);
    if (ex) setSel(ex.id);
    else {
      const item: PackItem = { id: rid(), name: label(key), qty: group === "kunde" ? String(defQty) : null, group, icon: key, done: false };
      setList([...list, item]);
      setSel(item.id);
    }
  };
  const step = (pid: string, dir: 1 | -1) => {
    setList(
      list.flatMap((p) => {
        if (p.id !== pid) return [p];
        const n = qtyNum(p);
        const inc = n >= 100 ? 50 : n >= 20 ? 10 : 1;
        const next = n + dir * inc;
        if (next <= 0) return [];
        return [{ ...p, qty: String(next) }];
      }),
    );
  };
  const addOwn = () => {
    const name = own.trim();
    if (!name) return;
    const item: PackItem = { id: rid(), name: name.slice(0, 80), qty: group === "kunde" ? "1" : null, group, icon: null, done: false };
    setList([...list, item]);
    setOwn("");
    setSel(item.id);
  };
  const remove = (pid: string) => setList(list.filter((p) => p.id !== pid));
  const finish = async () => {
    setBusy(true);
    try {
      await api(`/appointments/${id}`, { method: "PATCH", body: { packlist: list } });
      haptic.success();
      router.back();
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    } finally {
      setBusy(false);
    }
  };

  const selected = list.find((p) => p.id === sel);
  const mine = list.filter((p) => p.group === group);
  const tiles = group === "kunde" ? packCatalog.map((x) => ({ key: x.key, icon: x.icon, color: x.color, qty: x.qty })) : toolCatalog.map((x) => ({ key: x.key, icon: x.icon, color: VIOLET, qty: 1 }));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, direction: rtl ? "rtl" : "ltr" }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.page, paddingTop: 18, paddingBottom: 6 }}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Txt v="body" color={c.text2}>{t.common.cancel}</Txt>
        </Pressable>
        <Txt v="heading">{t.x.montage.pack}</Txt>
        <Pressable onPress={() => void finish()} hitSlop={10} disabled={busy}>
          <Txt v="bodyStrong" color={VIOLET}>{t.x.montage.ok}</Txt>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.page, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", gap: 4, marginTop: 12, height: 44, borderRadius: 14, backgroundColor: c.fill, padding: 4 }}>
          {(["kunde", "werkzeug"] as const).map((g) => (
            <Pressable key={g} onPress={() => { setGroup(g); setSel(null); }} style={{ flex: 1, borderRadius: 10, backgroundColor: group === g ? c.card : "transparent", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ fontFamily: group === g ? font.semibold : font.medium, fontSize: 14, color: group === g ? c.text : c.text2 }}>{g === "kunde" ? t.x.montage.forCustomer : t.x.montage.tools}</Text>
            </Pressable>
          ))}
        </View>
        <Txt v="meta" style={{ marginTop: 14, marginBottom: 10 }}>{t.x.montage.packHint}</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {tiles.map((x) => {
            const ex = byKey(x.key);
            return (
              <Press key={x.key} onPress={() => tapTile(x.key, x.qty)} style={{ width: 104, flexGrow: 1, height: 100, borderRadius: 20, backgroundColor: c.card, borderWidth: 2, borderColor: ex ? VIOLET : "transparent", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: `${x.color}18`, alignItems: "center", justifyContent: "center" }}>
                  <Icon name={x.icon} size={20} color={x.color} />
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: font.semibold, fontSize: 13, color: c.text, paddingHorizontal: 6 }}>{label(x.key)}</Text>
                {ex ? (
                  <View style={{ position: "absolute", top: 7, right: 7, minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: VIOLET, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#fff", fontFamily: font.bold, fontSize: 11 }}>{ex.qty ?? "✓"}</Text>
                  </View>
                ) : null}
              </Press>
            );
          })}
        </View>

        {/* ausgewählt: Menge ändern */}
        {selected ? (
          <View style={{ marginTop: 16, backgroundColor: c.card, borderRadius: 20, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Txt v="bodyStrong" lines={1} style={{ flex: 1 }}>{selected.name}</Txt>
            {selected.group === "kunde" ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: c.fill, borderRadius: 14, padding: 4 }}>
                <Press onPress={() => step(selected.id, -1)} style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="remove" size={18} color={c.text} />
                </Press>
                <TextInput
                  value={selected.qty ?? ""}
                  onChangeText={(v) => setList(list.map((p) => (p.id === selected.id ? { ...p, qty: v.slice(0, 40) } : p)))}
                  keyboardType="number-pad"
                  style={{ minWidth: 52, textAlign: "center", fontFamily: font.bold, fontSize: 16, color: c.text }}
                />
                <Press onPress={() => step(selected.id, 1)} style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }}>
                  <Icon name="add" size={18} color={c.text} />
                </Press>
              </View>
            ) : null}
            <Press onPress={() => remove(selected.id)} style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: "#e5383b18", alignItems: "center", justifyContent: "center" }}>
              <Icon name="trash-outline" size={17} color="#e5383b" />
            </Press>
          </View>
        ) : null}

        {/* eigenes */}
        <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 10, height: 52, borderRadius: 16, backgroundColor: c.card, paddingHorizontal: 14 }}>
          <Icon name="create-outline" size={18} color={c.text3} />
          <TextInput value={own} onChangeText={setOwn} placeholder={t.x.montage.own} placeholderTextColor={c.text3} onSubmitEditing={addOwn} returnKeyType="done" style={{ flex: 1, fontFamily: font.regular, fontSize: 15, color: c.text, textAlign: rtl ? "right" : "left" }} />
          {own.trim() ? (
            <Press onPress={addOwn} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: VIOLET, alignItems: "center", justifyContent: "center" }}>
              <Icon name="add" size={18} color="#fff" />
            </Press>
          ) : null}
        </View>

        {/* alles in dieser Gruppe */}
        {mine.length ? (
          <View style={{ marginTop: 16, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {mine.map((p) => (
              <Press key={p.id} onPress={() => setSel(p.id)} style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: p.id === sel ? VIOLET : c.card, justifyContent: "center" }}>
                <Text style={{ fontFamily: font.medium, fontSize: 13, color: p.id === sel ? "#fff" : c.text }}>{p.qty ? `${p.name} · ${p.qty}` : p.name}</Text>
              </Press>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

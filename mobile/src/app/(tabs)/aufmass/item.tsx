import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { area, m2, parseCm, takePhoto, uploadMeasurePhoto, type LocalPhoto, type MeasureDetail } from "@/lib/measure";
import { font, radius, space, tone, useColors } from "@/lib/theme";
import { Button, Field, haptic, Icon, Loading, Page, Section, Txt } from "@/components/ui";

/** Position erfassen: Foto + Breite × Höhe (cm) + Menge + Material + Notiz */
export default function MeasureItemForm() {
  const { m, item } = useLocalSearchParams<{ m: string; item?: string }>();
  const { t } = useT();
  const c = useColors();
  const detail = useApi<MeasureDetail>(item ? `/measurements/${m}` : null, { refocus: false });
  const existing = detail.data?.items.find((i) => i.id === item) ?? null;
  const [photo, setPhoto] = useState<LocalPhoto | null>(null);
  const [label, setLabel] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [qty, setQty] = useState(1);
  const [material, setMaterial] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const filled = useRef(false);

  useEffect(() => {
    if (!existing || filled.current) return;
    filled.current = true;
     
    setLabel(existing.label);
    setWidth(existing.width_cm != null ? String(existing.width_cm).replace(".", ",") : "");
    setHeight(existing.height_cm != null ? String(existing.height_cm).replace(".", ",") : "");
    setQty(existing.quantity || 1);
    setMaterial(existing.material ?? "");
    setNotes(existing.notes ?? "");
     
  }, [existing]);

  if (item && detail.loading) return <Page back><Loading /></Page>;
  const preview = photo?.uri ?? existing?.photo_url ?? null;
  const w = parseCm(width);
  const h = parseCm(height);
  const a = area({ width_cm: w, height_cm: h, quantity: qty });

  const choose = async (source: "camera" | "library") => {
    const p = await takePhoto(source);
    if (p) setPhoto(p);
  };

  const save = async () => {
    setBusy(true);
    try {
      const uploaded = photo ? await uploadMeasurePhoto(m, photo) : undefined;
      await api(`/measurements/${m}/items`, {
        method: "POST",
        body: { id: item || undefined, label: label.trim(), width: w, height: h, quantity: qty, material: material.trim() || null, notes: notes.trim() || null, ...(uploaded ? { photo: uploaded } : {}) },
      });
      haptic.success();
      router.back();
    } catch (e) {
      haptic.error();
      Alert.alert(t.common.error, e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert(t.measure.deleteAsk, undefined, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.measure.deleteItem,
        style: "destructive",
        onPress: async () => {
          await api(`/measurements/${m}/items?item=${item}`, { method: "DELETE" }).catch(() => null);
          haptic.success();
          router.back();
        },
      },
    ]);

  return (
    <Page back title={item ? `${t.measure.editItem} #${existing?.position ?? ""}` : t.measure.addItem}>
      {/* Foto */}
      <View style={{ paddingHorizontal: space.page, marginTop: 10 }}>
        {preview ? (
          <View style={{ borderRadius: radius.lg, overflow: "hidden", backgroundColor: c.fill }}>
            <Image source={{ uri: preview }} style={{ width: "100%", aspectRatio: 4 / 3 }} contentFit="cover" transition={150} />
            <View style={{ position: "absolute", bottom: 10, right: 10, left: 10, flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
              <PhotoButton icon="camera" label={t.measure.changePhoto} onPress={() => void choose("camera")} />
              <PhotoButton icon="images" label="" onPress={() => void choose("library")} />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Pressable onPress={() => void choose("camera")} style={({ pressed }) => ({ flex: 2, height: 150, borderRadius: radius.lg, backgroundColor: tone.magenta, alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.8 : 1 })}>
              <Icon name="camera" size={34} color="#fff" />
              <Txt v="bodyStrong" color="#fff">{t.measure.camera}</Txt>
            </Pressable>
            <Pressable onPress={() => void choose("library")} style={({ pressed }) => ({ flex: 1, height: 150, borderRadius: radius.lg, backgroundColor: c.card, alignItems: "center", justifyContent: "center", gap: 8, opacity: pressed ? 0.7 : 1 })}>
              <Icon name="images" size={28} color={c.text2} />
              <Txt v="label" color={c.text2}>{t.measure.gallery}</Txt>
            </Pressable>
          </View>
        )}
      </View>

      {/* Maße */}
      <Section>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Icon name="swap-horizontal" size={18} color={tone.magenta} />
              <Txt v="label" color={c.text2}>{t.measure.width} (cm)</Txt>
            </View>
            <Field value={width} onChangeText={setWidth} placeholder="0" keyboard="decimal-pad" style={{ fontSize: 26, fontFamily: font.bold, height: 64, textAlign: "center" }} />
          </View>
          <Txt v="title" color={c.text3} style={{ paddingBottom: 16 }}>×</Txt>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Icon name="swap-vertical" size={18} color={tone.magenta} />
              <Txt v="label" color={c.text2}>{t.measure.height} (cm)</Txt>
            </View>
            <Field value={height} onChangeText={setHeight} placeholder="0" keyboard="decimal-pad" style={{ fontSize: 26, fontFamily: font.bold, height: 64, textAlign: "center" }} />
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Txt v="label" color={c.text2}>{t.measure.qty}</Txt>
            <Stepper value={qty} onChange={setQty} />
          </View>
          {a ? <Txt v="heading" color={tone.blue}>{m2(a)}</Txt> : null}
        </View>
      </Section>

      <Section>
        <View style={{ gap: 10 }}>
          <Field value={label} onChangeText={setLabel} placeholder={t.measure.label} />
          <Field value={material} onChangeText={setMaterial} placeholder={t.measure.material} />
          <Field value={notes} onChangeText={setNotes} placeholder={t.measure.notes} multiline />
        </View>
      </Section>

      <View style={{ paddingHorizontal: space.page, marginTop: 22, gap: 10 }}>
        <Button label={busy && photo ? t.measure.uploading : t.measure.saveItem} icon="checkmark" kind="accent" onPress={save} loading={busy} />
        {item ? <Button label={t.measure.deleteItem} icon="trash" kind="plain" onPress={remove} /> : null}
      </View>
      {busy ? <ActivityIndicator style={{ marginTop: 10 }} /> : null}
    </Page>
  );
}

function PhotoButton({ icon, label, onPress }: { icon: "camera" | "images"; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 19, backgroundColor: "rgba(0,0,0,.6)", opacity: pressed ? 0.7 : 1 })}>
      <Icon name={icon} size={17} color="#fff" />
      {label ? <Txt v="label" color="#fff">{label}</Txt> : null}
    </Pressable>
  );
}

function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const c = useColors();
  const btn = (d: number, icon: "remove" | "add") => (
    <Pressable
      onPress={() => {
        haptic.success();
        onChange(Math.max(1, Math.min(10000, value + d)));
      }}
      style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, backgroundColor: c.card, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={icon} size={18} color={c.text} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      {btn(-1, "remove")}
      <Txt v="heading" style={{ minWidth: 28, textAlign: "center" }}>{value}</Txt>
      {btn(1, "add")}
    </View>
  );
}

import { useState } from "react";
import { Alert, View } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { space, useColors } from "@/lib/theme";
import { apptWho, localDate, localTime, type Appt } from "@/lib/appointments";
import { pickFile, uploadFile } from "@/lib/upload";
import { Button, Card, ErrorView, Field, FadeIn, haptic, Icon, Loading, Page, Press, Section, Txt } from "@/components/ui";
import { SignaturePad, VIOLET } from "@/components/montage";

type Shot = { uri: string; name: string; size: number; type: string };

/** Montage abschließen: Vorher/Nachher-Fotos, Übergeben, Unterschrift */
export default function Abschluss() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useT();
  const c = useColors();
  const { data, error, loading, reload } = useApi<{ item: Appt }>(`/appointments/${id}`, { refocus: false });
  const [openedAt] = useState(() => Date.now());
  const [before, setBefore] = useState<Shot | null>(null);
  const [after, setAfter] = useState<Shot | null>(null);
  const [sig, setSig] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  if (loading) return <Page back><Loading /></Page>;
  if (error || !data) return <Page back><ErrorView code={error ?? "error"} onRetry={reload} /></Page>;
  const a = data.item;
  const handed = (a.packlist ?? []).filter((p) => p.group === "kunde");
  const mins = Math.max(0, Math.round((openedAt - new Date(a.starts_at).getTime()) / 60000));

  const shoot = async (set: (s: Shot) => void) => {
    const f = await pickFile("camera").catch(() => null);
    if (f) set(f);
  };

  const submit = async () => {
    setBusy(t.x.abschluss.uploading);
    try {
      const folder = `Montage/${localDate(a.starts_at)} ${apptWho(a)}`.slice(0, 120);
      const photos: string[] = [];
      for (const [shot, label] of [[before, t.x.abschluss.before], [after, t.x.abschluss.after]] as const) {
        if (shot) photos.push(await uploadFile({ ...shot, name: `${label}-${shot.name}` }, { folder, projectId: a.project_id ?? null, message: `${t.x.abschluss.title}: ${a.title}` }));
      }
      setBusy(t.common.loading);
      await api(`/appointments/${id}`, { method: "PATCH", body: { complete: { photos, signature: sig || null, signedBy: name.trim() || null, note: note.trim() || null } } });
      haptic.success();
      Alert.alert(t.x.abschluss.done);
      router.back();
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    } finally {
      setBusy(null);
    }
  };

  const shotBox = (shot: Shot | null, set: (s: Shot) => void, label: string) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Press onPress={() => void shoot(set)} style={{ height: 140, borderRadius: 18, overflow: "hidden", backgroundColor: shot ? c.card : "transparent", borderWidth: shot ? 0 : 2, borderStyle: "dashed", borderColor: `${VIOLET}66`, alignItems: "center", justifyContent: "center", gap: 6 }}>
        {shot ? <Image source={{ uri: shot.uri }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : (
          <>
            <Icon name="camera" size={26} color={VIOLET} />
            <Txt v="label" color={VIOLET}>{t.x.abschluss.takePhoto}</Txt>
          </>
        )}
      </Press>
      <Txt v="meta" center>{label}</Txt>
    </View>
  );

  return (
    <Page back title={t.x.abschluss.title}>
      <FadeIn style={{ paddingHorizontal: space.page, marginTop: 10 }}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: `${VIOLET}18`, alignItems: "center", justifyContent: "center" }}>
            <Icon name="construct" size={22} color={VIOLET} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="bodyStrong" lines={1}>{a.title}</Txt>
            <Txt v="meta" lines={1}>{`${apptWho(a)} · ${localTime(a.starts_at)}`}</Txt>
          </View>
          {mins > 0 && mins < 24 * 60 ? <Txt v="bodyStrong" color={VIOLET}>{`${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")} Std.`}</Txt> : null}
        </Card>
      </FadeIn>

      <FadeIn index={1}>
        <Section title={t.x.abschluss.photos}>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {shotBox(before, setBefore, t.x.abschluss.before)}
            {shotBox(after, setAfter, t.x.abschluss.after)}
          </View>
        </Section>
      </FadeIn>

      {handed.length ? (
        <FadeIn index={2}>
          <Section title={t.x.abschluss.handed}>
            <Card style={{ gap: 10 }}>
              {handed.map((p) => (
                <View key={p.id} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Icon name="checkmark-circle" size={20} color="#18794e" />
                  <Txt v="body" style={{ flex: 1 }}>{p.name}</Txt>
                  {p.qty ? <Txt v="meta">{p.qty}</Txt> : null}
                </View>
              ))}
            </Card>
          </Section>
        </FadeIn>
      ) : null}

      <FadeIn index={3}>
        <Section title={t.x.abschluss.signature}>
          <SignaturePad value={sig} onChange={setSig} />
          <Field value={name} onChangeText={setName} placeholder={t.x.abschluss.signedBy} style={{ marginTop: 10 }} />
          <Field value={note} onChangeText={setNote} placeholder={t.x.abschluss.note} multiline style={{ marginTop: 10 }} />
        </Section>
      </FadeIn>

      <View style={{ paddingHorizontal: space.page, marginTop: 24, gap: 8 }}>
        <Button label={busy ?? t.x.abschluss.submit} icon="checkmark-done" kind="accent" loading={!!busy} disabled={!!busy} onPress={() => void submit()} />
        <Txt v="meta" center>{t.x.abschluss.hint}</Txt>
      </View>
    </Page>
  );
}

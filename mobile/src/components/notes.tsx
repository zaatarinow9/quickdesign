import { useState } from "react";
import { Alert, Platform, Pressable, TextInput, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { api, useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { font, radius, space, tone, useColors } from "@/lib/theme";
import { haptic, Icon, Txt, shadow } from "./ui";

export type Note = { id: string; title: string; done: boolean; done_at: string | null; due_at: string | null; sort: number; created_at: string };

const NOTE_BG = { light: "#FFF8E1", dark: "#2A2412" };

function useDueLabel() {
  const { t, lang } = useT();
  return (iso: string) => {
    const d = new Date(iso);
    const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
    const time = d.toLocaleTimeString(lang === "ar" ? "ar-SY-u-nu-latn" : "de-DE", { hour: "2-digit", minute: "2-digit" });
    if (same(d, new Date())) return `${t.notes.today} ${time}`;
    if (same(d, new Date(Date.now() + 864e5))) return `${t.notes.tomorrow} ${time}`;
    return `${d.toLocaleDateString(lang === "ar" ? "ar-SY-u-nu-latn" : "de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} ${time}`;
  };
}

/** Schnellwahl für Fristen */
function quickDues() {
  const at = (days: number, h: number, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(h, m, 0, 0);
    return d;
  };
  const inHours = (h: number) => {
    const d = new Date(Date.now() + h * 3600e3);
    d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    return d;
  };
  const evening = at(0, 17);
  return [
    { key: "2h", de: "In 2 Std.", ar: "بعد ساعتين", date: inHours(2) },
    ...(evening.getTime() > Date.now() + 30 * 60e3 ? [{ key: "abend", de: "Heute 17:00", ar: "اليوم 17:00", date: evening }] : []),
    { key: "morgen", de: "Morgen 9:00", ar: "بكرا 9:00", date: at(1, 9) },
    { key: "woche", de: "In 1 Woche", ar: "بعد أسبوع", date: at(7, 9) },
  ];
}

/**
 * Merkzettel: Titel eintippen → sofort gespeichert. Abhaken, Reihenfolge, optional Frist.
 * compact = Karte auf der Startseite (nur die ersten offenen Punkte).
 */
export function Notes({ compact = false }: { compact?: boolean }) {
  const { t, lang, rtl } = useT();
  const c = useColors();
  const dueLabel = useDueLabel();
  const { data, refresh } = useApi<{ items: Note[] }>("/notes");
  const [local, setLocal] = useState<Note[] | null>(null);
  const [seen, setSeen] = useState(data);
  if (data !== seen) {
    setSeen(data);
    setLocal(null);
  }
  const list = local ?? data?.items ?? [];
  const [text, setText] = useState("");
  const [dueFor, setDueFor] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const open = list.filter((n) => !n.done);
  const done = list.filter((n) => n.done);
  const shown = compact ? open.slice(0, 4) : open;
  const [now] = useState(() => Date.now());

  const mutate = async (next: Note[], call: () => Promise<unknown>) => {
    setLocal(next);
    try {
      await call();
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    } finally {
      void refresh();
    }
  };
  const add = () => {
    const title = text.trim();
    if (!title) return;
    setText("");
    haptic.success();
    const temp: Note = { id: `tmp-${Date.now()}`, title, done: false, done_at: null, due_at: null, sort: -1, created_at: new Date().toISOString() };
    void mutate([temp, ...list], () => api("/notes", { method: "POST", body: { title } }));
  };
  const patch = (n: Note, p: Partial<Note>, body: Record<string, unknown>) => void mutate(list.map((x) => (x.id === n.id ? { ...x, ...p } : x)), () => api(`/notes/${n.id}`, { method: "PATCH", body }));
  const setDue = (n: Note, d: Date | null) => {
    haptic.success();
    patch(n, { due_at: d ? d.toISOString() : null }, { dueAt: d ? d.toISOString() : null });
  };
  const move = (n: Note, dir: -1 | 1) => {
    const ids = open.map((x) => x.id);
    const i = ids.indexOf(n.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    const byId = new Map(list.map((x) => [x.id, x]));
    void mutate([...ids.map((x) => byId.get(x)!), ...done], () => api("/notes", { method: "POST", body: { order: ids.filter((x) => !x.startsWith("tmp-")) } }));
  };
  const pickCustom = (n: Note) => {
    const base = n.due_at ? new Date(n.due_at) : new Date(Date.now() + 3600e3);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: base,
        mode: "date",
        onChange: (e, d) => {
          if (e.type !== "set" || !d) return;
          DateTimePickerAndroid.open({ value: d, mode: "time", is24Hour: true, onChange: (e2, d2) => e2.type === "set" && d2 && setDue(n, d2) });
        },
      });
    }
  };

  return (
    <View style={{ backgroundColor: c.dark ? NOTE_BG.dark : NOTE_BG.light, borderRadius: radius.lg, padding: 14, borderCurve: "continuous", ...shadow(c.dark) }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: "#F5B800", alignItems: "center", justifyContent: "center" }}>
          <Icon name="checkmark-done" size={18} color="#111317" />
        </View>
        <View style={{ flex: 1 }}>
          {compact ? <Txt v="heading">{t.notes.title}</Txt> : <Txt v="meta">{t.notes.hint}</Txt>}
        </View>
        {open.length ? (
          <View style={{ minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 8, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}>
            <Txt v="label" color={c.onPrimary}>{open.length}</Txt>
          </View>
        ) : null}
        {compact ? (
          <Pressable onPress={() => router.push("/notes")} hitSlop={10}>
            <Icon name={rtl ? "chevron-back" : "chevron-forward"} size={18} color={c.text2} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.card, borderRadius: 14, paddingHorizontal: 12, height: 48 }}>
        <Icon name="add" size={20} color={c.text3} />
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          placeholder={t.notes.placeholder}
          placeholderTextColor={c.text3}
          returnKeyType="done"
          blurOnSubmit={false}
          maxLength={300}
          style={{ flex: 1, height: 48, fontFamily: font.medium, fontSize: 15, color: c.text, textAlign: rtl ? "right" : "left" }}
        />
        {text.trim() ? (
          <Pressable onPress={add} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tone.magenta, alignItems: "center", justifyContent: "center" }}>
            <Icon name="arrow-up" size={18} color="#fff" />
          </Pressable>
        ) : null}
      </View>

      <View style={{ marginTop: 6 }}>
        {shown.map((n, i) => {
          const overdue = !!n.due_at && Date.parse(n.due_at) < now;
          return (
            <View key={n.id} style={{ paddingVertical: 8, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderBottomColor: c.dark ? "#3a3220" : "#F1E4B8" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Pressable
                  hitSlop={8}
                  onPress={() => {
                    haptic.success();
                    patch(n, { done: true, done_at: new Date().toISOString() }, { done: true });
                  }}
                  style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: c.text3 }}
                />
                <Pressable style={{ flex: 1 }} onPress={() => !compact && setDueFor(dueFor === n.id ? null : n.id)} onLongPress={() => setDueFor(n.id)}>
                  <Txt v="bodyStrong" lines={compact ? 1 : 3}>{n.title}</Txt>
                  {n.due_at ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                      <Icon name="alarm-outline" size={13} color={overdue ? tone.red : tone.amber} />
                      <Txt v="caption" color={overdue ? tone.red : tone.amber}>
                        {overdue ? `${t.notes.overdue} · ` : ""}
                        {dueLabel(n.due_at)}
                      </Txt>
                    </View>
                  ) : null}
                </Pressable>
                {!compact ? (
                  <Pressable hitSlop={8} onPress={() => setDueFor(dueFor === n.id ? null : n.id)}>
                    <Icon name={dueFor === n.id ? "chevron-up" : "ellipsis-horizontal"} size={18} color={c.text3} />
                  </Pressable>
                ) : null}
              </View>

              {dueFor === n.id ? (
                <View style={{ marginTop: 10, marginStart: 36, gap: 10 }}>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {quickDues().map((q) => (
                      <SmallChip key={q.key} label={lang === "ar" ? q.ar : q.de} icon="alarm-outline" onPress={() => setDue(n, q.date)} />
                    ))}
                    {Platform.OS === "android" ? <SmallChip label={t.notes.setDue} icon="calendar-outline" onPress={() => pickCustom(n)} /> : null}
                  </View>
                  {Platform.OS === "ios" ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Icon name="calendar-outline" size={16} color={c.text2} />
                      <DateTimePicker
                        value={n.due_at ? new Date(n.due_at) : new Date(now + 3600e3)}
                        mode="datetime"
                        display="compact"
                        locale={lang === "ar" ? "ar" : "de-DE"}
                        minuteInterval={5}
                        onChange={(e, d) => e.type === "set" && d && setDue(n, d)}
                      />
                    </View>
                  ) : null}
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <SmallChip label={t.notes.moveUp} icon="arrow-up" onPress={() => move(n, -1)} />
                    <SmallChip label={t.notes.moveDown} icon="arrow-down" onPress={() => move(n, 1)} />
                    {n.due_at ? <SmallChip label={t.notes.removeDue} icon="close" onPress={() => setDue(n, null)} /> : null}
                    <SmallChip
                      label={t.notes.delete}
                      icon="trash-outline"
                      danger
                      onPress={() => {
                        setDueFor(null);
                        void mutate(
                          list.filter((x) => x.id !== n.id),
                          () => api(`/notes/${n.id}`, { method: "DELETE" }),
                        );
                      }}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          );
        })}
        {!open.length && data ? (
          <Txt v="meta" center style={{ paddingVertical: 12 }}>
            {t.notes.empty}
          </Txt>
        ) : null}
        {compact && open.length > shown.length ? (
          <Pressable onPress={() => router.push("/notes")} style={{ paddingTop: 8 }}>
            <Txt v="label" color={tone.magenta} center>
              +{open.length - shown.length} · {t.common.seeAll}
            </Txt>
          </Pressable>
        ) : null}
      </View>

      {!compact && done.length ? (
        <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: c.dark ? "#3a3220" : "#F1E4B8", paddingTop: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Pressable onPress={() => setShowDone(!showDone)} hitSlop={8} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon name={showDone ? "chevron-up" : "chevron-down"} size={15} color={c.text2} />
              <Txt v="label" color={c.text2}>
                {t.notes.done} ({done.length})
              </Txt>
            </Pressable>
            {showDone ? (
              <Pressable onPress={() => void mutate(list.filter((x) => !x.done), () => api("/notes", { method: "POST", body: { clearDone: true } }))} hitSlop={8}>
                <Txt v="label" color={tone.red}>{t.notes.clearDone}</Txt>
              </Pressable>
            ) : null}
          </View>
          {showDone
            ? done.map((n) => (
                <View key={n.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7 }}>
                  <Pressable hitSlop={8} onPress={() => patch(n, { done: false, done_at: null }, { done: false })} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tone.green, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="checkmark" size={16} color="#fff" />
                  </Pressable>
                  <Txt v="body" color={c.text3} lines={1} style={{ flex: 1, textDecorationLine: "line-through" }}>
                    {n.title}
                  </Txt>
                </View>
              ))
            : null}
        </View>
      ) : null}
    </View>
  );
}

function SmallChip({ label, icon, onPress, danger }: { label: string; icon: "alarm-outline" | "calendar-outline" | "arrow-up" | "arrow-down" | "close" | "trash-outline"; onPress: () => void; danger?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 5, height: 32, paddingHorizontal: 11, borderRadius: 16, backgroundColor: c.card, opacity: pressed ? 0.6 : 1 })}
    >
      <Icon name={icon} size={14} color={danger ? tone.red : c.text2} />
      <Txt v="label" color={danger ? tone.red : c.text}>{label}</Txt>
    </Pressable>
  );
}

export const notesPagePadding = space.page;

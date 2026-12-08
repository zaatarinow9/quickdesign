import { useState } from "react";
import { Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import { brand, space, useColors } from "@/lib/theme";
import { Button, Card, Chip, ErrorView, FadeIn, haptic, Icon, Info, List, Loading, Page, Press, Section, Txt } from "@/components/ui";

type Status = "offen" | "in_arbeit" | "erledigt";
type Task = { id: string; title: string; description: string | null; status: Status; priority: string; assignees: string[]; due_date: string | null; customer: { id: string; name: string; company_name: string | null } | null };
type Check = { id: string; text: string; done: boolean };
type Comment = { id: number; author: string; body: string; created_at: string };
const tones = { offen: "gray", in_arbeit: "violet", erledigt: "green" } as const;

/** Aufgabe (aus einer Benachrichtigung geöffnet): Status, Checkliste, Kommentare */
export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useT();
  const f = fmt(lang);
  const c = useColors();
  const { data, error, loading, reload, setData } = useApi<{ item: Task; checklist: Check[]; comments: Comment[] }>(`/tasks/${id}`);
  const [busy, setBusy] = useState<Status | null>(null);
  if (loading) return <Page back><Loading /></Page>;
  if (error || !data) return <Page back><ErrorView code={error ?? "error"} onRetry={reload} /></Page>;
  const task = data.item;

  const setStatus = async (status: Status) => {
    setBusy(status);
    try {
      await api(`/tasks/${id}`, { method: "PATCH", body: { status } });
      haptic.success();
      setData({ ...data, item: { ...task, status } });
    } catch {
      haptic.error();
      Alert.alert(t.common.error);
    } finally {
      setBusy(null);
    }
  };
  const toggle = async (ch: Check) => {
    setData({ ...data, checklist: data.checklist.map((x) => (x.id === ch.id ? { ...x, done: !x.done } : x)) });
    haptic.success();
    await api(`/tasks/${id}`, { method: "PATCH", body: { checklistId: ch.id, done: !ch.done } }).catch(() => reload());
  };

  return (
    <Page back title={task.title} subtitle={t.x.task.title} refreshing={false} onRefresh={reload}>
      <FadeIn style={{ paddingHorizontal: space.page, flexDirection: "row", gap: 8, marginTop: 8 }}>
        <Chip label={t.x.task.status[task.status]} tone={tones[task.status]} />
        {task.due_date ? <Chip label={`${t.x.task.due} ${f.date(task.due_date)}`} tone={task.due_date < new Date().toISOString().slice(0, 10) && task.status !== "erledigt" ? "red" : "blue"} /> : null}
      </FadeIn>
      {task.description ? (
        <FadeIn index={1}>
          <Section>
            <Card>
              <Txt v="body" selectable>{task.description}</Txt>
            </Card>
          </Section>
        </FadeIn>
      ) : null}
      {task.customer ? (
        <FadeIn index={2}>
          <Section>
            <List>
              <Info icon="person-outline" label={t.appt.customer} value={task.customer.company_name || task.customer.name} onPress={() => router.push(`/customers/${task.customer!.id}`)} last />
            </List>
          </Section>
        </FadeIn>
      ) : null}
      {data.checklist.length ? (
        <FadeIn index={3}>
          <Section title={t.x.task.checklist}>
            <Card style={{ gap: 4, paddingVertical: 6 }}>
              {data.checklist.map((ch) => (
                <Press key={ch.id} onPress={() => void toggle(ch)} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: ch.done ? brand.green : c.text3, backgroundColor: ch.done ? brand.green : "transparent", alignItems: "center", justifyContent: "center" }}>
                    {ch.done ? <Icon name="checkmark" size={14} color="#fff" /> : null}
                  </View>
                  <Txt v="body" color={ch.done ? c.text2 : c.text} style={{ flex: 1, textDecorationLine: ch.done ? "line-through" : "none" }}>{ch.text}</Txt>
                </Press>
              ))}
            </Card>
          </Section>
        </FadeIn>
      ) : null}
      {data.comments.length ? (
        <FadeIn index={4}>
          <Section title={t.x.task.comments}>
            <Card style={{ gap: 12 }}>
              {data.comments.map((m) => (
                <View key={m.id} style={{ gap: 2 }}>
                  <Txt v="caption">{`${m.author} · ${f.relative(m.created_at)}`}</Txt>
                  <Txt v="body" selectable>{m.body}</Txt>
                </View>
              ))}
            </Card>
          </Section>
        </FadeIn>
      ) : null}
      <View style={{ paddingHorizontal: space.page, marginTop: 24, flexDirection: "row", gap: 10 }}>
        {task.status === "offen" ? <Button label={t.x.task.start} kind="secondary" loading={busy === "in_arbeit"} onPress={() => void setStatus("in_arbeit")} style={{ flex: 1 }} /> : null}
        {task.status !== "erledigt" ? (
          <Button label={t.x.task.markDone} icon="checkmark" kind="accent" loading={busy === "erledigt"} onPress={() => void setStatus("erledigt")} style={{ flex: 1 }} />
        ) : (
          <Button label={t.x.task.reopen} kind="secondary" loading={busy === "offen"} onPress={() => void setStatus("offen")} style={{ flex: 1 }} />
        )}
      </View>
    </Page>
  );
}

import { useState } from "react";
import { router } from "expo-router";
import { useApi } from "@/lib/api";
import { fmt, useT } from "@/lib/i18n";
import type { MeasureRow } from "@/lib/measure";
import { Chip, Empty, ErrorView, Item, List, Loading, Page, SearchBar, Section } from "@/components/ui";

/** Alle Aufmaße – suchen und öffnen, neues starten */
export default function Measurements() {
  const { t, lang } = useT();
  const f = fmt(lang);
  const [q, setQ] = useState("");
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ items: MeasureRow[] }>(`/measurements?q=${encodeURIComponent(q.trim())}`);
  return (
    <Page title={t.x.tabs.aufmass} subtitle={t.measure.list} profile actions={[{ icon: "add", accent: true, onPress: () => router.push("/aufmass/new") }]} refreshing={refreshing} onRefresh={refresh}>
      <SearchBar value={q} onChange={setQ} placeholder={t.common.search} />
      {loading ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView code={error} onRetry={reload} />
      ) : !data?.items.length ? (
        <Empty text={t.measure.none} icon="resize-outline" />
      ) : (
        <Section style={{ marginTop: 16 }}>
          <List>
            {data.items.map((m) => (
              <Item
                key={m.id}
                icon="resize"
                tone={m.status === "fertig" ? "green" : "amber"}
                title={m.title}
                subtitle={[m.customer ? m.customer.company_name || m.customer.name : t.measure.noCustomer, f.date(m.measured_at)].join(" · ")}
                meta={`${m.number} · ${m.count} ${t.measure.positions} · ${m.photos} ${t.measure.photos}`}
                trailing={<Chip label={t.measure.status[m.status] ?? m.status} tone={m.status === "fertig" ? "green" : "amber"} />}
                onPress={() => router.push(`/aufmass/${m.id}`)}
                chevron={false}
              />
            ))}
          </List>
        </Section>
      )}
    </Page>
  );
}

import { useState } from "react";
import { Pressable, View } from "react-native";
import { useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { tone, useColors } from "@/lib/theme";
import { Badge, Card, Icon, initials, Item, List, SearchBar, Txt } from "./ui";

export type PickedCustomer = { id: string; name: string; company_name: string | null; phone?: string | null; city?: string | null };

/** Kunden suchen und wählen – gewählter Kunde erscheint als Karte mit „ändern“ */
export function CustomerPicker({ value, onChange }: { value: PickedCustomer | null; onChange: (c: PickedCustomer | null) => void }) {
  const { t } = useT();
  const c = useColors();
  const [q, setQ] = useState("");
  const results = useApi<{ items: PickedCustomer[] }>(!value && q.trim().length >= 2 ? `/customers?q=${encodeURIComponent(q.trim())}` : null, { refocus: false });
  if (value)
    return (
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Badge initials={initials(value.company_name || value.name)} tone="blue" size={42} />
        <View style={{ flex: 1 }}>
          <Txt v="bodyStrong">{value.company_name || value.name}</Txt>
          {value.company_name ? <Txt v="meta">{value.name}</Txt> : value.city ? <Txt v="meta">{value.city}</Txt> : null}
        </View>
        <Pressable onPress={() => onChange(null)} hitSlop={10} style={{ padding: 6 }}>
          <Icon name="close-circle" size={22} color={c.text3} />
        </Pressable>
      </Card>
    );
  return (
    <View style={{ gap: 10 }}>
      <View style={{ marginHorizontal: -20 }}>
        <SearchBar value={q} onChange={setQ} placeholder={t.customer.search} />
      </View>
      {results.data?.items.length ? (
        <List>
          {results.data.items.slice(0, 8).map((x) => (
            <Item key={x.id} initials={initials(x.company_name || x.name)} tone="blue" title={x.company_name || x.name} subtitle={[x.company_name ? x.name : null, x.city].filter(Boolean).join(" · ") || null} onPress={() => onChange(x)} chevron={false} trailing={<Icon name="add-circle" size={22} color={tone.magenta} />} />
          ))}
        </List>
      ) : q.trim().length >= 2 && results.data ? (
        <Txt v="meta" center>{t.common.empty}</Txt>
      ) : null}
    </View>
  );
}

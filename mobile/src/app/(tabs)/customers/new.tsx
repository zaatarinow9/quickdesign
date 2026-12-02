import { useState } from "react";
import { Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { Button, Field, haptic, Page, Section } from "@/components/ui";

/** Neuen Kunden anlegen – danach direkt die Kundenakte (oder zurück zum Aufmaß) */
export default function NewCustomer() {
  const { t } = useT();
  const { then } = useLocalSearchParams<{ then?: string }>();
  const [f, setF] = useState({ name: "", company: "", phone: "", email: "", street: "", postal_code: "", city: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    if (!f.name.trim() && !f.company.trim()) return Alert.alert(t.customer.needName);
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/customers", { method: "POST", body: { ...f, name: f.name.trim() || f.company.trim() } });
      haptic.success();
      if (then === "measure") router.replace({ pathname: "/customers/measure/new", params: { customer: r.id } });
      else router.replace(`/customers/${r.id}`);
    } catch (e) {
      haptic.error();
      Alert.alert(t.common.error, e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page back title={t.customer.new}>
      <Section>
        <View style={{ gap: 10 }}>
          <Field value={f.name} onChangeText={set("name")} placeholder={t.customer.name} autoFocus />
          <Field value={f.company} onChangeText={set("company")} placeholder={t.customer.company} />
          <Field value={f.phone} onChangeText={set("phone")} placeholder={t.customer.phone} keyboard="number-pad" />
          <Field value={f.email} onChangeText={set("email")} placeholder={t.customer.email} keyboard="email-address" />
        </View>
      </Section>
      <Section title={t.customer.address}>
        <View style={{ gap: 10 }}>
          <Field value={f.street} onChangeText={set("street")} placeholder={t.customer.street} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Field value={f.postal_code} onChangeText={set("postal_code")} placeholder={t.customer.zip} keyboard="number-pad" style={{ width: 110 }} />
            <Field value={f.city} onChangeText={set("city")} placeholder={t.customer.city} style={{ flex: 1 }} />
          </View>
        </View>
      </Section>
      <Section>
        <Button label={t.customer.create} icon="checkmark" onPress={save} loading={busy} />
      </Section>
    </Page>
  );
}

import { useState } from "react";
import { Alert, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { api, useApi } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { Button, Field, haptic, Page, Section, Segments } from "@/components/ui";
import { CustomerPicker, type PickedCustomer } from "@/components/customer-picker";

type Mode = "kunde" | "neu" | "ohne";

/** Aufmaß starten: Kunde wählen / neu anlegen / ohne Kunde – dann direkt Positionen erfassen */
export default function NewMeasurement() {
  const { t } = useT();
  const { customer: preset } = useLocalSearchParams<{ customer?: string }>();
  const pre = useApi<{ item: PickedCustomer & { city: string | null } }>(preset ? `/customers/${preset}` : null, { refocus: false });
  const [mode, setMode] = useState<Mode>("kunde");
  const [picked, setPicked] = useState<PickedCustomer | null>(null);
  const [nc, setNc] = useState({ name: "", company: "", phone: "" });
  const [title, setTitle] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const customer = picked ?? (preset && pre.data ? pre.data.item : null);

  const start = async () => {
    if (mode === "kunde" && !customer) return Alert.alert(t.measure.needCustomer);
    if (mode === "neu" && !nc.name.trim() && !nc.company.trim()) return Alert.alert(t.customer.needName);
    setBusy(true);
    try {
      const r = await api<{ id: string }>("/measurements", {
        method: "POST",
        body: {
          customerId: mode === "kunde" ? customer?.id : null,
          newCustomer: mode === "neu" ? { name: nc.name.trim() || nc.company.trim(), company: nc.company, phone: nc.phone } : null,
          title: title.trim() || undefined,
          address: address.trim() || undefined,
        },
      });
      haptic.success();
      router.replace({ pathname: "/customers/measure/[id]", params: { id: r.id, add: "1" } });
    } catch (e) {
      haptic.error();
      Alert.alert(t.common.error, e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page back title={t.measure.new}>
      <Section title={t.measure.forWhom}>
        <View style={{ gap: 12 }}>
          <View style={{ marginHorizontal: -20, marginTop: -12 }}>
            <Segments<Mode>
              value={mode}
              onChange={setMode}
              options={[
                { value: "kunde", label: t.measure.existing },
                { value: "neu", label: t.measure.newCustomer },
                { value: "ohne", label: t.measure.noCustomer },
              ]}
            />
          </View>
          {mode === "kunde" ? (
            <CustomerPicker
              value={customer}
              onChange={(c) => {
                setPicked(c);
                if (!c && preset) router.setParams({ customer: "" });
              }}
            />
          ) : mode === "neu" ? (
            <View style={{ gap: 10 }}>
              <Field value={nc.name} onChangeText={(v) => setNc({ ...nc, name: v })} placeholder={t.customer.name} />
              <Field value={nc.company} onChangeText={(v) => setNc({ ...nc, company: v })} placeholder={t.customer.company} />
              <Field value={nc.phone} onChangeText={(v) => setNc({ ...nc, phone: v })} placeholder={t.customer.phone} keyboard="number-pad" />
            </View>
          ) : null}
        </View>
      </Section>
      <Section title={t.common.details}>
        <View style={{ gap: 10 }}>
          <Field value={title} onChangeText={setTitle} placeholder={t.measure.titleField} />
          <Field value={address} onChangeText={setAddress} placeholder={t.measure.address} />
        </View>
      </Section>
      <Section>
        <Button label={t.measure.create} icon="camera" kind="accent" onPress={start} loading={busy} />
      </Section>
    </Page>
  );
}

import { View } from "react-native";
import { useT } from "@/lib/i18n";
import { space } from "@/lib/theme";
import { Page } from "@/components/ui";
import { Notes } from "@/components/notes";

/** Merkzettel – eigene Seite (aus Erinnerungs-Push, Start und Mehr) */
export default function NotesPage() {
  const { t } = useT();
  return (
    <Page back title={t.notes.title}>
      <View style={{ paddingHorizontal: space.page, marginTop: 12 }}>
        <Notes />
      </View>
    </Page>
  );
}

import { requireAdmin } from "@/lib/auth";
import { CncPage } from "@/components/admin/files/CncPage";

export const metadata = { title: "CNC" };

export default async function Page() {
  await requireAdmin();
  return <CncPage />;
}

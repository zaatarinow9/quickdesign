import { requireAdmin } from "@/lib/auth";
import { PrintPage } from "@/components/admin/files/PrintPage";

export const metadata = { title: "3D-Druck" };

export default async function Page() {
  await requireAdmin();
  return <PrintPage kind="3d" />;
}

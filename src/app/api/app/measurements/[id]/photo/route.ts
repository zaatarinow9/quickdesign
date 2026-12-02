import { AppError, idOf, route } from "@/lib/app/auth";
import { isR2Configured, presignUpload } from "@/lib/files/r2";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Upload-Link für ein Foto: App lädt direkt in den Speicher (PUT) */
export const POST = route<Ctx>(async (_req, _u, ctx) => {
  const id = idOf(await ctx.params);
  if (!isR2Configured()) throw new AppError(503, "storage");
  const key = `aufmass/${id}/${crypto.randomUUID()}.jpg`;
  return { key, url: await presignUpload(key, "image/jpeg", 900), contentType: "image/jpeg" };
});

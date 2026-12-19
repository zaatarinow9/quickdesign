import Link from "next/link";
import { Archive, ChevronRight, Cuboid, Layers, Printer } from "lucide-react";
import { isR2Configured } from "@/lib/files/r2";
import { jobFolders, listFiles, printDays, printMaterials, projectOptions, teamMembers, thumbnailUrls } from "@/lib/files/server";
import { formatBytes, JOBS_ROOT, MODEL_EXT, PRINT_KINDS, printDayLabel, printFolderFor, type PrintKind } from "@/lib/files/shared";
import { todayBerlin } from "@/lib/documents/format";
import { FileUploader } from "./FileUploader";
import { PrintQueue } from "./PrintQueue";
import { MaterialManager } from "./MaterialManager";
import { JobBoard, UploadHere } from "./JobBoard";
import { Card, PageHeader } from "@/components/admin/ui";

const href = (p: string) => `/admin/dateien?ordner=${encodeURIComponent(p)}`;

/** Druck-Seite (Papier/Folie oder 3D): Warteschlange „Heute drucken“, Archiv nach Tagen, Materialliste */
export async function PrintPage({ kind }: { kind: PrintKind }) {
  const k = PRINT_KINDS[kind];
  const is3d = kind === "3d";
  const today = todayBerlin();
  // Warteschlange + (nur Papier) noch nicht erledigte Dateien aus dem alten Tagesordner von heute
  const [queue, legacy, days, projects, team, materials, jobs] = await Promise.all([
    listFiles({ folder: k.queue }),
    is3d ? Promise.resolve([]) : listFiles({ folder: printFolderFor(today) }),
    printDays(120, kind),
    projectOptions(),
    teamMembers(),
    printMaterials(kind),
    is3d ? jobFolders() : Promise.resolve(null),
  ]);
  const files = [...queue, ...legacy.filter((f) => f.status !== "erledigt")].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const thumbs = await thumbnailUrls(files);
  const printed = days.filter((d) => d.path.startsWith(`${k.printed}/`));
  const older = days.filter((d) => !d.path.startsWith(`${k.printed}/`));
  const Icon = is3d ? Cuboid : Printer;

  return (
    <div className="space-y-6">
      <PageHeader
        title={k.label}
        description={
          is3d
            ? "Oben die Kundenordner mit 3D, Laser und Hartschaum – ganze Ordner einfach auf die Seite ziehen. Darunter die Warteschlange für den 3D-Drucker: nach dem Drucken abhaken, die Datei wandert automatisch in den Ordner des Drucktages."
            : "Oben die Warteschlange „Heute drucken“. Nach dem Drucken abhaken – die Datei wandert automatisch in den Ordner des Drucktages."
        }
      />
      <FileUploader projects={projects} team={team} configured={isR2Configured()} folder={is3d ? JOBS_ROOT : k.queue} compact materials={is3d ? undefined : materials} materials3d={is3d ? materials : undefined} />
      {jobs ? <JobBoard open={jobs.open} done={jobs.done} /> : null}
      <Card
        padded={false}
        title={
          <span className="flex items-center gap-2">
            <Icon className="size-4 text-accent" aria-hidden /> {k.queueLabel} {files.length ? <span className="rounded-full bg-accent px-2 text-xs text-white">{files.length}</span> : null}
            {is3d ? <span className="ml-auto"><UploadHere path={k.queue} label="Dateien zum Drucken" /></span> : null}
          </span>
        }
      >
        <PrintQueue files={files} thumbs={thumbs} materials={materials} kind={kind} />
      </Card>
      <Card padded={false} title={<span className="flex items-center gap-2"><Archive className="size-4 text-emerald-600" aria-hidden /> Gedruckt – nach Tagen</span>}>
        {printed.length ? (
          <ul className="divide-y divide-ink/[0.05]">
            {printed.map((d) => (
              <li key={d.path}>
                <Link href={href(d.path)} className="flex items-center gap-3 px-5 py-3 hover:bg-ink/[0.02]">
                  <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700">
                    <Archive className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{d.date === today ? "Heute" : printDayLabel(d.date)}</span>
                    <span className="block text-xs text-stone-dark">
                      {d.total} Datei{d.total === 1 ? "" : "en"} · {formatBytes(d.size)}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-stone" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-sm text-stone-dark">Noch nichts gedruckt – sobald Sie oben „Gedruckt“ klicken, entsteht hier der Ordner des Tages.</p>
        )}
      </Card>
      <details className="group rounded-3xl bg-white ring-1 ring-ink/[0.06]">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 font-semibold">
          <Layers className="size-4 text-accent" aria-hidden /> {is3d ? "Materialien für den 3D-Druck" : "Materialien für den Druck"}
          <span className="text-sm font-normal text-stone-dark">({materials.length}) – werden beim Hochladen abgefragt</span>
          <ChevronRight className="ml-auto size-4 text-stone transition group-open:rotate-90" aria-hidden />
        </summary>
        <MaterialManager materials={materials} kind={kind} />
      </details>
      {is3d ? <p className="text-xs text-stone-dark">Typische Dateien: {MODEL_EXT.map((e) => `.${e}`).join(" · ")} – jede andere Datei (z. B. Fotos als Vorlage) geht auch.</p> : null}
      {older.length ? (
        <Card padded={false} title="Ältere Druck-Tagesordner">
          <ul className="divide-y divide-ink/[0.05]">
            {older.map((d) => (
              <li key={d.path}>
                <Link href={href(d.path)} className="flex items-center justify-between px-5 py-2.5 text-sm hover:bg-ink/[0.02]">
                  <span>{printDayLabel(d.date)}</span>
                  <span className="text-xs text-stone-dark">{d.total} Datei(en)</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

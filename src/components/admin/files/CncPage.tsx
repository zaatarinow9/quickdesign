import { isR2Configured } from "@/lib/files/r2";
import { jobFolders, projectOptions, teamMembers } from "@/lib/files/server";
import { CNC_EXT, CNC_JOBS_ROOT } from "@/lib/files/shared";
import { FileUploader } from "./FileUploader";
import { JobBoard } from "./JobBoard";
import { PageHeader } from "@/components/admin/ui";

/** CNC: Kundenordner mit frei wählbaren Materialordnern (Acryl, Holz, Alu-Verbund …) */
export async function CncPage() {
  const [jobs, projects, team] = await Promise.all([jobFolders("cnc"), projectOptions(), teamMembers()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="CNC"
        description="Fräs- und Schneidedateien je Kunde: Kundenordner anlegen, Materialordner wählen (Acryl, Holz, Alu-Verbund … oder eigene) und Dateien oder ganze Ordner hochladen. Fertig → ins Archiv."
      />
      <FileUploader projects={projects} team={team} configured={isR2Configured()} folder={CNC_JOBS_ROOT} compact />
      <JobBoard open={jobs.open} done={jobs.done} board="cnc" />
      <p className="text-xs text-stone-dark">Typische Dateien: {CNC_EXT.map((e) => `.${e}`).join(" · ")} – jede andere Datei (z. B. Fotos oder Skizzen) geht auch.</p>
    </div>
  );
}

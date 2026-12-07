import { createFileRoute } from "@tanstack/react-router";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { MikopoPage } from "@/routes/mikopo";

export const Route = createFileRoute("/students/mikopo")({
  head: () => ({
    meta: [
      { title: "Ombi la Mikopo — Akaunti Yangu" },
      {
        name: "description",
        content: "Tuma ombi la mikopo au HESLB ukiwa ndani ya akaunti yako ya MUMSO Students.",
      },
    ],
  }),
  component: StudentMikopoPage,
});

function StudentMikopoPage() {
  return (
    <StudentAccountShell active="mikopo">
      <MikopoPage embedded />
    </StudentAccountShell>
  );
}

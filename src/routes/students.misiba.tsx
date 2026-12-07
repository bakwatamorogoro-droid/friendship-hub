import { createFileRoute } from "@tanstack/react-router";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { MisibaPage } from "@/routes/misiba";

export const Route = createFileRoute("/students/misiba")({
  head: () => ({
    meta: [
      { title: "Taarifa ya Misiba — Akaunti Yangu" },
      {
        name: "description",
        content: "Toa taarifa ya msiba ukiwa ndani ya akaunti yako ya MUMSO Students.",
      },
    ],
  }),
  component: StudentMisibaPage,
});

function StudentMisibaPage() {
  return (
    <StudentAccountShell active="misiba">
      <MisibaPage embedded />
    </StudentAccountShell>
  );
}

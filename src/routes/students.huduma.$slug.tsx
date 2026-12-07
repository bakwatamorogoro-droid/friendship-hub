import { createFileRoute } from "@tanstack/react-router";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { DepartmentPage } from "@/routes/huduma.$slug";

export const Route = createFileRoute("/students/huduma/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `Ombi la Idara — Akaunti Yangu (${params.slug})` },
      {
        name: "description",
        content: "Tuma ombi la huduma moja kwa moja kwa kiongozi wa idara ukiwa ndani ya akaunti yako.",
      },
    ],
  }),
  component: StudentDepartmentPage,
});

function StudentDepartmentPage() {
  return (
    <StudentAccountShell active="huduma">
      <DepartmentPage account />
    </StudentAccountShell>
  );
}

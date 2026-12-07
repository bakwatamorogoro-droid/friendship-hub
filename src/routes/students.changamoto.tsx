import { createFileRoute } from "@tanstack/react-router";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { ChangamotoPage } from "@/routes/changamoto";

export const Route = createFileRoute("/students/changamoto")({
  head: () => ({
    meta: [
      { title: "Changamoto — Akaunti Yangu" },
      {
        name: "description",
        content: "Wasilisha changamoto yako kwa wizara husika ukiwa ndani ya akaunti yako.",
      },
    ],
  }),
  component: StudentChangamotoPage,
});

function StudentChangamotoPage() {
  return (
    <StudentAccountShell active="changamoto">
      <ChangamotoPage embedded />
    </StudentAccountShell>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { StudentAccountShell } from "@/components/student-account/StudentAccountShell";
import { HudumaPage } from "@/routes/huduma.index";

export const Route = createFileRoute("/students/huduma/")({
  head: () => ({
    meta: [
      { title: "Huduma za Wanafunzi — Akaunti Yangu" },
      {
        name: "description",
        content: "Chagua wizara au idara ya MUMSO na tuma ombi ukiwa ndani ya akaunti yako.",
      },
    ],
  }),
  component: StudentHudumaPage,
});

function StudentHudumaPage() {
  return (
    <StudentAccountShell active="huduma">
      <HudumaPage account />
    </StudentAccountShell>
  );
}

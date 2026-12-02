import type { DepartmentRequestKind } from "@/lib/student-replies";

export type DepartmentRequest = {
  id: string;
  kind: DepartmentRequestKind;
  studentName: string;
  registrationNumber: string;
  phone: string | null;
  course: string | null;
  title: string;
  description: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

/**
 * Huunganisha huduma za idara na changamoto kuwa orodha moja ya maombi.
 * Kila ombi hubaki na aina yake ili jibu liende kwenye jedwali sahihi.
 */
export function buildDepartmentRequests(
  submissions: Row[],
  challenges: Row[],
  departmentId?: string | null,
): DepartmentRequest[] {
  const inDepartment = (r: Row) => !departmentId || r.department_id === departmentId;
  const rows: DepartmentRequest[] = [
    ...submissions.filter(inDepartment).map((r) => ({
      id: String(r.id),
      kind: "idara" as const,
      studentName: r.full_name ?? "Mwanafunzi",
      registrationNumber: r.registration_number ?? "-",
      phone: r.phone ?? null,
      course: r.course ?? null,
      title: r.category ?? "Huduma ya idara",
      description: r.description ?? null,
      status: r.status ?? "pending",
      adminNote: r.admin_note ?? null,
      createdAt: r.created_at ?? new Date().toISOString(),
      attachmentUrl: r.attachment_url ?? null,
      attachmentName: r.attachment_name ?? null,
    })),
    ...challenges.filter(inDepartment).map((r) => ({
      id: String(r.id),
      kind: "changamoto" as const,
      studentName: r.full_name ?? "Mwanafunzi",
      registrationNumber: r.registration_number ?? "-",
      phone: r.phone ?? null,
      course: r.course ?? null,
      title: r.challenge_type ?? "Changamoto",
      description: r.description ?? null,
      status: r.status ?? "pending",
      adminNote: r.admin_note ?? null,
      createdAt: r.created_at ?? new Date().toISOString(),
      attachmentUrl: null,
      attachmentName: null,
    })),
  ];

  return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

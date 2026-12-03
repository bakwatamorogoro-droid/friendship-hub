export type LetterExportData = {
  subject: string;
  body: string;
  studentName?: string;
  registrationNumber?: string;
  requestTitle?: string;
  createdAt?: string;
  senderName?: string;
  senderPosition?: string;
  departmentName?: string;
};

const ORG_NAME = "Muslim University of Morogoro Students Organization";
const ORG_SHORT = "MUMSO";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeFilePart(value: string) {
  return value
    .replace(/[^a-zA-Z0-9\u00C0-\u024F]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "barua";
}

export function letterFileName(data: LetterExportData, extension: "doc" | "pdf") {
  const subject = safeFilePart(data.subject || "barua-ya-mumso");
  const reg = data.registrationNumber ? `-${safeFilePart(data.registrationNumber)}` : "";
  return `barua-mumso-${subject}${reg}.${extension}`;
}

export function buildLetterHtml(data: LetterExportData) {
  const date = new Date().toLocaleDateString("sw-TZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const body = escapeHtml(data.body).replace(/\n/g, "<br />");
  const recipient = [data.studentName, data.registrationNumber ? `(${data.registrationNumber})` : ""]
    .filter(Boolean)
    .join(" ");
  const sender = [data.senderName, data.senderPosition, data.departmentName]
    .filter(Boolean)
    .join(" · ");

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(data.subject || "Barua ya MUMSO")}</title>
<style>
  @page { size: A4; margin: 22mm 20mm; }
  body { font-family: "Times New Roman", Georgia, serif; color: #111827; font-size: 12pt; line-height: 1.55; }
  .top { border-bottom: 3px solid #0e7490; padding-bottom: 10px; margin-bottom: 18px; }
  .brand { font-family: Arial, sans-serif; font-size: 22pt; font-weight: 800; color: #0e7490; letter-spacing: 1px; }
  .org { font-family: Arial, sans-serif; font-size: 9.5pt; color: #475569; margin-top: 2px; }
  .date { margin: 18px 0 10px; }
  .recipient { margin: 0 0 14px; }
  .subject { font-weight: 700; text-decoration: underline; margin: 16px 0 14px; }
  .body p { margin: 0 0 10px; }
  .signature { margin-top: 32px; }
  .signature .name { font-weight: 700; margin-bottom: 2px; }
  .signature .role { color: #475569; font-size: 10.5pt; }
  .footer { margin-top: 28px; border-top: 1px solid #cbd5e1; padding-top: 8px; font-family: Arial, sans-serif; font-size: 8.5pt; color: #64748b; }
</style>
</head>
<body>
  <div class="top">
    <div class="brand">${ORG_SHORT}</div>
    <div class="org">${ORG_NAME}</div>
  </div>
  <div class="date">${date}</div>
  ${recipient ? `<div class="recipient">Kwa: <strong>${escapeHtml(recipient)}</strong></div>` : ""}
  <div class="subject">YAH: ${escapeHtml(data.subject || "Taarifa kutoka MUMSO")}</div>
  <div class="body">${body}</div>
  <div class="signature">
    <div class="name">${escapeHtml(data.senderName || "Uongozi wa MUMSO")}</div>
    <div class="role">${escapeHtml([data.senderPosition, data.departmentName].filter(Boolean).join(" · ") || "MUMSO")}</div>
  </div>
  <div class="footer">${ORG_SHORT} — Sauti ya mwanafunzi. Barua hii imetolewa kupitia mfumo wa MUMSO.</div>
</body>
</html>`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createWordFile(data: LetterExportData) {
  const html = buildLetterHtml(data);
  return new File(["\ufeff", html], letterFileName(data, "doc"), {
    type: "application/msword;charset=utf-8",
  });
}

export function downloadWordLetter(data: LetterExportData) {
  downloadBlob(createWordFile(data), letterFileName(data, "doc"));
}

export async function createPdfFile(data: LetterExportData) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = 20;

  doc.setFillColor(14, 116, 144);
  doc.rect(0, 0, pageWidth, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(ORG_SHORT, margin, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(ORG_NAME, margin, 20);
  doc.setTextColor(17, 24, 39);
  y = 42;

  doc.setFontSize(10);
  doc.text(
    new Date().toLocaleDateString("sw-TZ", { day: "numeric", month: "long", year: "numeric" }),
    margin,
    y,
  );
  y += 10;

  if (data.studentName || data.registrationNumber) {
    const recipient = [data.studentName, data.registrationNumber ? `(${data.registrationNumber})` : ""]
      .filter(Boolean)
      .join(" ");
    doc.setFont("helvetica", "bold");
    doc.text("Kwa:", margin, y);
    doc.setFont("helvetica", "normal");
    doc.text(recipient, margin + 12, y);
    y += 9;
  }

  doc.setFont("helvetica", "bold");
  const subject = doc.splitTextToSize(`YAH: ${data.subject || "Taarifa kutoka MUMSO"}`, contentWidth);
  doc.text(subject, margin, y);
  y += subject.length * 5.5 + 7;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  const lines = doc.splitTextToSize(data.body || "", contentWidth);
  for (const line of lines) {
    if (y > pageHeight - 40) {
      doc.addPage();
      y = 22;
    }
    doc.text(line, margin, y);
    y += 5.6;
  }

  y += 16;
  if (y > pageHeight - 45) {
    doc.addPage();
    y = 24;
  }
  doc.setFont("helvetica", "bold");
  doc.text(data.senderName || "Uongozi wa MUMSO", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    [data.senderPosition, data.departmentName].filter(Boolean).join(" · ") || "MUMSO",
    margin,
    y,
  );

  const blob = doc.output("blob");
  return new File([blob], letterFileName(data, "pdf"), { type: "application/pdf" });
}

export async function downloadPdfLetter(data: LetterExportData) {
  const file = await createPdfFile(data);
  downloadBlob(file, file.name);
}

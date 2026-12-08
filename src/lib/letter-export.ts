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

function originUrl(path: string) {
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path.startsWith("/") ? "" : "/"}${path}`;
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

  const crest = originUrl("/mumso-logo.jpg");
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(data.subject || "Barua ya MUMSO")}</title>
<style>
  @page { size: A4; margin: 18mm 18mm; }
  body { font-family: "Times New Roman", Georgia, serif; color: #111827; font-size: 12pt; line-height: 1.55; }
  .watermark { position: fixed; inset: 0; display: grid; place-items: center; opacity: 0.06; z-index: 0; }
  .watermark img { width: 95mm; height: 95mm; object-fit: contain; filter: grayscale(1); transform: rotate(-18deg); }
  .sheet { position: relative; z-index: 1; }
  .top { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid #1f5c3e; padding-bottom: 10px; margin-bottom: 16px; }
  .top img { width: 24mm; height: 24mm; object-fit: contain; }
  .top-copy { flex: 1; text-align: center; }
  .brand { font-family: Arial, sans-serif; font-size: 15pt; font-weight: 800; color: #123f2b; letter-spacing: 0.5px; }
  .org { font-family: Arial, sans-serif; font-size: 9.5pt; color: #475569; margin-top: 2px; }
  .date { margin: 18px 0 10px; }
  .recipient { margin: 0 0 14px; }
  .subject { font-weight: 700; text-decoration: underline; margin: 16px 0 14px; }
  .body p { margin: 0 0 10px; }
  .signature { position: relative; margin-top: 32px; min-height: 34mm; }
  .signature .name { font-weight: 700; margin-bottom: 2px; }
  .signature .role { color: #475569; font-size: 10.5pt; }
  .stamp { position: absolute; right: 8mm; top: -4mm; width: 36mm; height: 36mm; border: 2.5px double #1f5c3e; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #1f5c3e; transform: rotate(-12deg); font-family: Arial, sans-serif; opacity: 0.85; }
  .stamp strong { font-size: 10pt; letter-spacing: 1px; }
  .stamp span { font-size: 6.5pt; line-height: 1.25; text-transform: uppercase; }
  .stamp-line { width: 24mm; border-top: 1px solid #1f5c3e; margin: 1.2mm 0; }
  .footer { margin-top: 28px; border-top: 1px solid #cbd5e1; padding-top: 8px; font-family: Arial, sans-serif; font-size: 8.5pt; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="watermark"><img src="${crest}" alt="" /></div>
  <div class="sheet">
    <div class="top">
      <img src="${crest}" alt="Nembo ya MUMSO" />
      <div class="top-copy">
        <div class="brand">${ORG_SHORT}</div>
        <div class="org">${ORG_NAME}</div>
        <div class="org">SERIKALI YA WANAFUNZI — P.O. BOX 1031 MOROGORO</div>
      </div>
      <img src="${crest}" alt="Nembo ya MUM" />
    </div>
    <div class="date">${date}</div>
    ${recipient ? `<div class="recipient">Kwa: <strong>${escapeHtml(recipient)}</strong></div>` : ""}
    <div class="subject">YAH: ${escapeHtml(data.subject || "Taarifa kutoka MUMSO")}</div>
    <div class="body">${body}</div>
    <div class="signature">
      <div class="name">${escapeHtml(data.senderName || "Uongozi wa MUMSO")}</div>
      <div class="role">${escapeHtml([data.senderPosition, data.departmentName].filter(Boolean).join(" · ") || "MUMSO")}</div>
      <div class="stamp">
        <strong>MUMSO</strong>
        <div class="stamp-line"></div>
        <span>Wizara ya Habari<br />na Mawasiliano</span>
        <div class="stamp-line"></div>
        <span>P.O. Box 1031<br />Morogoro</span>
      </div>
    </div>
    <div class="footer">${ORG_SHORT} — Sauti ya mwanafunzi. Barua hii imetolewa kupitia mfumo wa MUMSO.</div>
  </div>
</body>
</html>`;
}

async function imageDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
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
  const crest = await imageDataUrl(originUrl("/mumso-logo.jpg"));

  doc.setFillColor(14, 116, 144);
  doc.rect(0, 0, pageWidth, 34, "F");
  if (crest) {
    doc.addImage(crest, "JPEG", 14, 6, 22, 22);
    doc.addImage(crest, "JPEG", pageWidth - 36, 6, 22, 22);
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(ORG_SHORT, pageWidth / 2, 14, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(ORG_NAME, pageWidth / 2, 20, { align: "center" });
  doc.text("SERIKALI YA WANAFUNZI — P.O. BOX 1031 MOROGORO", pageWidth / 2, 26, {
    align: "center",
  });
  doc.setTextColor(17, 24, 39);
  y = 45;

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
  if (y > pageHeight - 55) {
    doc.addPage();
    y = 24;
  }
  // Muhuri wa wizara
  doc.setDrawColor(31, 92, 62);
  doc.setLineWidth(0.8);
  doc.circle(pageWidth - 42, y + 4, 18);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(31, 92, 62);
  doc.text("MUMSO", pageWidth - 42, y, { align: "center" });
  doc.setFontSize(5.5);
  doc.text("WIZARA YA HABARI", pageWidth - 42, y + 4, { align: "center" });
  doc.text("NA MAWASILIANO", pageWidth - 42, y + 7, { align: "center" });
  doc.text("P.O. BOX 1031", pageWidth - 42, y + 10, { align: "center" });
  doc.setTextColor(17, 24, 39);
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

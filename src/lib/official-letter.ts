export type OfficialNoticeData = {
  referenceNo: string;
  date: string | Date;
  title: string;
  subject: string;
  content: string;
  requestingMinistry: string;
  issuedBy: string;
  mumsoLogoUrl?: string | null;
  mumLogoUrl?: string | null;
  watermark?: boolean;
  stamp?: boolean;
};

const DEFAULT_MUMSO_LOGO = "/mumso-logo.jpg";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function absoluteUrl(url: string | null | undefined, fallback = DEFAULT_MUMSO_LOGO) {
  const value = url?.trim() || fallback;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (typeof window === "undefined") return value;
  return `${window.location.origin}${value.startsWith("/") ? "" : "/"}${value}`;
}

export function officialDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("sw-TZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function officialReference(rows: Array<{ reference_no?: string | null }>, prefix = "WH") {
  const year = new Date().getFullYear();
  const used = rows
    .map((row) => row.reference_no ?? "")
    .map((ref) => {
      const match = ref.match(/^MUMSO\/([A-Z]+)\/(\d{4})\/(\d+)$/i);
      return match && Number(match[2]) === year ? Number(match[3]) : 0;
    });
  const fallback = rows.filter((row) => !row.reference_no).length;
  const next = Math.max(0, ...used, fallback) + 1;
  return `MUMSO/${prefix}/${year}/${String(next).padStart(3, "0")}`;
}

/**
 * Hutoa HTML kamili ya tangazo rasmi. HTML hii hutumika kwenye preview
 * (iframe), kwenye dirisha la kuchapisha, na kwenye PDF ya kivinjari.
 */
export function buildOfficialNoticeHtml(data: OfficialNoticeData) {
  const mumsoLogo = absoluteUrl(data.mumsoLogoUrl);
  const mumLogo = absoluteUrl(data.mumLogoUrl, mumsoLogo);
  const title = data.title?.trim() || "TANGAZO RASMI LA MUMSO";
  const subject = data.subject?.trim() || `YAH: ${title}`;
  const content = escapeHtml(data.content || "").replace(/\n/g, "<br />");
  const date = officialDate(data.date);

  return `<!DOCTYPE html>
<html lang="sw">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: #fff;
    color: #10202b;
    font-family: "Times New Roman", Georgia, serif;
    font-size: 11.5pt;
    line-height: 1.55;
  }
  .official-sheet {
    position: relative;
    width: 100%;
    max-width: 190mm;
    min-height: 250mm;
    margin: 0 auto;
    padding: 8mm 10mm;
    overflow: hidden;
  }
  .official-watermark {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
    z-index: 0;
  }
  .official-watermark img {
    width: 82mm;
    height: 82mm;
    object-fit: contain;
    opacity: 0.07;
    filter: grayscale(1);
    transform: rotate(-18deg);
  }
  .official-content { position: relative; z-index: 1; }
  .official-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10mm;
  }
  .official-top img { width: 24mm; height: 24mm; object-fit: contain; }
  .official-heading { flex: 1; text-align: center; }
  .official-university {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 15pt;
    font-weight: 800;
    letter-spacing: 0.2px;
    color: #123f2b;
  }
  .official-org {
    margin-top: 1mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: #1f5c3e;
  }
  .official-address {
    margin-top: 1mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8.5pt;
    color: #3c5563;
  }
  .official-rule {
    margin: 4mm 0 3mm;
    border-top: 1.5px solid #1f5c3e;
    border-bottom: 3px solid #b68b2d;
    height: 2px;
  }
  .official-meta {
    display: flex;
    justify-content: space-between;
    gap: 10mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9.5pt;
    font-weight: 700;
    color: #263c49;
  }
  .official-title {
    margin: 8mm 0 3mm;
    text-align: center;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13.5pt;
    line-height: 1.3;
    font-weight: 800;
    text-transform: uppercase;
    color: #10202b;
  }
  .official-subject {
    margin: 4mm 0 4mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 10.5pt;
    font-weight: 800;
    text-transform: uppercase;
    color: #173d2c;
  }
  .official-body { font-size: 11.5pt; text-align: justify; }
  .official-body p { margin: 0 0 3mm; }
  .official-signature {
    position: relative;
    margin-top: 16mm;
    min-height: 35mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 10mm;
  }
  .official-issued { font-size: 10.5pt; }
  .official-issued strong { display: block; font-family: Arial, Helvetica, sans-serif; }
  .official-sign-line {
    margin-top: 12mm;
    width: 58mm;
    border-top: 1px solid #263c49;
    padding-top: 2mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 9pt;
  }
  .official-stamp {
    position: absolute;
    right: 12mm;
    bottom: 2mm;
    width: 38mm;
    height: 38mm;
    border: 2.5px double #1f5c3e;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #1f5c3e;
    transform: rotate(-12deg);
    font-family: Arial, Helvetica, sans-serif;
    opacity: 0.88;
  }
  .official-stamp strong { font-size: 10pt; letter-spacing: 1px; }
  .official-stamp span { font-size: 6.5pt; line-height: 1.25; text-transform: uppercase; }
  .official-stamp .stamp-line { width: 24mm; border-top: 1px solid #1f5c3e; margin: 1.2mm 0; }
  .official-footer {
    margin-top: 8mm;
    border-top: 1px solid #c8d6ce;
    padding-top: 2mm;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 7.5pt;
    color: #5b707c;
    text-align: center;
  }
  @media print {
    body { background: #fff; }
    .official-sheet { min-height: auto; padding: 0; }
  }
</style>
</head>
<body>
  <div class="official-sheet">
    ${data.watermark === false ? "" : `<div class="official-watermark"><img src="${escapeHtml(mumsoLogo)}" alt="" /></div>`}
    <div class="official-content">
      <div class="official-top">
        <img src="${escapeHtml(mumsoLogo)}" alt="Nembo ya MUMSO" />
        <div class="official-heading">
          <div class="official-university">CHUO KIKUU CHA WAISLAMU CHA MOROGORO</div>
          <div class="official-org">SERIKALI YA WANAFUNZI (MUMSO)</div>
          <div class="official-address">P.O. BOX 1031 MOROGORO</div>
          <div class="official-address">Website: www.mumso.ac.tz | Email: info@mumso.ac.tz</div>
        </div>
        <img src="${escapeHtml(mumLogo)}" alt="Nembo ya MUM" />
      </div>
      <div class="official-rule"></div>
      <div class="official-meta">
        <span>REF: ${escapeHtml(data.referenceNo)}</span>
        <span>DATE: ${escapeHtml(date)}</span>
      </div>
      <h1 class="official-title">${escapeHtml(title)}</h1>
      <div class="official-subject">${escapeHtml(subject)}</div>
      <div class="official-body">${content}</div>
      <div class="official-signature">
        <div class="official-issued">
          <span>Imetolewa na:</span>
          <strong>${escapeHtml(data.issuedBy || data.requestingMinistry)}</strong>
          <span>${escapeHtml(data.requestingMinistry)}</span>
          <div class="official-sign-line">Sahihi / Muhuri wa Wizara</div>
        </div>
        ${
          data.stamp === false
            ? ""
            : `<div class="official-stamp">
                <strong>MUMSO</strong>
                <div class="stamp-line"></div>
                <span>Wizara ya Habari<br />na Mawasiliano</span>
                <div class="stamp-line"></div>
                <span>P.O. Box 1031<br />Morogoro</span>
              </div>`
        }
      </div>
      <div class="official-footer">
        Tangazo hili limethibitishwa na Wizara ya Habari na Mawasiliano — Management Mkuu wa MUMSO.
      </div>
    </div>
  </div>
</body>
</html>`;
}

/** Hufungua dirisha la kuchapisha; mtumiaji anaweza kuchagua "Save as PDF". */
export function printOfficialNotice(data: OfficialNoticeData) {
  const html = buildOfficialNoticeHtml(data);
  const win = window.open("", "_blank", "width=900,height=1100");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  window.setTimeout(() => win.print(), 500);
  return true;
}

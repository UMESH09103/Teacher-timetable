import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const escapeHtml = (val = '') =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * Generates an official A4 Landscape Marathi PDF for a specific date's Lesson Plans (टाचण वही)
 * and opens the native share/download dialog.
 */
export const exportLessonDiaryPdf = async ({ date, dayLabel, teacherName, isPrincipal, rows }) => {
  const tableRows = rows
    .map((r, idx) => {
      const topicCombined = `${escapeHtml(r.topic || '-')}${
        r.subTopic ? `<br/><span class="sub">उपघटक: ${escapeHtml(r.subTopic)}</span>` : ''
      }`;
      const teacherLine =
        isPrincipal && r.teacherName
          ? `<br/><span class="sub">${escapeHtml(r.teacherName)}</span>`
          : '';
      return `
        <tr>
          <td class="c">${idx + 1}</td>
          <td class="c bold">तास ${escapeHtml(r.periodNumber)}<br/><span class="sub">${escapeHtml(r.timeSlot || '-')}</span></td>
          <td class="bold">${escapeHtml(r.className || '-')}<br/><span class="sub">${escapeHtml(r.subjectName || '-')}</span>${teacherLine}</td>
          <td>${topicCombined}</td>
          <td>${escapeHtml(r.learningOutcomes || '-')}</td>
          <td>${escapeHtml(r.teacherActivity || '-')}</td>
          <td>${escapeHtml(r.studentActivity || '-')}</td>
          <td>${escapeHtml(r.teachingMaterials || '-')}</td>
          <td>${escapeHtml(r.assessment || '-')}</td>
          <td>${escapeHtml(r.homework || '-')}</td>
        </tr>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    body {
      font-family: 'Noto Sans Devanagari', 'Kohinoor Devanagari', 'Lohit Devanagari', sans-serif;
      color: #0f172a;
      font-size: 9.5px;
      margin: 0;
      padding: 0;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #1e1b4b;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }
    .sanstha { font-size: 9.5px; font-weight: 700; color: #3730a3; }
    .school { font-size: 14.5px; font-weight: 900; margin: 2px 0; color: #0f172a; }
    .title { font-size: 11px; font-weight: 800; color: #334155; }
    .meta {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 700;
      margin-bottom: 8px;
      padding: 5px 8px;
      background: #f1f5f9;
      border-radius: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    th, td {
      border: 1px solid #94a3b8;
      padding: 5px 4px;
      vertical-align: top;
      word-wrap: break-word;
      line-height: 1.35;
    }
    th {
      background: #1e1b4b;
      color: #ffffff;
      font-size: 9px;
      font-weight: 800;
      text-align: center;
    }
    .c { text-align: center; }
    .bold { font-weight: 700; }
    .sub { color: #475569; font-weight: 500; font-size: 8.5px; }
    .signatures {
      display: flex;
      justify-content: space-between;
      margin-top: 28px;
      padding: 0 24px;
      font-size: 10px;
      font-weight: 700;
    }
    .sig-line {
      border-top: 1px solid #475569;
      padding-top: 4px;
      width: 160px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="sanstha">क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित</div>
    <div class="school">माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक</div>
    <div class="title">दैनंदिन पाठ नियोजन नोंदवही (टाचण वही) • Daily Lesson Plan Register</div>
  </div>

  <div class="meta">
    <span>${isPrincipal ? 'अहवाल: सर्व शिक्षक (All Teachers)' : `शिक्षक: ${escapeHtml(teacherName || '-')}`}</span>
    <span>दिनांक: ${escapeHtml(date)} (${escapeHtml(dayLabel || '')})</span>
    <span>एकूण तासिका: ${rows.length}</span>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:3%">क्र.</th>
        <th style="width:8%">तास व वेळ</th>
        <th style="width:10%">वर्ग / विषय</th>
        <th style="width:11%">घटक व उपघटक</th>
        <th style="width:12%">अध्ययन निष्पत्ती</th>
        <th style="width:14%">शिक्षक कृती व तंत्र</th>
        <th style="width:14%">विद्यार्थी कृती</th>
        <th style="width:8%">साहित्य</th>
        <th style="width:10%">मूल्यमापन</th>
        <th style="width:10%">गृहपाठ</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig-line">शिक्षक स्वाक्षरी</div>
    <div class="sig-line">पर्यवेक्षक स्वाक्षरी</div>
    <div class="sig-line">मुख्याध्यापक स्वाक्षरी</div>
  </div>
</body>
</html>`;

  const safeDate = String(date || 'report').replace(/[^a-zA-Z0-9_-]/g, '_');

  // Explicit A4 landscape dimensions in PDF points (72 DPI): 842 x 595
  let uri = null;
  try {
    const result = await Print.printToFileAsync({
      html,
      width: 842,
      height: 595,
      base64: false
    });
    uri = result?.uri || null;
  } catch (fileErr) {
    console.warn('printToFileAsync failed, falling back to printAsync:', fileErr?.message);
  }

  if (uri) {
    try {
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Tachan_Vahi_${safeDate}.pdf`,
          UTI: 'com.adobe.pdf'
        });
        return uri;
      }
    } catch (shareErr) {
      console.warn('shareAsync failed, falling back to printAsync:', shareErr?.message);
    }
  }

  // Reliable Android fallback: opens native Preview / "Save as PDF" dialog
  await Print.printAsync({ html });
  return uri;
};

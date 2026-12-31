import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';

const escapeHtml = (val = '') =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const statusLabelMr = (status) => {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'approved') return 'मंजूर';
  if (s === 'rejected') return 'नामंजूर';
  return 'प्रलंबित';
};

const statusLabelEn = (status) => {
  const s = String(status || 'pending').toLowerCase();
  if (s === 'approved') return 'Approved';
  if (s === 'rejected') return 'Rejected';
  return 'Pending';
};

const leaveTypeLabel = (type, isMarathi) => {
  const key = String(type || 'CL').toUpperCase();
  if (!isMarathi) return key;
  if (key === 'CL') return 'किरकोळ';
  if (key === 'ML' || key === 'SL') return 'वैद्यकीय';
  if (key === 'EL') return 'अर्जित';
  if (key === 'DL') return 'कर्तव्य';
  if (key === 'HD') return 'अर्ध दिवस';
  return key;
};

const countDays = (from, to) => {
  if (!from) return 1;
  const start = new Date(`${String(from).slice(0, 10)}T00:00:00`);
  const end = new Date(`${String(to || from).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
};

export const buildLeaveReportHtml = ({ dateLabel, leaves, isMarathi }) => {
  const approved = leaves.filter((l) => String(l.status).toLowerCase() === 'approved').length;
  const pending = leaves.filter((l) => !l.status || String(l.status).toLowerCase() === 'pending').length;
  const rejected = leaves.filter((l) => String(l.status).toLowerCase() === 'rejected').length;

  const rowsHtml = leaves
    .map((l, idx) => {
      const tName = l.teacherId?.name || l.teacherName || '-';
      const from = String(l.fromDate || '').slice(0, 10) || '-';
      const to = String(l.toDate || l.fromDate || '').slice(0, 10) || '-';
      const isHalfDay =
        Array.isArray(l.affectedPeriods) &&
        l.affectedPeriods.length > 0 &&
        l.affectedPeriods.length <= 4 &&
        from === to;
      const days = isHalfDay ? '0.5' : countDays(from, to);
      const halfTag = isHalfDay
        ? l.affectedPeriods[0] >= 5
          ? isMarathi ? ' (सत्र २)' : ' (2nd Half)'
          : isMarathi ? ' (सत्र १)' : ' (1st Half)'
        : '';
      const st = String(l.status || 'pending').toLowerCase();
      const stColor = st === 'approved' ? '#047857' : st === 'rejected' ? '#be123c' : '#b45309';
      const stBg = st === 'approved' ? '#ecfdf5' : st === 'rejected' ? '#fff1f2' : '#fffbeb';
      const stText = isMarathi ? statusLabelMr(st) : statusLabelEn(st);

      return `
        <tr>
          <td class="c">${idx + 1}</td>
          <td class="bold">${escapeHtml(tName)}</td>
          <td class="c">${escapeHtml(leaveTypeLabel(l.leaveType, isMarathi))}${escapeHtml(halfTag)}</td>
          <td class="c">${escapeHtml(from)}${to !== from ? `<br/>ते ${escapeHtml(to)}` : ''}</td>
          <td class="c">${days}</td>
          <td>${escapeHtml(l.reason || '-')}</td>
          <td class="c">
            <span style="display:inline-block;padding:2px 7px;border-radius:10px;background:${stBg};color:${stColor};font-weight:700;font-size:9px;">
              ${escapeHtml(stText)}
            </span>
          </td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    body {
      font-family: 'Noto Sans Devanagari', 'Kohinoor Devanagari', 'Lohit Devanagari', sans-serif;
      color: #0f172a;
      font-size: 10px;
      margin: 0;
      padding: 0;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #1e1b4b;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .sanstha { font-size: 10px; font-weight: 700; color: #2563eb; }
    .school { font-size: 15px; font-weight: 900; margin: 2px 0; color: #0f172a; }
    .title { font-size: 11.5px; font-weight: 800; color: #334155; }
    .meta {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 700;
      background: #f1f5f9;
      padding: 6px 10px;
      border-radius: 5px;
      margin-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    th, td {
      border: 1px solid #94a3b8;
      padding: 6px 5px;
      vertical-align: middle;
      word-wrap: break-word;
      line-height: 1.35;
    }
    th {
      background: #0f172a;
      color: #ffffff;
      font-size: 9.5px;
      font-weight: 800;
      text-align: center;
    }
    .c { text-align: center; }
    .bold { font-weight: 700; }
    .signatures {
      display: flex;
      justify-content: space-between;
      margin-top: 34px;
      padding: 0 20px;
      font-size: 10px;
      font-weight: 700;
    }
    .sig-line {
      border-top: 1px solid #475569;
      padding-top: 4px;
      width: 150px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="sanstha">क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित</div>
    <div class="school">माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक</div>
    <div class="title">${isMarathi ? 'शिक्षक रजा नोंदवही अहवाल (Leave Register)' : 'Teacher Leave Register Report'}</div>
  </div>

  <div class="meta">
    <span>${isMarathi ? 'दिनांक:' : 'Date:'} ${escapeHtml(dateLabel)}</span>
    <span>${isMarathi ? `एकूण: ${leaves.length} | मंजूर: ${approved} | प्रलंबित: ${pending} | नामंजूर: ${rejected}` : `Total: ${leaves.length} | Approved: ${approved} | Pending: ${pending} | Rejected: ${rejected}`}</span>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:6%;">${isMarathi ? 'क्र.' : '#'}</th>
        <th style="width:24%;">${isMarathi ? 'शिक्षकाचे नाव' : 'Teacher Name'}</th>
        <th style="width:10%;">${isMarathi ? 'प्रकार' : 'Type'}</th>
        <th style="width:18%;">${isMarathi ? 'दिनांक' : 'Date Range'}</th>
        <th style="width:7%;">${isMarathi ? 'दिवस' : 'Days'}</th>
        <th style="width:23%;">${isMarathi ? 'कारण' : 'Reason'}</th>
        <th style="width:12%;">${isMarathi ? 'स्थिती' : 'Status'}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || `<tr><td colspan="7" class="c" style="padding:18px;color:#64748b;">${isMarathi ? 'या तारखेसाठी कोणतीही रजा नोंद नाही.' : 'No leave records for this date.'}</td></tr>`}
    </tbody>
  </table>

  <div class="signatures">
    <div class="sig-line">${isMarathi ? 'पर्यवेक्षक / लिपिक' : 'Clerk / Supervisor'}</div>
    <div class="sig-line">${isMarathi ? 'प्राचार्य स्वाक्षरी' : 'Principal Signature'}</div>
  </div>
</body>
</html>`;
};

/**
 * Generates PDF and saves directly to Android Downloads folder via StorageAccessFramework.
 * Falls back cleanly to native Share / Print dialog if user cancels or on iOS.
 */
export const downloadLeavePdf = async ({ dateKey, dateLabel, leaves, isMarathi }) => {
  const html = buildLeaveReportHtml({ dateLabel, leaves, isMarathi });
  const safeDate = String(dateKey || 'all-dates').replace(/[^a-zA-Z0-9_-]/g, '-');
  const fileName = `VNRAJAPUR-Leave-${safeDate}.pdf`;

  const result = await Print.printToFileAsync({
    html,
    width: 595,
    height: 842
  });

  if (!result?.uri) {
    throw new Error('Could not generate PDF file');
  }

  // On Android, save directly to user-selected Downloads folder
  if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
    try {
      const permissions =
        await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (permissions.granted) {
        const base64 = await FileSystem.readAsStringAsync(result.uri, {
          encoding: FileSystem.EncodingType.Base64
        });
        const destUri = await FileSystem.StorageAccessFramework.createFileAsync(
          permissions.directoryUri,
          fileName,
          'application/pdf'
        );
        await FileSystem.writeAsStringAsync(destUri, base64, {
          encoding: FileSystem.EncodingType.Base64
        });
        return { savedDirectly: true, fileName, uri: destUri };
      }
    } catch (safErr) {
      console.warn('SAF direct download fallback:', safErr?.message);
    }
  }

  // Fallback to native Share sheet (Save to Files / Drive / WhatsApp)
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(result.uri, {
      mimeType: 'application/pdf',
      dialogTitle: fileName,
      UTI: 'com.adobe.pdf'
    });
    return { savedDirectly: false, shared: true, fileName, uri: result.uri };
  }

  await Print.printAsync({ html });
  return { savedDirectly: false, printed: true, fileName, uri: result.uri };
};

import * as XLSX from 'xlsx';

/**
 * Opens WhatsApp with a pre-filled UTF-8 encoded message.
 */
export const shareOnWhatsApp = (message) => {
  const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};

/**
 * Exports a 2D array of rows to an Excel (.xlsx) workbook download.
 */
export const exportRowsToExcel = (rows, fileName = 'Report.xlsx', sheetName = 'Sheet1') => {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName);
};

/**
 * Triggers the browser print dialog for PDF export or printing with a clean document title.
 */
export const printReportPdf = (reportTitle) => {
  const prevTitle = document.title;
  if (reportTitle) {
    document.title = reportTitle;
  }
  window.print();
  if (reportTitle) {
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }
};

import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CardSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { shareOnWhatsApp, printReportPdf } from '../../utils/shareUtils';
import { sortClassesAsc } from '../../utils/sortUtils';
import { ACADEMIC_MONTHS, getCurrentMonthLabel } from '../../constants';
import {
  FileSpreadsheet,
  Printer,
  Share2,
  RefreshCw,
  Users,
  Layers,
  Search,
  Table2,
  BarChart3,
  Info,
  X
} from 'lucide-react';
import api from '../../services/api';

const CATEGORY_COLS = [
  {
    key: 'sc',
    shortMr: 'अ.जा.',
    shortEn: 'SC',
    fullMr: 'अनुसूचित जाती',
    fullEn: 'Scheduled Caste',
    headerBg: 'bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-200',
    subBg: 'bg-sky-50/40 dark:bg-sky-950/20',
    barColor: 'bg-sky-500',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300'
  },
  {
    key: 'st',
    shortMr: 'अ.ज.',
    shortEn: 'ST',
    fullMr: 'अनुसूचित जमाती',
    fullEn: 'Scheduled Tribe',
    headerBg: 'bg-teal-50 dark:bg-teal-950/50 text-teal-900 dark:text-teal-200',
    subBg: 'bg-teal-50/40 dark:bg-teal-950/20',
    barColor: 'bg-teal-500',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300'
  },
  {
    key: 'ntvj',
    shortMr: 'वि.जा./भ.ज.',
    shortEn: 'VJNT',
    fullMr: 'विमुक्त जाती / भटक्या जमाती',
    fullEn: 'VJNT',
    headerBg: 'bg-violet-50 dark:bg-violet-950/50 text-violet-900 dark:text-violet-200',
    subBg: 'bg-violet-50/40 dark:bg-violet-950/20',
    barColor: 'bg-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300'
  },
  {
    key: 'sbc',
    shortMr: 'वि.मा.प्र.',
    shortEn: 'SBC',
    fullMr: 'विशेष मागास प्रवर्ग',
    fullEn: 'Special Backward Class',
    headerBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/50 text-fuchsia-900 dark:text-fuchsia-200',
    subBg: 'bg-fuchsia-50/40 dark:bg-fuchsia-950/20',
    barColor: 'bg-fuchsia-500',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-300'
  },
  {
    key: 'obc',
    shortMr: 'इ.मा.व.',
    shortEn: 'OBC',
    fullMr: 'इतर मागासवर्ग',
    fullEn: 'Other Backward Class',
    headerBg: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200',
    subBg: 'bg-indigo-50/40 dark:bg-indigo-950/20',
    barColor: 'bg-indigo-500',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300'
  },
  {
    key: 'open',
    shortMr: 'खुला',
    shortEn: 'OPEN',
    fullMr: 'खुला प्रवर्ग',
    fullEn: 'General / Open',
    headerBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200',
    subBg: 'bg-emerald-50/40 dark:bg-emerald-950/20',
    barColor: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
  },
  {
    key: 'minority',
    shortMr: 'अल्पसंख्याक',
    shortEn: 'Minority',
    fullMr: 'अल्पसंख्याक (विशेष नोंद)',
    fullEn: 'Minority (Separate Note)',
    headerBg: 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200',
    subBg: 'bg-amber-50/40 dark:bg-amber-950/20',
    barColor: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
  }
];

const pct = (part, whole) => {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
};

export const CategoryReport = () => {
  const { error, success } = useToast();
  const { t, isMarathi } = useLanguage();

  const [month, setMonth] = useState(() => getCurrentMonthLabel());
  const [data, setData] = useState([]);
  const [schoolTotals, setSchoolTotals] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [viewMode, setViewMode] = useState('register'); // 'register' | 'analytics'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStd, setSelectedStd] = useState('ALL');

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/category-strength/all?month=${encodeURIComponent(month)}`)
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setData(sortClassesAsc(res.data.data || []));
        setSchoolTotals(res.data.schoolTotals || null);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('प्रवर्गनिहाय अहवाल लोड करण्यात अयशस्वी', 'Failed to load category strength report'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, refreshTick, error, t]);

  const standards = useMemo(() => {
    const set = new Set();
    data.forEach((row) => {
      const match = String(row.displayName || '').match(/\d+/);
      if (match) set.add(match[0]);
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [data]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.filter((row) => {
      if (selectedStd !== 'ALL') {
        const match = String(row.displayName || '').match(/\d+/);
        if (!match || match[0] !== selectedStd) return false;
      }
      if (!q) return true;
      const cls = String(row.displayName || '').toLowerCase();
      const teacher = String(row.classTeacher?.name || '').toLowerCase();
      const shortName = String(row.classTeacher?.shortName || '').toLowerCase();
      return cls.includes(q) || teacher.includes(q) || shortName.includes(q);
    });
  }, [data, searchQuery, selectedStd]);

  const handleMonthChange = (nextMonth) => {
    if (nextMonth === month) return;
    setIsLoading(true);
    setMonth(nextMonth);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setRefreshTick((n) => n + 1);
  };

  const handleExportExcel = () => {
    if (!data.length) {
      error(t('डाउनलोड करण्यासाठी माहिती उपलब्ध नाही', 'No data available to export'));
      return;
    }

    const totalCols = 2 + CATEGORY_COLS.length * 3 + 3;
    const rows = [
      ['क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित'],
      ['माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक'],
      [`प्रवर्गनिहाय विद्यार्थी पटसंख्या नोंदवही • महिना: ${month} • शैक्षणिक वर्ष: 2026-2027`],
      []
    ];

    const topHeader = ['वर्ग व तुकडी', 'वर्गशिक्षक'];
    const subHeader = ['', ''];
    CATEGORY_COLS.forEach((col) => {
      topHeader.push(`${col.shortMr} (${col.shortEn})`, '', '');
      subHeader.push('मुले', 'मुली', 'एकूण');
    });
    topHeader.push('एकूण पटसंख्या (Total)', '', '');
    subHeader.push('मुले', 'मुली', 'एकूण');
    rows.push(topHeader, subHeader);

    data.forEach((row) => {
      const c = row.categories || {};
      const entry = [row.displayName, row.classTeacher?.name || 'Class Teacher'];
      CATEGORY_COLS.forEach((col) => {
        const b = c[col.key]?.boys || 0;
        const g = c[col.key]?.girls || 0;
        const tot = c[col.key]?.total ?? b + g;
        entry.push(b, g, tot);
      });
      entry.push(row.totalBoys || 0, row.totalGirls || 0, row.grandTotal || 0);
      rows.push(entry);
    });

    if (schoolTotals) {
      const totRow = ['शाळा एकूण (School Total)', '-'];
      CATEGORY_COLS.forEach((col) => {
        const st = schoolTotals[col.key] || { boys: 0, girls: 0, total: 0 };
        totRow.push(st.boys || 0, st.girls || 0, st.total || 0);
      });
      totRow.push(schoolTotals.totalBoys || 0, schoolTotals.totalGirls || 0, schoolTotals.grandTotal || 0);
      rows.push(totRow);
    }

    const ws = XLSX.utils.aoa_to_sheet(rows);

    const merges = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: totalCols - 1 } },
      { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } },
      { s: { r: 4, c: 1 }, e: { r: 5, c: 1 } }
    ];
    for (let i = 0; i < CATEGORY_COLS.length + 1; i += 1) {
      const startCol = 2 + i * 3;
      merges.push({ s: { r: 4, c: startCol }, e: { r: 4, c: startCol + 2 } });
    }
    ws['!merges'] = merges;

    const cols = [{ wch: 15 }, { wch: 24 }];
    for (let i = 2; i < totalCols; i += 1) {
      cols.push({ wch: 7.5 });
    }
    ws['!cols'] = cols;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Category Strength');
    XLSX.writeFile(wb, `Category_Strength_Register_${month.replace(/\s+/g, '_')}.xlsx`);
    success(t('एक्सेल नोंदवही यशस्वीरित्या डाउनलोड झाली.', 'Category Strength Excel register downloaded.'));
  };

  const handleShareWhatsApp = () => {
    if (!schoolTotals) return;
    shareOnWhatsApp(
      `📋 *प्रवर्गनिहाय पटसंख्या अहवाल (${month})*\n` +
        `एकूण पटसंख्या: ${schoolTotals.grandTotal} (मुले: ${schoolTotals.totalBoys}, मुली: ${schoolTotals.totalGirls})\n` +
        `SC: ${schoolTotals.sc?.total || 0} | ST: ${schoolTotals.st?.total || 0}\n` +
        `VJNT: ${schoolTotals.ntvj?.total || 0} | SBC: ${schoolTotals.sbc?.total || 0} | OBC: ${schoolTotals.obc?.total || 0}\n` +
        `OPEN: ${schoolTotals.open?.total || 0} | Minority: ${schoolTotals.minority?.total || 0}`
    );
  };

  const grandTotal = schoolTotals?.grandTotal || 0;
  const totalBoys = schoolTotals?.totalBoys || 0;
  const totalGirls = schoolTotals?.totalGirls || 0;
  const scStTotal = (schoolTotals?.sc?.total || 0) + (schoolTotals?.st?.total || 0);
  const obcGroupTotal =
    (schoolTotals?.ntvj?.total || 0) +
    (schoolTotals?.sbc?.total || 0) +
    (schoolTotals?.obc?.total || 0);
  const openTotal = schoolTotals?.open?.total || 0;
  const minorityTotal = schoolTotals?.minority?.total || 0;

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Force A4 Landscape strictly when printing this 26-column official register */}
      <style media="print">{`
        @page {
          size: A4 landscape;
          margin: 8mm 8mm 10mm 8mm;
        }
        .category-register-table {
          min-width: 0 !important;
          width: 100% !important;
          table-layout: fixed !important;
          font-size: 7.5px !important;
        }
        .category-register-table th,
        .category-register-table td {
          padding: 3px 2px !important;
          position: static !important;
          white-space: normal !important;
          word-break: break-word !important;
        }
      `}</style>

      {/* Executive Hero Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              {t('शासकीय सामाजिक प्रवर्ग नोंदवही', 'SOCIAL CATEGORY REGISTER')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/15 border border-amber-400/30 text-amber-300">
              {month}
            </span>
            {!isLoading && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-400/15 border border-emerald-400/30 text-emerald-300">
                {data.length} {t('वर्ग', 'Classes')}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('प्रवर्गनिहाय पटसंख्या नोंदवही', 'Category-wise Strength Register')}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {t(
              'सरल पोर्टल, शालेय पोषण आहार व वरिष्ठ अधिकारी तपासणीसाठी संपूर्ण शाळेचा एकत्रित प्रवर्गनिहाय तक्ता व विश्लेषण.',
              'Consolidated category-wise register and distribution analytics ready for A4 landscape PDF printing and Excel export.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={month}
            onChange={(e) => handleMonthChange(e.target.value)}
            aria-label="Select month"
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-bold focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {ACADEMIC_MONTHS.map((m) => (
              <option key={m.value} value={m.value} className="text-slate-900">
                {isMarathi ? m.mr : m.en}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRefresh}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all"
            title={t('रिफ्रेश करा', 'Refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <Button
            variant="success"
            size="sm"
            leftIcon={<Share2 className="w-3.5 h-3.5" />}
            onClick={handleShareWhatsApp}
          >
            WhatsApp
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="w-3.5 h-3.5" />}
            onClick={() => printReportPdf(`Category_Strength_${month.replace(/\s+/g, '_')}`)}
          >
            PDF / Print
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
            onClick={handleExportExcel}
          >
            Excel (.xlsx)
          </Button>
        </div>
      </div>

      {/* Print-only Official Register Title */}
      <div className="hidden print:flex items-center justify-between text-[11px] font-bold text-slate-900 border-b border-slate-400 pb-1">
        <span>प्रवर्गनिहाय विद्यार्थी पटसंख्या नोंदवही (Category-wise Student Strength Register)</span>
        <span>
          महिना / Month: {month} • एकूण वर्ग: {filteredData.length}
        </span>
      </div>

      {/* Executive KPI Summary Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
          {Array.from({ length: 4 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        schoolTotals && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print:grid-cols-4 print:gap-2">
            {/* Grand Total */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>{t('एकूण पटसंख्या', 'Grand Total')}</span>
                <Users className="w-4 h-4 text-emerald-600 print:hidden" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {grandTotal}
                </div>
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  {t('मुले', 'B')}: {totalBoys} • {t('मुली', 'G')}: {totalGirls}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-pink-100 dark:bg-pink-950/50 overflow-hidden flex print:hidden">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${pct(totalBoys, grandTotal)}%` }}
                />
                <div
                  className="h-full bg-pink-500 transition-all"
                  style={{ width: `${pct(totalGirls, grandTotal)}%` }}
                />
              </div>
            </div>

            {/* SC + ST */}
            <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-900/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-sky-700 dark:text-sky-300">
                <span>SC + ST</span>
                <span className="px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/50 text-[10px] font-black tabular-nums">
                  {pct(scStTotal, grandTotal)}%
                </span>
              </div>
              <div className="text-2xl font-black text-sky-700 dark:text-sky-300 tabular-nums">
                {scStTotal}
              </div>
              <span className="block text-[11px] text-sky-800/80 dark:text-sky-300/80 tabular-nums">
                SC: {schoolTotals.sc?.total || 0} • ST: {schoolTotals.st?.total || 0}
              </span>
            </div>

            {/* VJNT + SBC + OBC */}
            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-900/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                <span>VJNT + SBC + OBC</span>
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/50 text-[10px] font-black tabular-nums">
                  {pct(obcGroupTotal, grandTotal)}%
                </span>
              </div>
              <div className="text-2xl font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                {obcGroupTotal}
              </div>
              <span className="block text-[11px] text-indigo-800/80 dark:text-indigo-300/80 tabular-nums">
                OBC: {schoolTotals.obc?.total || 0} • VJNT: {schoolTotals.ntvj?.total || 0} • SBC:{' '}
                {schoolTotals.sbc?.total || 0}
              </span>
            </div>

            {/* OPEN + Minority */}
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/60 shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-amber-700 dark:text-amber-300">
                <span>OPEN + {t('अल्पसंख्याक', 'Minority')}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/50 text-[10px] font-black tabular-nums">
                  {pct(openTotal, grandTotal)}%
                </span>
              </div>
              <div className="text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums">
                {openTotal}
              </div>
              <span className="block text-[11px] text-amber-800/80 dark:text-amber-300/80 tabular-nums">
                {t('अल्पसंख्याक (विशेष नोंद)', 'Minority (Note)')}: {minorityTotal}
              </span>
            </div>
          </div>
        )
      )}

      {/* Toolbar: View Switcher + Standard Filter + Search */}
      {!isLoading && data.length > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('register')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                {t('नोंदवही तक्ता', 'Official Register')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('analytics')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'analytics'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                {t('गोषवारा व विश्लेषण', 'Summary & Analytics')}
              </button>
            </div>

            {standards.length > 1 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedStd('ALL')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                    selectedStd === 'ALL'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t('सर्व', 'All')}
                </button>
                {standards.map((std) => (
                  <button
                    key={std}
                    type="button"
                    onClick={() => setSelectedStd(std)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      selectedStd === std
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {std}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('वर्ग किंवा शिक्षक शोधा...', 'Search class or teacher...')}
              className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Analytics / Summary View (hidden on print so PDF always outputs Official Register) */}
      {!isLoading && viewMode === 'analytics' && schoolTotals && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 print:hidden">
          {/* Category Distribution Bars */}
          <Card className="xl:col-span-5 p-5 border border-slate-200 dark:border-slate-800 space-y-4">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                {t('प्रवर्गनिहाय वितरण', 'Category-wise Distribution')}
              </h2>
              <p className="text-[11px] text-slate-500">
                {t('एकूण शाळेच्या पटसंख्येपैकी टक्केवारी', 'Percentage share of total school strength')}
              </p>
            </div>
            <div className="space-y-3">
              {CATEGORY_COLS.map((col) => {
                const st = schoolTotals[col.key] || { boys: 0, girls: 0, total: 0 };
                const share = pct(st.total, grandTotal);
                return (
                  <div key={col.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${col.badgeClass}`}>
                          {col.shortEn}
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                          {isMarathi ? col.fullMr : col.fullEn}
                        </span>
                      </div>
                      <span className="font-black text-slate-900 dark:text-white tabular-nums shrink-0">
                        {st.total}{' '}
                        <span className="text-[10px] font-semibold text-slate-500">({share}%)</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${col.barColor}`}
                        style={{ width: `${Math.min(100, share)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                      <span>
                        {t('मुले', 'Boys')}: {st.boys} • {t('मुली', 'Girls')}: {st.girls}
                      </span>
                      {col.key === 'minority' && (
                        <span className="italic text-amber-600 dark:text-amber-400">
                          {t('एकूण बेरजेत समाविष्ट नाही', 'Separate note')}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Clean Class-wise Snapshot Table */}
          <Card className="xl:col-span-7 overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  {t('वर्गनिहाय गोषवारा', 'Class-wise Snapshot')}
                </h2>
                <p className="text-[11px] text-slate-500">
                  {t('मुले / मुली प्रमाण आणि सर्वाधिक प्रवर्ग', 'Gender ratio and largest category per class')}
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                {filteredData.length} {t('वर्ग', 'classes')}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                  <tr>
                    <th className="py-2.5 px-4 text-left">{t('वर्ग', 'Class')}</th>
                    <th className="py-2.5 px-3 text-left">{t('वर्गशिक्षक', 'Class Teacher')}</th>
                    <th className="py-2.5 px-2 text-center">{t('मुले', 'B')}</th>
                    <th className="py-2.5 px-2 text-center">{t('मुली', 'G')}</th>
                    <th className="py-2.5 px-2 text-center">{t('एकूण', 'Total')}</th>
                    <th className="py-2.5 px-3 text-left w-32">{t('प्रमाण', 'Split')}</th>
                    <th className="py-2.5 px-3 text-right">{t('प्रमुख प्रवर्ग', 'Top Group')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredData.map((row) => {
                    const tot = row.grandTotal || 0;
                    const boysPct = pct(row.totalBoys || 0, tot);
                    const c = row.categories || {};
                    let topCat = null;
                    CATEGORY_COLS.slice(0, 6).forEach((col) => {
                      const val = c[col.key]?.total ?? (c[col.key]?.boys || 0) + (c[col.key]?.girls || 0);
                      if (!topCat || val > topCat.val) {
                        topCat = { col, val };
                      }
                    });
                    return (
                      <tr key={row.classId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-black text-slate-900 dark:text-white">
                          {row.displayName}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 truncate max-w-[140px]">
                          {row.classTeacher?.name || '-'}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
                          {row.totalBoys || 0}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-pink-700 dark:text-pink-300 tabular-nums">
                          {row.totalGirls || 0}
                        </td>
                        <td className="py-2.5 px-2 text-center font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                          {tot}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="h-2 w-full rounded-full bg-pink-100 dark:bg-pink-950/50 overflow-hidden flex">
                            <div className="h-full bg-blue-500" style={{ width: `${boysPct}%` }} />
                            <div className="h-full bg-pink-500" style={{ width: `${100 - boysPct}%` }} />
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          {topCat && topCat.val > 0 ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${topCat.col.badgeClass}`}
                            >
                              {topCat.col.shortEn}: {topCat.val}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Official Register Table (always printed in A4 landscape) */}
      {isLoading ? (
        <Card className="p-4">
          <TableSkeleton rows={8} cols={9} />
        </Card>
      ) : (
        <div className={viewMode === 'register' ? 'block' : 'hidden print:block'}>
          <Card className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-subtle">
            {filteredData.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {t('या शोध निकषासाठी कोणताही वर्ग आढळला नाही.', 'No classes match your current filter.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedStd('ALL');
                  }}
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  {t('फिल्टर काढा', 'Clear filters')}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="category-register-table w-full text-center text-[11px] border-collapse min-w-[1160px] tabular-nums">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-extrabold">
                      <th
                        rowSpan={2}
                        className="p-2.5 text-left w-24 border-r border-slate-300 dark:border-slate-700 sticky left-0 bg-slate-100 dark:bg-slate-800 z-10"
                      >
                        {t('वर्ग', 'Class')}
                      </th>
                      <th
                        rowSpan={2}
                        className="p-2.5 text-left w-32 border-r border-slate-300 dark:border-slate-700"
                      >
                        {t('वर्गशिक्षक', 'Teacher')}
                      </th>
                      {CATEGORY_COLS.map((c) => (
                        <th
                          key={c.key}
                          colSpan={3}
                          className={`p-2 border-r border-slate-300 dark:border-slate-700 ${c.headerBg}`}
                        >
                          {isMarathi ? `${c.shortMr} (${c.shortEn})` : c.shortEn}
                        </th>
                      ))}
                      <th
                        colSpan={3}
                        className="p-2 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200"
                      >
                        {t('एकूण (Total)', 'Total')}
                      </th>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-800/60 border-b-2 border-slate-300 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-400 font-bold">
                      {CATEGORY_COLS.map((c) => (
                        <React.Fragment key={`${c.key}-sub`}>
                          <th className={`p-1.5 border-r border-slate-200 dark:border-slate-700/60 ${c.subBg}`}>
                            {t('मुले', 'B')}
                          </th>
                          <th className={`p-1.5 border-r border-slate-200 dark:border-slate-700/60 ${c.subBg}`}>
                            {t('मुली', 'G')}
                          </th>
                          <th className={`p-1.5 border-r border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-black ${c.subBg}`}>
                            {t('ए.', 'T')}
                          </th>
                        </React.Fragment>
                      ))}
                      <th className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-blue-700 dark:text-blue-300 border-r border-emerald-200 dark:border-emerald-900">
                        {t('मुले', 'B')}
                      </th>
                      <th className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-pink-700 dark:text-pink-300 border-r border-emerald-200 dark:border-emerald-900">
                        {t('मुली', 'G')}
                      </th>
                      <th className="p-1.5 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-200 font-black">
                        {t('एकूण', 'Tot')}
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredData.map((row) => {
                      const c = row.categories || {};
                      return (
                        <tr
                          key={row.classId}
                          className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-2 text-left font-black text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700 sticky left-0 bg-white dark:bg-slate-900 z-10">
                            {row.displayName}
                          </td>
                          <td className="p-2 text-left text-slate-700 dark:text-slate-300 border-r border-slate-300 dark:border-slate-700 truncate max-w-[130px]">
                            {row.classTeacher?.shortName || row.classTeacher?.name || '-'}
                          </td>

                          {CATEGORY_COLS.map((col) => {
                            const b = c[col.key]?.boys || 0;
                            const g = c[col.key]?.girls || 0;
                            const tot = c[col.key]?.total ?? b + g;
                            return (
                              <React.Fragment key={`${row.classId}-${col.key}`}>
                                <td
                                  className={`p-1.5 border-r border-slate-100 dark:border-slate-800 ${
                                    b === 0
                                      ? 'text-slate-300 dark:text-slate-600'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {b}
                                </td>
                                <td
                                  className={`p-1.5 border-r border-slate-100 dark:border-slate-800 ${
                                    g === 0
                                      ? 'text-slate-300 dark:text-slate-600'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {g}
                                </td>
                                <td
                                  className={`p-1.5 font-extrabold border-r border-slate-300 dark:border-slate-700 ${col.subBg} ${
                                    tot === 0
                                      ? 'text-slate-300 dark:text-slate-600'
                                      : 'text-slate-900 dark:text-white'
                                  }`}
                                >
                                  {tot}
                                </td>
                              </React.Fragment>
                            );
                          })}

                          <td className="p-1.5 font-bold text-blue-700 dark:text-blue-300 border-r border-emerald-200 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-950/20">
                            {row.totalBoys || 0}
                          </td>
                          <td className="p-1.5 font-bold text-pink-700 dark:text-pink-300 border-r border-emerald-200 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-950/20">
                            {row.totalGirls || 0}
                          </td>
                          <td className="p-1.5 font-black text-emerald-800 dark:text-emerald-200 bg-emerald-100/60 dark:bg-emerald-900/30">
                            {row.grandTotal || 0}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  {schoolTotals && (
                    <tfoot>
                      <tr className="bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-400 dark:border-slate-600 font-black">
                        <td
                          colSpan={2}
                          className="p-2.5 text-left text-slate-900 dark:text-white border-r border-slate-300 dark:border-slate-700 sticky left-0 bg-slate-100 dark:bg-slate-800 z-10"
                        >
                          {t('शाळा एकूण (School Total)', 'School Total')}
                        </td>
                        {CATEGORY_COLS.map((col) => {
                          const st = schoolTotals[col.key] || { boys: 0, girls: 0, total: 0 };
                          return (
                            <React.Fragment key={`tot-${col.key}`}>
                              <td className="p-1.5 border-r border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-300">
                                {st.boys || 0}
                              </td>
                              <td className="p-1.5 border-r border-slate-200 dark:border-slate-700 text-pink-700 dark:text-pink-300">
                                {st.girls || 0}
                              </td>
                              <td className={`p-1.5 border-r border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white ${col.headerBg}`}>
                                {st.total || 0}
                              </td>
                            </React.Fragment>
                          );
                        })}
                        <td className="p-1.5 border-r border-emerald-200 dark:border-emerald-900 text-blue-800 dark:text-blue-300 bg-emerald-100 dark:bg-emerald-950">
                          {schoolTotals.totalBoys || 0}
                        </td>
                        <td className="p-1.5 border-r border-emerald-200 dark:border-emerald-900 text-pink-800 dark:text-pink-300 bg-emerald-100 dark:bg-emerald-950">
                          {schoolTotals.totalGirls || 0}
                        </td>
                        <td className="p-1.5 text-emerald-900 dark:text-emerald-200 bg-emerald-200 dark:bg-emerald-900/60">
                          {schoolTotals.grandTotal || 0}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </Card>

          {/* Subtle Register Note */}
          <div className="mt-2.5 flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              {t(
                'टीप: अल्पसंख्याक (Minority) विद्यार्थ्यांची संख्या ही केवळ शासकीय अहवालासाठी विशेष नोंद असून ती एकूण पटसंख्येमध्ये (Grand Total) पुन्हा मोजली जात नाही.',
                'Note: Minority count is recorded separately for official reporting and is not double-counted in the Grand Total.'
              )}
            </span>
          </div>

          {/* Print-only Official Signature Block */}
          <div className="hidden print:grid grid-cols-3 gap-8 pt-10 px-6 text-[10px] font-bold text-slate-800">
            <div className="text-center border-t border-slate-500 pt-1">
              लिपिक / Clerk
            </div>
            <div className="text-center border-t border-slate-500 pt-1">
              पर्यवेक्षक / Supervisor
            </div>
            <div className="text-center border-t border-slate-500 pt-1">
              मुख्याध्यापक / Principal
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

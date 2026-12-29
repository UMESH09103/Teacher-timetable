import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp, printReportPdf } from '../../utils/shareUtils';
import { ACADEMIC_MONTHS, getCurrentMonthLabel } from '../../constants';
import {
  Save,
  FileSpreadsheet,
  Printer,
  Share2,
  Layers,
  Users,
  Info,
  Minus,
  Plus,
  LayoutGrid,
  Table2,
  School
} from 'lucide-react';
import api from '../../services/api';

const MAIN_CATEGORIES = [
  {
    key: 'sc',
    shortEn: 'SC',
    labelMr: 'अ.जा. (SC)',
    fullMr: 'अनुसूचित जाती',
    fullEn: 'Scheduled Caste',
    accentBorder: 'border-sky-200 dark:border-sky-900/60',
    headerBg: 'bg-sky-50/80 dark:bg-sky-950/40',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
    barColor: 'bg-sky-500'
  },
  {
    key: 'st',
    shortEn: 'ST',
    labelMr: 'अ.ज. (ST)',
    fullMr: 'अनुसूचित जमाती',
    fullEn: 'Scheduled Tribe',
    accentBorder: 'border-teal-200 dark:border-teal-900/60',
    headerBg: 'bg-teal-50/80 dark:bg-teal-950/40',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200',
    barColor: 'bg-teal-500'
  },
  {
    key: 'ntvj',
    shortEn: 'VJNT',
    labelMr: 'वि.जा./भ.ज. (VJNT)',
    fullMr: 'विमुक्त जाती / भटक्या जमाती',
    fullEn: 'VJNT / Nomadic Tribes',
    accentBorder: 'border-violet-200 dark:border-violet-900/60',
    headerBg: 'bg-violet-50/80 dark:bg-violet-950/40',
    badgeClass: 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200',
    barColor: 'bg-violet-500'
  },
  {
    key: 'sbc',
    shortEn: 'SBC',
    labelMr: 'वि.मा.प्र. (SBC)',
    fullMr: 'विशेष मागास प्रवर्ग',
    fullEn: 'Special Backward Class',
    accentBorder: 'border-fuchsia-200 dark:border-fuchsia-900/60',
    headerBg: 'bg-fuchsia-50/80 dark:bg-fuchsia-950/40',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/60 dark:text-fuchsia-200',
    barColor: 'bg-fuchsia-500'
  },
  {
    key: 'obc',
    shortEn: 'OBC',
    labelMr: 'इ.मा.व. (OBC)',
    fullMr: 'इतर मागासवर्ग',
    fullEn: 'Other Backward Class',
    accentBorder: 'border-indigo-200 dark:border-indigo-900/60',
    headerBg: 'bg-indigo-50/80 dark:bg-indigo-950/40',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200',
    barColor: 'bg-indigo-500'
  },
  {
    key: 'open',
    shortEn: 'OPEN',
    labelMr: 'खुला (OPEN)',
    fullMr: 'खुला प्रवर्ग',
    fullEn: 'General / Open',
    accentBorder: 'border-emerald-200 dark:border-emerald-900/60',
    headerBg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
    barColor: 'bg-emerald-500'
  }
];

const MINORITY_CATEGORY = {
  key: 'minority',
  shortEn: 'Minority',
  labelMr: 'अल्पसंख्याक (Minority)',
  fullMr: 'अल्पसंख्याक विद्यार्थी (विशेष नोंद)',
  fullEn: 'Religious Minority (Separate Note)',
  badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
  barColor: 'bg-amber-500'
};

const ALL_CATEGORIES = [...MAIN_CATEGORIES, MINORITY_CATEGORY];

const EMPTY_DATA = {
  sc: { boys: 0, girls: 0 },
  st: { boys: 0, girls: 0 },
  ntvj: { boys: 0, girls: 0 },
  sbc: { boys: 0, girls: 0 },
  obc: { boys: 0, girls: 0 },
  open: { boys: 0, girls: 0 },
  minority: { boys: 0, girls: 0 }
};

const pct = (part, whole) => {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
};

export const TeacherCategoryStrength = () => {
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  const [month, setMonth] = useState(() => getCurrentMonthLabel());
  const [classInfo, setClassInfo] = useState(null);
  const [categoriesData, setCategoriesData] = useState(EMPTY_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState('entry'); // 'entry' | 'table'

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/category-strength/my-class?month=${encodeURIComponent(month)}`)
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setClassInfo(res.data.classInfo);
        const cats = res.data.data?.categories || {};
        const formatted = {};
        ALL_CATEGORIES.forEach((c) => {
          formatted[c.key] = {
            boys: cats[c.key]?.boys || 0,
            girls: cats[c.key]?.girls || 0
          };
        });
        setCategoriesData(formatted);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('प्रवर्गनिहाय पटसंख्या लोड करण्यात अयशस्वी', 'Failed to load category strength data'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, error, t]);

  const handleMonthChange = (nextMonth) => {
    if (nextMonth === month) return;
    setIsLoading(true);
    setMonth(nextMonth);
  };

  const handleInputChange = (categoryKey, field, val) => {
    const num = Math.max(0, parseInt(val, 10) || 0);
    setCategoriesData((prev) => ({
      ...prev,
      [categoryKey]: {
        ...prev[categoryKey],
        [field]: num
      }
    }));
  };

  const handleStep = (categoryKey, field, delta) => {
    setCategoriesData((prev) => {
      const current = prev[categoryKey]?.[field] || 0;
      const next = Math.max(0, current + delta);
      return {
        ...prev,
        [categoryKey]: {
          ...prev[categoryKey],
          [field]: next
        }
      };
    });
  };

  // Live totals (main categories only; minority is tracked separately)
  let totalBoys = 0;
  let totalGirls = 0;
  MAIN_CATEGORIES.forEach((cat) => {
    totalBoys += categoriesData[cat.key]?.boys || 0;
    totalGirls += categoriesData[cat.key]?.girls || 0;
  });
  const grandTotal = totalBoys + totalGirls;
  const minorityBoys = categoriesData.minority?.boys || 0;
  const minorityGirls = categoriesData.minority?.girls || 0;
  const minorityTotal = minorityBoys + minorityGirls;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!classInfo?.classId) return;

    setIsSubmitting(true);
    try {
      const res = await api.post('/category-strength/my-class', {
        classId: classInfo.classId,
        month,
        categories: categoriesData
      });

      if (res.data.success) {
        success(t('प्रवर्गनिहाय पटसंख्या यशस्वीरित्या जतन केली.', 'Category strength updated successfully.'));
      }
    } catch (err) {
      error(err.response?.data?.message || t('माहिती जतन करण्यात अयशस्वी', 'Failed to save category strength'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportExcel = () => {
    const rows = [
      ['क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित'],
      ['माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक'],
      [
        `प्रवर्गनिहाय विद्यार्थी पटसंख्या • वर्ग: ${classInfo?.displayName || '-'} • वर्गशिक्षक: ${
          classInfo?.classTeacherName || '-'
        } • महिना: ${month}`
      ],
      [],
      ['क्र.', 'सामाजिक प्रवर्ग', 'मुले (Boys)', 'मुली (Girls)', 'एकूण (Total)', 'टक्केवारी (%)']
    ];

    ALL_CATEGORIES.forEach((cat, idx) => {
      const b = categoriesData[cat.key]?.boys || 0;
      const g = categoriesData[cat.key]?.girls || 0;
      const tot = b + g;
      rows.push([
        idx + 1,
        `${cat.fullMr} (${cat.shortEn})${cat.key === 'minority' ? ' - विशेष नोंद' : ''}`,
        b,
        g,
        tot,
        `${pct(tot, grandTotal)}%`
      ]);
    });

    rows.push(['', 'एकूण मुख्य प्रवर्ग पटसंख्या (Grand Total)', totalBoys, totalGirls, grandTotal, '100%']);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 5 } }
    ];
    ws['!cols'] = [{ wch: 6 }, { wch: 36 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Category Strength');
    const safeClass = (classInfo?.displayName || 'Class').replace(/\s+/g, '_');
    XLSX.writeFile(wb, `Category_Strength_${safeClass}_${month.replace(/\s+/g, '_')}.xlsx`);
    success(t('एक्सेल फाईल यशस्वीरित्या डाउनलोड झाली.', 'Excel file downloaded successfully.'));
  };

  const handleShareWhatsApp = () => {
    shareOnWhatsApp(
      `📋 *प्रवर्गनिहाय पटसंख्या (${classInfo?.displayName || 'Class'})*\n` +
        `महिना: ${month}\n` +
        `वर्गशिक्षक: ${classInfo?.classTeacherName || '-'}\n\n` +
        `एकूण पटसंख्या: *${grandTotal}* (मुले: ${totalBoys}, मुली: ${totalGirls})\n` +
        `SC: ${(categoriesData.sc?.boys || 0) + (categoriesData.sc?.girls || 0)} | ST: ${
          (categoriesData.st?.boys || 0) + (categoriesData.st?.girls || 0)
        }\n` +
        `VJNT: ${(categoriesData.ntvj?.boys || 0) + (categoriesData.ntvj?.girls || 0)} | SBC: ${
          (categoriesData.sbc?.boys || 0) + (categoriesData.sbc?.girls || 0)
        } | OBC: ${(categoriesData.obc?.boys || 0) + (categoriesData.obc?.girls || 0)}\n` +
        `OPEN: ${(categoriesData.open?.boys || 0) + (categoriesData.open?.girls || 0)}\n` +
        `Minority (विशेष नोंद): ${minorityTotal}`
    );
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Executive Dark Hero Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4 print:hidden">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              {t('शासकीय पटसंख्या नोंदवही', 'SOCIAL CATEGORY REGISTER')}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/15 border border-amber-400/30 text-amber-300">
              {month}
            </span>
            {classInfo?.displayName && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-400/15 border border-emerald-400/30 text-emerald-300">
                {classInfo.displayName}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('प्रवर्गनिहाय विद्यार्थी पटसंख्या', 'Category-wise Student Strength')}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {t(
              'शालेय पोषण आहार, सरल प्रणाली व शासकीय अहवालासाठी आपल्या वर्गाची सामाजिक प्रवर्ग पटसंख्या सोप्या पद्धतीने नोंदवा.',
              'Enter your class social category counts with quick steppers; totals sync directly to the Principal register.'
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
            onClick={() =>
              printReportPdf(
                `Category_Strength_${(classInfo?.displayName || 'Class').replace(/\s+/g, '_')}_${month.replace(
                  /\s+/g,
                  '_'
                )}`
              )
            }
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

      {/* Print-only Class Register Header */}
      <div className="hidden print:flex items-center justify-between text-[11px] font-bold text-slate-900 border-b border-slate-400 pb-1">
        <span>
          प्रवर्गनिहाय विद्यार्थी पटसंख्या • वर्ग: {classInfo?.displayName || '-'} • वर्गशिक्षक:{' '}
          {classInfo?.classTeacherName || '-'}
        </span>
        <span>महिना / Month: {month}</span>
      </div>

      {/* 4 Live KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print:grid-cols-4 print:gap-2">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{t('वर्ग व तुकडी', 'Class & Section')}</span>
            <School className="w-4 h-4 text-indigo-600 print:hidden" />
          </div>
          <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 truncate">
            {classInfo?.displayName || '-'}
          </div>
          <span className="block text-[11px] text-slate-500 truncate">
            {t('वर्गशिक्षक', 'Teacher')}: {classInfo?.classTeacherName || '-'}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-blue-700 dark:text-blue-300">
            <span>{t('एकूण मुले', 'Total Boys')}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/50 text-[10px] font-black tabular-nums">
              {pct(totalBoys, grandTotal)}%
            </span>
          </div>
          <div className="text-2xl font-black text-blue-700 dark:text-blue-300 tabular-nums">
            {totalBoys}
          </div>
          <span className="block text-[11px] text-blue-800/80 dark:text-blue-300/80">
            {t('सर्व मुख्य प्रवर्ग मिळून', 'Across 6 main categories')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-pink-50/70 dark:bg-pink-950/25 border border-pink-200 dark:border-pink-900/60 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-pink-700 dark:text-pink-300">
            <span>{t('एकूण मुली', 'Total Girls')}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-pink-100 dark:bg-pink-900/50 text-[10px] font-black tabular-nums">
              {pct(totalGirls, grandTotal)}%
            </span>
          </div>
          <div className="text-2xl font-black text-pink-700 dark:text-pink-300 tabular-nums">
            {totalGirls}
          </div>
          <span className="block text-[11px] text-pink-800/80 dark:text-pink-300/80">
            {t('सर्व मुख्य प्रवर्ग मिळून', 'Across 6 main categories')}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <span>{t('एकूण पटसंख्या', 'Grand Total')}</span>
            <Users className="w-4 h-4 text-emerald-600 print:hidden" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
              {grandTotal}
            </div>
            <span className="text-[11px] font-semibold text-emerald-800/80 dark:text-emerald-300/80 tabular-nums">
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
      </div>

      {/* View Switcher Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setViewMode('entry')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'entry'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            {t('पटसंख्या नोंद (Cards)', 'Entry Cards')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'table'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            {t('नोंदवही तक्ता (Table)', 'Register Table')}
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-500">
          {t('अल्पसंख्याक (विशेष नोंद):', 'Minority (Note):')}{' '}
          <strong className="text-amber-600 dark:text-amber-400 tabular-nums">{minorityTotal}</strong>
        </span>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 print:hidden">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Interactive Cards Entry View (hidden on print) */}
          {viewMode === 'entry' && (
            <div className="space-y-4 print:hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {MAIN_CATEGORIES.map((cat) => {
                  const b = categoriesData[cat.key]?.boys || 0;
                  const g = categoriesData[cat.key]?.girls || 0;
                  const rowTotal = b + g;
                  const share = pct(rowTotal, grandTotal);

                  return (
                    <div
                      key={cat.key}
                      className={`rounded-2xl bg-white dark:bg-slate-900 border ${cat.accentBorder} shadow-xs overflow-hidden transition-all hover:shadow-md`}
                    >
                      <div className={`px-4 py-3 flex items-center justify-between gap-2 ${cat.headerBg} border-b border-slate-100 dark:border-slate-800`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${cat.badgeClass}`}>
                              {cat.shortEn}
                            </span>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                              {isMarathi ? cat.fullMr : cat.fullEn}
                            </h3>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-lg font-black text-slate-900 dark:text-white tabular-nums leading-none">
                            {rowTotal}
                          </div>
                          <div className="text-[10px] font-bold text-slate-500 tabular-nums mt-0.5">
                            {share}%
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        {/* Boys & Girls Steppers */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-extrabold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                              {t('मुले (Boys)', 'Boys')}
                            </label>
                            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleStep(cat.key, 'boys', -1)}
                                className="p-2 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 transition-colors"
                                aria-label={`Decrease ${cat.shortEn} boys`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={b}
                                onChange={(e) => handleInputChange(cat.key, 'boys', e.target.value)}
                                className="w-full py-1.5 text-center font-black text-sm bg-transparent text-blue-700 dark:text-blue-300 focus:outline-none tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => handleStep(cat.key, 'boys', 1)}
                                className="p-2 text-slate-500 hover:bg-blue-100 dark:hover:bg-blue-900/40 hover:text-blue-700 transition-colors"
                                aria-label={`Increase ${cat.shortEn} boys`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-extrabold uppercase tracking-wide text-pink-600 dark:text-pink-400">
                              {t('मुली (Girls)', 'Girls')}
                            </label>
                            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleStep(cat.key, 'girls', -1)}
                                className="p-2 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-900 transition-colors"
                                aria-label={`Decrease ${cat.shortEn} girls`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                min="0"
                                value={g}
                                onChange={(e) => handleInputChange(cat.key, 'girls', e.target.value)}
                                className="w-full py-1.5 text-center font-black text-sm bg-transparent text-pink-700 dark:text-pink-300 focus:outline-none tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => handleStep(cat.key, 'girls', 1)}
                                className="p-2 text-slate-500 hover:bg-pink-100 dark:hover:bg-pink-900/40 hover:text-pink-700 transition-colors"
                                aria-label={`Increase ${cat.shortEn} girls`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Share progress bar */}
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${cat.barColor}`}
                            style={{ width: `${Math.min(100, share)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Separate Minority Card */}
              <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/60 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${MINORITY_CATEGORY.badgeClass}`}>
                      Minority
                    </span>
                    <h3 className="text-sm font-black text-amber-900 dark:text-amber-200">
                      {t('अल्पसंख्याक विद्यार्थी (विशेष नोंद)', 'Minority Students (Separate Note)')}
                    </h3>
                  </div>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    {t(
                      'ही संख्या एकूण पटसंख्येमध्ये (Grand Total) पुन्हा मोजली जात नाही.',
                      'This count is recorded separately and is not double-counted in the Grand Total.'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 overflow-hidden w-36">
                    <button
                      type="button"
                      onClick={() => handleStep('minority', 'boys', -1)}
                      className="p-2 text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                      aria-label="Decrease Minority boys"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={minorityBoys}
                      onChange={(e) => handleInputChange('minority', 'boys', e.target.value)}
                      className="w-full py-1.5 text-center font-black text-sm bg-transparent text-blue-700 dark:text-blue-300 focus:outline-none tabular-nums"
                      aria-label="Minority boys"
                    />
                    <button
                      type="button"
                      onClick={() => handleStep('minority', 'boys', 1)}
                      className="p-2 text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                      aria-label="Increase Minority boys"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 overflow-hidden w-36">
                    <button
                      type="button"
                      onClick={() => handleStep('minority', 'girls', -1)}
                      className="p-2 text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                      aria-label="Decrease Minority girls"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={minorityGirls}
                      onChange={(e) => handleInputChange('minority', 'girls', e.target.value)}
                      className="w-full py-1.5 text-center font-black text-sm bg-transparent text-pink-700 dark:text-pink-300 focus:outline-none tabular-nums"
                      aria-label="Minority girls"
                    />
                    <button
                      type="button"
                      onClick={() => handleStep('minority', 'girls', 1)}
                      className="p-2 text-slate-500 hover:bg-amber-100 dark:hover:bg-amber-900/40"
                      aria-label="Increase Minority girls"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="px-3.5 py-2 rounded-xl bg-amber-200/70 dark:bg-amber-900/50 text-amber-950 dark:text-amber-100 text-xs font-black tabular-nums">
                    {t('एकूण', 'Total')}: {minorityTotal}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Register Table View (always shown on print) */}
          <div className={viewMode === 'table' ? 'block' : 'hidden print:block'}>
            <Card className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-subtle">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 border-b-2 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-extrabold">
                      <th className="p-3.5 w-12 text-center">{t('क्र.', '#')}</th>
                      <th className="p-3.5">{t('सामाजिक प्रवर्ग', 'Social Category')}</th>
                      <th className="p-3.5 text-center w-32">{t('मुले (Boys)', 'Boys')}</th>
                      <th className="p-3.5 text-center w-32">{t('मुली (Girls)', 'Girls')}</th>
                      <th className="p-3.5 text-center w-28">{t('एकूण (Total)', 'Total')}</th>
                      <th className="p-3.5 text-center w-28">{t('टक्केवारी', 'Share')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ALL_CATEGORIES.map((cat, idx) => {
                      const b = categoriesData[cat.key]?.boys || 0;
                      const g = categoriesData[cat.key]?.girls || 0;
                      const rowTotal = b + g;
                      const share = pct(rowTotal, grandTotal);

                      return (
                        <tr
                          key={cat.key}
                          className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/30 ${
                            cat.key === 'minority' ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''
                          }`}
                        >
                          <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${cat.badgeClass}`}>
                                {cat.shortEn}
                              </span>
                              <span className="font-extrabold text-slate-900 dark:text-white">
                                {isMarathi ? cat.fullMr : cat.fullEn}
                              </span>
                              {cat.key === 'minority' && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                  ({t('विशेष नोंद', 'Separate')})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <input
                              type="number"
                              min="0"
                              value={b}
                              onChange={(e) => handleInputChange(cat.key, 'boys', e.target.value)}
                              className="w-20 px-2 py-1 text-center font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-blue-700 dark:text-blue-300 print:border-0"
                            />
                          </td>
                          <td className="p-3 text-center">
                            <input
                              type="number"
                              min="0"
                              value={g}
                              onChange={(e) => handleInputChange(cat.key, 'girls', e.target.value)}
                              className="w-20 px-2 py-1 text-center font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-pink-700 dark:text-pink-300 print:border-0"
                            />
                          </td>
                          <td className="p-3 text-center font-black text-slate-900 dark:text-white">
                            {rowTotal}
                          </td>
                          <td className="p-3 text-center font-bold text-slate-600 dark:text-slate-300">
                            {cat.key === 'minority' ? '-' : `${share}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 dark:bg-emerald-950/40 border-t-2 border-emerald-300 dark:border-emerald-800 font-black text-sm">
                      <td colSpan={2} className="p-3.5 text-slate-900 dark:text-white">
                        {t('एकूण मुख्य प्रवर्ग पटसंख्या (Grand Total)', 'Grand Total (Main Categories)')}
                      </td>
                      <td className="p-3.5 text-center text-blue-700 dark:text-blue-300">{totalBoys}</td>
                      <td className="p-3.5 text-center text-pink-700 dark:text-pink-300">{totalGirls}</td>
                      <td className="p-3.5 text-center text-emerald-700 dark:text-emerald-300">{grandTotal}</td>
                      <td className="p-3.5 text-center text-emerald-700 dark:text-emerald-300">100%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Card>
          </div>

          {/* Print-only Signature Block */}
          <div className="hidden print:grid grid-cols-2 gap-12 pt-12 px-8 text-[11px] font-bold text-slate-800">
            <div className="text-center border-t border-slate-500 pt-1">
              वर्गशिक्षक / Class Teacher ({classInfo?.classTeacherName || '-'})
            </div>
            <div className="text-center border-t border-slate-500 pt-1">
              मुख्याध्यापक / Principal
            </div>
          </div>

          {/* Save Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs print:hidden">
            <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {t('एकूण पटसंख्या:', 'Live Grand Total:')}{' '}
                  <span className="text-emerald-600 dark:text-emerald-400">{grandTotal}</span> ({t('मुले', 'B')}:{' '}
                  {totalBoys} + {t('मुली', 'G')}: {totalGirls})
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {t(
                    'जतन केल्यानंतर ही माहिती मुख्याध्यापक यांच्या एकत्रित शासकीय नोंदवहीत थेट अद्ययावत होईल.',
                    'Saved counts sync directly into the Principal consolidated category register.'
                  )}
                </p>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              leftIcon={<Save className="w-4 h-4" />}
              className="shrink-0"
            >
              {t('पटसंख्या जतन करा', 'Save Category Strength')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};

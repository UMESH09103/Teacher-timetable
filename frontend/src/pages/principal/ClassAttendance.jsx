import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { CardSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserAvatar } from '../../components/common/UserAvatar';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { sortClassesAsc } from '../../utils/sortUtils';
import {
  Users,
  CheckCircle2,
  Clock,
  School,
  UserCheck,
  TrendingUp,
  Eye,
  RefreshCw,
  Phone,
  Search,
  UserX,
  FileSpreadsheet,
  GraduationCap,
  Download,
  Printer,
  FileText,
  ChevronDown,
  LayoutGrid,
  List,
  Share2,
  Check
} from 'lucide-react';
import api from '../../services/api';

const STANDARDS = ['all', '5', '6', '7', '8', '9', '10'];

const formatRoom = (room, isMarathi) => {
  if (!room) return isMarathi ? 'नियमित वर्गखोली' : 'Standard Class';
  const clean = String(room).trim();
  return /^room\s*/i.test(clean) ? clean : `Room ${clean}`;
};

const getRateColors = (pct) => {
  if (pct >= 90) {
    return {
      text: 'text-emerald-600 dark:text-emerald-400',
      bar: 'bg-emerald-500',
      chip: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
    };
  }
  if (pct >= 75) {
    return {
      text: 'text-blue-600 dark:text-blue-400',
      bar: 'bg-blue-500',
      chip: 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/70'
    };
  }
  return {
    text: 'text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
    chip: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
  };
};

export const ClassAttendance = () => {
  const { error, success } = useToast();
  const { isMarathi, t } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [standardFilter, setStandardFilter] = useState('all');
  const [divisionFilter, setDivisionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'submitted' | 'pending'
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const [searchQuery, setSearchQuery] = useState('');
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [classSummary, setClassSummary] = useState([]);
  const [inspectClass, setInspectClass] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = { date: selectedDate };
    if (standardFilter !== 'all') params.standard = standardFilter;
    if (divisionFilter !== 'all') params.division = divisionFilter;

    api
      .get('/attendance/class-summary', { params })
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setMetrics(res.data.metrics);
        setClassSummary(sortClassesAsc(res.data.data));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('उपस्थिती माहिती लोड करण्यात अयशस्वी', 'Failed to load class attendance breakdown'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedDate, standardFilter, divisionFilter, refreshTick, error, t]);

  const handleTriggerRefresh = () => {
    setIsLoading(true);
    setRefreshTick((n) => n + 1);
  };

  const handleDateChange = (nextDate) => {
    if (!nextDate || nextDate === selectedDate) return;
    setIsLoading(true);
    setSelectedDate(nextDate);
  };

  const filteredSummary = useMemo(() => {
    return classSummary.filter((cls) => {
      if (statusFilter === 'submitted' && !cls.isSubmitted) return false;
      if (statusFilter === 'pending' && cls.isSubmitted) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        cls.displayName?.toLowerCase().includes(q) ||
        cls.classTeacher?.name?.toLowerCase().includes(q) ||
        cls.roomNumber?.toLowerCase().includes(q)
      );
    });
  }, [classSummary, statusFilter, searchQuery]);

  const submittedCount = classSummary.filter((c) => c.isSubmitted).length;
  const pendingCount = classSummary.length - submittedCount;

  const boysPresentTotal = metrics?.totalBoysPresent ?? metrics?.boysPresent ?? 0;
  const girlsPresentTotal = metrics?.totalGirlsPresent ?? metrics?.girlsPresent ?? 0;
  const boysAbsentTotal = metrics?.totalBoysAbsent ?? 0;
  const girlsAbsentTotal = metrics?.totalGirlsAbsent ?? 0;

  const handleExportExcel = () => {
    if (!filteredSummary.length) {
      error(t('डाउनलोड करण्यासाठी उपस्थिती माहिती उपलब्ध नाही', 'No attendance data available to export'));
      return;
    }

    const rows = [
      ['क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित'],
      ['माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक'],
      [`वर्गनिहाय दैनिक विद्यार्थी उपस्थिती अहवाल • दिनांक: ${selectedDate}`],
      []
    ];

    if (metrics) {
      rows.push([
        `एकूण पटसंख्या: ${metrics.totalEnrolled}`,
        `एकूण हजर: ${metrics.totalPresent}`,
        `एकूण गैरहजर: ${metrics.totalAbsent}`,
        `सरासरी उपस्थिती: ${metrics.overallPercentage}%`,
        `नोंदवलेले वर्ग: ${metrics.submittedClasses}/${metrics.totalClasses}`
      ]);
      rows.push([]);
    }

    rows.push([
      'अ.क्र.',
      'वर्ग व तुकडी',
      'वर्गखोली',
      'वर्गशिक्षक',
      'स्थिती',
      'मुले हजर',
      'मुले एकूण',
      'मुली हजर',
      'मुली एकूण',
      'एकूण हजर',
      'एकूण गैरहजर',
      'एकूण पटसंख्या',
      'उपस्थिती %',
      'शेरा'
    ]);

    filteredSummary.forEach((cls, idx) => {
      rows.push([
        idx + 1,
        cls.displayName || `${cls.className}-${cls.division}`,
        formatRoom(cls.roomNumber, isMarathi),
        cls.classTeacher?.name || '-',
        cls.isSubmitted ? 'Submitted' : 'Pending',
        cls.isSubmitted ? cls.boysPresent : 0,
        cls.totalBoys || 0,
        cls.isSubmitted ? cls.girlsPresent : 0,
        cls.totalGirls || 0,
        cls.isSubmitted ? cls.totalPresent : 0,
        cls.isSubmitted ? cls.totalAbsent : 0,
        cls.totalStudents || 0,
        cls.isSubmitted ? `${cls.percentage}%` : '0%',
        cls.remarks || '-'
      ]);
    });

    exportRowsToExcel(rows, `Class_Attendance_${selectedDate}.xlsx`, 'Class Attendance');
    success(t('एक्सेल फाईल डाउनलोड झाली.', 'Attendance Excel downloaded.'));
  };

  const handleExportCSV = () => {
    if (!filteredSummary.length) {
      error(t('माहिती उपलब्ध नाही', 'No data to export'));
      return;
    }

    const headers = [
      'Sr No',
      'Class',
      'Room',
      'Class Teacher',
      'Status',
      'Boys Present',
      'Boys Total',
      'Girls Present',
      'Girls Total',
      'Total Present',
      'Total Absent',
      'Total Enrolled',
      'Attendance %',
      'Remarks'
    ];
    const csvRows = [headers.join(',')];

    filteredSummary.forEach((cls, idx) => {
      csvRows.push(
        [
          idx + 1,
          `"${cls.displayName || `${cls.className}-${cls.division}`}"`,
          `"${formatRoom(cls.roomNumber, isMarathi)}"`,
          `"${cls.classTeacher?.name || ''}"`,
          cls.isSubmitted ? 'Submitted' : 'Pending',
          cls.isSubmitted ? cls.boysPresent : 0,
          cls.totalBoys || 0,
          cls.isSubmitted ? cls.girlsPresent : 0,
          cls.totalGirls || 0,
          cls.isSubmitted ? cls.totalPresent : 0,
          cls.isSubmitted ? cls.totalAbsent : 0,
          cls.totalStudents || 0,
          `"${cls.isSubmitted ? cls.percentage : 0}%"`,
          `"${cls.remarks || ''}"`
        ].join(',')
      );
    });

    const blob = new Blob([`\uFEFF${csvRows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Class_Attendance_${selectedDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    success(t('CSV फाईल डाउनलोड झाली.', 'Attendance CSV downloaded.'));
  };

  const handleExportSingleClass = (cls) => {
    if (!cls) return;
    const rows = [
      ['क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित'],
      ['माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक'],
      [`वर्ग उपस्थिती अहवाल • वर्ग: ${cls.displayName} • दिनांक: ${selectedDate}`],
      [],
      ['वर्गशिक्षक:', cls.classTeacher?.name || '-'],
      ['वर्गखोली:', formatRoom(cls.roomNumber, isMarathi)],
      ['उपस्थिती टक्केवारी:', `${cls.percentage}%`],
      [],
      ['प्रकार', 'हजर', 'एकूण', 'गैरहजर'],
      ['मुले (Boys)', cls.boysPresent, cls.totalBoys, cls.boysAbsent],
      ['मुली (Girls)', cls.girlsPresent, cls.totalGirls, cls.girlsAbsent],
      ['एकूण विद्यार्थी', cls.totalPresent, cls.totalStudents, cls.totalAbsent],
      [],
      ['शेरा:', cls.remarks || 'काही नाही']
    ];
    exportRowsToExcel(rows, `Attendance_${cls.className}_${cls.division}_${selectedDate}.xlsx`, `${cls.className}-${cls.division}`);
    success(t('वर्गाचे हजेरी पत्रक डाउनलोड झाले.', 'Class attendance sheet downloaded.'));
  };

  const handleShareWhatsAppSummary = () => {
    if (!metrics) return;
    const pendingNames = classSummary
      .filter((c) => !c.isSubmitted)
      .map((c) => c.displayName || `${c.className}-${c.division}`)
      .join(', ');

    shareOnWhatsApp(
      `📊 *दैनिक विद्यार्थी उपस्थिती अहवाल (${selectedDate})*\n` +
        `एकूण पटसंख्या: ${metrics.totalEnrolled}\n` +
        `उपस्थित: ${metrics.totalPresent} (${metrics.overallPercentage}%)\n` +
        `मुले: ${boysPresentTotal}/${metrics.totalBoysEnrolled || 0} | मुली: ${girlsPresentTotal}/${metrics.totalGirlsEnrolled || 0}\n` +
        `गैरहजर: ${metrics.totalAbsent}\n` +
        `हजेरी पूर्ण वर्ग: ${metrics.submittedClasses}/${metrics.totalClasses}` +
        (pendingNames ? `\nप्रलंबित वर्ग: ${pendingNames}` : '\n✅ सर्व वर्गांची हजेरी पूर्ण झाली आहे.')
    );
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* 1. CLEAN HEADER BAR */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              {t('विद्यार्थी उपस्थिती कक्ष', 'STUDENT ATTENDANCE')}
            </span>
            <span className="text-[11px] font-mono text-indigo-200/90">{selectedDate}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('वर्गनिहाय दैनिक विद्यार्थी उपस्थिती', 'Class-wise Student Attendance')}
          </h1>
          <p className="text-xs text-slate-300">
            {t(
              'इयत्ता ५ वी ते १० वी सर्व वर्गांची हजेरी सोप्या कार्ड किंवा तक्ता स्वरूपात पहा.',
              'Monitor daily attendance for Standards 5th–10th in an easy card or table view.'
            )}
          </p>
        </div>

        {/* Date & Actions */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-xs">
            <button
              type="button"
              onClick={() => handleDateChange(todayStr)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedDate === todayStr ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {t('आज', 'Today')}
            </button>
            <button
              type="button"
              onClick={() => handleDateChange(yesterdayStr)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                selectedDate === yesterdayStr ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {t('काल', 'Yesterday')}
            </button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            aria-label="Attendance date"
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-semibold [color-scheme:dark]"
          />

          <button
            type="button"
            onClick={handleTriggerRefresh}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all"
            title={t('रिफ्रेश करा', 'Refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <Button
            variant="success"
            size="sm"
            leftIcon={<Share2 className="w-3.5 h-3.5" />}
            onClick={handleShareWhatsAppSummary}
          >
            WhatsApp
          </Button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDownloadMenuOpen((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('डाउनलोड', 'Export')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isDownloadMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isDownloadMenuOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setIsDownloadMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-56 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDownloadMenuOpen(false);
                      handleExportExcel();
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDownloadMenuOpen(false);
                      handleExportCSV();
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    CSV (.csv)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDownloadMenuOpen(false);
                      printReportPdf(`Class_Attendance_${selectedDate}`);
                    }}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
                  >
                    <Printer className="w-4 h-4 text-purple-600" />
                    PDF / Print
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 2. CLICKABLE KPI SUMMARY STRIP */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold mb-1">
              <span>{t('एकूण पटसंख्या', 'Total Enrolled')}</span>
              <Users className="w-4 h-4 text-brand-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{metrics.totalEnrolled}</div>
            <div className="text-[11px] text-slate-500 mt-1">
              {t('मुले', 'B')}: {metrics.totalBoysEnrolled} • {t('मुली', 'G')}: {metrics.totalGirlsEnrolled}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 shadow-xs">
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300 text-[11px] font-bold mb-1">
              <span>{t('उपस्थित विद्यार्थी', 'Present')}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{metrics.totalPresent}</div>
            <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 mt-1">
              {t('मुले', 'B')}: {boysPresentTotal} • {t('मुली', 'G')}: {girlsPresentTotal}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 shadow-xs">
            <div className="flex items-center justify-between text-rose-700 dark:text-rose-300 text-[11px] font-bold mb-1">
              <span>{t('गैरहजर विद्यार्थी', 'Absent')}</span>
              <UserX className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-2xl font-black text-rose-700 dark:text-rose-400">{metrics.totalAbsent}</div>
            <div className="text-[11px] text-rose-700/80 dark:text-rose-300/80 mt-1">
              {t('मुले', 'B')}: {boysAbsentTotal} • {t('मुली', 'G')}: {girlsAbsentTotal}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold mb-1">
              <span>{t('उपस्थिती दर', 'Attendance Rate')}</span>
              <TrendingUp className="w-4 h-4 text-brand-500" />
            </div>
            <div className="text-2xl font-black text-brand-600 dark:text-brand-400">{metrics.overallPercentage}%</div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, metrics.overallPercentage))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStatusFilter(pendingCount > 0 ? 'pending' : 'all')}
            className="text-left p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 shadow-xs transition-all col-span-2 lg:col-span-1"
          >
            <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold mb-1">
              <span>{t('वर्ग स्थिती', 'Submissions')}</span>
              <School className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {metrics.submittedClasses}
              <span className="text-sm text-slate-400 font-bold"> / {metrics.totalClasses}</span>
            </div>
            <div className="text-[11px] font-bold mt-1">
              {pendingCount > 0 ? (
                <span className="text-amber-600 dark:text-amber-400">
                  {pendingCount} {t('प्रलंबित (फिल्टर करा)', 'pending — click to view')}
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400">
                  {t('सर्व वर्ग पूर्ण ✓', 'All submitted ✓')}
                </span>
              )}
            </div>
          </button>
        </div>
      )}

      {/* 3. INTERACTIVE FILTER & VIEW TOOLBAR */}
      <Card className="p-4 space-y-3 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Standard Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STANDARDS.map((std) => (
              <button
                key={std}
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setStandardFilter(std);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  standardFilter === std
                    ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                {std === 'all' ? t('सर्व इयत्ता', 'All Std') : `${std}${isMarathi ? ' वी' : 'th'}`}
              </button>
            ))}

            <select
              value={divisionFilter}
              onChange={(e) => {
                setIsLoading(true);
                setDivisionFilter(e.target.value);
              }}
              aria-label="Filter by division"
              className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200"
            >
              <option value="all">{t('सर्व तुकड्या', 'All Div')}</option>
              <option value="A">{t('अ (Div A)', 'Div A')}</option>
              <option value="B">{t('ब (Div B)', 'Div B')}</option>
            </select>
          </div>

          {/* Search + View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-none sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('वर्ग किंवा शिक्षक शोधा...', 'Search class or teacher...')}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg transition-all ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-900 text-brand-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title={t('कार्ड व्ह्यू', 'Cards View')}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-all ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-brand-600 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title={t('तक्ता व्ह्यू', 'Table View')}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          {[
            { key: 'all', label: t(`सर्व वर्ग (${classSummary.length})`, `All Classes (${classSummary.length})`) },
            { key: 'submitted', label: t(`नोंद झालेले (${submittedCount})`, `Submitted (${submittedCount})`) },
            { key: 'pending', label: t(`प्रलंबित (${pendingCount})`, `Pending (${pendingCount})`) }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1 rounded-full font-bold transition-all ${
                statusFilter === tab.key
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {/* 4. MAIN CONTENT: INTERACTIVE CARDS OR TABLE */}
      {isLoading ? (
        viewMode === 'cards' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <Card className="p-4">
            <TableSkeleton rows={8} cols={7} />
          </Card>
        )
      ) : filteredSummary.length === 0 ? (
        <Card className="p-12 text-center space-y-2">
          <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {t('निवडलेल्या फिल्टरसाठी कोणतेही वर्ग आढळले नाहीत.', 'No classes match your current filters.')}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setStatusFilter('all');
              setSearchQuery('');
              setStandardFilter('all');
              setDivisionFilter('all');
            }}
          >
            {t('फिल्टर साफ करा', 'Reset Filters')}
          </Button>
        </Card>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredSummary.map((cls) => {
            const rate = getRateColors(cls.percentage || 0);
            const classLabel = cls.displayName || `${cls.className}-${cls.division}`;
            return (
              <div
                key={cls.classId}
                onClick={() => cls.isSubmitted && setInspectClass(cls)}
                className={`p-4 rounded-2xl border bg-white dark:bg-slate-900 shadow-xs transition-all flex flex-col justify-between gap-3 ${
                  cls.isSubmitted
                    ? `${rate.chip} cursor-pointer hover:shadow-md hover:-translate-y-0.5`
                    : 'border-dashed border-amber-300 dark:border-amber-800/70 bg-amber-50/20 dark:bg-amber-950/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                      {classLabel}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {formatRoom(cls.roomNumber, isMarathi)}
                    </span>
                  </div>

                  {cls.isSubmitted ? (
                    <span className={`text-lg font-black ${rate.text}`}>{cls.percentage}%</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                      <Clock className="w-3 h-3" />
                      {t('प्रलंबित', 'Pending')}
                    </span>
                  )}
                </div>

                {cls.isSubmitted ? (
                  <>
                    <div className="w-full h-2 rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${rate.bar} transition-all duration-500`}
                        style={{ width: `${Math.min(100, Math.max(0, cls.percentage))}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                      <div className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/70">
                        <span className="block font-black text-emerald-600 dark:text-emerald-400">
                          {cls.totalPresent}
                        </span>
                        <span className="text-[10px] text-slate-500">{t('हजर', 'Present')}</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/70">
                        <span className="block font-black text-rose-600 dark:text-rose-400">
                          {cls.totalAbsent}
                        </span>
                        <span className="text-[10px] text-slate-500">{t('गैरहजर', 'Absent')}</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/70">
                        <span className="block font-black text-slate-900 dark:text-white">
                          {cls.totalStudents}
                        </span>
                        <span className="text-[10px] text-slate-500">{t('एकूण', 'Total')}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <span>
                        👦 {cls.boysPresent}/{cls.totalBoys}
                      </span>
                      <span>
                        👧 {cls.girlsPresent}/{cls.totalGirls}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-amber-700 dark:text-amber-300 py-2">
                    {t('या वर्गाची हजेरी अद्याप नोंदवलेली नाही.', 'Attendance has not been submitted yet.')}
                  </p>
                )}

                <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserAvatar user={cls.classTeacher} name={cls.classTeacher?.name} size="xs" />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                      {cls.classTeacher?.shortName || cls.classTeacher?.name || 'Unassigned'}
                    </span>
                  </div>

                  {cls.isSubmitted ? (
                    <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1 shrink-0">
                      <Eye className="w-3.5 h-3.5" />
                      {t('पहा', 'View')}
                    </span>
                  ) : (
                    cls.classTeacher?.phone && (
                      <a
                        href={`tel:${cls.classTeacher.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold shrink-0"
                        title={t('शिक्षकांना कॉल करा', 'Call Teacher')}
                      >
                        <Phone className="w-3 h-3" />
                        {t('कॉल', 'Call')}
                      </a>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-extrabold uppercase tracking-wider text-[11px]">
                  <th className="p-3.5">{t('वर्ग', 'Class')}</th>
                  <th className="p-3.5">{t('वर्गशिक्षक', 'Class Teacher')}</th>
                  <th className="p-3.5">{t('स्थिती', 'Status')}</th>
                  <th className="p-3.5 text-center">{t('मुले', 'Boys')}</th>
                  <th className="p-3.5 text-center">{t('मुली', 'Girls')}</th>
                  <th className="p-3.5 text-center">{t('हजर / गैरहजर', 'Pres / Abs')}</th>
                  <th className="p-3.5 text-center">{t('दर %', 'Rate')}</th>
                  <th className="p-3.5 text-right print:hidden">{t('तपशील', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSummary.map((cls) => {
                  const rate = getRateColors(cls.percentage || 0);
                  return (
                    <tr
                      key={cls.classId}
                      className="hover:bg-brand-50/20 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {cls.displayName || `${cls.className}-${cls.division}`}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {formatRoom(cls.roomNumber, isMarathi)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <UserAvatar user={cls.classTeacher} name={cls.classTeacher?.name} size="sm" />
                          <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                            {cls.classTeacher?.name || 'Unassigned'}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        {cls.isSubmitted ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                            <Check className="w-3 h-3" /> {t('पूर्ण', 'Submitted')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                            <Clock className="w-3 h-3" /> {t('प्रलंबित', 'Pending')}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-center font-semibold text-blue-700 dark:text-blue-300">
                        {cls.isSubmitted ? `${cls.boysPresent}/${cls.totalBoys}` : `-/${cls.totalBoys}`}
                      </td>
                      <td className="p-3.5 text-center font-semibold text-pink-700 dark:text-pink-300">
                        {cls.isSubmitted ? `${cls.girlsPresent}/${cls.totalGirls}` : `-/${cls.totalGirls}`}
                      </td>
                      <td className="p-3.5 text-center font-bold">
                        {cls.isSubmitted ? (
                          <>
                            <span className="text-emerald-600 dark:text-emerald-400">{cls.totalPresent}</span>
                            <span className="text-slate-400 mx-1">/</span>
                            <span className="text-rose-600 dark:text-rose-400">{cls.totalAbsent}</span>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {cls.isSubmitted ? (
                          <span className={`font-black ${rate.text}`}>{cls.percentage}%</span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="p-3.5 text-right print:hidden">
                        {cls.isSubmitted ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
                            onClick={() => setInspectClass(cls)}
                          >
                            {t('पहा', 'View')}
                          </Button>
                        ) : cls.classTeacher?.phone ? (
                          <a
                            href={`tel:${cls.classTeacher.phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold"
                          >
                            <Phone className="w-3.5 h-3.5" /> {t('कॉल', 'Call')}
                          </a>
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
      )}

      {/* Details Modal */}
      {inspectClass && (
        <Modal
          isOpen={!!inspectClass}
          onClose={() => setInspectClass(null)}
          title={`${inspectClass.displayName} • ${t('उपस्थिती तपशील', 'Attendance Details')}`}
          subtitle={`${selectedDate} • ${formatRoom(inspectClass.roomNumber, isMarathi)}`}
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar user={inspectClass.classTeacher} name={inspectClass.classTeacher?.name} size="md" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    {t('वर्गशिक्षक', 'Class Teacher')}
                  </span>
                  <span className="font-black text-slate-900 dark:text-white block truncate">
                    {inspectClass.classTeacher?.name || 'Class Teacher'}
                  </span>
                  {inspectClass.classTeacher?.phone && (
                    <span className="text-[10px] text-slate-500 font-mono">{inspectClass.classTeacher.phone}</span>
                  )}
                </div>
              </div>
              {inspectClass.classTeacher?.phone && (
                <a
                  href={`tel:${inspectClass.classTeacher.phone}`}
                  className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                  title="Call teacher"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60">
                <span className="text-[10px] font-black uppercase text-blue-600 block mb-1">
                  👦 {t('मुले उपस्थिती', 'Boys')}
                </span>
                <div className="text-xl font-black text-blue-700 dark:text-blue-300">
                  {inspectClass.boysPresent}{' '}
                  <span className="text-xs font-bold text-slate-400">/ {inspectClass.totalBoys}</span>
                </div>
                <span className="text-[10px] text-rose-600 font-bold block mt-1">
                  {t('गैरहजर:', 'Absent:')} {inspectClass.boysAbsent}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/60">
                <span className="text-[10px] font-black uppercase text-pink-600 block mb-1">
                  👧 {t('मुली उपस्थिती', 'Girls')}
                </span>
                <div className="text-xl font-black text-pink-700 dark:text-pink-300">
                  {inspectClass.girlsPresent}{' '}
                  <span className="text-xs font-bold text-slate-400">/ {inspectClass.totalGirls}</span>
                </div>
                <span className="text-[10px] text-rose-600 font-bold block mt-1">
                  {t('गैरहजर:', 'Absent:')} {inspectClass.girlsAbsent}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="font-black text-slate-900 dark:text-white block">
                  {t('एकूण उपस्थिती प्रमाण', 'Total Attendance')}
                </span>
                <span className="text-[11px] text-slate-500">
                  {inspectClass.totalPresent} / {inspectClass.totalStudents} {t('विद्यार्थी', 'students')}
                </span>
              </div>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {inspectClass.percentage}%
              </span>
            </div>

            {inspectClass.remarks && (
              <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200">
                <span className="font-bold text-[10px] uppercase block mb-0.5">{t('शेरा:', 'Remarks:')}</span>
                <p>{inspectClass.remarks}</p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="success"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={() => handleExportSingleClass(inspectClass)}
              >
                {t('वर्ग पत्रक (.xlsx)', 'Class Sheet (.xlsx)')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setInspectClass(null)}>
                {t('बंद करा', 'Close')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ClassAttendance;

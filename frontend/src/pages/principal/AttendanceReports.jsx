import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { sortClassesAsc } from '../../utils/sortUtils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import {
  BarChart3,
  Award,
  AlertTriangle,
  FileSpreadsheet,
  Printer,
  Share2,
  Users,
  TrendingUp,
  CheckCircle2,
  UserX,
  Phone
} from 'lucide-react';
import api from '../../services/api';

const getBarColor = (pct) => {
  if (pct >= 90) return '#10b981';
  if (pct >= 75) return '#6366f1';
  return '#f59e0b';
};

export const AttendanceReports = () => {
  const { error } = useToast();
  const { t } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [summaryData, setSummaryData] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/attendance/class-summary?date=${selectedDate}`)
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setMetrics(res.data.metrics || null);
        setSummaryData(sortClassesAsc(res.data.data || []));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('उपस्थिती विश्लेषण लोड करण्यात अयशस्वी', 'Failed to load attendance analytics'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDate, error, t]);

  const handleDateChange = (nextDate) => {
    if (!nextDate || nextDate === selectedDate) return;
    setIsLoading(true);
    setSelectedDate(nextDate);
  };

  const submittedClasses = useMemo(() => summaryData.filter((c) => c.isSubmitted), [summaryData]);
  const sortedByPct = useMemo(
    () => [...submittedClasses].sort((a, b) => (b.percentage || 0) - (a.percentage || 0)),
    [submittedClasses]
  );
  const topClasses = sortedByPct.slice(0, 3);
  const lowClasses = [...sortedByPct].reverse().slice(0, 3);

  const chartData = useMemo(
    () =>
      summaryData.map((c) => ({
        name: `${c.className}-${c.division}`,
        present: c.isSubmitted ? c.totalPresent : 0,
        enrolled: c.totalStudents || 0,
        percentage: c.isSubmitted ? c.percentage || 0 : 0
      })),
    [summaryData]
  );

  const handleExportExcel = () => {
    const rows = [
      ['वर्ग', 'वर्गशिक्षक', 'स्थिती', 'हजर', 'गैरहजर', 'पटसंख्या', 'उपस्थिती %'],
      ...summaryData.map((c) => [
        c.displayName || `${c.className}-${c.division}`,
        c.classTeacher?.name || '-',
        c.isSubmitted ? 'Submitted' : 'Pending',
        c.isSubmitted ? c.totalPresent : 0,
        c.isSubmitted ? c.totalAbsent : 0,
        c.totalStudents || 0,
        c.isSubmitted ? `${c.percentage}%` : '0%'
      ])
    ];
    exportRowsToExcel(rows, `Attendance_Report_${selectedDate}.xlsx`, 'Analytics');
  };

  const handleShareWhatsApp = () => {
    const topLine = topClasses.map((c) => `${c.displayName || `${c.className}-${c.division}`} (${c.percentage}%)`).join(', ');
    shareOnWhatsApp(
      `📈 *उपस्थिती विश्लेषण अहवाल (${selectedDate})*\n` +
        `सरासरी उपस्थिती: ${metrics?.overallPercentage || 0}%\n` +
        `एकूण हजर: ${metrics?.totalPresent || 0}/${metrics?.totalEnrolled || 0}\n` +
        `नोंदवलेले वर्ग: ${submittedClasses.length}/${summaryData.length}` +
        (topLine ? `\n🏆 सर्वोत्तम वर्ग: ${topLine}` : '')
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
            {t('उपस्थिती विश्लेषण', 'ATTENDANCE ANALYTICS')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('विद्यार्थी उपस्थिती अहवाल व आलेख', 'Attendance Reports & Class Trends')}
          </h1>
          <p className="text-xs text-slate-300">
            {t(
              'वर्गनिहाय तुलनात्मक आलेख, सर्वोत्तम व कमी उपस्थिती असलेले वर्ग आणि त्वरित शेअरिंग.',
              'Visual comparison of class attendance rates, top performers, and attention alerts.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            aria-label="Report date"
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-semibold [color-scheme:dark]"
          />
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />} onClick={handleExportExcel}>
            Excel
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-4 h-4" />} onClick={() => printReportPdf(`Attendance_Report_${selectedDate}`)}>
            PDF
          </Button>
          <Button variant="success" size="sm" leftIcon={<Share2 className="w-4 h-4" />} onClick={handleShareWhatsApp}>
            WhatsApp
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        metrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                <span>{t('एकूण पटसंख्या', 'Total Enrolled')}</span>
                <Users className="w-4 h-4 text-brand-500" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-white">{metrics.totalEnrolled}</div>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mb-1">
                <span>{t('एकूण हजर', 'Total Present')}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{metrics.totalPresent}</div>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-rose-700 dark:text-rose-300 mb-1">
                <span>{t('एकूण गैरहजर', 'Total Absent')}</span>
                <UserX className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-black text-rose-700 dark:text-rose-400">{metrics.totalAbsent}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                <span>{t('सरासरी उपस्थिती', 'Overall Rate')}</span>
                <TrendingUp className="w-4 h-4 text-brand-500" />
              </div>
              <div className="text-2xl font-black text-brand-600 dark:text-brand-400">{metrics.overallPercentage}%</div>
            </div>
          </div>
        )
      )}

      {/* Top & Attention Classes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4 border-emerald-200/70 dark:border-emerald-900/50">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {t('सर्वोत्तम उपस्थिती वर्ग', 'Top Performing Classes')}
                </h3>
                <p className="text-xs text-slate-400">{t('सर्वाधिक उपस्थिती टक्केवारी', 'Highest attendance percentage')}</p>
              </div>
            </div>
            <Badge variant="emerald">{t('उत्कृष्ट', 'Top')}</Badge>
          </div>

          {topClasses.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {t('या तारखेसाठी नोंदलेली हजेरी उपलब्ध नाही.', 'No submitted attendance for this date.')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {topClasses.map((c, i) => (
                <div
                  key={c.classId}
                  className="p-3 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-500 text-white font-black flex items-center justify-center text-[11px]">
                      #{i + 1}
                    </span>
                    <div>
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        {c.displayName || `${c.className}-${c.division}`}
                      </span>
                      <span className="text-[10px] text-slate-500">{c.classTeacher?.name || 'Teacher'}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 block">
                      {c.percentage}%
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {c.totalPresent}/{c.totalStudents}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-6 space-y-4 border-amber-200/70 dark:border-amber-900/50">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {t('लक्ष आवश्यक वर्ग', 'Classes Needing Attention')}
                </h3>
                <p className="text-xs text-slate-400">{t('सर्वात कमी उपस्थिती असलेले वर्ग', 'Lowest attendance percentage')}</p>
              </div>
            </div>
            <Badge variant="amber">{t('सुधारणा', 'Follow-up')}</Badge>
          </div>

          {lowClasses.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              {t('या तारखेसाठी नोंदलेली हजेरी उपलब्ध नाही.', 'No submitted attendance for this date.')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {lowClasses.map((c, i) => (
                <div
                  key={c.classId}
                  className="p-3 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-amber-500 text-white font-black flex items-center justify-center text-[11px] shrink-0">
                      #{i + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="font-extrabold text-slate-900 dark:text-white block truncate">
                        {c.displayName || `${c.className}-${c.division}`}
                      </span>
                      <span className="text-[10px] text-slate-500 truncate block">
                        {c.classTeacher?.name || 'Teacher'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <span className="font-black text-sm text-amber-600 dark:text-amber-400 block">
                        {c.percentage}%
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {c.totalPresent}/{c.totalStudents}
                      </span>
                    </div>
                    {c.classTeacher?.phone && (
                      <a
                        href={`tel:${c.classTeacher.phone}`}
                        className="p-1.5 rounded-lg bg-amber-500 text-white print:hidden"
                        title="Call teacher"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Bar Chart */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              {t('वर्गनिहाय उपस्थिती प्रमाण आलेख', 'Class-wise Attendance Comparison')}
            </h3>
            <p className="text-xs text-slate-400">{selectedDate}</p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-bold">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> ≥90%</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> 75–89%</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> &lt;75%</span>
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.18} />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]} name={t('उपस्थिती %', 'Attendance %')}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={getBarColor(entry.percentage)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
};

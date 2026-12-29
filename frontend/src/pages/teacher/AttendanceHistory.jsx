import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { DAY_NAMES_MARATHI } from '../../constants';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { sortClassesAsc } from '../../utils/sortUtils';
import { Calendar, School, Clock, TrendingUp, FileSpreadsheet, Printer, Share2 } from 'lucide-react';
import api from '../../services/api';

export const AttendanceHistory = () => {
  const { user } = useAuth();
  const { error } = useToast();
  const { t, isMarathi } = useLanguage();

  const currentMonth = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const teacherId = user?.teacherId?._id || user?.teacherId;

  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/classes')
      .then((res) => {
        if (cancelled || !res.data.success) return;
        const sortedCls = sortClassesAsc(res.data.data);
        setClasses(sortedCls);
        const myClass = sortedCls.find(
          (c) => c.classTeacher?._id === teacherId || c.classTeacher === teacherId
        );
        if (myClass) setSelectedClassId(myClass._id);
        else if (sortedCls.length > 0) setSelectedClassId(sortedCls[0]._id);
      })
      .catch((err) => console.error(err));
    return () => {
      cancelled = true;
    };
  }, [teacherId]);

  useEffect(() => {
    if (!selectedClassId) return undefined;
    let cancelled = false;

    api
      .get(`/attendance/history?classId=${selectedClassId}&month=${selectedMonth}`)
      .then((res) => {
        if (!cancelled && res.data.success) {
          setHistory(res.data.data || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('उपस्थिती इतिहास लोड करण्यात अयशस्वी', 'Failed to load attendance history'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedClassId, selectedMonth, error, t]);

  const selectedClass = classes.find((c) => c._id === selectedClassId);
  const classLabel =
    selectedClass?.displayName ||
    (selectedClass ? `Class ${selectedClass.className}-${selectedClass.division}` : 'Class');

  const totalDays = history.length;
  const avgPercentage =
    totalDays > 0
      ? Math.round(
          history.reduce((acc, h) => {
            const tot = (h.totalBoys || 0) + (h.totalGirls || 0);
            return acc + (tot > 0 ? (h.totalPresent / tot) * 100 : 0);
          }, 0) / totalDays
        )
      : 0;

  const formatDateLabel = (dateStr) => {
    const d = new Date(`${dateStr}T00:00:00`);
    const dayEng = d.toLocaleDateString('en-US', { weekday: 'long' });
    const dayLabel = isMarathi ? DAY_NAMES_MARATHI[dayEng] || dayEng : dayEng;
    const formatted = d.toLocaleDateString(isMarathi ? 'mr-IN' : 'en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    return `${dayLabel}, ${formatted}`;
  };

  const handleExport = () => {
    const rows = [
      ['दिनांक', 'एकूण पट', 'मुले हजर', 'मुली हजर', 'एकूण हजर', 'गैरहजर', 'टक्केवारी %', 'टीप'],
      ...history.map((r) => {
        const tot = (r.totalBoys || 0) + (r.totalGirls || 0);
        const pct = tot > 0 ? Math.round((r.totalPresent / tot) * 100) : 0;
        return [
          r.dateStr,
          tot,
          `${r.boysPresent}/${r.totalBoys}`,
          `${r.girlsPresent}/${r.totalGirls}`,
          r.totalPresent,
          r.totalAbsent,
          `${pct}%`,
          r.remarks || ''
        ];
      })
    ];
    exportRowsToExcel(rows, `Attendance_History_${selectedMonth}.xlsx`, 'History');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            {t('उपस्थिती नोंदवही', 'ATTENDANCE REGISTER')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('मासिक उपस्थिती इतिहास', 'Monthly Attendance History')}
          </h1>
          <p className="text-xs text-slate-300">
            {t('तारीखनिहाय हजेरी, सरासरी उपस्थिती आणि त्वरित एक्सेल / पीडीएफ डाउनलोड.', 'Date-wise attendance register with averages and quick exports.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => {
              setIsLoading(true);
              setSelectedMonth(e.target.value);
            }}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white [color-scheme:dark]"
          />
          <select
            value={selectedClassId}
            onChange={(e) => {
              setIsLoading(true);
              setSelectedClassId(e.target.value);
            }}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-bold"
          >
            {classes.map((c) => (
              <option key={c._id} value={c._id} className="text-slate-900">
                {c.displayName || `Class ${c.className}-${c.division}`}
                {c.classTeacher?._id === teacherId ? ' ★' : ''}
              </option>
            ))}
          </select>
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />} onClick={handleExport}>
            Excel
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-4 h-4" />} onClick={() => printReportPdf(`Attendance_History_${selectedMonth}`)}>
            PDF
          </Button>
          <Button
            variant="success"
            size="sm"
            leftIcon={<Share2 className="w-4 h-4" />}
            onClick={() =>
              shareOnWhatsApp(
                `📅 *मासिक उपस्थिती गोषवारा (${selectedMonth})*\nवर्ग: ${classLabel}\nनोंदवलेले दिवस: ${totalDays}\nसरासरी उपस्थिती: ${avgPercentage}%`
              )
            }
          >
            WhatsApp
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 block">{t('नोंदवलेले दिवस', 'Recorded Days')}</span>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{totalDays}</div>
          </div>
          <Calendar className="w-8 h-8 text-blue-500 opacity-80" />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-400 block">{t('मासिक सरासरी', 'Avg Attendance')}</span>
            <div className="text-2xl font-black text-brand-600 dark:text-brand-400 mt-0.5">{avgPercentage}%</div>
          </div>
          <TrendingUp className="w-8 h-8 text-brand-500 opacity-80" />
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-400 block">{t('वर्ग व शिक्षक', 'Class & Teacher')}</span>
            <div className="text-sm font-black text-slate-900 dark:text-white truncate mt-0.5">{classLabel}</div>
            <span className="text-xs text-slate-500 truncate block">{selectedClass?.classTeacher?.name || '-'}</span>
          </div>
          <School className="w-8 h-8 text-purple-500 opacity-80 shrink-0" />
        </div>
      </div>

      {/* History Table */}
      {isLoading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : history.length === 0 ? (
        <Card className="p-12 text-center">
          <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {t('या महिन्यासाठी उपस्थिती नोंद आढळली नाही.', 'No attendance records found for this month.')}
          </h3>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-extrabold uppercase tracking-wider text-[11px]">
                  <th className="p-3.5">{t('तारीख व वार', 'Date & Day')}</th>
                  <th className="p-3.5">{t('एकूण पट', 'Total')}</th>
                  <th className="p-3.5">{t('मुले', 'Boys')}</th>
                  <th className="p-3.5">{t('मुली', 'Girls')}</th>
                  <th className="p-3.5">{t('हजर', 'Present')}</th>
                  <th className="p-3.5">{t('गैरहजर', 'Absent')}</th>
                  <th className="p-3.5">{t('दर %', 'Rate')}</th>
                  <th className="p-3.5">{t('टीप', 'Remarks')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((record) => {
                  const tot = (record.totalBoys || 0) + (record.totalGirls || 0);
                  const pct = tot > 0 ? Math.round((record.totalPresent / tot) * 100) : 0;
                  return (
                    <tr key={record._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatDateLabel(record.dateStr)}
                      </td>
                      <td className="p-3.5 font-medium text-slate-600 dark:text-slate-300">{tot}</td>
                      <td className="p-3.5 font-semibold text-blue-600 dark:text-blue-400">
                        {record.boysPresent}/{record.totalBoys}
                      </td>
                      <td className="p-3.5 font-semibold text-pink-600 dark:text-pink-400">
                        {record.girlsPresent}/{record.totalGirls}
                      </td>
                      <td className="p-3.5 font-black text-emerald-600 dark:text-emerald-400">{record.totalPresent}</td>
                      <td className="p-3.5 font-black text-rose-600 dark:text-rose-400">{record.totalAbsent}</td>
                      <td className="p-3.5">
                        <Badge variant={pct >= 90 ? 'emerald' : pct >= 75 ? 'blue' : 'amber'} size="sm">
                          {pct}%
                        </Badge>
                      </td>
                      <td className="p-3.5 text-slate-500 truncate max-w-[180px]">{record.remarks || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};

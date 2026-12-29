import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import {
  DAYS_OF_WEEK,
  DAY_NAMES_MARATHI,
  getSavedDailyPeriodTimings,
  getPeriodTimingsForDay
} from '../../constants';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import {
  Calendar,
  Utensils,
  FileSpreadsheet,
  Printer,
  Share2,
  BookOpen,
  School,
  Coffee,
  MapPin,
  LayoutGrid,
  List
} from 'lucide-react';
import api from '../../services/api';

const getTodayDayName = () => {
  const name = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  return DAYS_OF_WEEK.includes(name) ? name : 'Monday';
};

export const TeacherTimetable = () => {
  const { user } = useAuth();
  const { t, isMarathi } = useLanguage();

  const teacherId = user?.teacherId?._id || user?.teacherId;
  const todayDayName = useMemo(() => getTodayDayName(), []);

  const [scheduleData, setScheduleData] = useState([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(teacherId));
  const [dailyTimings, setDailyTimings] = useState(() => getSavedDailyPeriodTimings());
  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'day'
  const [selectedDay, setSelectedDay] = useState(todayDayName);

  useEffect(() => {
    const handleTimingsUpdate = () => {
      setDailyTimings(getSavedDailyPeriodTimings());
    };
    window.addEventListener('periodTimingsUpdated', handleTimingsUpdate);
    return () => window.removeEventListener('periodTimingsUpdated', handleTimingsUpdate);
  }, []);

  useEffect(() => {
    if (!teacherId) return undefined;
    let cancelled = false;

    api
      .get(`/timetable/weekly?type=teacher&id=${teacherId}`)
      .then((res) => {
        if (!cancelled && res.data.success) {
          setScheduleData(res.data.data || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [teacherId]);

  const matrix = useMemo(() => {
    const map = new Map();
    scheduleData.forEach((entry) => {
      map.set(`${entry.day}_${entry.periodNumber}`, entry);
    });
    return map;
  }, [scheduleData]);

  // Show the union of period numbers across Mon–Sat so extra added periods (P9+) appear cleanly
  const weeklyPeriods = useMemo(() => {
    const weekdayList = getPeriodTimingsForDay('Monday', dailyTimings);
    const maxPeriod = Math.max(
      weekdayList.length,
      ...DAYS_OF_WEEK.map((d) => (dailyTimings[d] || []).length),
      ...scheduleData.map((e) => e.periodNumber || 0)
    );
    return Array.from({ length: maxPeriod }, (_, idx) => {
      const periodNum = idx + 1;
      const baseTiming = weekdayList.find((p) => p.period === periodNum);
      return baseTiming || { period: periodNum, startTime: '', endTime: '' };
    });
  }, [dailyTimings, scheduleData]);

  const selectedDayPeriods = useMemo(
    () => getPeriodTimingsForDay(selectedDay, dailyTimings),
    [selectedDay, dailyTimings]
  );

  // Summary KPIs
  const totalWeeklyLectures = scheduleData.length;
  const uniqueClasses = useMemo(() => {
    const set = new Set();
    scheduleData.forEach((e) => {
      const label = e.classId?.displayName || (e.classId ? `${e.classId.className}-${e.classId.division}` : '');
      if (label) set.add(label);
    });
    return set.size;
  }, [scheduleData]);

  const uniqueSubjects = useMemo(() => {
    const map = new Map();
    scheduleData.forEach((e) => {
      if (e.subjectId?._id) map.set(e.subjectId._id, e.subjectId);
    });
    return Array.from(map.values());
  }, [scheduleData]);

  const todayLecturesCount = useMemo(
    () => scheduleData.filter((e) => e.day === todayDayName).length,
    [scheduleData, todayDayName]
  );

  const handleExportExcel = () => {
    const rows = [
      ['क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक संचलित'],
      ['माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर ता.येवला जि.नाशिक'],
      [`वैयक्तिक साप्ताहिक वेळापत्रक • शिक्षक: ${user?.name || ''}`],
      [],
      ['तासिका', 'वेळ (सोम–शुक्र)', ...DAYS_OF_WEEK.map((d) => DAY_NAMES_MARATHI[d] || d)]
    ];

    weeklyPeriods.forEach((p) => {
      const row = [`P${p.period}`, p.startTime ? `${p.startTime}–${p.endTime}` : '-'];
      DAYS_OF_WEEK.forEach((day) => {
        const entry = matrix.get(`${day}_${p.period}`);
        if (entry) {
          const cls = entry.classId?.displayName || `${entry.classId?.className}-${entry.classId?.division}`;
          const subj = entry.subjectId?.marathiName || entry.subjectId?.name || '';
          row.push(`${cls} • ${subj} (${entry.roomNumber || ''})`);
        } else {
          row.push('मोकळा (FREE)');
        }
      });
      rows.push(row);
    });

    exportRowsToExcel(rows, `My_Timetable_${(user?.name || 'Teacher').replace(/\s+/g, '_')}.xlsx`, 'Timetable');
  };

  const handleShareDayWhatsApp = () => {
    const dayTitle = isMarathi ? DAY_NAMES_MARATHI[selectedDay] : selectedDay;
    const lines = [`📅 *माझे वेळापत्रक (${dayTitle})*`, `शिक्षक: ${user?.name || ''}`, ''];
    selectedDayPeriods.forEach((p) => {
      const entry = matrix.get(`${selectedDay}_${p.period}`);
      if (entry) {
        const cls = entry.classId?.displayName || `${entry.classId?.className}-${entry.classId?.division}`;
        const subj = entry.subjectId?.marathiName || entry.subjectId?.name || '';
        lines.push(`P${p.period} (${p.startTime}–${p.endTime}): ${cls} • ${subj} [${entry.roomNumber || '-'}]`);
      } else {
        lines.push(`P${p.period} (${p.startTime}–${p.endTime}): मोकळा तास`);
      }
    });
    shareOnWhatsApp(lines.join('\n'));
  };

  const p4 = weeklyPeriods.find((item) => item.period === 4);
  const p5 = weeklyPeriods.find((item) => item.period === 5);
  const lunchTimingText = p4?.endTime && p5?.startTime ? `${p4.endTime} – ${p5.startTime}` : '01:35 – 02:00';

  return (
    <div className="space-y-5 animate-in fade-in">
      <style media="print">{`
        @page {
          size: A4 landscape;
          margin: 10mm;
        }
        .teacher-timetable-grid {
          min-width: 0 !important;
          width: 100% !important;
          font-size: 9px !important;
        }
        .teacher-timetable-grid th,
        .teacher-timetable-grid td {
          position: static !important;
          padding: 4px !important;
        }
      `}</style>

      {/* Hero Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            {t('वैयक्तिक वेळापत्रक', 'MY TEACHING TIMETABLE')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('माझे साप्ताहिक वेळापत्रक', 'My Weekly Teaching Schedule')}
          </h1>
          <p className="text-xs text-slate-300">
            {user?.name || t('शिक्षक', 'Teacher')} •{' '}
            {t(
              'सोमवार ते शनिवार संपूर्ण वेळापत्रक (शनिवार स्वतंत्र सकाळच्या वेळेसह).',
              'Monday–Saturday complete overview with Saturday custom morning schedule support.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                viewMode === 'weekly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              {t('साप्ताहिक', 'Week')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                viewMode === 'day' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t('दिवसनिहाय', 'Day')}
            </button>
          </div>

          <Button variant="success" size="sm" leftIcon={<Share2 className="w-3.5 h-3.5" />} onClick={handleShareDayWhatsApp}>
            WhatsApp
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />} onClick={handleExportExcel}>
            Excel
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Printer className="w-3.5 h-3.5" />}
            onClick={() => printReportPdf(`My_Timetable_${(user?.name || 'Teacher').replace(/\s+/g, '_')}`)}
          >
            PDF / Print
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print:grid-cols-4 print:gap-2">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">{t('साप्ताहिक तास', 'Weekly Lectures')}</span>
            <div className="text-2xl font-black text-brand-600 dark:text-brand-400">{totalWeeklyLectures}</div>
          </div>
          <BookOpen className="w-7 h-7 text-brand-500 opacity-75 print:hidden" />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">{t('आजचे तास', "Today's Lectures")}</span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{todayLecturesCount}</div>
          </div>
          <Calendar className="w-7 h-7 text-emerald-500 opacity-75 print:hidden" />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold text-slate-500 block">{t('नेमलेले वर्ग', 'Classes Taught')}</span>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{uniqueClasses}</div>
          </div>
          <School className="w-7 h-7 text-indigo-500 opacity-75 print:hidden" />
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-500 block">{t('विषय', 'Subjects')}</span>
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400">{uniqueSubjects.length}</div>
          </div>
          <Coffee className="w-7 h-7 text-purple-500 opacity-75 print:hidden" />
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <Card className="p-4">
          <TableSkeleton rows={8} cols={6} />
        </Card>
      ) : viewMode === 'day' ? (
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-2 print:hidden">
            {DAYS_OF_WEEK.map((d) => {
              const isSelected = selectedDay === d;
              const isSat = d === 'Saturday';
              const isToday = d === todayDayName;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDay(d)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? isSat
                        ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                        : 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span>{isMarathi ? DAY_NAMES_MARATHI[d] : d.slice(0, 3)}</span>
                  {isToday && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-emerald-500'}`} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {selectedDayPeriods.map((p) => {
              const entry = matrix.get(`${selectedDay}_${p.period}`);
              const isBreakAfter = p.period === 4;
              const dp4 = selectedDayPeriods.find((x) => x.period === 4);
              const dp5 = selectedDayPeriods.find((x) => x.period === 5);

              return (
                <React.Fragment key={`${selectedDay}-${p.period}`}>
                  {entry ? (
                    <div
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{ borderLeftWidth: '4px', borderLeftColor: entry.subjectId?.colorHex || '#4f46e5' }}
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 font-black flex items-center justify-center text-xs shrink-0">
                          P{p.period}
                        </div>
                        <div>
                          <div className="text-sm font-black text-slate-900 dark:text-white">
                            {entry.classId?.displayName || `Class ${entry.classId?.className}-${entry.classId?.division}`} •{' '}
                            {entry.subjectId?.marathiName || entry.subjectId?.name}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono">
                              {p.startTime} – {p.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {entry.roomNumber || entry.classId?.roomNumber || '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Badge variant="indigo" dot>
                        {t('नियमित तास', 'Regular')}
                      </Badge>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl border border-dashed border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/20 dark:bg-emerald-950/10 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0">
                          P{p.period}
                        </span>
                        <div>
                          <span className="font-bold text-emerald-700 dark:text-emerald-300 block">
                            {t('मोकळा तास (Free Period)', 'Free / Prep Period')}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {p.startTime} – {p.endTime}
                          </span>
                        </div>
                      </div>
                      <Badge variant="emerald" size="sm" dot>
                        {t('उपलब्ध', 'FREE')}
                      </Badge>
                    </div>
                  )}

                  {isBreakAfter && dp4 && dp5 && (
                    <div className="py-2 px-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/50 flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
                      <span className="flex items-center gap-2">
                        <Utensils className="w-3.5 h-3.5 text-amber-600" />
                        {t('मधली सुट्टी (Recess Break)', 'Recess Break')}
                      </span>
                      <span className="font-mono">
                        {dp4.endTime} – {dp5.startTime}
                      </span>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-subtle">
          <div className="overflow-x-auto">
            <table className="teacher-timetable-grid w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-3 text-left text-[11px] font-black text-slate-700 dark:text-slate-200 uppercase w-28 sticky left-0 bg-slate-100 dark:bg-slate-800 z-10 border-r border-slate-200 dark:border-slate-700">
                    {t('तासिका / वेळ', 'Period')}
                  </th>
                  {DAYS_OF_WEEK.map((d) => {
                    const isToday = d === todayDayName;
                    const isSat = d === 'Saturday';
                    const satTimings = isSat ? getPeriodTimingsForDay('Saturday', dailyTimings) : null;
                    return (
                      <th
                        key={d}
                        className={`p-3 text-center text-xs font-black border-l border-slate-200/70 dark:border-slate-700/70 ${
                          isToday
                            ? 'bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300'
                            : isSat
                              ? 'bg-amber-50/60 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                              : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          <span>{isMarathi ? DAY_NAMES_MARATHI[d] : d}</span>
                          {isToday && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-brand-600 text-white print:hidden">
                              {t('आज', 'TODAY')}
                            </span>
                          )}
                        </div>
                        {isSat && satTimings?.length > 0 && (
                          <div className="text-[9px] font-mono font-semibold opacity-80 mt-0.5">
                            {satTimings[0].startTime}–{satTimings[satTimings.length - 1].endTime}
                          </div>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {weeklyPeriods.map((p) => {
                  const isBreakAfter = p.period === 4;
                  return (
                    <React.Fragment key={p.period}>
                      <tr className="hover:bg-slate-50/40 dark:hover:bg-slate-800/20">
                        <td className="p-3 sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700">
                          <div className="text-sm font-black text-brand-600 dark:text-brand-400">
                            P{p.period}
                          </div>
                          {p.startTime && (
                            <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                              {p.startTime}–{p.endTime}
                            </div>
                          )}
                        </td>

                        {DAYS_OF_WEEK.map((day) => {
                          const entry = matrix.get(`${day}_${p.period}`);
                          const dayPeriodList = getPeriodTimingsForDay(day, dailyTimings);
                          const dayTiming = dayPeriodList.find((x) => x.period === p.period);
                          const isToday = day === todayDayName;
                          const isNotScheduledDay = !dayTiming && !entry;

                          return (
                            <td
                              key={day}
                              className={`p-2 border-l border-slate-100 dark:border-slate-800 align-top ${
                                isToday ? 'bg-brand-50/20 dark:bg-brand-950/10' : ''
                              }`}
                            >
                              {entry ? (
                                <div
                                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 shadow-2xs text-left space-y-0.5"
                                  style={{
                                    borderLeftWidth: '3px',
                                    borderLeftColor: entry.subjectId?.colorHex || '#4f46e5'
                                  }}
                                >
                                  <span className="text-xs font-extrabold text-slate-900 dark:text-white block truncate">
                                    {entry.subjectId?.marathiName || entry.subjectId?.name}
                                  </span>
                                  <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 block truncate">
                                    {entry.classId?.displayName ||
                                      `Class ${entry.classId?.className}-${entry.classId?.division}`}
                                  </span>
                                  <span className="text-[10px] text-slate-400 flex items-center justify-between">
                                    <span>{entry.roomNumber || '-'}</span>
                                    {day === 'Saturday' && dayTiming && (
                                      <span className="font-mono">{dayTiming.startTime}</span>
                                    )}
                                  </span>
                                </div>
                              ) : isNotScheduledDay ? (
                                <div className="p-2.5 text-center text-[10px] font-medium text-slate-300 dark:text-slate-600">
                                  —
                                </div>
                              ) : (
                                <div className="p-2.5 text-center text-[10px] font-bold text-emerald-600 dark:text-emerald-400 rounded-xl border border-dashed border-emerald-200/70 dark:border-emerald-900/40 bg-emerald-50/20 dark:bg-emerald-950/10">
                                  {t('मोकळा', 'FREE')}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>

                      {isBreakAfter && (
                        <tr className="bg-amber-50/80 dark:bg-amber-950/30 border-y border-amber-300/80 dark:border-amber-800/70">
                          <td className="p-2 sticky left-0 bg-amber-100 dark:bg-amber-950 z-10 border-r border-amber-300 dark:border-amber-800 text-[10px] font-black text-amber-900 dark:text-amber-300">
                            <div>RECESS</div>
                            <div className="font-mono">{lunchTimingText}</div>
                          </td>
                          <td colSpan={DAYS_OF_WEEK.length} className="p-2 text-center text-xs font-extrabold text-amber-900 dark:text-amber-200">
                            <span className="inline-flex items-center gap-2">
                              <Utensils className="w-3.5 h-3.5 text-amber-600" />
                              {t(`मधली सुट्टी (${lunchTimingText})`, `Lunch Break / Recess (${lunchTimingText})`)}
                            </span>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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

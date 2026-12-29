import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Clock, Coffee, Utensils } from 'lucide-react';

/**
 * Renders the teacher's period-by-period daily schedule timeline including
 * regular classes, substitution duties, lunch recess break, and free periods.
 */
export const DailyPeriodTimeline = ({
  periodTimings,
  visiblePeriods,
  schedule,
  todaySubs,
  absentPeriods,
  isSunday,
  isViewingToday,
  liveBell,
  timelineFilter,
  onFilterChange,
  totalBusyCount,
  freePeriodCount,
  dayLabel,
  formattedDate,
  updatingId,
  onMarkCompleted,
  t
}) => {
  const p4Timing = periodTimings.find((p) => p.period === 4);
  const p5Timing = periodTimings.find((p) => p.period === 5);
  const lunchBreakLabel =
    p4Timing && p5Timing ? `${p4Timing.endTime} – ${p5Timing.startTime}` : '01:35 – 02:00';

  const renderPeriodRow = (p) => {
    const isLivePeriod =
      isViewingToday &&
      !isSunday &&
      liveBell.liveStatus === 'in_session' &&
      liveBell.period === p.period;

    if (isSunday) {
      return (
        <div className="p-3.5 rounded-xl border border-dashed border-amber-200 dark:border-amber-900/40 bg-amber-50/30 dark:bg-amber-950/10 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-extrabold flex items-center justify-center shrink-0">
              P{p.period}
            </span>
            <div>
              <span className="font-bold text-amber-800 dark:text-amber-300 block">
                {t('साप्ताहिक शाळा सुट्टी', 'Sunday School Holiday')}
              </span>
              <span className="text-[11px] font-mono text-amber-600/80 dark:text-amber-400/70">
                {p.startTime} – {p.endTime}
              </span>
            </div>
          </div>
          <Badge variant="amber" dot size="sm">
            {t('सुट्टी', 'Holiday')}
          </Badge>
        </div>
      );
    }

    const subDuty = todaySubs.find((s) => s.periodNumber === p.period);
    if (subDuty) {
      return (
        <div
          className={`p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/80 border-l-4 border-l-blue-600 bg-blue-50/50 dark:bg-blue-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-all ${
            isLivePeriod ? 'ring-2 ring-blue-500/40 shadow-md' : ''
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center shrink-0 shadow-sm">
              P{p.period}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-blue-950 dark:text-blue-100 text-sm">
                  {subDuty.classId?.displayName ||
                    `Class ${subDuty.classId?.className}-${subDuty.classId?.division}`}{' '}
                  • {subDuty.subjectId?.marathiName || subDuty.subjectId?.name}
                </span>
                {isLivePeriod && (
                  <Badge variant="emerald" size="sm" dot>
                    LIVE
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 block">
                <span className="font-mono">
                  {p.startTime}–{p.endTime}
                </span>{' '}
                • {t('बदली:', 'Covering:')}{' '}
                <strong>
                  {subDuty.originalTeacherId?.shortName || subDuty.originalTeacherId?.name}
                </strong>{' '}
                • {t('खोली:', 'Room:')} {subDuty.roomNumber || subDuty.classId?.roomNumber}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <Badge variant={subDuty.status === 'completed' ? 'emerald' : 'blue'} dot>
              {subDuty.status === 'completed' ? t('पूर्ण', 'Completed') : t('पर्यायी तास', 'Duty Assigned')}
            </Badge>
            {subDuty.status === 'assigned' && (
              <Button
                variant="outline"
                size="sm"
                isLoading={updatingId === subDuty._id}
                onClick={() => onMarkCompleted(subDuty._id)}
              >
                {t('पूर्ण करा', 'Complete')}
              </Button>
            )}
          </div>
        </div>
      );
    }

    const regularEntry = schedule.find((s) => s.periodNumber === p.period);
    if (regularEntry) {
      const isAbsentSlot = absentPeriods.includes(p.period);
      return (
        <div
          className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            isAbsentSlot
              ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/15 opacity-80'
              : isLivePeriod
                ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20 ring-2 ring-emerald-500/20 shadow-sm'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-subtle hover:border-brand-200 dark:hover:border-brand-800/80'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`w-9 h-9 rounded-xl font-extrabold flex items-center justify-center shrink-0 ${
                isLivePeriod
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-brand-50 dark:bg-brand-950/80 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/60'
              }`}
            >
              P{p.period}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: regularEntry.subjectId?.colorHex || '#4f46e5' }}
                />
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {regularEntry.classId?.displayName ||
                    `Class ${regularEntry.classId?.className}-${regularEntry.classId?.division}`}{' '}
                  • {regularEntry.subjectId?.marathiName || regularEntry.subjectId?.name}
                </span>
                {isLivePeriod && (
                  <Badge variant="emerald" size="sm" dot>
                    LIVE
                  </Badge>
                )}
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                <span className="font-mono">
                  {p.startTime}–{p.endTime}
                </span>{' '}
                • {t('खोली क्र.:', 'Room:')}{' '}
                {regularEntry.roomNumber || regularEntry.classId?.roomNumber}
              </span>
            </div>
          </div>

          <div className="self-end sm:self-center shrink-0">
            {isAbsentSlot ? (
              <Badge variant="rose" dot>
                {t('रजा नोंदवली', 'On Leave')}
              </Badge>
            ) : (
              <Badge variant="indigo" dot>
                {t('नियमित तास', 'Regular Lecture')}
              </Badge>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        className={`p-3 rounded-xl border border-dashed flex items-center justify-between gap-3 text-xs ${
          isLivePeriod
            ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0">
            P{p.period}
          </span>
          <div>
            <span className="font-semibold text-slate-700 dark:text-slate-300 block">
              {t('मोकळा तास (तयारी / विश्रांती)', 'Free / Prep Period')}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {p.startTime} – {p.endTime}
            </span>
          </div>
        </div>
        <Badge variant="emerald" dot size="sm">
          {t('उपलब्ध', 'Available')}
        </Badge>
      </div>
    );
  };

  return (
    <Card className="lg:col-span-8 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            {t('दैनिक तासिका वेळापत्रक', 'Daily Period Timeline')}
            <span className="text-brand-600 dark:text-brand-400 font-extrabold">
              • {dayLabel}
            </span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {formattedDate} •{' '}
            {isSunday
              ? t('साप्ताहिक शाळा सुट्टी', 'Weekly School Holiday')
              : t(
                  `${totalBusyCount} कार्यरत तास, ${freePeriodCount} मोकळे तास`,
                  `${totalBusyCount} active periods, ${freePeriodCount} free periods`
                )}
          </p>
        </div>

        {!isSunday && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onFilterChange('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timelineFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t(`सर्व (${periodTimings.length})`, `All (${periodTimings.length})`)}
            </button>
            <button
              type="button"
              onClick={() => onFilterChange('busy')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timelineFilter === 'busy'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t(`फक्त तास (${totalBusyCount})`, `Classes (${totalBusyCount})`)}
            </button>
          </div>
        )}
      </div>

      {visiblePeriods.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Coffee className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {t('आज कोणतेही नियोजित तास नाहीत', 'No classes scheduled on this day')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('सर्व तासिका मोकळ्या आहेत.', 'All periods are currently free.')}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visiblePeriods.map((p) => {
            const isBreakAfter = p.period === 4 && timelineFilter === 'all' && !isSunday;
            return (
              <React.Fragment key={p.period}>
                {renderPeriodRow(p)}
                {isBreakAfter && (
                  <div className="py-2 px-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
                    <span className="flex items-center gap-2">
                      <Utensils className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      {t('दुपारची मोठी सुट्टी (Lunch Recess)', 'Lunch Break / Recess')}
                    </span>
                    <span className="font-mono">{lunchBreakLabel}</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </Card>
  );
};

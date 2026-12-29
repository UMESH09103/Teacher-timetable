import React, { useState, useEffect } from 'react';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  DEFAULT_PERIOD_TIMINGS,
  DEFAULT_SATURDAY_TIMINGS,
  DAYS_OF_WEEK,
  DAY_NAMES_MARATHI,
  getSavedDailyPeriodTimings
} from '../../constants';
import {
  Settings,
  Clock,
  Check,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  Coffee,
  Save,
  CheckCircle2,
  Copy
} from 'lucide-react';
import api from '../../services/api';

const addMinutesToTime = (timeStr, minutesToAdd = 35) => {
  if (!timeStr) return '04:55';
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const total = (h * 60 + m + minutesToAdd) % (24 * 60);
  const nextH = String(Math.floor(total / 60)).padStart(2, '0');
  const nextM = String(total % 60).padStart(2, '0');
  return `${nextH}:${nextM}`;
};

const calculateDuration = (start, end) => {
  if (!start || !end) return 0;
  try {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    const startTotal = startH * 60 + startM;
    let endTotal = endH * 60 + endM;
    if (endTotal < startTotal) {
      endTotal += 12 * 60;
    }
    return Math.max(0, endTotal - startTotal);
  } catch {
    return 0;
  }
};

export const SettingsPage = () => {
  const { success, error, info } = useToast();
  const { isMarathi, t } = useLanguage();

  const [schoolName, setSchoolName] = useState('विद्यामंदिर राजापूर');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [contactEmail, setContactEmail] = useState('admin@school.com');
  const [isSaving, setIsSaving] = useState(false);

  // Per-day bell schedule state (Mon–Sat independently customizable)
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [isPeriodEditMode, setIsPeriodEditMode] = useState(false);
  const [dailyTimings, setDailyTimings] = useState(() => getSavedDailyPeriodTimings());

  const activePeriods = dailyTimings[selectedDay] || DEFAULT_PERIOD_TIMINGS;

  useEffect(() => {
    let cancelled = false;
    api
      .get('/settings')
      .then((res) => {
        if (cancelled || !res.data?.success || !res.data.data) return;
        const s = res.data.data;
        if (s.schoolName) setSchoolName(s.schoolName);
        if (s.academicYear) setAcademicYear(s.academicYear);
        if (s.contactEmail) setContactEmail(s.contactEmail);

        const baseWeekday =
          Array.isArray(s.periodTimings) && s.periodTimings.length > 0
            ? s.periodTimings
            : DEFAULT_PERIOD_TIMINGS;

        const nextDaily = {
          Monday: baseWeekday,
          Tuesday: baseWeekday,
          Wednesday: baseWeekday,
          Thursday: baseWeekday,
          Friday: baseWeekday,
          Saturday: DEFAULT_SATURDAY_TIMINGS
        };

        if (s.dailyPeriodTimings && typeof s.dailyPeriodTimings === 'object') {
          for (const day of DAYS_OF_WEEK) {
            if (Array.isArray(s.dailyPeriodTimings[day]) && s.dailyPeriodTimings[day].length > 0) {
              nextDaily[day] = s.dailyPeriodTimings[day];
            }
          }
        }

        setDailyTimings(nextDaily);
        localStorage.setItem('custom_period_timings', JSON.stringify(nextDaily.Monday));
        localStorage.setItem('custom_daily_period_timings', JSON.stringify(nextDaily));
      })
      .catch((err) => {
        console.error('Could not fetch settings from API, using cached:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const updateDayPeriods = (day, updater) => {
    setDailyTimings((prev) => ({
      ...prev,
      [day]: updater(prev[day] || DEFAULT_PERIOD_TIMINGS)
    }));
  };

  const handlePeriodChange = (index, field, value) => {
    updateDayPeriods(selectedDay, (list) => {
      const next = [...list];
      const startTime = field === 'startTime' ? value : next[index].startTime;
      const endTime = field === 'endTime' ? value : next[index].endTime;
      next[index] = {
        ...next[index],
        [field]: value,
        label: `Period ${next[index].period} (${startTime} - ${endTime})`
      };
      return next;
    });
  };

  const handleAddPeriod = () => {
    if (activePeriods.length >= 12) {
      error(t('कमाल १२ तास जोडता येतात.', 'A maximum of 12 periods per day is allowed.'));
      return;
    }

    updateDayPeriods(selectedDay, (list) => {
      const nextPeriodNum = list.length + 1;
      const lastPeriod = list[list.length - 1];
      const newStart = lastPeriod ? lastPeriod.endTime : selectedDay === 'Saturday' ? '11:15' : '04:20';
      const newEnd = addMinutesToTime(newStart, 35);
      return [
        ...list,
        {
          period: nextPeriodNum,
          startTime: newStart,
          endTime: newEnd,
          label: `Period ${nextPeriodNum} (${newStart} - ${newEnd})`
        }
      ];
    });
    setIsPeriodEditMode(true);
    info(
      isMarathi
        ? `${DAY_NAMES_MARATHI[selectedDay]} साठी नवीन तास P${activePeriods.length + 1} जोडला. वेळ तपासून जतन करा.`
        : `Added Period ${activePeriods.length + 1} for ${selectedDay}. Review the timing and save.`
    );
  };

  const handleRemovePeriod = (index) => {
    if (activePeriods.length <= 4) {
      error(t('किमान ४ तास आवश्यक आहेत', 'A minimum of 4 periods is required'));
      return;
    }
    updateDayPeriods(selectedDay, (list) =>
      list
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({
          ...item,
          period: idx + 1,
          label: `Period ${idx + 1} (${item.startTime} - ${item.endTime})`
        }))
    );
  };

  const handleResetCurrentDay = () => {
    const defaults =
      selectedDay === 'Saturday' ? DEFAULT_SATURDAY_TIMINGS : DEFAULT_PERIOD_TIMINGS;
    updateDayPeriods(selectedDay, () => defaults.map((p) => ({ ...p })));
    info(
      isMarathi
        ? `${DAY_NAMES_MARATHI[selectedDay]} च्या वेळा मूळ स्वरूपात पूर्ववत केल्या`
        : `${selectedDay} timings reset to defaults`
    );
  };

  const handleCopyToWeekdays = () => {
    const snapshot = activePeriods.map((p) => ({ ...p }));
    setDailyTimings((prev) => ({
      ...prev,
      Monday: snapshot.map((p) => ({ ...p })),
      Tuesday: snapshot.map((p) => ({ ...p })),
      Wednesday: snapshot.map((p) => ({ ...p })),
      Thursday: snapshot.map((p) => ({ ...p })),
      Friday: snapshot.map((p) => ({ ...p }))
    }));
    success(
      isMarathi
        ? `${DAY_NAMES_MARATHI[selectedDay]} च्या वेळा सोमवार ते शुक्रवार लागू केल्या (शनिवार स्वतंत्र राहील).`
        : `Copied ${selectedDay} schedule to Monday–Friday (Saturday remains independent).`
    );
  };

  const handleSaveAll = async (e) => {
    e?.preventDefault();
    try {
      setIsSaving(true);
      const payload = {
        schoolName,
        academicYear,
        contactEmail,
        periodTimings: dailyTimings.Monday,
        dailyPeriodTimings: dailyTimings
      };

      await api.put('/settings', payload);
      localStorage.setItem('custom_period_timings', JSON.stringify(dailyTimings.Monday));
      localStorage.setItem('custom_daily_period_timings', JSON.stringify(dailyTimings));
      window.dispatchEvent(
        new CustomEvent('periodTimingsUpdated', {
          detail: dailyTimings.Monday
        })
      );

      success(
        isMarathi
          ? 'शाळा सेटिंग्ज व दिवसनिहाय वेळापत्रक वेळा यशस्वीरित्या जतन केल्या!'
          : 'School settings and day-wise bell schedules saved successfully!'
      );
      setIsPeriodEditMode(false);
    } catch (err) {
      console.error('Failed to save settings:', err);
      localStorage.setItem('custom_period_timings', JSON.stringify(dailyTimings.Monday));
      localStorage.setItem('custom_daily_period_timings', JSON.stringify(dailyTimings));
      window.dispatchEvent(
        new CustomEvent('periodTimingsUpdated', {
          detail: dailyTimings.Monday
        })
      );
      success(
        isMarathi
          ? 'दिवसनिहाय वेळा स्थानिक स्तरावर लागू झाल्या!'
          : 'Day-wise schedules updated locally!'
      );
      setIsPeriodEditMode(false);
    } finally {
      setIsSaving(false);
    }
  };

  const p4 = activePeriods.find((p) => p.period === 4);
  const p5 = activePeriods.find((p) => p.period === 5);
  const breakDuration = p4 && p5 ? calculateDuration(p4.endTime, p5.startTime) : 0;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-subtle">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-slate-800 border border-brand-100 dark:border-slate-700/60 p-2.5 flex items-center justify-center text-brand-600 dark:text-brand-400 shrink-0">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              {isMarathi ? 'शाळा सेटिंग्ज व दिवसनिहाय वेळ रचना' : 'School Settings & Day-Wise Bell Schedule'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isMarathi
                ? 'सोमवार ते शनिवार प्रत्येक दिवसासाठी स्वतंत्र तासिका वेळा सेट करा (शनिवार सकाळ सत्र समर्थन).'
                : 'Customize independent period timings for every weekday, including Saturday morning schedules.'}
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleSaveAll}
          variant="primary"
          size="md"
          isLoading={isSaving}
          leftIcon={<Save className="w-4 h-4" />}
          className="shadow-md shadow-brand-500/20"
        >
          {isMarathi ? 'सर्व बदल जतन करा' : 'Save All Settings'}
        </Button>
      </div>

      {/* Institutional Profile Information */}
      <Card className="p-6">
        <CardHeader
          title={isMarathi ? 'शाळेची मूलभूत माहिती' : 'Institutional Information'}
          subtitle={
            isMarathi
              ? 'शाळेचे नाव, शैक्षणिक वर्ष आणि अधिकृत संपर्क ईमेल'
              : 'School identity, academic session, and administrative contacts'
          }
        />
        <div className="space-y-4 mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {isMarathi ? 'शाळेचे नाव (School Name)' : 'School Name'}
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {isMarathi ? 'शैक्षणिक वर्ष (Academic Year)' : 'Academic Session / Year'}
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {isMarathi ? 'प्रशासकीय ईमेल (Administrative Email)' : 'Administrative Email'}
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              required
            />
          </div>
        </div>
      </Card>

      {/* Day-Wise Bell Schedule Editor */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tight">
                {isMarathi ? 'दिवसनिहाय तास वेळ रचना' : 'Day-Wise Bell Schedule'}
              </h3>
              {isPeriodEditMode && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-white">
                  <Edit3 className="w-3 h-3" />
                  {isMarathi ? 'वेळ संपादन सुरू' : 'Editing Mode'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isMarathi
                ? 'दिवस निवडा आणि त्या दिवसाच्या तासिकांच्या स्वतंत्र वेळा बदला.'
                : 'Select a day below to customize its bell timings independently.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              id="add-period-btn"
              onClick={handleAddPeriod}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('तास जोडा', 'Add Period')}</span>
            </button>

            {isPeriodEditMode && (
              <>
                <button
                  type="button"
                  onClick={handleCopyToWeekdays}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 transition-colors flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t('सोम–शुक्र लागू करा', 'Copy to Mon–Fri')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCurrentDay}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('मूळ वेळ', 'Reset Day')}</span>
                </button>
              </>
            )}

            <button
              type="button"
              id="toggle-period-edit-mode-btn"
              onClick={() => setIsPeriodEditMode(!isPeriodEditMode)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
                isPeriodEditMode
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-brand-600 hover:bg-brand-700 text-white'
              }`}
            >
              {isPeriodEditMode ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('संपादन पूर्ण', 'Done Editing')}</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  <span>{t('वेळा बदला', 'Edit Timings')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Day Selector Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {DAYS_OF_WEEK.map((day) => {
            const isSelected = selectedDay === day;
            const isSat = day === 'Saturday';
            const count = (dailyTimings[day] || []).length;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                  isSelected
                    ? isSat
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                      : 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : isSat
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60 hover:bg-amber-100'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{isMarathi ? DAY_NAMES_MARATHI[day] : day.slice(0, 3)}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                    isSelected ? 'bg-white/25 text-white' : 'bg-black/5 dark:bg-white/10'
                  }`}
                >
                  {count}P
                </span>
              </button>
            );
          })}
        </div>

        {selectedDay === 'Saturday' && (
          <div className="mt-4 p-3 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
            <span className="font-semibold">
              {t(
                'शनिवार स्वतंत्र वेळापत्रक (सकाळचे अर्ध-दिवस सत्र). येथे केलेले बदल इतर दिवसांवर परिणाम करणार नाहीत.',
                'Saturday has its own independent schedule (morning half-day default). Changes here do not affect Mon–Fri.'
              )}
            </span>
          </div>
        )}

        {/* Period Slots */}
        <div className="mt-5 space-y-3">
          {activePeriods.map((p, idx) => {
            const duration = calculateDuration(p.startTime, p.endTime);
            const isBreakAfter = p.period === 4 && breakDuration > 0;

            return (
              <React.Fragment key={`${selectedDay}-${p.period}`}>
                <div
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    isPeriodEditMode
                      ? 'bg-white dark:bg-slate-800/90 border-brand-300 dark:border-brand-700/60 shadow-sm'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl text-white font-black flex items-center justify-center text-xs shrink-0 ${
                        selectedDay === 'Saturday'
                          ? 'bg-gradient-to-br from-amber-500 to-orange-600'
                          : 'bg-gradient-to-br from-brand-500 to-indigo-600'
                      }`}
                    >
                      P{p.period}
                    </div>
                    <div>
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white block">
                        {isMarathi ? `तास क्रमांक ${p.period}` : `Period ${p.period}`}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold block">
                        {t('कालावधी:', 'Duration:')}{' '}
                        <strong className="text-brand-600 dark:text-brand-400">
                          {duration > 0 ? `${duration} mins` : '--'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                    {isPeriodEditMode ? (
                      <div className="flex items-center gap-2">
                        <div className="flex flex-col">
                          <label className="text-[10px] font-bold text-slate-500 mb-0.5">
                            {t('सुरू वेळ', 'Start')}
                          </label>
                          <input
                            type="time"
                            value={p.startTime}
                            onChange={(e) => handlePeriodChange(idx, 'startTime', e.target.value)}
                            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-mono font-bold"
                          />
                        </div>
                        <span className="text-slate-400 font-bold self-end mb-2">–</span>
                        <div className="flex flex-col">
                          <label className="text-[10px] font-bold text-slate-500 mb-0.5">
                            {t('समाप्ती वेळ', 'End')}
                          </label>
                          <input
                            type="time"
                            value={p.endTime}
                            onChange={(e) => handlePeriodChange(idx, 'endTime', e.target.value)}
                            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-mono font-bold"
                          />
                        </div>
                        {activePeriods.length > 4 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePeriod(idx)}
                            className="self-end mb-1 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                            title={t('हा तास हटवा', 'Remove period')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200">
                        <Clock className="w-3.5 h-3.5 text-brand-500" />
                        <span>
                          {p.startTime} – {p.endTime}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {isBreakAfter && (
                  <div className="my-2 p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300 px-4">
                    <div className="flex items-center gap-2">
                      <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>{t('मधली सुट्टी (Recess Break)', 'Recess Break')}</span>
                    </div>
                    <span className="font-mono text-[11px]">
                      {p4.endTime} – {p5.startTime} ({breakDuration} mins)
                    </span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {isPeriodEditMode && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleAddPeriod}
              className="px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 text-xs font-bold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/30 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>{t(`+ ${DAY_NAMES_MARATHI[selectedDay]} साठी नवीन तास जोडा`, `+ Add Period for ${selectedDay}`)}</span>
            </button>

            <Button
              type="button"
              variant="success"
              size="sm"
              isLoading={isSaving}
              leftIcon={<Check className="w-4 h-4" />}
              onClick={handleSaveAll}
            >
              {t('सर्व दिवसांच्या वेळा जतन करा', 'Save All Day Schedules')}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

export default SettingsPage;

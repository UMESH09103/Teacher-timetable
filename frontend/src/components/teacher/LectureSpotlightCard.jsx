import React from 'react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { CheckCircle2, ArrowRight, Sparkles, MapPin } from 'lucide-react';

/**
 * Displays the current live lecture, next upcoming lecture, holiday notice,
 * or daily completion summary in the teacher dashboard sidebar.
 */
export const LectureSpotlightCard = ({ spotlightInfo, onOpenTimetable, t }) => {
  const { mode, slot } = spotlightInfo;

  if (mode === 'holiday') {
    return (
      <Card className="p-6 bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white border-0 shadow-xl shadow-amber-500/20">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-200 block mb-2">
          {t('साप्ताहिक स्थिती', 'WEEKLY STATUS')}
        </span>
        <h2 className="text-2xl font-black mb-1">
          {t('रविवार साप्ताहिक सुट्टी', 'Sunday Weekly Holiday')}
        </h2>
        <p className="text-xs text-amber-100 font-medium mb-5">
          {t('आज कोणतेही नियमित तास नाहीत', 'No regular lectures scheduled today')}
        </p>
        <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-xs space-y-2.5">
          <p className="text-amber-50 leading-relaxed">
            {t(
              'शाळेचे नियमित कामकाज सोमवार ते शनिवार सुरू राहते. पुढील कार्यदिनाचे नियोजन पाहण्यासाठी वेळापत्रक तपासा.',
              'School sessions run Monday through Saturday. Preview your next Monday timetable anytime.'
            )}
          </p>
          <div className="pt-2 border-t border-white/15 flex items-center justify-between font-bold">
            <span>{t('पुढील कार्यदिन:', 'Next Working Day:')}</span>
            <span>{t('सोमवार (Monday)', 'Monday')}</span>
          </div>
        </div>
      </Card>
    );
  }

  if (slot) {
    const gradientClass =
      mode === 'live'
        ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 shadow-emerald-500/20'
        : slot.kind === 'substitution'
          ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 shadow-blue-500/20'
          : 'bg-gradient-to-br from-brand-600 via-indigo-600 to-indigo-700 shadow-brand-500/20';

    const titleText =
      mode === 'live'
        ? t('सध्या सुरू असलेला तास', 'LIVE SESSION NOW')
        : mode === 'upcoming'
          ? t('पुढील आगामी तास', 'NEXT UPCOMING LECTURE')
          : t('दिवसातील पहिला तास', 'FIRST SCHEDULED LECTURE');

    return (
      <Card className={`p-6 text-white border-0 shadow-xl ${gradientClass}`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/80">
            {titleText}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-white/15 border border-white/20">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                mode === 'live' ? 'bg-emerald-300 animate-ping' : 'bg-white'
              }`}
            />
            {slot.kind === 'substitution' ? t('पर्यायी', 'SUB') : t('नियमित', 'REGULAR')}
          </span>
        </div>

        <div className="text-3xl font-black tracking-tight mb-0.5">
          {t('तासिका क्र.', 'Period')} {slot.periodNumber}
        </div>
        <p className="text-xs text-white/85 font-mono mb-5">
          {slot.startTime} – {slot.endTime}
        </p>

        <div className="space-y-3 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-white/80">{t('वर्ग:', 'Class:')}</span>
            <span className="text-sm font-extrabold text-right">
              {slot.classId?.displayName ||
                `Class ${slot.classId?.className}-${slot.classId?.division}`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-white/80">{t('विषय:', 'Subject:')}</span>
            <span className="text-sm font-bold text-right truncate">
              {slot.subjectId?.marathiName || slot.subjectId?.name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-white/80">{t('खोली क्र.:', 'Room:')}</span>
            <span className="text-sm font-bold font-mono flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-white/75" />
              {slot.roomNumber || '—'}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-white/85 font-medium">
          <span>
            {mode === 'live'
              ? t('तासिका प्रगतीपथावर आहे', 'Class currently in progress')
              : t('अध्यापनासाठी सज्ज', 'Prepared for instruction')}
          </span>
          <Sparkles className="w-4 h-4 text-white/80" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <h3 className="text-base font-black text-slate-900 dark:text-white">
        {mode === 'completed'
          ? t('आजचे सर्व तास पूर्ण झाले आहेत', 'All Lectures Completed Today')
          : t('नियोजित तास उपलब्ध नाहीत', 'No Lectures Scheduled')}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
        {mode === 'completed'
          ? t(
              'आजच्या सर्व नियमित व पर्यायी तासिका पूर्ण झाल्या आहेत. तुम्ही तुमचे साप्ताहिक वेळापत्रक तपासू शकता.',
              'All regular and substitution sessions for today have concluded. Review your weekly schedule anytime.'
            )
          : t(
              'निवडलेल्या तारखेसाठी कोणतेही तास नेमलेले नाहीत.',
              'No regular or substitute periods are assigned on this date.'
            )}
      </p>
      <Button
        variant="outline"
        size="sm"
        onClick={onOpenTimetable}
        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
        className="mt-4 w-full"
      >
        {t('साप्ताहिक वेळापत्रक पहा', 'Open Weekly Timetable')}
      </Button>
    </Card>
  );
};

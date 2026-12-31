import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CardSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp } from '../../utils/shareUtils';
import { sortClassesAsc } from '../../utils/sortUtils';
import {
  CheckCircle2,
  UserCheck,
  Clock,
  Sparkles,
  Save,
  Share2,
  Minus,
  Plus
} from 'lucide-react';
import api from '../../services/api';

export const MarkAttendance = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const { t } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const teacherId = user?.teacherId?._id || user?.teacherId;
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingAttendance, setExistingAttendance] = useState(null);

  const [totalBoys, setTotalBoys] = useState(25);
  const [totalGirls, setTotalGirls] = useState(20);
  const [boysPresent, setBoysPresent] = useState(25);
  const [girlsPresent, setGirlsPresent] = useState(20);
  const [totalLeave, setTotalLeave] = useState(0);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .get('/classes')
      .then((res) => {
        if (cancelled || !res.data.success) return;
        const all = sortClassesAsc(res.data.data);
        const myClasses = all.filter((c) => {
          const ctId = typeof c.classTeacher === 'object' ? c.classTeacher?._id : c.classTeacher;
          return ctId && String(ctId) === String(teacherId);
        });
        setClasses(myClasses);
        if (myClasses.length > 0) setSelectedClassId(myClasses[0]._id);
        else setSelectedClassId('');
      })
      .catch(() => {
        if (!cancelled) error(t('वर्ग यादी लोड करण्यात अयशस्वी', 'Failed to load class list'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [teacherId, error, t]);

  useEffect(() => {
    if (!selectedClassId || !selectedDate) return undefined;
    let cancelled = false;

    api
      .get(`/attendance/check?date=${selectedDate}&classId=${selectedClassId}`)
      .then((res) => {
        if (cancelled) return;
        const selectedCls = classes.find((c) => c._id === selectedClassId);
        const defaultBoys = selectedCls?.boysCount || 25;
        const defaultGirls = selectedCls?.girlsCount || 20;

        if (res.data.exists && res.data.data) {
          const att = res.data.data;
          setExistingAttendance(att);
          setTotalBoys(att.totalBoys || defaultBoys);
          setTotalGirls(att.totalGirls || defaultGirls);
          setBoysPresent(att.boysPresent !== undefined ? att.boysPresent : defaultBoys);
          setGirlsPresent(att.girlsPresent !== undefined ? att.girlsPresent : defaultGirls);
          setTotalLeave(att.totalLeave || 0);
          setRemarks(att.remarks || '');
        } else {
          setExistingAttendance(null);
          setTotalBoys(defaultBoys);
          setTotalGirls(defaultGirls);
          setBoysPresent(defaultBoys);
          setGirlsPresent(defaultGirls);
          setTotalLeave(0);
          setRemarks('');
        }
      })
      .catch((err) => console.error(err));

    return () => {
      cancelled = true;
    };
  }, [selectedClassId, selectedDate, classes]);

  const selectedClass = classes.find((c) => c._id === selectedClassId);
  const classLabel =
    selectedClass?.displayName ||
    (selectedClass ? `Class ${selectedClass.className}-${selectedClass.division}` : '');

  const boysAbsent = Math.max(0, totalBoys - boysPresent);
  const girlsAbsent = Math.max(0, totalGirls - girlsPresent);
  const totalEnrolled = totalBoys + totalGirls;
  const totalPresent = boysPresent + girlsPresent;
  const totalAbsent = boysAbsent + girlsAbsent;
  const percentage = totalEnrolled > 0 ? Math.round((totalPresent / totalEnrolled) * 100) : 0;

  const handleMarkAllPresent = () => {
    setBoysPresent(totalBoys);
    setGirlsPresent(totalGirls);
    setTotalLeave(0);
  };

  const handleShare = () => {
    shareOnWhatsApp(
      `✅ *दैनिक वर्ग उपस्थिती (${selectedDate})*\n` +
        `वर्ग: ${classLabel}\n` +
        `मुले: ${boysPresent}/${totalBoys} (गैरहजर: ${boysAbsent})\n` +
        `मुली: ${girlsPresent}/${totalGirls} (गैरहजर: ${girlsAbsent})\n` +
        `एकूण उपस्थित: ${totalPresent}/${totalEnrolled} (${percentage}%)` +
        (remarks ? `\nशेरा: ${remarks}` : '')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedClassId) return;

    setIsSubmitting(true);
    try {
      const res = await api.post('/attendance', {
        date: selectedDate,
        classId: selectedClassId,
        totalBoys,
        totalGirls,
        boysPresent,
        boysAbsent,
        girlsPresent,
        girlsAbsent,
        totalLeave,
        remarks
      });
      if (res.data.success) {
        success(
          existingAttendance
            ? t('हजेरी अद्ययावत केली.', 'Attendance updated successfully.')
            : t('दैनिक हजेरी जतन केली.', 'Daily attendance recorded successfully.')
        );
        setExistingAttendance(res.data.data);
      }
    } catch (err) {
      error(err.response?.data?.message || t('हजेरी जतन करता आली नाही.', 'Failed to record attendance.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoading && classes.length === 0) {
    return (
      <div className="max-w-lg mx-auto my-12 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
          <UserCheck className="w-7 h-7 text-slate-400" />
        </div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">
          {t('फक्त वर्गशिक्षकांसाठी', 'Class Teachers Only')}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t(
            'दैनंदिन विद्यार्थी उपस्थिती भरण्याचा अधिकार फक्त संबंधित वर्गाच्या वर्गशिक्षकांनाच आहे.',
            'Only teachers assigned as a Class Teacher can mark daily student attendance.'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              {t('विद्यार्थी हजेरी नोंदणी', 'MARK ATTENDANCE')}
            </span>
            {existingAttendance ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 border border-emerald-400/30 text-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> {t('नोंद झाली आहे', 'Submitted')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 border border-amber-400/30 text-amber-200">
                <Clock className="w-3 h-3" /> {t('नोंद प्रलंबित', 'Pending')}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('दैनिक विद्यार्थी उपस्थिती नोंदवा', 'Mark Daily Class Attendance')}
          </h1>
          <p className="text-xs text-slate-300">
            {t('मुले व मुलींची संख्या + / - बटणाने झटपट बदला आणि जतन करा.', 'Quickly adjust boys and girls attendance with + / - buttons and save.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-xs">
            <button
              type="button"
              onClick={() => setSelectedDate(todayStr)}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                selectedDate === todayStr ? 'bg-white text-slate-900' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {t('आज', 'Today')}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(yesterdayStr)}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                selectedDate === yesterdayStr ? 'bg-white text-slate-900' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {t('काल', 'Yesterday')}
            </button>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white [color-scheme:dark]"
          />
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-bold"
          >
            {classes.map((c) => (
              <option key={c._id} value={c._id} className="text-slate-900">
                {c.displayName || `Class ${c.className}-${c.division}`}
                {c.classTeacher?._id === teacherId ? ' ★' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <CardSkeleton />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Live Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">{t('एकूण पटसंख्या', 'Total Enrolled')}</span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{totalEnrolled}</div>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/60 shadow-xs">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">{t('एकूण हजर', 'Present')}</span>
              <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">{totalPresent}</div>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 shadow-xs">
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 block">{t('एकूण गैरहजर', 'Absent')}</span>
              <div className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5">{totalAbsent}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 block">{t('उपस्थिती %', 'Rate')}</span>
              <div className="text-2xl font-black text-brand-600 dark:text-brand-400 mt-0.5">{percentage}%</div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1.5 overflow-hidden">
                <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${percentage}%` }} />
              </div>
            </div>
          </div>

          {/* Interactive Boys & Girls Counters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card className="p-6 space-y-4 border-blue-200/80 dark:border-blue-900/50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  👦 {t('मुलांची उपस्थिती (Boys)', 'Boys Attendance')}
                </h3>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500">{t('पट:', 'Total:')}</span>
                  <input
                    type="number"
                    min="0"
                    value={totalBoys}
                    onChange={(e) => {
                      const v = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setTotalBoys(v);
                      if (boysPresent > v) setBoysPresent(v);
                    }}
                    className="w-16 px-2 py-1 text-center font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBoysPresent((v) => Math.max(0, v - 1))}
                  className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-950/60 flex items-center justify-center text-slate-800 dark:text-white transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <input
                  type="number"
                  min="0"
                  max={totalBoys}
                  value={boysPresent}
                  onChange={(e) => setBoysPresent(Math.min(totalBoys, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                  className="flex-1 py-2.5 text-center text-3xl font-black rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300"
                />
                <button
                  type="button"
                  onClick={() => setBoysPresent((v) => Math.min(totalBoys, v + 1))}
                  className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-950/60 flex items-center justify-center text-slate-800 dark:text-white transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs flex justify-between font-bold text-slate-500">
                <span>{t('गैरहजर मुले:', 'Absent Boys:')}</span>
                <span className="text-rose-600">{boysAbsent}</span>
              </div>
            </Card>

            <Card className="p-6 space-y-4 border-pink-200/80 dark:border-pink-900/50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  👧 {t('मुलींची उपस्थिती (Girls)', 'Girls Attendance')}
                </h3>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-500">{t('पट:', 'Total:')}</span>
                  <input
                    type="number"
                    min="0"
                    value={totalGirls}
                    onChange={(e) => {
                      const v = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setTotalGirls(v);
                      if (girlsPresent > v) setGirlsPresent(v);
                    }}
                    className="w-16 px-2 py-1 text-center font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGirlsPresent((v) => Math.max(0, v - 1))}
                  className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-pink-950/60 flex items-center justify-center text-slate-800 dark:text-white transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <input
                  type="number"
                  min="0"
                  max={totalGirls}
                  value={girlsPresent}
                  onChange={(e) => setGirlsPresent(Math.min(totalGirls, Math.max(0, parseInt(e.target.value, 10) || 0)))}
                  className="flex-1 py-2.5 text-center text-3xl font-black rounded-2xl border border-pink-200 dark:border-pink-800 bg-pink-50/40 dark:bg-pink-950/20 text-pink-700 dark:text-pink-300"
                />
                <button
                  type="button"
                  onClick={() => setGirlsPresent((v) => Math.min(totalGirls, v + 1))}
                  className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-pink-950/60 flex items-center justify-center text-slate-800 dark:text-white transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="text-xs flex justify-between font-bold text-slate-500">
                <span>{t('गैरहजर मुली:', 'Absent Girls:')}</span>
                <span className="text-rose-600">{girlsAbsent}</span>
              </div>
            </Card>
          </div>

          {/* Save & Share Strip */}
          <Card className="p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={t('विशेष टीप / गैरहजेरीचे कारण (ऐच्छिक)...', 'Optional remarks or absence reason...')}
              className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <Button type="button" variant="outline" size="sm" leftIcon={<Sparkles className="w-4 h-4 text-amber-500" />} onClick={handleMarkAllPresent}>
                {t('सर्व हजर', 'All Present')}
              </Button>
              <Button type="button" variant="success" size="sm" leftIcon={<Share2 className="w-4 h-4" />} onClick={handleShare}>
                WhatsApp
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
                {existingAttendance ? t('बदल जतन करा', 'Update Attendance') : t('हजेरी जतन करा', 'Submit Attendance')}
              </Button>
            </div>
          </Card>
        </form>
      )}
    </div>
  );
};

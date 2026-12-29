import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { UserAvatar } from '../../components/common/UserAvatar';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { CardSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { LectureSpotlightCard } from '../../components/teacher/LectureSpotlightCard';
import { DailyPeriodTimeline } from '../../components/teacher/DailyPeriodTimeline';
import {
  DAY_NAMES_MARATHI,
  getSavedDailyPeriodTimings,
  getPeriodTimingsForDay,
  getLiveBellPeriodInfo
} from '../../constants';
import {
  BookOpen,
  Repeat,
  CheckCircle2,
  Calendar,
  CalendarDays,
  Bell,
  ArrowRight,
  ChevronRight,
  UserCheck,
  Coffee,
  ShieldCheck,
  Activity,
  AlertTriangle,
  Layers
} from 'lucide-react';
import api from '../../services/api';

const formatLocalDateStr = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getNextMondayFromDateStr = (dateStr) => {
  const base = new Date(`${dateStr}T00:00:00`);
  const daysUntilMon = (1 + 7 - base.getDay()) % 7 || 7;
  base.setDate(base.getDate() + daysUntilMon);
  return formatLocalDateStr(base);
};

const getTimeGreeting = (now, t) => {
  const hour = now.getHours();
  if (hour < 12) return t('सुप्रभात', 'Good Morning');
  if (hour < 17) return t('शुभ दुपार', 'Good Afternoon');
  return t('शुभ संध्याकाळ', 'Good Evening');
};

const fetchTeacherPortalSnapshot = async (teacherId, targetDate) => {
  const [tRes, subRes, cRes] = await Promise.all([
    api.get(`/teachers/${teacherId}?date=${targetDate}`),
    api.get(`/substitutions?teacherId=${teacherId}`),
    api.get('/classes')
  ]);

  const snapshot = {
    teacherData: tRes.data.success ? tRes.data.data : undefined,
    assignedSubs: subRes.data.success
      ? subRes.data.data.filter(
          (s) => s.substituteTeacherId?._id === teacherId || s.substituteTeacherId === teacherId
        )
      : undefined,
    classTeacherOf: undefined,
    attendanceStatus: null
  };

  if (cRes.data.success) {
    const myClass = cRes.data.data.find(
      (c) => c.classTeacher?._id === teacherId || c.classTeacher === teacherId
    );
    snapshot.classTeacherOf = myClass || null;

    if (myClass) {
      try {
        const attRes = await api.get(`/attendance/check?date=${targetDate}&classId=${myClass._id}`);
        if (attRes.data.success) {
          snapshot.attendanceStatus = attRes.data.exists ? attRes.data.data : null;
        }
      } catch {
        snapshot.attendanceStatus = null;
      }
    }
  }

  return snapshot;
};

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();
  const navigate = useNavigate();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const nextMondayStr = useMemo(() => getNextMondayFromDateStr(todayStr), [todayStr]);
  const teacherId = user?.teacherId?._id || user?.teacherId;

  const [teacherData, setTeacherData] = useState(null);
  const [assignedSubs, setAssignedSubs] = useState([]);
  const [classTeacherOf, setClassTeacherOf] = useState(null);
  const [attendanceStatus, setAttendanceStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(teacherId));
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [timelineFilter, setTimelineFilter] = useState('all');
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [dailyTimings, setDailyTimings] = useState(() => getSavedDailyPeriodTimings());

  // Live clock ticker for bell schedule & spotlight lecture
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Listen to school-wide day-wise period timing updates
  useEffect(() => {
    const handleTimingsUpdate = () => {
      setDailyTimings(getSavedDailyPeriodTimings());
    };
    window.addEventListener('periodTimingsUpdated', handleTimingsUpdate);
    return () => window.removeEventListener('periodTimingsUpdated', handleTimingsUpdate);
  }, []);

  const applyPortalSnapshot = (snapshot) => {
    if (snapshot.teacherData !== undefined) setTeacherData(snapshot.teacherData);
    if (snapshot.assignedSubs !== undefined) setAssignedSubs(snapshot.assignedSubs);
    if (snapshot.classTeacherOf !== undefined) setClassTeacherOf(snapshot.classTeacherOf);
    setAttendanceStatus(snapshot.attendanceStatus);
  };

  useEffect(() => {
    if (!teacherId) return undefined;
    let cancelled = false;

    fetchTeacherPortalSnapshot(teacherId, selectedDate)
      .then((snapshot) => {
        if (!cancelled) applyPortalSnapshot(snapshot);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          error(t('डॅशबोर्ड माहिती लोड करण्यात त्रुटी आली.', 'Failed to load dashboard data.'));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [teacherId, selectedDate, error, t]);

  const handleDateChange = (nextDate) => {
    if (!nextDate || nextDate === selectedDate) return;
    setIsLoading(true);
    setSelectedDate(nextDate);
  };

  const handleMarkCompleted = async (subId) => {
    setUpdatingId(subId);
    try {
      const res = await api.put(`/substitutions/${subId}/status`, { status: 'completed' });
      if (res.data.success) {
        success(t('पर्यायी तास पूर्ण झाल्याची नोंद झाली. धन्यवाद!', 'Substitution duty marked as completed.'));
        const snapshot = await fetchTeacherPortalSnapshot(teacherId, selectedDate);
        applyPortalSnapshot(snapshot);
      }
    } catch (err) {
      error(err.response?.data?.message || t('स्थिती अद्ययावत करता आली नाही', 'Failed to update status'));
    } finally {
      setUpdatingId(null);
    }
  };

  // Derived schedule & date state
  const selectedDateObj = useMemo(() => new Date(`${selectedDate}T00:00:00`), [selectedDate]);
  const dayNameEnglish = selectedDateObj.toLocaleDateString('en-US', { weekday: 'long' });
  const dayNameMarathi = DAY_NAMES_MARATHI[dayNameEnglish] || dayNameEnglish;
  const isViewingToday = selectedDate === todayStr;
  const isSunday = Boolean(teacherData?.isHoliday) || selectedDateObj.getDay() === 0;
  const periodTimings = useMemo(
    () => getPeriodTimingsForDay(dayNameEnglish, dailyTimings),
    [dayNameEnglish, dailyTimings]
  );

  const schedule = useMemo(() => teacherData?.schedule || [], [teacherData]);
  const absenceRecord = teacherData?.absence || null;
  const absentPeriods = useMemo(() => absenceRecord?.affectedPeriods || [], [absenceRecord]);

  const todaySubs = useMemo(
    () => (isSunday ? [] : assignedSubs.filter((s) => s.date === selectedDate && s.status !== 'cancelled')),
    [assignedSubs, selectedDate, isSunday]
  );

  const activeTodaySubs = useMemo(() => todaySubs.filter((s) => s.status === 'assigned'), [todaySubs]);
  const completedTodaySubs = useMemo(() => todaySubs.filter((s) => s.status === 'completed'), [todaySubs]);

  const upcomingSubs = useMemo(
    () =>
      assignedSubs
        .filter((s) => s.date > selectedDate && s.status === 'assigned')
        .sort((a, b) => (a.date !== b.date ? a.date.localeCompare(b.date) : a.periodNumber - b.periodNumber)),
    [assignedSubs, selectedDate]
  );

  const liveBell = useMemo(() => getLiveBellPeriodInfo(currentTime, periodTimings), [currentTime, periodTimings]);

  const combinedBusySlots = useMemo(() => {
    if (isSunday) return [];
    const byPeriod = new Map();

    schedule.forEach((entry) => {
      byPeriod.set(entry.periodNumber, {
        kind: 'regular',
        periodNumber: entry.periodNumber,
        startTime: entry.startTime,
        endTime: entry.endTime,
        classId: entry.classId,
        subjectId: entry.subjectId,
        roomNumber: entry.roomNumber || entry.classId?.roomNumber
      });
    });

    todaySubs.forEach((sub) => {
      const timing = periodTimings.find((p) => p.period === sub.periodNumber);
      byPeriod.set(sub.periodNumber, {
        kind: 'substitution',
        periodNumber: sub.periodNumber,
        startTime: timing?.startTime || '',
        endTime: timing?.endTime || '',
        classId: sub.classId,
        subjectId: sub.subjectId,
        roomNumber: sub.roomNumber || sub.classId?.roomNumber
      });
    });

    return Array.from(byPeriod.values()).sort((a, b) => a.periodNumber - b.periodNumber);
  }, [isSunday, schedule, todaySubs, periodTimings]);

  const spotlightInfo = useMemo(() => {
    if (isSunday) return { mode: 'holiday', slot: null };
    if (combinedBusySlots.length === 0) return { mode: 'empty', slot: null };

    if (isViewingToday) {
      if (liveBell.liveStatus === 'in_session') {
        const currentSlot = combinedBusySlots.find((s) => s.periodNumber === liveBell.period);
        if (currentSlot) return { mode: 'live', slot: currentSlot };
        const upcomingLater = combinedBusySlots.find((s) => s.periodNumber > liveBell.period);
        return upcomingLater ? { mode: 'upcoming', slot: upcomingLater } : { mode: 'completed', slot: null };
      }

      if (liveBell.liveStatus === 'recess') {
        const afternoonSlot = combinedBusySlots.find((s) => s.periodNumber >= 5);
        return afternoonSlot ? { mode: 'upcoming', slot: afternoonSlot } : { mode: 'completed', slot: null };
      }

      if (liveBell.liveStatus === 'before') {
        return { mode: 'upcoming', slot: combinedBusySlots[0] };
      }

      return { mode: 'completed', slot: null };
    }

    return { mode: 'scheduled', slot: combinedBusySlots[0] };
  }, [isSunday, combinedBusySlots, isViewingToday, liveBell]);

  const totalRegularCount = isSunday ? 0 : schedule.length;
  const totalBusyCount = isSunday ? 0 : combinedBusySlots.length;
  const freePeriodCount = isSunday ? 0 : Math.max(0, periodTimings.length - totalBusyCount);
  const maxDailyPeriods = teacherData?.maxDailyPeriods || 6;
  const loadPercentage = Math.min(100, Math.round((totalBusyCount / maxDailyPeriods) * 100));

  const visiblePeriods = useMemo(() => {
    if (timelineFilter === 'busy' && !isSunday) {
      return periodTimings.filter((p) => combinedBusySlots.some((slot) => slot.periodNumber === p.period));
    }
    return periodTimings;
  }, [timelineFilter, isSunday, periodTimings, combinedBusySlots]);

  const classTotalStudents =
    classTeacherOf?.totalStudents ||
    (classTeacherOf ? (classTeacherOf.boysCount || 0) + (classTeacherOf.girlsCount || 0) : 0) ||
    45;
  const attendancePct = attendanceStatus
    ? attendanceStatus.percentage || Math.round((attendanceStatus.totalPresent / classTotalStudents) * 100)
    : 0;

  const formattedSelectedDate = selectedDateObj.toLocaleDateString(isMarathi ? 'mr-IN' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  if (isLoading && !teacherData) {
    return (
      <div className="space-y-6 animate-in fade-in">
        <div className="h-44 rounded-3xl bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <CardSkeleton />
          </div>
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <TableSkeleton rows={6} cols={3} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. HERO FACULTY COMMAND HEADER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-6 sm:p-7 text-white shadow-xl shadow-indigo-950/20">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-brand-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-16 w-64 h-64 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
          <div className="flex items-start gap-4 min-w-0">
            <div className="relative shrink-0">
              <UserAvatar
                user={teacherData || user}
                size="xl"
                ring={false}
                className="rounded-2xl ring-2 ring-white/25 bg-white/10 shadow-lg"
              />
              <span
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-900 ${
                  absenceRecord ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
              />
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 backdrop-blur-md border border-white/15 text-indigo-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  {t('के. व्ही. एन. नाईक संस्था • शिक्षक पोर्टल', 'K.V.N. Naik Sanstha • Faculty Portal')}
                </span>

                {isViewingToday && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800/90 border border-slate-700/80 text-slate-200">
                    <Activity
                      className={`w-3 h-3 ${
                        liveBell.liveStatus === 'in_session'
                          ? 'text-emerald-400 animate-pulse'
                          : 'text-amber-400'
                      }`}
                    />
                    {liveBell.label}
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                {getTimeGreeting(currentTime, t)}, {teacherData?.name || user?.name || t('शिक्षक', 'Faculty')}
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                {teacherData?.employeeId && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 font-mono text-[11px] font-semibold text-indigo-100">
                    ID: {teacherData.employeeId}
                  </span>
                )}
                {teacherData?.designation && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200">
                    {teacherData.designation}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-[11px] font-semibold text-amber-200">
                  <CalendarDays className="w-3.5 h-3.5 text-amber-300" />
                  {isMarathi ? `${dayNameMarathi}, ${formattedSelectedDate}` : `${dayNameEnglish}, ${formattedSelectedDate}`}
                </span>
                {classTeacherOf && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold text-emerald-200">
                    <UserCheck className="w-3.5 h-3.5" />
                    {t('वर्गशिक्षक:', 'Class Teacher:')}{' '}
                    {classTeacherOf.displayName || `${classTeacherOf.className}-${classTeacherOf.division}`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-end gap-3 w-full xl:w-auto shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/10 border border-white/15 backdrop-blur-md text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleDateChange(todayStr)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    selectedDate === todayStr
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {t('आज (Today)', 'Today')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDateChange(nextMondayStr)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    selectedDate === nextMondayStr
                      ? 'bg-white text-slate-900 shadow-sm font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {t('पुढील सोमवार', 'Next Mon')}
                </button>
              </div>

              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                aria-label="Select schedule date"
                className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white font-medium backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-brand-400/50 [color-scheme:dark]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/teacher/timetable')}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-all flex items-center gap-1.5 backdrop-blur-md"
              >
                <Calendar className="w-3.5 h-3.5 text-indigo-300" />
                {t('साप्ताहिक वेळापत्रक', 'Weekly Timetable')}
              </button>
              <button
                type="button"
                onClick={() => navigate('/teacher/substitutions')}
                className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white shadow-lg shadow-brand-600/30 transition-all flex items-center gap-1.5"
              >
                <Repeat className="w-3.5 h-3.5 text-brand-100" />
                {t('पर्यायी तास', 'Substitutions')}
                {upcomingSubs.length + activeTodaySubs.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-white/20 text-white">
                    {upcomingSubs.length + activeTodaySubs.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CONTEXTUAL HOLIDAY / ABSENCE BANNERS */}
      {isSunday && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/10 to-orange-500/5 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                {t('आज रविवार आहे - साप्ताहिक शाळा सुट्टी', 'Sunday Weekly Holiday')}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white tracking-wide">
                  WEEKLY OFF
                </span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t(
                  'आज शाळेला साप्ताहिक सुट्टी आहे. नियमित वर्ग सोमवारी सुरू होतील.',
                  'School is closed today. Regular classes and duties resume on Monday.'
                )}
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => handleDateChange(getNextMondayFromDateStr(selectedDate))}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="bg-amber-500 hover:bg-amber-600 focus:ring-amber-500 shrink-0"
          >
            {t('सोमवारचे वेळापत्रक पहा', 'View Monday Schedule')}
          </Button>
        </div>
      )}

      {absenceRecord && !isSunday && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-transparent border border-rose-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('या दिवसासाठी रजा नोंदवलेली आहे', 'Absence Recorded for Selected Date')}
                </h3>
                <Badge variant="rose" size="sm">
                  P{absenceRecord.fromPeriod} – P{absenceRecord.toPeriod}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t('कारण:', 'Reason:')} <strong>{absenceRecord.reason || 'Leave'}</strong> •{' '}
                {t('स्थिती:', 'Coverage:')} <strong className="capitalize">{absenceRecord.status}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. EXECUTIVE KPI METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<BookOpen className="w-5 h-5" />}
          label={t('आजचे एकूण तास', "Selected Day's Classes")}
          value={totalBusyCount}
          subtext={
            isSunday
              ? t('साप्ताहिक सुट्टी', 'Weekly holiday')
              : `${totalRegularCount} ${t('नियमित', 'regular')} + ${todaySubs.length} ${t('पर्यायी', 'sub')}`
          }
          badge={isSunday ? 'OFF' : `${loadPercentage}% ${t('भार', 'load')}`}
          variant="brand"
          onClick={() => navigate('/teacher/timetable')}
        />

        <StatCard
          icon={<Coffee className="w-5 h-5" />}
          label={t('मोकळे तास', 'Free Periods')}
          value={freePeriodCount}
          subtext={t(`एकूण ${periodTimings.length} तासिकांपैकी`, `Out of ${periodTimings.length} periods`)}
          badge={t('उपलब्ध', 'Available')}
          variant="emerald"
        />

        <StatCard
          icon={<Repeat className="w-5 h-5" />}
          label={t('पर्यायी तास ड्युटी', 'Substitution Duties')}
          value={activeTodaySubs.length}
          subtext={
            completedTodaySubs.length > 0
              ? `${completedTodaySubs.length} ${t('पूर्ण झाले', 'completed today')}`
              : `${upcomingSubs.length} ${t('आगामी तास', 'upcoming scheduled')}`
          }
          badge={activeTodaySubs.length > 0 ? t('सक्रिय', 'Active') : t('सुरळीत', 'Clear')}
          variant="blue"
          onClick={() => navigate('/teacher/substitutions')}
        />

        {classTeacherOf ? (
          <StatCard
            icon={<UserCheck className="w-5 h-5" />}
            label={t('वर्ग उपस्थिती', 'Class Attendance')}
            value={attendanceStatus ? `${attendancePct}%` : t('प्रलंबित', 'Pending')}
            subtext={`${classTeacherOf.displayName || `${classTeacherOf.className}-${classTeacherOf.division}`} • ${
              attendanceStatus
                ? `${attendanceStatus.totalPresent}/${classTotalStudents} ${t('हजर', 'present')}`
                : t('हजेरी नोंदवणे बाकी', 'Not marked yet')
            }`}
            badge={attendanceStatus ? t('पूर्ण', 'Marked') : t('बाकी', 'Due')}
            variant={attendanceStatus ? 'emerald' : 'amber'}
            onClick={() => navigate('/teacher/attendance/mark')}
          />
        ) : (
          <StatCard
            icon={<Layers className="w-5 h-5" />}
            label={t('नेमलेले विषय', 'Assigned Subjects')}
            value={teacherData?.subjects?.length || 0}
            subtext={
              teacherData?.subjects?.length
                ? teacherData.subjects.map((s) => s.code || s.name).slice(0, 3).join(', ')
                : t('विषय वेळापत्रक पहा', 'View subject timetable')
            }
            badge={t('विषय', 'Subjects')}
            variant="purple"
            onClick={() => navigate('/teacher/timetable')}
          />
        )}
      </div>

      {/* 4. PRIORITY ACTION ALERTS */}
      {activeTodaySubs.length > 0 && (
        <div className="space-y-3">
          {activeTodaySubs.map((sub) => {
            const subTiming = periodTimings.find((p) => p.period === sub.periodNumber);
            return (
              <div
                key={sub._id}
                className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white dark:from-blue-950/40 dark:via-indigo-950/25 dark:to-slate-900 border border-blue-200 dark:border-blue-800/80 border-l-4 border-l-blue-600 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/25">
                    <Repeat className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="blue" size="sm" dot>
                        {t('आजचा पर्यायी तास • SUBSTITUTION DUTY', "TODAY'S SUBSTITUTION DUTY")}
                      </Badge>
                      {subTiming && (
                        <span className="text-[11px] font-mono font-semibold text-blue-700 dark:text-blue-300">
                          {subTiming.startTime} – {subTiming.endTime}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t('तासिका', 'Period')} {sub.periodNumber}:{' '}
                      {sub.classId?.displayName || `Class ${sub.classId?.className}-${sub.classId?.division}`} (
                      {sub.subjectId?.marathiName || sub.subjectId?.name})
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      {t('मूळ शिक्षक:', 'Original Faculty:')}{' '}
                      <strong>{sub.originalTeacherId?.name}</strong> • {t('खोली क्र.:', 'Room:')}{' '}
                      <strong>{sub.roomNumber || sub.classId?.roomNumber}</strong>
                    </p>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  isLoading={updatingId === sub._id}
                  onClick={() => handleMarkCompleted(sub._id)}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  className="shrink-0"
                >
                  {t('तास पूर्ण नोंदवा', 'Mark Completed')}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {upcomingSubs.length > 0 && activeTodaySubs.length === 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-blue-50/40 to-white dark:from-indigo-950/30 dark:to-slate-900 border border-indigo-200 dark:border-indigo-800/60 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <Badge variant="indigo" size="sm">
                  {t('आगामी पर्यायी तास', 'UPCOMING DUTY')}
                </Badge>
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  {upcomingSubs[0].date} (
                  {new Date(`${upcomingSubs[0].date}T00:00:00`).toLocaleDateString(
                    isMarathi ? 'mr-IN' : 'en-US',
                    { weekday: 'long' }
                  )}
                  )
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('तासिका', 'Period')} {upcomingSubs[0].periodNumber}:{' '}
                {upcomingSubs[0].classId?.displayName ||
                  `Class ${upcomingSubs[0].classId?.className}-${upcomingSubs[0].classId?.division}`}{' '}
                ({upcomingSubs[0].subjectId?.marathiName || upcomingSubs[0].subjectId?.name})
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('बदली शिक्षक:', 'Covering for')} {upcomingSubs[0].originalTeacherId?.name} •{' '}
                {t('खोली:', 'Room:')} {upcomingSubs[0].roomNumber || upcomingSubs[0].classId?.roomNumber}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => handleDateChange(upcomingSubs[0].date)}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="shrink-0"
          >
            {t('या दिवसाचे वेळापत्रक पहा', `View ${upcomingSubs[0].date}`)}
          </Button>
        </div>
      )}

      {classTeacherOf && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-subtle flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-gradient-to-b from-emerald-500 to-teal-500" />
          <div className="flex items-start gap-3.5 pl-1.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <Badge variant="emerald" size="sm" dot>
                  {t('वर्गशिक्षक कक्ष', 'CLASS TEACHER PORTAL')}
                </Badge>
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  {classTeacherOf.displayName || `इयत्ता ${classTeacherOf.className}-${classTeacherOf.division}`}
                </span>
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {t('दैनिक विद्यार्थी उपस्थिती नियंत्रण', 'Daily Student Attendance Workspace')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  {t('एकूण विद्यार्थी:', 'Total Strength:')} <strong>{classTotalStudents}</strong> (
                  {t('मुलगे', 'Boys')}: {classTeacherOf.boysCount ?? 25}, {t('मुली', 'Girls')}:{' '}
                  {classTeacherOf.girlsCount ?? 20})
                </span>
                {attendanceStatus ? (
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    • {t('नोंदवलेली उपस्थिती:', 'Marked:')} {attendanceStatus.totalPresent} ({attendancePct}%)
                  </span>
                ) : (
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    • {t('आजची हजेरी नोंदवलेली नाही', 'Attendance pending for selected date')}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full lg:w-auto pl-1.5 lg:pl-0">
            <Button variant="secondary" size="sm" onClick={() => navigate('/teacher/category-strength')}>
              {t('प्रवर्गनिहाय संख्या', 'Category Strength')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/teacher/attendance/history')}>
              {t('हजेरी इतिहास', 'Attendance History')}
            </Button>
            <Button
              variant={attendanceStatus ? 'outline' : 'success'}
              size="sm"
              onClick={() => navigate('/teacher/attendance/mark')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {attendanceStatus
                ? t('हजेरी पहा / बदला', 'View / Edit Attendance')
                : t('हजेरी नोंदवा', 'Mark Attendance Now')}
            </Button>
          </div>
        </div>
      )}

      {/* 5. MAIN SPLIT WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <LectureSpotlightCard
            spotlightInfo={spotlightInfo}
            onOpenTimetable={() => navigate('/teacher/timetable')}
            t={t}
          />

          <Card className="p-5 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t('दैनिक अध्यापन भार', 'Daily Teaching Load')}
                </span>
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  {totalBusyCount} / {maxDailyPeriods} {t('तास', 'periods')}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    loadPercentage >= 95
                      ? 'bg-amber-500'
                      : loadPercentage >= 65
                        ? 'bg-brand-600'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${loadPercentage}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                {totalBusyCount >= maxDailyPeriods
                  ? t('कमाल दैनिक मर्यादा गाठली आहे', 'At recommended daily limit')
                  : t(
                      `अजून ${maxDailyPeriods - totalBusyCount} तासांची क्षमता उपलब्ध आहे`,
                      `${maxDailyPeriods - totalBusyCount} period capacity remaining`
                    )}
              </p>
            </div>

            {teacherData?.subjects?.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                  {t('शिकवणारे विषय', 'Subjects Taught')}
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {teacherData.subjects.map((subj) => (
                    <span
                      key={subj._id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: subj.colorHex || '#4f46e5' }}
                      />
                      {subj.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                {t('त्वरित दुवे', 'Quick Access')}
              </h4>
              {[
                {
                  label: t('माझे साप्ताहिक वेळापत्रक', 'My Weekly Timetable'),
                  path: '/teacher/timetable',
                  icon: Calendar
                },
                {
                  label: t('पर्यायी तास इतिहास', 'Substitution Duties'),
                  path: '/teacher/substitutions',
                  icon: Repeat
                },
                {
                  label: t('सूचना व संदेश', 'Alerts & Notifications'),
                  path: '/teacher/notifications',
                  icon: Bell
                }
              ].map((link) => {
                const IconComp = link.icon;
                return (
                  <button
                    key={link.path}
                    type="button"
                    onClick={() => navigate(link.path)}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors group"
                  >
                    <span className="flex items-center gap-2.5">
                      <IconComp className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                      {link.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <DailyPeriodTimeline
          periodTimings={periodTimings}
          visiblePeriods={visiblePeriods}
          schedule={schedule}
          todaySubs={todaySubs}
          absentPeriods={absentPeriods}
          isSunday={isSunday}
          isViewingToday={isViewingToday}
          liveBell={liveBell}
          timelineFilter={timelineFilter}
          onFilterChange={setTimelineFilter}
          totalBusyCount={totalBusyCount}
          freePeriodCount={freePeriodCount}
          dayLabel={isMarathi ? dayNameMarathi : dayNameEnglish}
          formattedDate={formattedSelectedDate}
          updatingId={updatingId}
          onMarkCompleted={handleMarkCompleted}
          t={t}
        />
      </div>
    </div>
  );
};

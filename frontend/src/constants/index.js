export const DEFAULT_PERIOD_TIMINGS = [
  { period: 1, startTime: '11:10', endTime: '11:50', label: 'Period 1 (11:10 - 11:50)' },
  { period: 2, startTime: '11:50', endTime: '12:25', label: 'Period 2 (11:50 - 12:25)' },
  { period: 3, startTime: '12:25', endTime: '01:00', label: 'Period 3 (12:25 - 01:00)' },
  { period: 4, startTime: '01:00', endTime: '01:35', label: 'Period 4 (01:00 - 01:35)' },
  { period: 5, startTime: '02:00', endTime: '02:35', label: 'Period 5 (02:00 - 02:35)' },
  { period: 6, startTime: '02:35', endTime: '03:10', label: 'Period 6 (02:35 - 03:10)' },
  { period: 7, startTime: '03:10', endTime: '03:45', label: 'Period 7 (03:10 - 03:45)' },
  { period: 8, startTime: '03:45', endTime: '04:20', label: 'Period 8 (03:45 - 04:20)' }
];

export const DEFAULT_SATURDAY_TIMINGS = [
  { period: 1, startTime: '07:30', endTime: '08:05', label: 'Period 1 (07:30 - 08:05)' },
  { period: 2, startTime: '08:05', endTime: '08:40', label: 'Period 2 (08:05 - 08:40)' },
  { period: 3, startTime: '08:40', endTime: '09:15', label: 'Period 3 (08:40 - 09:15)' },
  { period: 4, startTime: '09:15', endTime: '09:50', label: 'Period 4 (09:15 - 09:50)' },
  { period: 5, startTime: '10:05', endTime: '10:40', label: 'Period 5 (10:05 - 10:40)' },
  { period: 6, startTime: '10:40', endTime: '11:15', label: 'Period 6 (10:40 - 11:15)' }
];

export const DEFAULT_DAILY_PERIOD_TIMINGS = {
  Monday: DEFAULT_PERIOD_TIMINGS,
  Tuesday: DEFAULT_PERIOD_TIMINGS,
  Wednesday: DEFAULT_PERIOD_TIMINGS,
  Thursday: DEFAULT_PERIOD_TIMINGS,
  Friday: DEFAULT_PERIOD_TIMINGS,
  Saturday: DEFAULT_SATURDAY_TIMINGS
};

export const getSavedPeriodTimings = () => {
  try {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('custom_period_timings') : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to parse saved period timings:', e);
  }
  return DEFAULT_PERIOD_TIMINGS;
};

export const getSavedDailyPeriodTimings = () => {
  const baseWeekday = getSavedPeriodTimings();
  const fallback = {
    Monday: baseWeekday,
    Tuesday: baseWeekday,
    Wednesday: baseWeekday,
    Thursday: baseWeekday,
    Friday: baseWeekday,
    Saturday: DEFAULT_SATURDAY_TIMINGS
  };

  try {
    const saved =
      typeof window !== 'undefined' ? localStorage.getItem('custom_daily_period_timings') : null;
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        const merged = { ...fallback };
        for (const day of DAYS_OF_WEEK) {
          if (Array.isArray(parsed[day]) && parsed[day].length > 0) {
            merged[day] = parsed[day];
          }
        }
        return merged;
      }
    }
  } catch (e) {
    console.error('Failed to parse saved daily period timings:', e);
  }

  return fallback;
};

export const getPeriodTimingsForDay = (dayName, dailyTimings = null) => {
  const map = dailyTimings || getSavedDailyPeriodTimings();
  if (dayName && Array.isArray(map?.[dayName]) && map[dayName].length > 0) {
    return map[dayName];
  }
  return dayName === 'Saturday' ? DEFAULT_SATURDAY_TIMINGS : getSavedPeriodTimings();
};

export const PERIOD_TIMINGS = getSavedPeriodTimings();

export const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const DAY_NAMES_MARATHI = {
  Sunday: 'रविवार',
  Monday: 'सोमवार',
  Tuesday: 'मंगळवार',
  Wednesday: 'बुधवार',
  Thursday: 'गुरूवार',
  Friday: 'शुक्रवार',
  Saturday: 'शनिवार'
};

export const ACADEMIC_MONTHS = [
  { value: 'June 2026', mr: 'जून २०२६', en: 'June 2026' },
  { value: 'July 2026', mr: 'जुलै २०२६', en: 'July 2026' },
  { value: 'August 2026', mr: 'ऑगस्ट २०२६', en: 'August 2026' },
  { value: 'September 2026', mr: 'सप्टेंबर २०२६', en: 'September 2026' },
  { value: 'October 2026', mr: 'ऑक्टोबर २०२६', en: 'October 2026' },
  { value: 'November 2026', mr: 'नोव्हेंबर २०२६', en: 'November 2026' },
  { value: 'December 2026', mr: 'डिसेंबर २०२६', en: 'December 2026' },
  { value: 'January 2027', mr: 'जानेवारी २०२७', en: 'January 2027' },
  { value: 'February 2027', mr: 'फेब्रुवारी २०२७', en: 'February 2027' },
  { value: 'March 2027', mr: 'मार्च २०२७', en: 'March 2027' },
  { value: 'April 2027', mr: 'एप्रिल २०२७', en: 'April 2027' },
  { value: 'May 2027', mr: 'मे २०२७', en: 'May 2027' }
];

export const formatLocalDateStr = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getTodayDateStr = () => formatLocalDateStr(new Date());

export const getNextMondayDateStr = (baseDateStr = getTodayDateStr()) => {
  const d = new Date(`${baseDateStr}T00:00:00`);
  const daysUntilMon = (1 + 7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + daysUntilMon);
  return formatLocalDateStr(d);
};

export const getCurrentMonthLabel = () => {
  const label = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return ACADEMIC_MONTHS.some((m) => m.value === label) ? label : ACADEMIC_MONTHS[0].value;
};

export const ROLES = {
  PRINCIPAL: 'principal',
  TEACHER: 'teacher'
};

/**
 * Calculates current live bell period based on exact local time
 */
export const getLiveBellPeriodInfo = (now = new Date(), timings = PERIOD_TIMINGS) => {
  const currentHours = now.getHours();
  const currentMinutes = now.getMinutes();
  const currentSeconds = now.getSeconds();
  const totalSeconds = currentHours * 3600 + currentMinutes * 60 + currentSeconds;

  // Sunday weekly holiday check
  if (now.getDay() === 0) {
    return {
      period: 0,
      liveStatus: 'holiday',
      label: 'रविवार साप्ताहिक सुट्टी (Sunday Holiday)',
      timing: '-'
    };
  }

  const list = timings && timings.length > 0 ? timings : DEFAULT_PERIOD_TIMINGS;

  // Parse periods sequentially; convert 12-hour afternoon slots (01:00–06:59) only after morning/noon hours
  let prevStartSec = -1;
  const parsed = list.map((p, idx) => {
    const [sh, sm] = (p.startTime || '11:00').split(':').map(Number);
    const [eh, em] = (p.endTime || '12:00').split(':').map(Number);
    let startSec = sh * 3600 + sm * 60;
    if (prevStartSec >= 0 && startSec < prevStartSec && sh < 12) {
      startSec += 12 * 3600;
    }
    let endSec = eh * 3600 + em * 60;
    if (endSec < startSec && eh < 12) {
      endSec += 12 * 3600;
    }
    prevStartSec = startSec;
    return {
      ...p,
      startSec,
      endSec,
      isLast: idx === list.length - 1
    };
  });

  const schoolStart = parsed[0].startSec;
  const schoolEnd = parsed[parsed.length - 1].endSec;
  // Detect any natural break gap between period 4 and period 5
  const p4 = parsed.find((item) => item.period === 4);
  const p5 = parsed.find((item) => item.period === 5);
  const recessStart = p4 && p5 && p5.startSec > p4.endSec ? p4.endSec : -1;
  const recessEnd = p4 && p5 && p5.startSec > p4.endSec ? p5.startSec : -1;

  if (totalSeconds < schoolStart) {
    return {
      period: parsed[0].period,
      liveStatus: 'before',
      label: 'शाळा सुरू होणार (School Starts Soon)',
      timing: parsed[0].startTime
    };
  }

  if (totalSeconds >= schoolEnd) {
    return {
      period: parsed[parsed.length - 1].period,
      liveStatus: 'after',
      label: 'आजचे सत्र संपले (School Closed for Today)',
      timing: parsed[parsed.length - 1].endTime
    };
  }

  // Midday / Short Recess
  if (recessStart >= 0 && totalSeconds >= recessStart && totalSeconds < recessEnd) {
    return {
      period: 5,
      liveStatus: 'recess',
      label: 'मधली सुट्टी (Recess Break)',
      timing: `${p4.endTime} – ${p5.startTime}`
    };
  }

  // Exact period matching
  for (const p of parsed) {
    if (totalSeconds >= p.startSec && (p.isLast ? totalSeconds <= p.endSec : totalSeconds < p.endSec)) {
      return {
        period: p.period,
        liveStatus: 'in_session',
        label: `तासिका क्र. ${p.period} (Period ${p.period})`,
        timing: `${p.startTime} – ${p.endTime}`
      };
    }
  }

  return {
    period: 1,
    liveStatus: 'in_session',
    label: 'तासिका क्र. 1 (Period 1)',
    timing: '11:10 – 11:50'
  };
};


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

export const DAY_SHORT_MARATHI = {
  Monday: 'सोम',
  Tuesday: 'मंगळ',
  Wednesday: 'बुध',
  Thursday: 'गुरु',
  Friday: 'शुक्र',
  Saturday: 'शनि'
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

export const getPeriodTimingsForDay = (dayName) =>
  dayName === 'Saturday' ? DEFAULT_SATURDAY_TIMINGS : DEFAULT_PERIOD_TIMINGS;

export const getTodayDayName = () => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()];
};

export const formatLocalDateStr = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getCurrentMonthLabel = () => {
  const now = new Date();
  const monthName = now.toLocaleString('en-US', { month: 'long' });
  const label = `${monthName} ${now.getFullYear()}`;
  const found = ACADEMIC_MONTHS.find((m) => m.value === label);
  return found ? found.value : ACADEMIC_MONTHS[0].value;
};

export const localizeMonthLabel = (value, isMarathi) => {
  const found = ACADEMIC_MONTHS.find((m) => m.value === value);
  if (!found) return value || '';
  return isMarathi ? found.mr : found.en;
};

const MARATHI_DIVISIONS = { A: 'अ', B: 'ब', C: 'क', D: 'ड', E: 'इ' };

export const formatClassLabel = (clsObj, isMarathi = true) => {
  if (!clsObj) return '-';
  if (typeof clsObj === 'string') return clsObj;
  if (isMarathi) {
    if (clsObj.className && clsObj.division) {
      const divMr = MARATHI_DIVISIONS[String(clsObj.division).toUpperCase()] || clsObj.division;
      return `${clsObj.className} वी ${divMr}`;
    }
    if (clsObj.displayName) {
      const match = String(clsObj.displayName).match(/\(([^)]+)\)/);
      if (match) return match[1].trim();
      return clsObj.displayName;
    }
  }
  if (clsObj.className && clsObj.division) return `${clsObj.className}-${clsObj.division}`;
  return clsObj.displayName || clsObj.className || clsObj.name || '-';
};

export const formatClockLocalized = (dateObj, isMarathi) => {
  if (!isMarathi) {
    return dateObj.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  }
  const h24 = dateObj.getHours();
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  const s = String(dateObj.getSeconds()).padStart(2, '0');
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  const prefix =
    h24 < 5 ? 'रात्री' : h24 < 12 ? 'सकाळी' : h24 < 16 ? 'दुपारी' : h24 < 20 ? 'सायं.' : 'रात्री';
  return `${prefix} ${h12}:${m}:${s}`;
};

export const getRoomLabel = (room, isMarathi) => {
  if (!room) return '';
  const str = String(room).trim();
  if (!isMarathi) return str;
  return str.replace(/^Room\s*/i, 'खोली ');
};

export const getRecessInfo = (dayName, isMarathi) => {
  if (dayName === 'Saturday') {
    return {
      title: isMarathi ? 'मधली सुट्टी (छोटी सुट्टी)' : 'Short Break',
      time: isMarathi ? '09:50 - 10:05 (15 मि.)' : '09:50 - 10:05 (15 min)'
    };
  }
  return {
    title: isMarathi ? 'मधली सुट्टी (जेवण सुट्टी)' : 'Lunch Recess',
    time: isMarathi ? '01:35 - 02:00 (25 मि.)' : '01:35 - 02:00 (25 min)'
  };
};

export const getSubjectDisplay = (subj, isMarathi, fallback = '') => {
  if (!subj) return fallback;
  if (typeof subj === 'string') return subj;
  if (isMarathi) return subj.marathiName || subj.name || fallback;
  return subj.name || subj.marathiName || fallback;
};

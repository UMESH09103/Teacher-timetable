import React from 'react';
import { Link } from 'react-router-dom';
import {
  LogOut,
  ChevronRight,
  UserCheck,
  Repeat,
  CalendarOff,
  Calendar,
  BookMarked,
  Layers,
  CalendarCog,
  Utensils,
  Megaphone,
  Bell
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useIsClassTeacher } from '../../hooks/useIsClassTeacher';

const DAYS_MR = {
  Sunday: 'रविवार',
  Monday: 'सोमवार',
  Tuesday: 'मंगळवार',
  Wednesday: 'बुधवार',
  Thursday: 'गुरूवार',
  Friday: 'शुक्रवार',
  Saturday: 'शनिवार'
};

export const MobileAppHome = ({ role = 'principal' }) => {
  const { user, logout } = useAuth();
  const { t, isMarathi } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();

  const now = new Date();
  const dayEn = now.toLocaleDateString('en-US', { weekday: 'long' });
  const dateStr = now.toISOString().slice(0, 10);
  const pillText = isMarathi ? `${DAYS_MR[dayEn] || dayEn} • ${dateStr}` : `${dayEn} • ${dateStr}`;

  const primaryTools =
    role === 'principal'
      ? [
          { icon: UserCheck, label: t('उपस्थिती', 'Attendance'), desc: t('दैनिक वर्ग हजेरी', 'Daily class report'), to: '/principal/attendance', bg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300' },
          { icon: Repeat, label: t('बदली तास', 'Substitutions'), desc: t('पर्यायी तास नियोजन', 'Manage relief classes'), to: '/principal/substitutions', bg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
          { icon: CalendarOff, label: t('रजा मंजुरी', 'Leave Approvals'), desc: t('शिक्षक रजा अर्ज', 'Review teacher leaves'), to: '/principal/leaves', bg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
          { icon: Calendar, label: t('वेळापत्रक', 'Timetable'), desc: t('दैनिक व साप्ताहिक', 'Daily & weekly view'), to: '/principal/timetable/weekly', bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
        ]
      : [
          ...(isClassTeacher
            ? [
                { icon: UserCheck, label: t('हजेरी नोंदवा', 'Mark Attendance'), desc: t('आजचे उपस्थित विद्यार्थी', 'Today’s present count'), to: '/teacher/attendance/mark', bg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300' }
              ]
            : []),
          { icon: BookMarked, label: t('टाचण वही', 'Lesson Diary'), desc: t('घटक व गृहपाठ नोंद', 'Topics & homework'), to: '/teacher/lesson-diary', bg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
          { icon: Repeat, label: t('बदली तास', 'Substitutions'), desc: t('नेमलेले पर्यायी तास', 'Assigned relief classes'), to: '/teacher/substitutions', bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
          { icon: CalendarOff, label: t('रजा अर्ज', 'Leave Requests'), desc: t('अर्ज व मंजुरी स्थिती', 'Apply & track status'), to: '/teacher/leaves', bg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' }
        ];

  const otherTools =
    role === 'principal'
      ? [
          { icon: Layers, label: t('प्रवर्ग', 'Categories'), to: '/principal/attendance/category-report', bg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
          { icon: CalendarCog, label: t('वेळापत्रक संपादन', 'Edit'), to: '/principal/timetable', bg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300' },
          { icon: BookMarked, label: t('टाचण वही', 'Diary'), to: '/principal/lesson-diary', bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
          { icon: Utensils, label: t('पोषण आहार', 'MDM'), to: '/principal/mid-day-meal', bg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
          { icon: Megaphone, label: t('परिपत्रके', 'Circulars'), to: '/principal/circulars', bg: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300' },
          { icon: Bell, label: t('अहवाल', 'Reports'), to: '/principal/reports', bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
        ]
      : [
          ...(isClassTeacher
            ? [{ icon: Layers, label: t('प्रवर्ग पटसंख्या', 'Categories'), to: '/teacher/category-strength', bg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' }]
            : []),
          { icon: Megaphone, label: t('परिपत्रके', 'Circulars'), to: '/teacher/circulars', bg: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300' },
          { icon: Bell, label: t('सूचना', 'Alerts'), to: '/teacher/notifications', bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
        ];

  const handleLogout = () => {
    if (window.confirm(t('आपण खात्रीने लॉगआउट करू इच्छिता का?', 'Are you sure you want to sign out?'))) {
      logout();
    }
  };

  return (
    <div className="lg:hidden print:hidden space-y-4 mb-5">
      {/* Executive Secondary Navy (#0F172A) Hero Card */}
      <div className="rounded-2xl p-4 text-white bg-[#0f172a] border border-slate-800 shadow-card">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-white p-1 shrink-0">
            <img src="/school-logo.png" alt="VNRAJAPUR" className="w-full h-full object-contain" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-semibold text-teal-300 truncate">
              {pillText}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('लॉगआउट', 'Logout')}
              className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-red-300 hover:bg-red-600/20 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-[11px] font-semibold text-blue-300 tracking-wide">
          {role === 'principal' ? t('प्रशासकीय कक्ष', 'ADMIN CONSOLE') : t('नमस्कार,', 'Welcome back,')}
        </p>
        <h2 className="text-xl font-bold text-white truncate mt-0.5 leading-snug">
          {user?.name || (role === 'principal' ? t('मुख्याध्यापक', 'Principal') : t('शिक्षक', 'Teacher'))}
        </h2>
        <p className="text-[11.5px] text-slate-300 mt-0.5">
          {t('माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर', 'Vidyamandir High School & Jr. College, Rajapur')}
        </p>
      </div>

      {/* Frequently Used 2x2 Action Cards */}
      <div>
        <h3 className="text-[15px] font-bold text-slate-800 dark:text-slate-100 mb-2.5 px-0.5">
          {t('नेहमी लागणाऱ्या सुविधा', 'Frequently Used')}
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          {primaryTools.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-3 active:scale-[0.98] transition-all shadow-subtle hover:border-brand-300"
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tool.bg}`}>
                  <tool.icon className="w-5 h-5" />
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-[13.5px] font-bold text-slate-800 dark:text-white truncate">
                {tool.label}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {tool.desc}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Other Modules Compact Grid */}
      <div>
        <h3 className="text-[15px] font-bold text-slate-800 dark:text-slate-100 mb-2.5 px-0.5">
          {role === 'principal' ? t('इतर विभाग', 'More Modules') : t('इतर सुविधा', 'More Tools')}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {otherTools.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl py-2.5 px-1.5 flex flex-col items-center gap-1.5 active:scale-[0.97] transition-all shadow-subtle"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tool.bg}`}>
                <tool.icon className="w-[18px] h-[18px]" />
              </div>
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate max-w-full">
                {tool.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

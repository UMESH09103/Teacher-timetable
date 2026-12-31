import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Radio,
  Repeat,
  CalendarOff,
  LayoutGrid,
  Home,
  Calendar,
  UserCheck
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useIsClassTeacher } from '../../hooks/useIsClassTeacher';

export const MobileBottomNav = ({ role = 'teacher', onMoreClick }) => {
  const { t } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();

  const principalTabs = [
    { to: '/principal/dashboard', icon: LayoutDashboard, label: t('डॅशबोर्ड', 'Home') },
    { to: '/principal/timetable/live', icon: Radio, label: t('लाइव्ह तास', 'Live') },
    { to: '/principal/substitutions', icon: Repeat, label: t('बदली तास', 'Relief') },
    { to: '/principal/leaves', icon: CalendarOff, label: t('रजा अर्ज', 'Leaves') }
  ];

  const teacherTabs = [
    { to: '/teacher/dashboard', icon: Home, label: t('मुख्य', 'Home') },
    { to: '/teacher/timetable', icon: Calendar, label: t('वेळापत्रक', 'Schedule') },
    ...(isClassTeacher
      ? [{ to: '/teacher/attendance/mark', icon: UserCheck, label: t('उपस्थिती', 'Attend.') }]
      : []),
    { to: '/teacher/substitutions', icon: Repeat, label: t('बदली तास', 'Relief') }
  ];

  const tabs = role === 'principal' ? principalTabs : teacherTabs;
  const moreLabel = role === 'principal' ? t('सर्व विभाग', 'More') : t('सुविधा', 'More');
  const gridColsClass = tabs.length + 1 === 4 ? 'grid-cols-4' : 'grid-cols-5';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden print:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-2px_12px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className={`grid ${gridColsClass} h-[64px]`}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`px-3 py-1 rounded-full transition-colors ${
                    isActive ? 'bg-brand-50 dark:bg-brand-950/60' : ''
                  }`}
                >
                  <tab.icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.4 : 2} />
                </span>
                <span className="text-[10.5px] font-bold leading-tight truncate max-w-[68px]">
                  {tab.label}
                </span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={onMoreClick}
          className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-slate-500 dark:text-slate-400 hover:text-brand-600 transition-colors cursor-pointer"
        >
          <span className="px-3 py-1 rounded-full">
            <LayoutGrid className="w-[19px] h-[19px]" strokeWidth={2} />
          </span>
          <span className="text-[10.5px] font-bold leading-tight truncate max-w-[68px]">
            {moreLabel}
          </span>
        </button>
      </div>
    </nav>
  );
};

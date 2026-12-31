import React, { useState, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useIsClassTeacher } from '../../hooks/useIsClassTeacher';
import { UserAvatar } from '../common/UserAvatar';
import {
  LayoutDashboard,
  Calendar,
  Users,
  School,
  BookOpen,
  UserX,
  Repeat,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bell,
  LogOut,
  UserCheck,
  CalendarOff,
  BookMarked,
  Megaphone,
  Utensils,
  Trophy,
  KeyRound,
  UserCircle,
  Search,
  X,
  Smartphone,
  Download
} from 'lucide-react';

const APK_DOWNLOAD_URL =
  'https://github.com/UMESH09103/Teacher-timetable/releases/latest/download/VNRAJAPUR.apk';

export const Sidebar = ({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const { user, isPrincipal, logout } = useAuth();
  const { isMarathi, t } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();
  const location = useLocation();

  const [menuSearch, setMenuSearch] = useState('');

  const [openOverride, setOpenOverride] = useState({});

  const isTimetableRoute = location.pathname.startsWith('/principal/timetable');
  const isAttendanceRoute = location.pathname.startsWith('/principal/attendance');
  const isTeacherAttendanceRoute =
    location.pathname.startsWith('/teacher/attendance') ||
    location.pathname.startsWith('/teacher/category');

  const timetableMenuOpen = openOverride.timetable ?? isTimetableRoute;
  const attendanceMenuOpen = openOverride.attendance ?? isAttendanceRoute;
  const teacherAttendanceMenuOpen =
    openOverride.teacherAttendance ?? isTeacherAttendanceRoute;

  const toggleMenu = (key, current) => {
    setOpenOverride((prev) => ({ ...prev, [key]: !current }));
  };

  const principalSections = useMemo(
    () => [
      {
        group: isMarathi ? 'मुख्य आढावा' : 'Overview',
        items: [
          {
            name: isMarathi ? 'डॅशबोर्ड' : 'Dashboard',
            path: '/principal/dashboard',
            icon: LayoutDashboard
          }
        ]
      },
      {
        group: isMarathi ? 'शैक्षणिक कामकाज' : 'Academics',
        items: [
          {
            name: isMarathi ? 'वेळापत्रक' : 'Timetable',
            icon: Calendar,
            isSubmenu: true,
            isOpen: timetableMenuOpen,
            toggle: () => toggleMenu('timetable', timetableMenuOpen),
            subItems: [
              { name: isMarathi ? 'आजचे वेळापत्रक' : "Today's Timetable", path: '/principal/timetable/today' },
              { name: isMarathi ? 'वर्गानुसार' : 'Class View', path: '/principal/timetable/class' },
              { name: isMarathi ? 'तासानुसार' : 'Period View', path: '/principal/timetable/period' },
              { name: isMarathi ? 'शिक्षकानुसार' : 'Teacher View', path: '/principal/timetable/teacher' },
              { name: isMarathi ? 'साप्ताहिक' : 'Weekly View', path: '/principal/timetable/weekly' },
              { name: isMarathi ? 'लाइव्ह शाळा' : 'Live School', path: '/principal/timetable/live', badge: 'LIVE' }
            ]
          },
          {
            name: isMarathi ? 'विद्यार्थी उपस्थिती' : 'Attendance',
            icon: UserCheck,
            isSubmenu: true,
            isOpen: attendanceMenuOpen,
            toggle: () => toggleMenu('attendance', attendanceMenuOpen),
            subItems: [
              { name: isMarathi ? 'वर्ग उपस्थिती' : 'Class Attendance', path: '/principal/attendance' },
              { name: isMarathi ? 'प्रवर्ग पटसंख्या' : 'Category Report', path: '/principal/attendance/category-report' },
              { name: isMarathi ? 'उपस्थिती अहवाल' : 'Attendance Reports', path: '/principal/attendance/reports' }
            ]
          },
          {
            name: isMarathi ? 'टाचण वही आढावा' : 'Lesson Diary',
            path: '/principal/lesson-diary',
            icon: BookMarked
          }
        ]
      },
      {
        group: isMarathi ? 'कर्मचारी व नियोजन' : 'Staff & Operations',
        items: [
          { name: isMarathi ? 'शिक्षक यादी' : 'Teachers', path: '/principal/teachers', icon: Users },
          { name: isMarathi ? 'वर्ग व्यवस्थापन' : 'Classes', path: '/principal/classes', icon: School },
          { name: isMarathi ? 'विषय' : 'Subjects', path: '/principal/subjects', icon: BookOpen },
          { name: isMarathi ? 'गैरहजेरी नोंदी' : 'Absences', path: '/principal/absences', icon: UserX },
          { name: isMarathi ? 'रजा अर्ज मंजुरी' : 'Leave Approvals', path: '/principal/leaves', icon: CalendarOff },
          { name: isMarathi ? 'पर्यायी तास (बदली)' : 'Substitutions', path: '/principal/substitutions', icon: Repeat }
        ]
      },
      {
        group: isMarathi ? 'उपक्रम व अहवाल' : 'Reports & Schemes',
        items: [
          { name: isMarathi ? 'परिपत्रके व सूचना' : 'Circulars', path: '/principal/circulars', icon: Megaphone },
          { name: isMarathi ? 'शालेय पोषण आहार' : 'Mid-Day Meal', path: '/principal/mid-day-meal', icon: Utensils },
          { name: isMarathi ? 'क्रीडा व समित्या' : 'Sports & Committees', path: '/principal/committees', icon: Trophy },
          { name: isMarathi ? 'अहवाल' : 'Reports', path: '/principal/reports', icon: BarChart3 }
        ]
      },
      {
        group: isMarathi ? 'सेटिंग्ज व खाते' : 'Account & Settings',
        items: [
          { name: isMarathi ? 'शाळा सेटिंग्ज' : 'School Settings', path: '/principal/settings', icon: Settings },
          { name: isMarathi ? 'माझी प्रोफाइल' : 'Admin Profile', path: '/principal/profile', icon: UserCircle },
          { name: isMarathi ? 'पासवर्ड बदला' : 'Change Password', path: '/principal/change-password', icon: KeyRound }
        ]
      }
    ],
    [isMarathi, timetableMenuOpen, attendanceMenuOpen]
  );

  const teacherSections = useMemo(
    () => [
      {
        group: isMarathi ? 'मुख्य आढावा' : 'Overview',
        items: [
          {
            name: isMarathi ? 'डॅशबोर्ड' : 'Dashboard',
            path: '/teacher/dashboard',
            icon: LayoutDashboard
          }
        ]
      },
      {
        group: isMarathi ? 'माझे कामकाज' : 'Teaching & Schedule',
        items: [
          { name: isMarathi ? 'माझे वेळापत्रक' : 'My Timetable', path: '/teacher/timetable', icon: Calendar },
          { name: isMarathi ? 'पर्यायी तास' : 'Substitutions', path: '/teacher/substitutions', icon: Repeat },
          { name: isMarathi ? 'टाचण वही व गृहपाठ' : 'Lesson Diary', path: '/teacher/lesson-diary', icon: BookMarked },
          { name: isMarathi ? 'रजा अर्ज' : 'Leave Requests', path: '/teacher/leaves', icon: CalendarOff }
        ]
      },
      ...(isClassTeacher
        ? [
            {
              group: isMarathi ? 'विद्यार्थी उपस्थिती' : 'Attendance & Strength',
              items: [
                {
                  name: isMarathi ? 'उपस्थिती व्यवस्थापन' : 'Class Attendance',
                  icon: UserCheck,
                  isSubmenu: true,
                  isOpen: teacherAttendanceMenuOpen,
                  toggle: () => toggleMenu('teacherAttendance', teacherAttendanceMenuOpen),
                  subItems: [
                    {
                      name: isMarathi ? 'उपस्थिती नोंदवा' : 'Mark Attendance',
                      path: '/teacher/attendance/mark',
                      badge: isMarathi ? 'दैनंदिन' : 'Daily'
                    },
                    { name: isMarathi ? 'उपस्थिती इतिहास' : 'Attendance History', path: '/teacher/attendance/history' },
                    { name: isMarathi ? 'प्रवर्गनिहाय पटसंख्या' : 'Category Strength', path: '/teacher/category-strength' }
                  ]
                }
              ]
            }
          ]
        : []),
      {
        group: isMarathi ? 'संवाद व खाते' : 'Updates & Account',
        items: [
          { name: isMarathi ? 'क्रीडा व समित्या' : 'Sports & Committees', path: '/teacher/committees', icon: Trophy },
          { name: isMarathi ? 'परिपत्रके व सूचना' : 'Circulars', path: '/teacher/circulars', icon: Megaphone },
          { name: isMarathi ? 'सूचना' : 'Notifications', path: '/teacher/notifications', icon: Bell },
          { name: isMarathi ? 'पासवर्ड बदला' : 'Change Password', path: '/teacher/change-password', icon: KeyRound }
        ]
      }
    ],
    [isMarathi, teacherAttendanceMenuOpen, isClassTeacher]
  );

  const rawSections = isPrincipal ? principalSections : teacherSections;

  // Filter sections cleanly when user types in quick search
  const sections = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q || isCollapsed) return rawSections;

    return rawSections
      .map((sec) => {
        const items = sec.items
          .map((item) => {
            if (item.isSubmenu) {
              const matchingSubs = item.subItems.filter((sub) =>
                sub.name.toLowerCase().includes(q)
              );
              if (item.name.toLowerCase().includes(q)) return item;
              if (matchingSubs.length > 0) {
                return { ...item, subItems: matchingSubs, isOpen: true };
              }
              return null;
            }
            return item.name.toLowerCase().includes(q) ? item : null;
          })
          .filter(Boolean);

        return items.length > 0 ? { ...sec, items } : null;
      })
      .filter(Boolean);
  }, [rawSections, menuSearch, isCollapsed]);

  const closeMobile = () => {
    if (setIsMobileOpen) setIsMobileOpen(false);
  };

  const roleLabel = isPrincipal
    ? isMarathi
      ? 'प्रशासकीय कक्ष'
      : 'Admin Console'
    : isMarathi
      ? 'शिक्षक पोर्टल'
      : 'Faculty Portal';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none">
      {/* Brand Header */}
      <div className="h-16 px-3.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'mx-auto' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 p-1 flex items-center justify-center shrink-0">
            <img
              src="/school-logo.png"
              alt="Vidyamandir Rajapur"
              className="w-full h-full object-contain"
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0 leading-tight">
              <div className="font-extrabold text-[13px] text-slate-900 dark:text-white tracking-tight truncate">
                {isMarathi ? 'विद्यामंदिर राजापूर' : 'Vidyamandir Rajapur'}
              </div>
              <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 truncate mt-0.5">
                {roleLabel}
              </div>
            </div>
          )}
        </div>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            isCollapsed ? 'absolute -right-3.5 top-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm' : ''
          }`}
          title={
            isCollapsed
              ? t('विस्तार करा', 'Expand sidebar')
              : t('संक्षिप्त करा', 'Collapse sidebar')
          }
          aria-label="Toggle sidebar width"
        >
          {isCollapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={closeMobile}
          className="lg:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Menu Search */}
      {!isCollapsed && (
        <div className="px-3 pt-3 pb-1 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={menuSearch}
              onChange={(e) => setMenuSearch(e.target.value)}
              placeholder={t('मेनू शोधा...', 'Search menu...')}
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all"
            />
            {menuSearch && (
              <button
                type="button"
                onClick={() => setMenuSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 dark:[&::-webkit-scrollbar-thumb]:bg-slate-800">
        {sections.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-slate-400">
            {t('कोणताही मेनू आढळला नाही', 'No matching menu items')}
          </div>
        ) : (
          sections.map((section) => (
            <div key={section.group} className="space-y-0.5">
              {!isCollapsed ? (
                <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {section.group}
                </div>
              ) : (
                <div className="w-6 h-px bg-slate-200 dark:bg-slate-800 mx-auto my-2" />
              )}

              {section.items.map((item) => {
                if (item.isSubmenu) {
                  const isAnySubActive = item.subItems.some(
                    (sub) => location.pathname === sub.path
                  );
                  return (
                    <div key={item.name} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isCollapsed) {
                            setIsCollapsed(false);
                            if (!item.isOpen) item.toggle();
                          } else {
                            item.toggle();
                          }
                        }}
                        title={isCollapsed ? item.name : undefined}
                        className={`w-full flex items-center ${
                          isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
                        } py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          isAnySubActive
                            ? 'text-indigo-700 dark:text-indigo-300 bg-indigo-50/80 dark:bg-indigo-950/40 font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <item.icon
                            className={`w-[18px] h-[18px] shrink-0 ${
                              isAnySubActive
                                ? 'text-indigo-600 dark:text-indigo-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          />
                          {!isCollapsed && <span className="truncate">{item.name}</span>}
                        </div>
                        {!isCollapsed && (
                          <ChevronDown
                            className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
                              item.isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                            }`}
                          />
                        )}
                      </button>

                      {!isCollapsed && item.isOpen && (
                        <div className="ml-4 pl-3 border-l border-slate-200 dark:border-slate-800 space-y-0.5 py-0.5">
                          {item.subItems.map((sub) => (
                            <NavLink
                              key={sub.path}
                              to={sub.path}
                              onClick={closeMobile}
                              className={({ isActive }) =>
                                `flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors ${
                                  isActive
                                    ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
                                }`
                              }
                            >
                              <span className="truncate">{sub.name}</span>
                              {sub.badge && (
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                                    sub.badge === 'LIVE'
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  }`}
                                >
                                  {sub.badge}
                                </span>
                              )}
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeMobile}
                    title={isCollapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `relative flex items-center ${
                        isCollapsed ? 'justify-center px-2' : 'gap-2.5 px-2.5'
                      } py-2 rounded-lg text-[13px] transition-colors ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-indigo-600 dark:before:bg-indigo-400'
                          : 'text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        />
                        {!isCollapsed && <span className="truncate">{item.name}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))
        )}
      </nav>

      {/* Footer User Strip */}
      <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 shrink-0 space-y-2">
        <a
          href={APK_DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          title={t('VNRAJAPUR Android अ‍ॅप डाउनलोड करा', 'Download VNRAJAPUR Android App')}
          className={`flex items-center ${
            isCollapsed ? 'justify-center p-2' : 'justify-between px-2.5 py-2'
          } rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold transition-colors`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 shrink-0" />
            {!isCollapsed && (
              <span className="truncate">
                {t('Android अ‍ॅप डाउनलोड', 'Download App')}
              </span>
            )}
          </span>
          {!isCollapsed && <Download className="w-3.5 h-3.5 shrink-0" />}
        </a>

        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2">
            <UserAvatar user={user} size="sm" />
            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title={t('लॉगआउट करा', 'Sign out')}
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <UserAvatar user={user} size="sm" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-800" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.name || 'User'}
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate capitalize">
                  {user?.role === 'principal'
                    ? isMarathi
                      ? 'मुख्याध्यापक'
                      : 'Principal'
                    : isMarathi
                      ? 'शिक्षक'
                      : 'Teacher'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
              title={t('लॉगआउट करा', 'Sign out')}
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={closeMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
          />
          <div className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

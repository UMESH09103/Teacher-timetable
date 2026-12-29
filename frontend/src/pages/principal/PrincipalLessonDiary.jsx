import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { BookMarked, FileSpreadsheet, Printer } from 'lucide-react';
import api from '../../services/api';

const STATUS_BADGE = {
  completed: { variant: 'emerald', mr: 'पूर्ण', en: 'Completed' },
  partial: { variant: 'amber', mr: 'अर्धवट', en: 'Partial' },
  planned: { variant: 'indigo', mr: 'नियोजित', en: 'Planned' }
};

export const PrincipalLessonDiary = () => {
  const { error } = useToast();
  const { t, isMarathi } = useLanguage();

  const [entries, setEntries] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [teacherFilter, setTeacherFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get('/teachers'), api.get('/classes')])
      .then(([tRes, cRes]) => {
        if (cancelled) return;
        if (tRes.data.success) setTeachers(tRes.data.data);
        if (cRes.data.success) setClasses(cRes.data.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (dateFilter) params.set('date', dateFilter);
    if (teacherFilter) params.set('teacherId', teacherFilter);
    if (classFilter) params.set('classId', classFilter);

    api
      .get(`/lesson-diary?${params.toString()}`)
      .then((res) => {
        if (!cancelled && res.data.success) setEntries(res.data.data);
      })
      .catch(() => {
        if (!cancelled) error(t('टाचण नोंदी लोड करण्यात त्रुटी आली.', 'Failed to load lesson diary entries.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dateFilter, teacherFilter, classFilter, error, t]);

  const handleExport = () => {
    const rows = [
      ['तारीख', 'शिक्षक', 'तासिका', 'वर्ग', 'विषय', 'घटक', 'गृहपाठ', 'स्थिती'],
      ...entries.map((e) => [
        e.date,
        e.teacherId?.name || '',
        `P${e.periodNumber}`,
        e.classId?.displayName || `${e.classId?.className}-${e.classId?.division}`,
        e.subjectId?.marathiName || e.subjectId?.name || '',
        e.topic,
        e.homework || '',
        e.completionStatus
      ])
    ];
    exportRowsToExcel(rows, `School_Lesson_Diary_${dateFilter || 'All'}.xlsx`, 'Lesson Diary');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
            <BookMarked className="w-3.5 h-3.5 text-emerald-300" />
            {t('प्राचार्य पर्यवेक्षण', 'PRINCIPAL OVERSIGHT')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('शालेय डिजिटल टाचण वही आढावा', 'School Lesson Diary Overview')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t('सर्व शिक्षकांच्या दैनिक अध्यापन व गृहपाठ नोंदी पहा.', 'Review daily teaching notes and homework logged by faculty.')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />} onClick={handleExport}>
            Excel
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-4 h-4" />} onClick={printReportPdf}>
            PDF / Print
          </Button>
        </div>
      </div>

      <Card className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setIsLoading(true);
              setDateFilter(e.target.value);
            }}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <select
            value={teacherFilter}
            onChange={(e) => {
              setIsLoading(true);
              setTeacherFilter(e.target.value);
            }}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">{t('सर्व शिक्षक', 'All Teachers')}</option>
            {teachers.map((tr) => (
              <option key={tr._id} value={tr._id}>
                {tr.name}
              </option>
            ))}
          </select>
          <select
            value={classFilter}
            onChange={(e) => {
              setIsLoading(true);
              setClassFilter(e.target.value);
            }}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">{t('सर्व वर्ग', 'All Classes')}</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.displayName || `${c.className}-${c.division}`}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : entries.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            {t('निवडलेल्या फिल्टरसाठी कोणतीही नोंद आढळली नाही.', 'No lesson diary entries match your filters.')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-left">
                  <th className="p-3 font-bold">{t('तारीख / तास', 'Date / Period')}</th>
                  <th className="p-3 font-bold">{t('शिक्षक', 'Teacher')}</th>
                  <th className="p-3 font-bold">{t('वर्ग / विषय', 'Class / Subject')}</th>
                  <th className="p-3 font-bold">{t('घटक व गृहपाठ', 'Topic & Homework')}</th>
                  <th className="p-3 font-bold">{t('स्थिती', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((e) => {
                  const badge = STATUS_BADGE[e.completionStatus] || STATUS_BADGE.completed;
                  return (
                    <tr key={e._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 whitespace-nowrap font-mono">
                        <div>{e.date}</div>
                        <div className="text-brand-600 font-bold">P{e.periodNumber}</div>
                      </td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">
                        {e.teacherId?.name}
                      </td>
                      <td className="p-3">
                        <div className="font-bold">
                          {e.classId?.displayName || `${e.classId?.className}-${e.classId?.division}`}
                        </div>
                        <div className="text-slate-500">{e.subjectId?.marathiName || e.subjectId?.name}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{e.topic}</div>
                        {e.homework && (
                          <div className="text-emerald-700 dark:text-emerald-400 mt-0.5">
                            {t('गृहपाठ:', 'HW:')} {e.homework}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <Badge variant={badge.variant} size="sm" dot>
                          {isMarathi ? badge.mr : badge.en}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

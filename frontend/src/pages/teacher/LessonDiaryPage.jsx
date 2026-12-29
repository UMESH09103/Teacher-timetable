import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { BookMarked, Plus, Trash2, Share2, FileSpreadsheet, Printer } from 'lucide-react';
import api from '../../services/api';

const STATUS_BADGE = {
  completed: { variant: 'emerald', mr: 'पूर्ण', en: 'Completed' },
  partial: { variant: 'amber', mr: 'अर्धवट', en: 'Partial' },
  planned: { variant: 'indigo', mr: 'नियोजित', en: 'Planned' }
};

export const LessonDiaryPage = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [entries, setEntries] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    date: todayStr,
    periodNumber: 1,
    classId: '',
    subjectId: '',
    topic: '',
    subTopic: '',
    teachingMethod: 'व्याख्यान व चर्चा',
    homework: '',
    completionStatus: 'completed'
  });

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get('/lesson-diary'), api.get('/classes'), api.get('/subjects')])
      .then(([dRes, cRes, sRes]) => {
        if (cancelled) return;
        if (dRes.data.success) setEntries(dRes.data.data);
        if (cRes.data.success) {
          setClasses(cRes.data.data);
          if (cRes.data.data[0]?._id) {
            setForm((prev) => ({ ...prev, classId: prev.classId || cRes.data.data[0]._id }));
          }
        }
        if (sRes.data.success) {
          setSubjects(sRes.data.data);
          if (sRes.data.data[0]?._id) {
            setForm((prev) => ({ ...prev, subjectId: prev.subjectId || sRes.data.data[0]._id }));
          }
        }
      })
      .catch(() => {
        if (!cancelled) error(t('टाचण वही लोड करण्यात त्रुटी आली.', 'Failed to load lesson diary.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [error, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.topic.trim() || !form.classId || !form.subjectId) {
      error(t('कृपया वर्ग, विषय आणि पाठ/घटक भरा.', 'Please fill class, subject, and lesson topic.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/lesson-diary', form);
      if (res.data.success) {
        setEntries((prev) => [res.data.data, ...prev]);
        setForm((prev) => ({ ...prev, topic: '', subTopic: '', homework: '' }));
        success(t('टाचण वही नोंद जतन झाली.', 'Lesson diary entry saved.'));
      }
    } catch (err) {
      error(err.response?.data?.message || t('नोंद जतन करता आली नाही.', 'Failed to save entry.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/lesson-diary/${id}`);
      setEntries((prev) => prev.filter((item) => item._id !== id));
      success(t('नोंद हटवली.', 'Entry deleted.'));
    } catch {
      error(t('नोंद हटवता आली नाही.', 'Failed to delete entry.'));
    }
  };

  const handleExport = () => {
    const rows = [
      ['तारीख', 'तासिका', 'वर्ग', 'विषय', 'घटक', 'उपघटक', 'गृहपाठ', 'स्थिती'],
      ...entries.map((e) => [
        e.date,
        `P${e.periodNumber}`,
        e.classId?.displayName || `${e.classId?.className}-${e.classId?.division}`,
        e.subjectId?.marathiName || e.subjectId?.name || '',
        e.topic,
        e.subTopic || '',
        e.homework || '',
        e.completionStatus
      ])
    ];
    exportRowsToExcel(rows, `Lesson_Diary_${todayStr}.xlsx`, 'Lesson Diary');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
            <BookMarked className="w-3.5 h-3.5 text-emerald-300" />
            {t('डिजिटल टाचण वही व गृहपाठ', 'DIGITAL LESSON DIARY & HOMEWORK')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('दैनिक टाचण वही व गृहपाठ नोंदवही', 'Daily Lesson Notes & Homework')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t(
              'शिकवलेला भाग नोंदवा आणि विद्यार्थ्यांचा गृहपाठ थेट WhatsApp वर शेअर करा.',
              'Log daily lessons taught and share homework directly to WhatsApp.'
            )}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 p-6 print:hidden">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-600" />
            {t('नवीन टाचण नोंद जोडा', 'Add Lesson Diary Entry')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('तारीख', 'Date')}
                </label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('तासिका', 'Period')}
                </label>
                <select
                  value={form.periodNumber}
                  onChange={(e) => setForm({ ...form, periodNumber: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                    <option key={p} value={p}>
                      Period {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('वर्ग', 'Class')}
                </label>
                <select
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                >
                  {classes.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.displayName || `${c.className}-${c.division}`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('विषय', 'Subject')}
                </label>
                <select
                  value={form.subjectId}
                  onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                >
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.marathiName || s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('घटक / पाठाचे नाव', 'Topic / Chapter')}
              </label>
              <input
                type="text"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                placeholder={t('उदा. वर्गसमीकरणे / पाठ ३', 'e.g. Quadratic Equations')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('उपघटक / शिकवलेला भाग', 'Sub-topic / Notes')}
              </label>
              <input
                type="text"
                value={form.subTopic}
                onChange={(e) => setForm({ ...form, subTopic: e.target.value })}
                placeholder={t('थोडक्यात माहिती...', 'Brief summary...')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('गृहपाठ (Homework)', 'Homework')}
              </label>
              <textarea
                rows={2}
                value={form.homework}
                onChange={(e) => setForm({ ...form, homework: e.target.value })}
                placeholder={t('विद्यार्थ्यांसाठी गृहपाठ लिहा...', 'Enter homework for students...')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('अध्यापन स्थिती', 'Status')}
              </label>
              <select
                value={form.completionStatus}
                onChange={(e) => setForm({ ...form, completionStatus: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="completed">{t('पूर्ण', 'Completed')}</option>
                <option value="partial">{t('अर्धवट', 'Partial')}</option>
                <option value="planned">{t('नियोजित', 'Planned')}</option>
              </select>
            </div>

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              {t('टाचण नोंद जतन करा', 'Save Diary Entry')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4">
            {t('माझ्या टाचण नोंदी', 'My Diary Entries')} ({entries.length})
          </h2>

          {isLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('अद्याप कोणतीही टाचण नोंद नाही.', 'No lesson diary entries recorded yet.')}
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => {
                const badge = STATUS_BADGE[entry.completionStatus] || STATUS_BADGE.completed;
                const classLabel =
                  entry.classId?.displayName || `${entry.classId?.className}-${entry.classId?.division}`;
                const subjectLabel = entry.subjectId?.marathiName || entry.subjectId?.name || '';
                return (
                  <div
                    key={entry._id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col sm:flex-row justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-700 dark:text-brand-300 text-xs font-black">
                          P{entry.periodNumber}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {classLabel} • {subjectLabel}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{entry.date}</span>
                        <Badge variant={badge.variant} size="sm" dot>
                          {isMarathi ? badge.mr : badge.en}
                        </Badge>
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {entry.topic}
                        {entry.subTopic ? ` — ${entry.subTopic}` : ''}
                      </p>
                      {entry.homework && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30 px-2.5 py-1.5 rounded-lg">
                          <strong>{t('गृहपाठ:', 'Homework:')}</strong> {entry.homework}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-start shrink-0 print:hidden">
                      <button
                        type="button"
                        onClick={() =>
                          shareOnWhatsApp(
                            `📚 गृहपाठ / टाचण नोंद\nतारीख: ${entry.date} (तासिका P${entry.periodNumber})\nवर्ग: ${classLabel}\nविषय: ${subjectLabel}\nघटक: ${entry.topic}${entry.homework ? `\nगृहपाठ: ${entry.homework}` : ''}\nशिक्षक: ${user?.name || ''}`
                          )
                        }
                        className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                        title="Share Homework on WhatsApp"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry._id)}
                        className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                        title="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

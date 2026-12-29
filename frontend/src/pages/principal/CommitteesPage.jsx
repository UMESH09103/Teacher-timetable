import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { Trophy, Plus, Trash2, FileSpreadsheet, Printer, Share2, Users, IndianRupee } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = ['all', 'Sports', 'Cultural', 'Science', 'Discipline', 'Health', 'Library', 'Eco', 'Other'];

const EMPTY_SUMMARY = {
  totalEvents: 0,
  totalParticipants: 0,
  totalBudget: 0,
  sportsEvents: 0
};

export const CommitteesPage = () => {
  const { user, isPrincipal } = useAuth();
  const { success, error } = useToast();
  const { t } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    committeeName: '',
    category: 'Sports',
    eventTitle: '',
    date: todayStr,
    members: '',
    participantsCount: '',
    achievements: '',
    summary: '',
    budgetUsed: '',
    status: 'completed'
  });

  useEffect(() => {
    let cancelled = false;
    const query = categoryFilter !== 'all' ? `?category=${categoryFilter}` : '';
    api
      .get(`/committees${query}`)
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setReports(res.data.data);
        setSummary(res.data.summary || EMPTY_SUMMARY);
      })
      .catch(() => {
        if (!cancelled) error(t('समिती अहवाल लोड करण्यात त्रुटी आली.', 'Failed to load committee reports.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [categoryFilter, error, t]);

  const refreshList = async (cat) => {
    const query = cat !== 'all' ? `?category=${cat}` : '';
    const res = await api.get(`/committees${query}`);
    if (res.data.success) {
      setReports(res.data.data);
      setSummary(res.data.summary || EMPTY_SUMMARY);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.committeeName.trim() || !form.eventTitle.trim() || !form.summary.trim()) {
      error(t('कृपया समितीचे नाव, कार्यक्रम आणि अहवाल सारांश भरा.', 'Please fill committee name, event title, and summary.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/committees', form);
      if (res.data.success) {
        success(t('समिती अहवाल जतन झाला.', 'Committee report saved.'));
        setForm({
          committeeName: '',
          category: form.category,
          eventTitle: '',
          date: todayStr,
          members: '',
          participantsCount: '',
          achievements: '',
          summary: '',
          budgetUsed: '',
          status: 'completed'
        });
        await refreshList(categoryFilter);
      }
    } catch (err) {
      error(err.response?.data?.message || t('अहवाल जतन करता आला नाही.', 'Failed to save report.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/committees/${id}`);
      success(t('अहवाल हटवला.', 'Report deleted.'));
      await refreshList(categoryFilter);
    } catch (err) {
      error(err.response?.data?.message || t('अहवाल हटवता आला नाही.', 'Failed to delete report.'));
    }
  };

  const handleExport = () => {
    const rows = [
      ['तारीख', 'समिती', 'प्रकार', 'कार्यक्रम', 'सहभागी', 'खर्च (₹)', 'यश / पारितोषिके', 'सारांश'],
      ...reports.map((r) => [
        r.date,
        r.committeeName,
        r.category,
        r.eventTitle,
        r.participantsCount,
        r.budgetUsed,
        r.achievements || '',
        r.summary
      ])
    ];
    exportRowsToExcel(rows, `Committee_Reports_${todayStr}.xlsx`, 'Committees');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-purple-200 mb-2">
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            {t('क्रीडा व विविध समित्यांचे अहवाल', 'SPORTS & COMMITTEE REPORTS')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('क्रीडा, सांस्कृतिक व शालेय समित्या', 'School Events & Committee Activity Log')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t(
              'सर्व समित्यांच्या कार्यक्रमांची नोंद, सहभागी संख्या, यश आणि खर्च येथे जतन करा.',
              'Record sports events, cultural programs, committee members, achievements, and budgets.'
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Trophy className="w-5 h-5" />} label={t('एकूण कार्यक्रम', 'Total Events')} value={summary.totalEvents} variant="purple" />
        <StatCard icon={<Trophy className="w-5 h-5" />} label={t('क्रीडा उपक्रम', 'Sports Events')} value={summary.sportsEvents} variant="amber" />
        <StatCard icon={<Users className="w-5 h-5" />} label={t('एकूण सहभागी', 'Total Participants')} value={summary.totalParticipants} variant="emerald" />
        <StatCard icon={<IndianRupee className="w-5 h-5" />} label={t('एकूण खर्च (₹)', 'Total Budget Used')} value={`₹${summary.totalBudget}`} variant="blue" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 p-6 print:hidden">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-600" />
            {t('नवीन समिती अहवाल जोडा', 'Add Committee Report')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('समितीचे नाव', 'Committee Name')}
                </label>
                <input
                  type="text"
                  value={form.committeeName}
                  onChange={(e) => setForm({ ...form, committeeName: e.target.value })}
                  placeholder={t('उदा. क्रीडा समिती', 'e.g. Sports Committee')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('प्रकार', 'Category')}
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {CATEGORIES.filter((c) => c !== 'all').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('कार्यक्रमाचे नाव', 'Event Title')}
                </label>
                <input
                  type="text"
                  value={form.eventTitle}
                  onChange={(e) => setForm({ ...form, eventTitle: e.target.value })}
                  placeholder={t('उदा. वार्षिक क्रीडा स्पर्धा', 'e.g. Annual Sports Day')}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('सहभागी संख्या', 'Participants')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.participantsCount}
                  onChange={(e) => setForm({ ...form, participantsCount: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('खर्च (₹)', 'Budget Used (₹)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.budgetUsed}
                  onChange={(e) => setForm({ ...form, budgetUsed: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <input
              type="text"
              value={form.members}
              onChange={(e) => setForm({ ...form, members: e.target.value })}
              placeholder={t('समिती सदस्य (स्वल्पविरामाने)', 'Committee members (comma separated)')}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <input
              type="text"
              value={form.achievements}
              onChange={(e) => setForm({ ...form, achievements: e.target.value })}
              placeholder={t('विशेष यश / पारितोषिके', 'Key achievements / awards')}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <textarea
              rows={3}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder={t('कार्यक्रमाचा थोडक्यात अहवाल...', 'Short event report summary...')}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 resize-none"
              required
            />

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              {t('अहवाल जतन करा', 'Save Report')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex flex-wrap gap-1.5 print:hidden">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setIsLoading(true);
                  setCategoryFilter(cat);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  categoryFilter === cat
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat === 'all' ? t('सर्व', 'All') : cat}
              </button>
            ))}
          </div>

          {isLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : reports.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('कोणताही समिती अहवाल आढळला नाही.', 'No committee reports found.')}
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => {
                const canDelete = isPrincipal || String(r.createdBy?._id || r.createdBy) === String(user?.id || user?._id);
                return (
                  <div
                    key={r._id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="indigo" size="sm">
                            {r.category}
                          </Badge>
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            {r.committeeName}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">{r.date}</span>
                        </div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">{r.eventTitle}</h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            shareOnWhatsApp(
                              `🏆 *${r.eventTitle}* (${r.committeeName})\nदिनांक: ${r.date}\nसहभागी: ${r.participantsCount}\n${r.achievements ? `यश: ${r.achievements}\n` : ''}\n${r.summary}`
                            )
                          }
                          className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                          title="Share on WhatsApp"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(r._id)}
                            className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300">{r.summary}</p>
                    {r.achievements && (
                      <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                        🏅 {r.achievements}
                      </p>
                    )}
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        {t('सहभागी:', 'Participants:')} <strong>{r.participantsCount}</strong>
                      </span>
                      <span>
                        {t('खर्च:', 'Budget:')} <strong>₹{r.budgetUsed}</strong>
                      </span>
                      {r.members && (
                        <span>
                          {t('सदस्य:', 'Members:')} {r.members}
                        </span>
                      )}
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

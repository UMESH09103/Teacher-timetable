import React, { useState, useEffect, useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp } from '../../utils/shareUtils';
import { Megaphone, Plus, Pin, Trash2, Share2, Eye } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = ['General', 'Academic', 'Exam', 'Holiday', 'Urgent', 'Sports'];

const PRIORITY_BADGE = {
  normal: { variant: 'slate', mr: 'सामान्य', en: 'Normal' },
  important: { variant: 'amber', mr: 'महत्त्वाचे', en: 'Important' },
  urgent: { variant: 'rose', mr: 'तातडीचे', en: 'Urgent' }
};

export const CircularsPage = () => {
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [circulars, setCirculars] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    body: '',
    category: 'General',
    targetAudience: 'all',
    priority: 'normal',
    publishDate: todayStr,
    isPinned: false
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get('/circulars')
      .then((res) => {
        if (!cancelled && res.data.success) setCirculars(res.data.data);
      })
      .catch(() => {
        if (!cancelled) error(t('परिपत्रके लोड करण्यात त्रुटी आली.', 'Failed to load circulars.'));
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
    if (!form.title.trim() || !form.body.trim()) {
      error(t('कृपया शीर्षक व संदेश भरा.', 'Please enter title and message body.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/circulars', form);
      if (res.data.success) {
        setCirculars((prev) => [
          { ...res.data.data, readCount: 1, totalTargetTeachers: prev[0]?.totalTargetTeachers || 0 },
          ...prev
        ]);
        setForm((prev) => ({ ...prev, title: '', body: '', isPinned: false }));
        success(t('सूचना / परिपत्रक प्रसिद्ध झाले.', 'Circular published successfully.'));
      }
    } catch (err) {
      error(err.response?.data?.message || t('परिपत्रक प्रसिद्ध करता आले नाही.', 'Failed to publish circular.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (id) => {
    try {
      const res = await api.put(`/circulars/${id}/pin`);
      if (res.data.success) {
        setCirculars((prev) =>
          prev
            .map((c) => (c._id === id ? { ...c, isPinned: res.data.data.isPinned } : c))
            .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
        );
      }
    } catch {
      error(t('पिन स्थिती बदलता आली नाही.', 'Failed to update pin status.'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/circulars/${id}`);
      setCirculars((prev) => prev.filter((c) => c._id !== id));
      success(t('परिपत्रक हटवले.', 'Circular deleted.'));
    } catch {
      error(t('परिपत्रक हटवता आले नाही.', 'Failed to delete circular.'));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
          <Megaphone className="w-3.5 h-3.5 text-amber-300" />
          {t('संचालक व प्रशासन सूचना फलक', 'DIRECTOR & MANAGEMENT CIRCULARS')}
        </span>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight">
          {t('परिपत्रके व सूचना व्यवस्थापन', 'Publish Circulars & Official Notices')}
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          {t(
            'सर्व शिक्षकांसाठी तात्काळ सूचना प्रसिद्ध करा आणि वाचल्याची नोंद (Read Receipts) पहा.',
            'Broadcast notices to faculty, pin urgent updates, and track read receipts.'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-600" />
            {t('नवीन सूचना प्रसिद्ध करा', 'Publish New Circular')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('शीर्षक', 'Title')}
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t('उदा. शिक्षक सभा सूचना', 'e.g. Staff Meeting Notice')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('विभाग / प्रकार', 'Category')}
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('प्राधान्य', 'Priority')}
                </label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="normal">{t('सामान्य', 'Normal')}</option>
                  <option value="important">{t('महत्त्वाचे', 'Important')}</option>
                  <option value="urgent">{t('तातडीचे', 'Urgent')}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('कोणासाठी', 'Audience')}
                </label>
                <select
                  value={form.targetAudience}
                  onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="all">{t('सर्वजण', 'All')}</option>
                  <option value="teachers">{t('फक्त शिक्षक', 'Teachers Only')}</option>
                  <option value="principal">{t('फक्त प्रशासन', 'Principal Only')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('तारीख', 'Publish Date')}
                </label>
                <input
                  type="date"
                  value={form.publishDate}
                  onChange={(e) => setForm({ ...form, publishDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                {t('संदेश / तपशील', 'Message Body')}
              </label>
              <textarea
                rows={4}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder={t('सविस्तर सूचना येथे लिहा...', 'Write the full circular notice...')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 resize-none"
                required
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPinned}
                onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                className="rounded border-slate-300 text-brand-600"
              />
              {t('शीर्षस्थानी पिन करा (Pin to top)', 'Pin notice to top')}
            </label>

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              {t('परिपत्रक प्रसिद्ध करा', 'Publish Notice')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4">
            {t('प्रसिद्ध सूचना व परिपत्रके', 'Published Circulars')} ({circulars.length})
          </h2>

          {isLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : circulars.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('अद्याप कोणतेही परिपत्रक प्रसिद्ध झालेले नाही.', 'No circulars published yet.')}
            </div>
          ) : (
            <div className="space-y-3">
              {circulars.map((c) => {
                const pBadge = PRIORITY_BADGE[c.priority] || PRIORITY_BADGE.normal;
                return (
                  <div
                    key={c._id}
                    className={`p-4 rounded-2xl border space-y-2 ${
                      c.isPinned
                        ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50/40 dark:bg-amber-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {c.isPinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-white">
                              <Pin className="w-3 h-3" /> PINNED
                            </span>
                          )}
                          <Badge variant="indigo" size="sm">
                            {c.category}
                          </Badge>
                          <Badge variant={pBadge.variant} size="sm" dot>
                            {isMarathi ? pBadge.mr : pBadge.en}
                          </Badge>
                          <span className="text-[11px] font-mono text-slate-400">{c.publishDate}</span>
                        </div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white">{c.title}</h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(c._id)}
                          className={`p-2 rounded-xl transition-colors ${
                            c.isPinned
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-amber-600'
                          }`}
                          title="Pin / Unpin"
                        >
                          <Pin className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            shareOnWhatsApp(`📢 *${c.title}*\nदिनांक: ${c.publishDate}\n\n${c.body}`)
                          }
                          className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100"
                          title="Share on WhatsApp"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c._id)}
                          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line">{c.body}</p>

                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {t('लक्ष्य गट:', 'Audience:')} <strong className="capitalize">{c.targetAudience}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Eye className="w-3.5 h-3.5 text-brand-500" />
                        {c.readCount || 0} {t('जणांनी वाचले', 'read')}
                      </span>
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

import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp } from '../../utils/shareUtils';
import { Megaphone, Pin, Check, Share2 } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = ['all', 'General', 'Academic', 'Exam', 'Holiday', 'Urgent', 'Sports'];

const PRIORITY_BADGE = {
  normal: { variant: 'slate', mr: 'सामान्य', en: 'Normal' },
  important: { variant: 'amber', mr: 'महत्त्वाचे', en: 'Important' },
  urgent: { variant: 'rose', mr: 'तातडीचे', en: 'Urgent' }
};

export const TeacherCirculars = () => {
  const { error, success } = useToast();
  const { t, isMarathi } = useLanguage();

  const [circulars, setCirculars] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/circulars')
      .then((res) => {
        if (!cancelled && res.data.success) setCirculars(res.data.data);
      })
      .catch(() => {
        if (!cancelled) error(t('सूचना लोड करण्यात त्रुटी आली.', 'Failed to load circulars.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [error, t]);

  const handleMarkRead = async (id) => {
    try {
      const res = await api.put(`/circulars/${id}/read`);
      if (res.data.success) {
        setCirculars((prev) =>
          prev.map((c) => (c._id === id ? { ...c, isReadByMe: true, readCount: res.data.data.readCount } : c))
        );
        success(t('वाचल्याची नोंद केली.', 'Marked as read.'));
      }
    } catch {
      error(t('नोंद करता आली नाही.', 'Failed to mark as read.'));
    }
  };

  const filtered = categoryFilter === 'all' ? circulars : circulars.filter((c) => c.category === categoryFilter);

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
          <Megaphone className="w-3.5 h-3.5 text-amber-300" />
          {t('संचालक व प्रशासन सूचना फलक', 'SCHOOL NOTICE BOARD')}
        </span>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight">
          {t('परिपत्रके व प्रशासकीय सूचना', 'Circulars & Official Announcements')}
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          {t('शाळा प्रशासनाकडून जारी केलेल्या ताज्या सूचना आणि परिपत्रके येथे पहा.', 'Read official notices published by the principal and management.')}
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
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
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            {t('कोणतीही सूचना उपलब्ध नाही.', 'No circulars found for this category.')}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((c) => {
              const pBadge = PRIORITY_BADGE[c.priority] || PRIORITY_BADGE.normal;
              return (
                <div
                  key={c._id}
                  className={`p-5 rounded-2xl border space-y-2.5 ${
                    c.isPinned
                      ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50/40 dark:bg-amber-950/20'
                      : !c.isReadByMe
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/30 dark:bg-brand-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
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
                        {!c.isReadByMe && (
                          <Badge variant="indigo" size="sm">
                            {t('नवीन', 'NEW')}
                          </Badge>
                        )}
                        <Badge variant="slate" size="sm">
                          {c.category}
                        </Badge>
                        <Badge variant={pBadge.variant} size="sm" dot>
                          {isMarathi ? pBadge.mr : pBadge.en}
                        </Badge>
                        <span className="text-[11px] font-mono text-slate-400">{c.publishDate}</span>
                      </div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white">{c.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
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
                      {!c.isReadByMe && (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Check className="w-3.5 h-3.5" />}
                          onClick={() => handleMarkRead(c._id)}
                        >
                          {t('वाचले', 'Mark Read')}
                        </Button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {c.body}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { CalendarOff, CheckCircle2, XCircle, Clock, FileSpreadsheet, Printer, Share2 } from 'lucide-react';
import api from '../../services/api';

const STATUS_BADGE = {
  pending: { variant: 'amber', mr: 'प्रलंबित', en: 'Pending' },
  approved: { variant: 'emerald', mr: 'मंजूर', en: 'Approved' },
  rejected: { variant: 'rose', mr: 'नामंजूर', en: 'Rejected' }
};

export const LeaveApprovalsPage = () => {
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  const [leaves, setLeaves] = useState([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [remarksMap, setRemarksMap] = useState({});

  useEffect(() => {
    let cancelled = false;
    api
      .get('/leaves')
      .then((res) => {
        if (!cancelled && res.data.success) setLeaves(res.data.data);
      })
      .catch(() => {
        if (!cancelled) error(t('रजा अर्ज लोड करण्यात त्रुटी आली.', 'Failed to load leave requests.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [error, t]);

  const handleReview = async (leaveId, status) => {
    setProcessingId(leaveId);
    try {
      const res = await api.put(`/leaves/${leaveId}/review`, {
        status,
        reviewRemarks: remarksMap[leaveId] || ''
      });
      if (res.data.success) {
        setLeaves((prev) => prev.map((l) => (l._id === leaveId ? res.data.data : l)));
        success(res.data.message);
      }
    } catch (err) {
      error(err.response?.data?.message || t('कृती पूर्ण करता आली नाही.', 'Action failed.'));
    } finally {
      setProcessingId(null);
    }
  };

  const handleExportExcel = () => {
    const rows = [
      ['शिक्षकाचे नाव', 'प्रकार', 'पासून', 'पर्यंत', 'तासिका', 'कारण', 'स्थिती', 'शेरा'],
      ...filteredLeaves.map((l) => [
        l.teacherId?.name || '',
        l.leaveType,
        l.fromDate,
        l.toDate,
        `P${l.affectedPeriods?.join(', P')}`,
        l.reason,
        l.status,
        l.reviewRemarks || ''
      ])
    ];
    exportRowsToExcel(rows, `Leave_Approvals_${new Date().toISOString().slice(0, 10)}.xlsx`, 'Leaves');
  };

  const pendingCount = leaves.filter((l) => l.status === 'pending').length;
  const approvedCount = leaves.filter((l) => l.status === 'approved').length;
  const rejectedCount = leaves.filter((l) => l.status === 'rejected').length;
  const filteredLeaves = filter === 'all' ? leaves : leaves.filter((l) => l.status === filter);

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
            <CalendarOff className="w-3.5 h-3.5 text-amber-300" />
            {t('प्राचार्य मंजुरी कक्ष', 'LEAVE APPROVALS')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('ऑनलाइन रजा अर्ज व मंजुरी व्यवस्थापन', 'Online Leave Requests & Approvals')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t(
              'रजा मंजूर केल्यानंतर गैरहजेरी नोंद व बदली तासांचे तिकीट आपोआप तयार होते.',
              'Approving a leave request automatically logs absence and queues substitution tickets.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />} onClick={handleExportExcel}>
            Excel
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-4 h-4" />} onClick={printReportPdf}>
            PDF / Print
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<Clock className="w-5 h-5" />} label={t('प्रलंबित अर्ज', 'Pending Review')} value={pendingCount} variant="amber" />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label={t('मंजूर अर्ज', 'Approved')} value={approvedCount} variant="emerald" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label={t('नामंजूर अर्ज', 'Rejected')} value={rejectedCount} variant="rose" />
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            {t('रजा अर्जांची यादी', 'Submitted Leave Requests')}
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold print:hidden">
            {['all', 'pending', 'approved', 'rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-all ${
                  filter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-bold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filteredLeaves.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            {t('निवडलेल्या स्थितीत कोणतेही अर्ज उपलब्ध नाहीत.', 'No leave requests found for this filter.')}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredLeaves.map((leave) => {
              const badge = STATUS_BADGE[leave.status] || STATUS_BADGE.pending;
              return (
                <div
                  key={leave._id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 space-y-3"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {leave.teacherId?.name || 'Teacher'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                          {leave.leaveType}
                        </span>
                        <Badge variant={badge.variant} size="sm" dot>
                          {isMarathi ? badge.mr : badge.en}
                        </Badge>
                      </div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {leave.fromDate} → {leave.toDate} • {t('तासिका:', 'Periods:')} P
                        {leave.affectedPeriods?.join(', P')}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{leave.reason}</p>
                      {leave.status === 'approved' && (
                        <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {t(
                            `गैरहजेरी नोंदी: ${leave.generatedAbsencesCount || 0} • बदली तिकिटे: ${leave.generatedSubstitutionsCount || 0}`,
                            `Absences logged: ${leave.generatedAbsencesCount || 0} • Sub tickets created: ${leave.generatedSubstitutionsCount || 0}`
                          )}
                        </p>
                      )}
                      {leave.reviewRemarks && (
                        <p className="text-[11px] text-slate-500">
                          {t('शेरा:', 'Remarks:')} {leave.reviewRemarks}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        shareOnWhatsApp(
                          `रजा स्थिती (${badge.mr})\nशिक्षक: ${leave.teacherId?.name || ''}\nकालावधी: ${leave.fromDate} ते ${leave.toDate}\nप्रकार: ${leave.leaveType}\nकारण: ${leave.reason}`
                        )
                      }
                      className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors self-start print:hidden"
                      title="Share on WhatsApp"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>

                  {leave.status === 'pending' && (
                    <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row gap-2 print:hidden">
                      <input
                        type="text"
                        value={remarksMap[leave._id] || ''}
                        onChange={(e) => setRemarksMap((prev) => ({ ...prev, [leave._id]: e.target.value }))}
                        placeholder={t('शेरा / टीप (ऐच्छिक)', 'Optional review remarks...')}
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      <Button
                        variant="success"
                        size="sm"
                        isLoading={processingId === leave._id}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        onClick={() => handleReview(leave._id, 'approved')}
                      >
                        {t('मंजूर करा', 'Approve')}
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        isLoading={processingId === leave._id}
                        leftIcon={<XCircle className="w-4 h-4" />}
                        onClick={() => handleReview(leave._id, 'rejected')}
                      >
                        {t('नामंजूर करा', 'Reject')}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};

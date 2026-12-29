import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp } from '../../utils/shareUtils';
import { CalendarOff, Plus, Clock, CheckCircle2, XCircle, Trash2, Share2 } from 'lucide-react';
import api from '../../services/api';

const LEAVE_TYPES = [
  { code: 'CL', mr: 'किरकोळ रजा (CL)', en: 'Casual Leave (CL)' },
  { code: 'SL', mr: 'वैद्यकीय रजा (SL)', en: 'Sick Leave (SL)' },
  { code: 'EL', mr: 'अर्जित रजा (EL)', en: 'Earned Leave (EL)' },
  { code: 'DL', mr: 'कर्तव्य रजा (DL)', en: 'Duty Leave (DL)' },
  { code: 'Other', mr: 'इतर (Other)', en: 'Other' }
];

const STATUS_BADGE = {
  pending: { variant: 'amber', mr: 'प्रलंबित', en: 'Pending' },
  approved: { variant: 'emerald', mr: 'मंजूर', en: 'Approved' },
  rejected: { variant: 'rose', mr: 'नामंजूर', en: 'Rejected' }
};

export const TeacherLeaves = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [leaves, setLeaves] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [leaveType, setLeaveType] = useState('CL');
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [selectedPeriods, setSelectedPeriods] = useState([1, 2, 3, 4, 5, 6, 7, 8]);
  const [reason, setReason] = useState('');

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

  const togglePeriod = (period) => {
    setSelectedPeriods((prev) =>
      prev.includes(period) ? prev.filter((p) => p !== period) : [...prev, period].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      error(t('कृपया रजेचे कारण लिहा.', 'Please enter a reason for leave.'));
      return;
    }
    if (selectedPeriods.length === 0) {
      error(t('कृपया किमान एक तासिका निवडा.', 'Please select at least one period.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/leaves', {
        leaveType,
        fromDate,
        toDate,
        affectedPeriods: selectedPeriods,
        reason: reason.trim()
      });
      if (res.data.success) {
        success(t('रजा अर्ज प्राचार्यांकडे पाठवला गेला.', 'Leave request submitted for approval.'));
        setLeaves((prev) => [res.data.data, ...prev]);
        setReason('');
      }
    } catch (err) {
      error(err.response?.data?.message || t('अर्ज सादर करता आला नाही.', 'Failed to submit leave request.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await api.delete(`/leaves/${id}`);
      if (res.data.success) {
        setLeaves((prev) => prev.filter((l) => l._id !== id));
        success(t('रजा अर्ज रद्द केला.', 'Leave request cancelled.'));
      }
    } catch (err) {
      error(err.response?.data?.message || t('अर्ज रद्द करता आला नाही.', 'Failed to cancel leave request.'));
    }
  };

  const pendingCount = leaves.filter((l) => l.status === 'pending').length;
  const approvedCount = leaves.filter((l) => l.status === 'approved').length;
  const rejectedCount = leaves.filter((l) => l.status === 'rejected').length;

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
            <CalendarOff className="w-3.5 h-3.5 text-amber-300" />
            {t('ऑनलाइन रजा व्यवस्थापन', 'ONLINE LEAVE MANAGEMENT')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('माझे रजा अर्ज व मंजुरी स्थिती', 'My Leave Applications & Status')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t(
              'मंजुरी मिळाल्यावर संबंधित तासिकांचे बदली नियोजन आपोआप तयार केले जाते.',
              'Approved leaves automatically generate absence records and substitute tickets.'
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Clock className="w-5 h-5" />}
          label={t('प्रलंबित अर्ज', 'Pending')}
          value={pendingCount}
          variant="amber"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          label={t('मंजूर अर्ज', 'Approved')}
          value={approvedCount}
          variant="emerald"
        />
        <StatCard
          icon={<XCircle className="w-5 h-5" />}
          label={t('नामंजूर अर्ज', 'Rejected')}
          value={rejectedCount}
          variant="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-brand-600" />
            {t('नवीन रजा अर्ज करा', 'Apply for Leave')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t('रजेचा प्रकार', 'Leave Type')}
              </label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {LEAVE_TYPES.map((lt) => (
                  <option key={lt.code} value={lt.code}>
                    {isMarathi ? lt.mr : lt.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  {t('पासून (From)', 'From Date')}
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    if (e.target.value > toDate) setToDate(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                  {t('पर्यंत (To)', 'To Date')}
                </label>
                <input
                  type="date"
                  value={toDate}
                  min={fromDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t('प्रभावित तासिका', 'Affected Periods')}
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedPeriods([1, 2, 3, 4, 5, 6, 7, 8])}
                  className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {t('पूर्ण दिवस (P1–P8)', 'Full Day')}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => {
                  const active = selectedPeriods.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePeriod(p)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        active
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      P{p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
                {t('रजेचे कारण', 'Reason')}
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t('रजेचे कारण थोडक्यात लिहा...', 'Enter reason for leave...')}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white resize-none"
                required
              />
            </div>

            <Button type="submit" isLoading={isSubmitting} className="w-full">
              {t('रजा अर्ज सादर करा', 'Submit Leave Application')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4">
            {t('माझे मागील व चालू अर्ज', 'Leave Application History')}
          </h2>

          {isLoading ? (
            <TableSkeleton rows={4} cols={3} />
          ) : leaves.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('अद्याप कोणताही रजा अर्ज केलेला नाही.', 'No leave applications submitted yet.')}
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((leave) => {
                const badge = STATUS_BADGE[leave.status] || STATUS_BADGE.pending;
                return (
                  <div
                    key={leave._id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                          {leave.leaveType}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {leave.fromDate} → {leave.toDate}
                        </span>
                        <Badge variant={badge.variant} size="sm" dot>
                          {isMarathi ? badge.mr : badge.en}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{leave.reason}</p>
                      <p className="text-[11px] text-slate-400">
                        {t('तासिका:', 'Periods:')} P{leave.affectedPeriods?.join(', P')}
                        {leave.reviewRemarks ? ` • ${t('शेरा:', 'Remarks:')} ${leave.reviewRemarks}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          shareOnWhatsApp(
                            `रजा अर्ज (${leave.leaveType})\nशिक्षक: ${user?.name || ''}\nकालावधी: ${leave.fromDate} ते ${leave.toDate}\nतासिका: P${leave.affectedPeriods?.join(', P')}\nकारण: ${leave.reason}\nस्थिती: ${badge.mr}`
                          )
                        }
                        className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-colors"
                        title="Share on WhatsApp"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      {leave.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancel(leave._id)}
                          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                          title={t('रद्द करा', 'Cancel')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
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

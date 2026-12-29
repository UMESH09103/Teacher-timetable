import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { KeyRound, ShieldCheck, Eye, EyeOff, Users, RotateCcw } from 'lucide-react';
import api from '../services/api';

const getStrength = (pwd) => {
  if (!pwd) return { score: 0, labelMr: '', labelEn: '', color: 'bg-slate-200' };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 10) score += 1;
  if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1) return { score: 1, labelMr: 'कमकुवत', labelEn: 'Weak', color: 'bg-rose-500' };
  if (score <= 2) return { score: 2, labelMr: 'मध्यम', labelEn: 'Fair', color: 'bg-amber-500' };
  return { score: 3, labelMr: 'मजबूत', labelEn: 'Strong', color: 'bg-emerald-500' };
};

export const ChangePasswordPage = () => {
  const { user, isPrincipal } = useAuth();
  const { success, error } = useToast();
  const { t, isMarathi } = useLanguage();

  // Own password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSavingOwn, setIsSavingOwn] = useState(false);

  // Admin reset teacher password state
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherNewPassword, setTeacherNewPassword] = useState('');
  const [showTeacherPwd, setShowTeacherPwd] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    if (!isPrincipal) return undefined;
    let cancelled = false;
    api
      .get('/teachers')
      .then((res) => {
        if (!cancelled && res.data.success) {
          setTeachers(res.data.data);
          if (res.data.data[0]?._id) {
            setSelectedTeacherId((prev) => prev || res.data.data[0]._id);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isPrincipal]);

  const strength = getStrength(newPassword);

  const handleOwnSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      error(t('कृपया सर्व रकाने भरा.', 'Please fill in all password fields.'));
      return;
    }
    if (newPassword.length < 6) {
      error(t('नवीन पासवर्ड किमान ६ अक्षरांचा असावा.', 'New password must be at least 6 characters long.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      error(t('नवीन पासवर्ड आणि पुष्टीकरण जुळत नाही.', 'New password and confirmation do not match.'));
      return;
    }
    if (newPassword === currentPassword) {
      error(t('नवीन पासवर्ड जुन्या पासवर्डपेक्षा वेगळा असावा.', 'New password must differ from current password.'));
      return;
    }

    setIsSavingOwn(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword,
        newPassword
      });
      if (res.data.success) {
        success(res.data.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      error(err.response?.data?.message || t('पासवर्ड बदलता आला नाही.', 'Failed to change password.'));
    } finally {
      setIsSavingOwn(false);
    }
  };

  const handleResetTeacher = async (e) => {
    e.preventDefault();
    if (!selectedTeacherId || teacherNewPassword.length < 6) {
      error(
        t(
          'कृपया शिक्षक निवडा आणि किमान ६ अक्षरांचा नवीन पासवर्ड द्या.',
          'Please select a teacher and enter a password of at least 6 characters.'
        )
      );
      return;
    }

    setIsResetting(true);
    try {
      const res = await api.put('/auth/reset-teacher-password', {
        teacherId: selectedTeacherId,
        newPassword: teacherNewPassword
      });
      if (res.data.success) {
        success(res.data.message);
        setTeacherNewPassword('');
      }
    } catch (err) {
      error(err.response?.data?.message || t('पासवर्ड रिसेट करता आला नाही.', 'Failed to reset teacher password.'));
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-indigo-200 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          {t('खाते सुरक्षा (Account Security)', 'ACCOUNT SECURITY')}
        </span>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight">
          {t('पासवर्ड बदला (Change Password)', 'Password & Access Settings')}
        </h1>
        <p className="text-xs text-slate-300 mt-1">
          {isPrincipal
            ? t(
                'तुमचा प्राचार्य पासवर्ड बदला किंवा कोणत्याही शिक्षकाचा पासवर्ड सुरक्षितपणे रिसेट करा.',
                'Update your administrator password or reset a teacher account password.'
              )
            : t(
                `${user?.name || 'शिक्षक'} — तुमचा लॉगिन पासवर्ड सुरक्षितपणे अद्ययावत करा.`,
                `${user?.name || 'Teacher'} — keep your faculty login password secure.`
              )}
        </p>
      </div>

      <div className={`grid grid-cols-1 ${isPrincipal ? 'lg:grid-cols-2' : 'max-w-xl'} gap-6 items-start`}>
        {/* Self-service Change Password Card */}
        <Card className="p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-brand-600" />
            {t('माझा पासवर्ड बदला', 'Change My Password')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            {user?.email} {user?.phone ? `• ${user.phone}` : ''}
          </p>

          <form onSubmit={handleOwnSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('सध्याचा पासवर्ड (Current Password)', 'Current Password')}
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('नवीन पासवर्ड (New Password)', 'New Password')}
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle new password visibility"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${strength.color}`}
                      style={{ width: `${(strength.score / 3) * 100}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {t('मजबुती:', 'Strength:')} {isMarathi ? strength.labelMr : strength.labelEn}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('नवीन पासवर्डची पुष्टी करा (Confirm Password)', 'Confirm New Password')}
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" isLoading={isSavingOwn} className="w-full">
              {t('पासवर्ड अद्ययावत करा', 'Update Password')}
            </Button>
          </form>
        </Card>

        {/* Principal-only Reset Teacher Password Card */}
        {isPrincipal && (
          <Card className="p-6">
            <h2 className="text-base font-black text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              {t('शिक्षकाचा पासवर्ड रिसेट करा', 'Reset Teacher Password')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              {t(
                'शिक्षक पासवर्ड विसरल्यास प्राचार्य येथून नवीन पासवर्ड सेट करू शकतात.',
                'Set a new login password for any faculty member.'
              )}
            </p>

            <form onSubmit={handleResetTeacher} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('शिक्षक निवडा', 'Select Teacher')}
                </label>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                >
                  {teachers.map((tr) => (
                    <option key={tr._id} value={tr._id}>
                      {tr.name} ({tr.phone || tr.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('नवीन पासवर्ड', 'New Password')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setTeacherNewPassword('Teacher@123')}
                    className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {t('डिफॉल्ट (Teacher@123)', 'Use Default')}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showTeacherPwd ? 'text' : 'password'}
                    value={teacherNewPassword}
                    onChange={(e) => setTeacherNewPassword(e.target.value)}
                    placeholder={t('किमान ६ अक्षरे...', 'Minimum 6 characters...')}
                    className="w-full px-3.5 py-2.5 pr-10 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowTeacherPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle teacher password visibility"
                  >
                    {showTeacherPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" isLoading={isResetting} className="w-full">
                {t('शिक्षक पासवर्ड रिसेट करा', 'Reset Teacher Password')}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
};

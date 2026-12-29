import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserAvatar } from '../../components/common/UserAvatar';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { User, Mail, Phone, ShieldCheck, Save, KeyRound, Settings, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export const AdminProfilePage = () => {
  const { user, updateUser } = useAuth();
  const { success, error } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      error(t('कृपया नाव आणि ईमेल भरा.', 'Please enter both name and email.'));
      return;
    }

    setIsSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim()
      });
      if (res.data.success && res.data.user) {
        updateUser(res.data.user);
        success(res.data.message);
      }
    } catch (err) {
      error(err.response?.data?.message || t('प्रोफाइल अद्ययावत करता आली नाही.', 'Failed to update profile.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in">
      {/* Dedicated Admin Profile Hero */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar
            user={user}
            size="xl"
            ring={false}
            className="rounded-2xl ring-2 ring-white/25 bg-white/10"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="amber" size="sm" dot>
                {t('प्राचार्य / प्रशासक', 'ADMIN / PRINCIPAL')}
              </Badge>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('सक्रिय खाते', 'Active Account')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">{user?.name || 'Admin'}</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {user?.email} {user?.phone ? `• ${user.phone}` : ''}
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<KeyRound className="w-4 h-4" />}
          onClick={() => navigate('/principal/change-password')}
        >
          {t('पासवर्ड बदला', 'Change Password')}
        </Button>
      </div>

      {/* Personal Profile Details Form */}
      <Card className="p-6">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-brand-600" />
            {t('माझी वैयक्तिक माहिती (Admin Profile)', 'Personal Account Details')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t(
              'येथे फक्त प्राचार्यांचे वैयक्तिक खाते (नाव, ईमेल, मोबाईल) अद्ययावत केले जाते. शाळा सेटिंग्ज स्वतंत्र विभागात आहेत.',
              'Manage your personal administrator account details here. School-wide settings live separately under School Settings.'
            )}
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('पूर्ण नाव (Full Name)', 'Full Name')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('लॉगिन ईमेल (Email)', 'Login Email')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('मोबाईल नंबर (Phone)', 'Mobile Number')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9822001122"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Settings className="w-4 h-4" />}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/principal/settings')}
            >
              {t('शाळा सेटिंग्ज उघडा', 'Go to School Settings')}
            </Button>

            <Button type="submit" isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
              {t('प्रोफाइल जतन करा', 'Save Profile')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

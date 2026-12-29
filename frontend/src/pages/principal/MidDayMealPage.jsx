import React, { useState, useEffect, useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { StatCard } from '../../components/common/StatCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { shareOnWhatsApp, exportRowsToExcel, printReportPdf } from '../../utils/shareUtils';
import { Utensils, Plus, Trash2, FileSpreadsheet, Printer, Share2, Package, Users, TrendingUp } from 'lucide-react';
import api from '../../services/api';

const EMPTY_SUMMARY = {
  daysServed: 0,
  totalMeals: 0,
  totalRiceKg: 0,
  totalDalKg: 0,
  totalOilLitre: 0,
  avgMealsPerDay: 0,
  latestClosingRiceKg: 0
};

export const MidDayMealPage = () => {
  const { success, error } = useToast();
  const { t } = useLanguage();

  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const currentMonth = useMemo(() => todayStr.slice(0, 7), [todayStr]);

  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    date: todayStr,
    menu: 'मसाले भात व डाळ (Rice & Dal)',
    enrolledCount: '',
    presentCount: '',
    mealsServed: '',
    openingRiceKg: '',
    riceUsedKg: '',
    dalUsedKg: '',
    oilUsedLitre: '',
    remarks: ''
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/mid-day-meal?month=${monthFilter}`)
      .then((res) => {
        if (cancelled || !res.data.success) return;
        setEntries(res.data.data);
        setSummary(res.data.summary || EMPTY_SUMMARY);
      })
      .catch(() => {
        if (!cancelled) error(t('पोषण आहार नोंदी लोड करण्यात त्रुटी आली.', 'Failed to load Mid-Day Meal records.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [monthFilter, error, t]);

  const refreshMonth = async (month) => {
    const res = await api.get(`/mid-day-meal?month=${month}`);
    if (res.data.success) {
      setEntries(res.data.data);
      setSummary(res.data.summary || EMPTY_SUMMARY);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.date || !form.menu.trim() || !form.mealsServed) {
      error(t('कृपया तारीख, मेनू आणि जेवण घेतलेल्या विद्यार्थ्यांची संख्या भरा.', 'Please enter date, menu, and meals served.'));
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post('/mid-day-meal', form);
      if (res.data.success) {
        success(t('पोषण आहार नोंद जतन झाली.', 'Mid-Day Meal record saved.'));
        await refreshMonth(monthFilter);
        setForm((prev) => ({
          ...prev,
          presentCount: '',
          mealsServed: '',
          riceUsedKg: '',
          dalUsedKg: '',
          oilUsedLitre: '',
          remarks: ''
        }));
      }
    } catch (err) {
      error(err.response?.data?.message || t('नोंद जतन करता आली नाही.', 'Failed to save record.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/mid-day-meal/${id}`);
      success(t('नोंद हटवली.', 'Record deleted.'));
      await refreshMonth(monthFilter);
    } catch {
      error(t('नोंद हटवता आली नाही.', 'Failed to delete record.'));
    }
  };

  const handleExport = () => {
    const rows = [
      ['तारीख', 'मेनू', 'पटसंख्या', 'हजर', 'लाभार्थी', 'तांदूळ वापर (kg)', 'डाळ (kg)', 'तेल (L)', 'शिल्लक तांदूळ (kg)', 'टीप'],
      ...entries.map((e) => [
        e.date,
        e.menu,
        e.enrolledCount,
        e.presentCount,
        e.mealsServed,
        e.riceUsedKg,
        e.dalUsedKg,
        e.oilUsedLitre,
        e.closingRiceKg,
        e.remarks || ''
      ])
    ];
    exportRowsToExcel(rows, `MidDayMeal_${monthFilter}.xlsx`, 'MDM');
  };

  const handleShareMonth = () => {
    shareOnWhatsApp(
      `🍲 *शालेय पोषण आहार मासिक आढावा (${monthFilter})*\nकार्यरत दिवस: ${summary.daysServed}\nएकूण लाभार्थी जेवण: ${summary.totalMeals}\nसरासरी दैनिक लाभार्थी: ${summary.avgMealsPerDay}\nवापरलेला तांदूळ: ${summary.totalRiceKg} kg\nवापरलेली डाळ: ${summary.totalDalKg} kg\nतेल वापर: ${summary.totalOilLitre} L\nनवीनतम शिल्लक तांदूळ: ${summary.latestClosingRiceKg} kg`
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 text-white border border-slate-800 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 border border-white/15 text-emerald-200 mb-2">
            <Utensils className="w-3.5 h-3.5 text-amber-300" />
            {t('शालेय पोषण आहार व्यवस्थापन (MDM)', 'MID-DAY MEAL MANAGEMENT')}
          </span>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            {t('शालेय पोषण आहार व धान्य साठा नोंदवही', 'Daily Mid-Day Meal & Grain Stock Ledger')}
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            {t(
              'दैनिक लाभार्थी संख्या, मेनू, धान्य वापर आणि मासिक पोषण आहार अहवाल येथे व्यवस्थापित करा.',
              'Track daily meals served, menu, rice/dal/oil usage, and monthly MDM reports.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => {
              setIsLoading(true);
              setMonthFilter(e.target.value);
            }}
            className="px-3 py-1.5 text-xs rounded-xl bg-white/10 border border-white/15 text-white [color-scheme:dark]"
          />
          <Button variant="secondary" size="sm" leftIcon={<FileSpreadsheet className="w-4 h-4" />} onClick={handleExport}>
            Excel
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-4 h-4" />} onClick={printReportPdf}>
            PDF
          </Button>
          <Button variant="success" size="sm" leftIcon={<Share2 className="w-4 h-4" />} onClick={handleShareMonth}>
            WhatsApp
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-5 h-5" />}
          label={t('एकूण लाभार्थी (महिना)', 'Total Meals Served')}
          value={summary.totalMeals}
          subtext={`${summary.daysServed} ${t('कार्यरत दिवस', 'days served')}`}
          variant="emerald"
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          label={t('सरासरी दैनिक लाभार्थी', 'Avg Daily Meals')}
          value={summary.avgMealsPerDay}
          subtext={t('प्रति दिवस सरासरी', 'Per serving day')}
          variant="brand"
        />
        <StatCard
          icon={<Package className="w-5 h-5" />}
          label={t('वापरलेला तांदूळ', 'Rice Consumed')}
          value={`${summary.totalRiceKg} kg`}
          subtext={`${t('डाळ:', 'Dal:')} ${summary.totalDalKg} kg • ${t('तेल:', 'Oil:')} ${summary.totalOilLitre} L`}
          variant="amber"
        />
        <StatCard
          icon={<Utensils className="w-5 h-5" />}
          label={t('शिल्लक तांदूळ साठा', 'Closing Rice Stock')}
          value={`${summary.latestClosingRiceKg} kg`}
          subtext={t('नवीनतम नोंदीनुसार', 'As of latest entry')}
          variant="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 p-6 print:hidden">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-600" />
            {t('दैनिक पोषण आहार नोंद', 'Log Daily Meal')}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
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
                {t('आहाराचा मेनू', 'Menu')}
              </label>
              <input
                type="text"
                value={form.menu}
                onChange={(e) => setForm({ ...form, menu: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('पटसंख्या', 'Enrolled')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.enrolledCount}
                  onChange={(e) => setForm({ ...form, enrolledCount: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('हजर', 'Present')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.presentCount}
                  onChange={(e) => setForm({ ...form, presentCount: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('लाभार्थी*', 'Served*')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.mealsServed}
                  onChange={(e) => setForm({ ...form, mealsServed: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('सुरुवातीचा तांदूळ (kg)', 'Opening Rice (kg)')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.openingRiceKg}
                  onChange={(e) => setForm({ ...form, openingRiceKg: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('तांदूळ वापर (kg)', 'Rice Used (kg)')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.riceUsedKg}
                  onChange={(e) => setForm({ ...form, riceUsedKg: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('डाळ वापर (kg)', 'Dal Used (kg)')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.dalUsedKg}
                  onChange={(e) => setForm({ ...form, dalUsedKg: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  {t('तेल वापर (L)', 'Oil Used (L)')}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.oilUsedLitre}
                  onChange={(e) => setForm({ ...form, oilUsedLitre: e.target.value })}
                  className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder={t('टीप (उदा. भाज्या / गुणवत्ता तपासणी)', 'Optional remarks (quality check, etc.)')}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />

            <Button type="submit" variant="success" isLoading={isSubmitting} className="w-full">
              {t('नोंद जतन करा', 'Save Meal Record')}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-8 p-6">
          <h2 className="text-base font-black text-slate-900 dark:text-white mb-4">
            {t(`मासिक पोषण आहार नोंदवही (${monthFilter})`, `Monthly Meal Register (${monthFilter})`)}
          </h2>

          {isLoading ? (
            <TableSkeleton rows={5} cols={6} />
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('या महिन्यासाठी कोणतीही नोंद नाही.', 'No meal records logged for this month.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-left">
                    <th className="p-3 font-bold">{t('तारीख', 'Date')}</th>
                    <th className="p-3 font-bold">{t('मेनू', 'Menu')}</th>
                    <th className="p-3 font-bold text-right">{t('लाभार्थी', 'Meals')}</th>
                    <th className="p-3 font-bold text-right">{t('तांदूळ', 'Rice')}</th>
                    <th className="p-3 font-bold text-right">{t('डाळ / तेल', 'Dal / Oil')}</th>
                    <th className="p-3 font-bold text-right">{t('शिल्लक', 'Closing')}</th>
                    <th className="p-3 font-bold print:hidden" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {entries.map((e) => (
                    <tr key={e._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 font-mono whitespace-nowrap">{e.date}</td>
                      <td className="p-3 font-semibold text-slate-900 dark:text-white">{e.menu}</td>
                      <td className="p-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                        {e.mealsServed}
                      </td>
                      <td className="p-3 text-right">{e.riceUsedKg} kg</td>
                      <td className="p-3 text-right">
                        {e.dalUsedKg} kg / {e.oilUsedLitre} L
                      </td>
                      <td className="p-3 text-right font-bold">{e.closingRiceKg} kg</td>
                      <td className="p-3 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() => handleDelete(e._id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

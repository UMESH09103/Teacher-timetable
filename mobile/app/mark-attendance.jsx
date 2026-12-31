import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Minus,
  Plus,
  Save,
  Share2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Clock,
  Users
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { DatePickerModal } from '../src/components/DatePickerModal';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useIsClassTeacher } from '../src/hooks/useIsClassTeacher';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { formatLocalDateStr, DAY_NAMES_MARATHI } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const shiftDate = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatLocalDateStr(dt);
};

const getDayLabel = (dateStr, isMarathi) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const en = dt.toLocaleDateString('en-US', { weekday: 'long' });
  return isMarathi ? DAY_NAMES_MARATHI[en] || en : en;
};

export default function MarkAttendanceScreen() {
  const { isPrincipal } = useAuth();
  const { t, isMarathi } = useLanguage();
  const { isClassTeacher, loading: ctLoading } = useIsClassTeacher();
  const todayStr = formatLocalDateStr();

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [manualDate, setManualDate] = useState(todayStr);
  const [filter, setFilter] = useState('all'); // 'all' | 'marked' | 'pending'

  const [classSummary, setClassSummary] = useState([]);
  const [classInfo, setClassInfo] = useState(null);
  const [boysPresent, setBoysPresent] = useState(0);
  const [girlsPresent, setGirlsPresent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      if (isPrincipal) {
        const res = await api.get(`/attendance/class-summary?date=${selectedDate}`);
        if (res.data?.success) setClassSummary(res.data.data || []);
      } else {
        const res = await api.get(`/attendance/check?date=${selectedDate}`);
        if (res.data?.success) {
          setClassInfo(res.data.classInfo || null);
          const rec = res.data.attendance;
          setBoysPresent(rec?.boysPresent || 0);
          setGirlsPresent(rec?.girlsPresent || 0);
        }
      }
    } catch (err) {
      console.warn('Attendance error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isPrincipal, selectedDate]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const handleSubmit = async () => {
    if (!classInfo?.classId) {
      Alert.alert(t('त्रुटी', 'No Class'), t('कोणताही वर्ग नेमलेला नाही.', 'No class assigned.'));
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/attendance', {
        classId: classInfo.classId,
        date: selectedDate,
        boysPresent,
        girlsPresent
      });
      if (res.data?.success) {
        Alert.alert(t('यशस्वी!', 'Saved!'), t('उपस्थिती यशस्वीरित्या नोंदवली गेली.', 'Attendance saved successfully.'));
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  // Principal computed totals
  const summaryStats = useMemo(() => {
    let totalEnrolled = 0;
    let totalPresent = 0;
    let markedCount = 0;
    classSummary.forEach((c) => {
      const enrolled = Number(c.totalStudents || 0);
      const present = Number(c.totalPresent ?? (c.boysPresent || 0) + (c.girlsPresent || 0));
      totalEnrolled += enrolled;
      totalPresent += present;
      if (c.isMarked || present > 0) markedCount += 1;
    });
    const pendingCount = Math.max(0, classSummary.length - markedCount);
    const pct = totalEnrolled > 0 ? Math.round((totalPresent / totalEnrolled) * 100) : 0;
    return { totalEnrolled, totalPresent, markedCount, pendingCount, pct };
  }, [classSummary]);

  const filteredClasses = useMemo(() => {
    if (filter === 'all') return classSummary;
    if (filter === 'marked') {
      return classSummary.filter((c) => c.isMarked || (c.totalPresent ?? (c.boysPresent || 0) + (c.girlsPresent || 0)) > 0);
    }
    return classSummary.filter((c) => !c.isMarked && (c.totalPresent ?? (c.boysPresent || 0) + (c.girlsPresent || 0)) === 0);
  }, [classSummary, filter]);

  const teacherPresent = boysPresent + girlsPresent;
  const teacherEnrolled = (classInfo?.totalBoys || 0) + (classInfo?.totalGirls || 0);
  const teacherPct = teacherEnrolled > 0 ? Math.round((teacherPresent / teacherEnrolled) * 100) : 0;

  const handleShare = () => {
    if (isPrincipal) {
      const lines = classSummary.map((c) => {
        const p = c.totalPresent ?? (c.boysPresent || 0) + (c.girlsPresent || 0);
        return `• ${c.displayName}: ${p}/${c.totalStudents || 0}`;
      });
      shareOnWhatsApp(
        `📊 *वर्ग उपस्थिती अहवाल (${selectedDate})*\n` +
          `एकूण उपस्थित: *${summaryStats.totalPresent} / ${summaryStats.totalEnrolled}* (${summaryStats.pct}%)\n\n` +
          `${lines.join('\n') || 'माहिती नाही'}`
      );
      return;
    }
    shareOnWhatsApp(
      `✅ *दैनिक उपस्थिती - ${classInfo?.displayName || 'Class'} (${selectedDate})*\nमुले: ${boysPresent} | मुली: ${girlsPresent}\nएकूण उपस्थित: ${teacherPresent}${
        teacherEnrolled ? ` / ${teacherEnrolled} (${teacherPct}%)` : ''
      }`
    );
  };

  const applyManualDate = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(manualDate.trim())) {
      Alert.alert(t('चुकीची तारीख', 'Invalid Date'), t('YYYY-MM-DD स्वरूपात तारीख टाका.', 'Use YYYY-MM-DD format.'));
      return;
    }
    setSelectedDate(manualDate.trim());
    setDateModalOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={isPrincipal ? t('वर्ग उपस्थिती अहवाल', 'Class Attendance') : t('दैनिक उपस्थिती नोंदवा', 'Mark Attendance')}
        subtitle={`${selectedDate} • ${getDayLabel(selectedDate, isMarathi)}`}
        right={
          <Pressable onPress={handleShare} style={styles.shareBtn}>
            <Share2 size={17} color="#059669" />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData();
            }}
          />
        }
      >
        {/* Date-wise Navigator Bar */}
        <View style={styles.dateBar}>
          <Pressable
            onPress={() => setSelectedDate((d) => shiftDate(d, -1))}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronLeft size={18} color={colors.slate700} />
          </Pressable>

          <Pressable
            onPress={() => {
              setManualDate(selectedDate);
              setDateModalOpen(true);
            }}
            style={styles.dateCenter}
          >
            <Calendar size={15} color={colors.primary} />
            <Text style={styles.dateTxt}>{selectedDate}</Text>
            <Text style={styles.dayTxt}>{getDayLabel(selectedDate, isMarathi)}</Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedDate((d) => shiftDate(d, 1))}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronRight size={18} color={colors.slate700} />
          </Pressable>

          {selectedDate !== todayStr ? (
            <Pressable
              onPress={() => setSelectedDate(todayStr)}
              style={styles.todayChip}
            >
              <Text style={styles.todayChipTxt}>{t('आज', 'Today')}</Text>
            </Pressable>
          ) : null}
        </View>

        {loading || (!isPrincipal && ctLoading) ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : !isPrincipal && !isClassTeacher ? (
          <View style={[styles.teacherCard, { alignItems: 'center', paddingVertical: 34 }]}>
            <Users size={38} color={colors.slate400} />
            <Text style={{ fontSize: 16, fontWeight: '900', color: colors.slate900, marginTop: 10, textAlign: 'center' }}>
              {t('फक्त वर्गशिक्षकांसाठी', 'Class Teachers Only')}
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.slate500, marginTop: 6, textAlign: 'center', lineHeight: 19 }}>
              {t(
                'दैनंदिन विद्यार्थी उपस्थिती भरण्याचा अधिकार फक्त संबंधित वर्गाच्या वर्गशिक्षकांनाच आहे.',
                'Only teachers assigned as a Class Teacher can mark daily student attendance.'
              )}
            </Text>
          </View>
        ) : isPrincipal ? (
          <>
            {/* Executive Summary Card */}
            <View style={styles.summaryCard}>
              <View style={styles.kpiRow}>
                <View style={styles.kpiItem}>
                  <Users size={15} color={colors.primary} />
                  <Text style={styles.kpiVal}>{summaryStats.totalEnrolled}</Text>
                  <Text style={styles.kpiLbl}>{t('एकूण पट', 'Enrolled')}</Text>
                </View>
                <View style={styles.kpiItem}>
                  <CheckCircle2 size={15} color="#059669" />
                  <Text style={[styles.kpiVal, { color: '#059669' }]}>{summaryStats.totalPresent}</Text>
                  <Text style={styles.kpiLbl}>{t('उपस्थित', 'Present')}</Text>
                </View>
                <View style={styles.kpiItem}>
                  <Clock size={15} color="#d97706" />
                  <Text style={[styles.kpiVal, { color: '#d97706' }]}>
                    {summaryStats.markedCount}/{classSummary.length}
                  </Text>
                  <Text style={styles.kpiLbl}>{t('नोंदवलेले', 'Marked')}</Text>
                </View>
              </View>

              <View style={styles.progressWrap}>
                <View style={styles.progressTop}>
                  <Text style={styles.progressLbl}>{t('शाळा एकूण उपस्थिती टक्केवारी', 'Overall Attendance Rate')}</Text>
                  <Text style={styles.progressPct}>{summaryStats.pct}%</Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.min(100, summaryStats.pct)}%` }]} />
                </View>
              </View>
            </View>

            {/* Filter Chips */}
            <View style={styles.filterRow}>
              {[
                { key: 'all', label: `${t('सर्व', 'All')} (${classSummary.length})` },
                { key: 'marked', label: `${t('नोंदवलेले', 'Marked')} (${summaryStats.markedCount})` },
                { key: 'pending', label: `${t('प्रलंबित', 'Pending')} (${summaryStats.pendingCount})` }
              ].map((fc) => (
                <Pressable
                  key={fc.key}
                  onPress={() => setFilter(fc.key)}
                  style={[styles.chip, filter === fc.key && styles.chipActive]}
                >
                  <Text style={[styles.chipTxt, filter === fc.key && { color: colors.white }]}>
                    {fc.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Class Cards */}
            {filteredClasses.length === 0 ? (
              <Text style={styles.emptyText}>{t('या श्रेणीत कोणताही वर्ग नाही.', 'No classes in this filter.')}</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {filteredClasses.map((row) => {
                  const total = Number(row.totalStudents || 0);
                  const present = Number(row.totalPresent ?? (row.boysPresent || 0) + (row.girlsPresent || 0));
                  const marked = Boolean(row.isMarked || present > 0);
                  const rate = total > 0 ? Math.round((present / total) * 100) : 0;
                  const shortCode = String(row.displayName || '').split(' ')[0] || 'C';

                  return (
                    <View key={row.classId || row.displayName} style={styles.classCard}>
                      <View style={[styles.stripe, { backgroundColor: marked ? '#059669' : '#f59e0b' }]} />
                      <View style={[styles.classBadge, marked ? { backgroundColor: colors.accentLight } : { backgroundColor: colors.amberLight }]}>
                        <Text style={[styles.classBadgeTxt, { color: marked ? '#047857' : '#b45309' }]}>
                          {shortCode}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.classTitle} numberOfLines={1}>{row.displayName}</Text>
                        <Text style={styles.classTeacher} numberOfLines={1}>
                          {row.classTeacher?.name || '-'}
                        </Text>
                        <View style={styles.miniTrack}>
                          <View style={[styles.miniFill, { width: `${Math.min(100, rate)}%`, backgroundColor: marked ? '#059669' : '#cbd5e1' }]} />
                        </View>
                      </View>
                      <View style={styles.rightStats}>
                        <Text style={[styles.ratioTxt, { color: marked ? '#047857' : colors.slate500 }]}>
                          {present} / {total}
                        </Text>
                        <Text style={styles.pctSmall}>{marked ? `${rate}%` : t('प्रलंबित', 'Pending')}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          /* Teacher Entry View */
          <View style={styles.teacherCard}>
            <Text style={styles.classTitleBig}>{classInfo?.displayName || t('माझा वर्ग', 'My Class')}</Text>
            <Text style={styles.classSub}>
              {t('एकूण विद्यार्थी:', 'Total Enrolled:')} {teacherEnrolled || '-'}
            </Text>

            <View style={styles.stepperBlock}>
              <Text style={[styles.blockLbl, { color: colors.sky }]}>{t('उपस्थित मुले (Boys Present)', 'Boys Present')}</Text>
              <View style={styles.bigStepper}>
                <Pressable onPress={() => setBoysPresent((n) => Math.max(0, n - 1))} style={styles.bigBtn}>
                  <Minus size={20} color={colors.slate800} />
                </Pressable>
                <Text style={[styles.bigNum, { color: colors.sky }]}>{boysPresent}</Text>
                <Pressable onPress={() => setBoysPresent((n) => n + 1)} style={styles.bigBtn}>
                  <Plus size={20} color={colors.slate800} />
                </Pressable>
              </View>
            </View>

            <View style={styles.stepperBlock}>
              <Text style={[styles.blockLbl, { color: colors.pink }]}>{t('उपस्थित मुली (Girls Present)', 'Girls Present')}</Text>
              <View style={styles.bigStepper}>
                <Pressable onPress={() => setGirlsPresent((n) => Math.max(0, n - 1))} style={styles.bigBtn}>
                  <Minus size={20} color={colors.slate800} />
                </Pressable>
                <Text style={[styles.bigNum, { color: colors.pink }]}>{girlsPresent}</Text>
                <Pressable onPress={() => setGirlsPresent((n) => n + 1)} style={styles.bigBtn}>
                  <Plus size={20} color={colors.slate800} />
                </Pressable>
              </View>
            </View>

            <View style={styles.totalBar}>
              <Text style={styles.totalLbl}>{t('एकूण उपस्थित:', 'Total Present:')}</Text>
              <Text style={styles.totalNum}>
                {teacherPresent} {teacherEnrolled ? `(${teacherPct}%)` : ''}
              </Text>
            </View>

            <Pressable onPress={handleSubmit} disabled={saving} style={styles.saveBtn}>
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Save size={16} color={colors.white} />
                  <Text style={styles.saveText}>{t('उपस्थिती जतन करा', 'Save Attendance')}</Text>
                </>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Interactive Calendar Date Picker */}
      <DatePickerModal
        visible={dateModalOpen}
        value={selectedDate}
        title={t('हजेरी तारीख निवडा', 'Select Attendance Date')}
        onSelect={(d) => setSelectedDate(d)}
        onClose={() => setDateModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  shareBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, paddingBottom: 36 },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    elevation: 1
  },
  dateNavBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  dateCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dateTxt: { fontSize: 13.5, fontWeight: '900', color: colors.slate900 },
  dayTxt: { fontSize: 11.5, fontWeight: '700', color: colors.primary },
  todayChip: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  todayChipTxt: { fontSize: 11, fontWeight: '800', color: colors.white },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    elevation: 1
  },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiItem: { flex: 1, alignItems: 'center', backgroundColor: colors.slate50, borderRadius: 12, paddingVertical: 10 },
  kpiVal: { fontSize: 19, fontWeight: '900', color: colors.slate900, marginTop: 3 },
  kpiLbl: { fontSize: 10.5, fontWeight: '700', color: colors.slate500 },
  progressWrap: { marginTop: 12 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  progressLbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600 },
  progressPct: { fontSize: 12, fontWeight: '900', color: '#059669' },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: '#e2e8f0', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#059669', borderRadius: 4 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { flex: 1, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 11, fontWeight: '800', color: colors.slate600 },
  emptyText: { textAlign: 'center', color: colors.slate500, fontWeight: '700', marginTop: 32 },
  classCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 13,
    paddingLeft: 15,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  classBadge: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  classBadgeTxt: { fontSize: 12.5, fontWeight: '900' },
  classTitle: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  classTeacher: { fontSize: 11.5, color: colors.slate500, marginTop: 1 },
  miniTrack: { height: 4, borderRadius: 2, backgroundColor: '#f1f5f9', marginTop: 6, overflow: 'hidden' },
  miniFill: { height: '100%', borderRadius: 2 },
  rightStats: { alignItems: 'flex-end' },
  ratioTxt: { fontSize: 14.5, fontWeight: '900' },
  pctSmall: { fontSize: 10.5, fontWeight: '700', color: colors.slate400, marginTop: 2 },
  teacherCard: { backgroundColor: colors.white, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: colors.border },
  classTitleBig: { fontSize: 20, fontWeight: '900', color: colors.slate900 },
  classSub: { fontSize: 12.5, color: colors.slate500, marginTop: 2, marginBottom: 18 },
  stepperBlock: { marginBottom: 16 },
  blockLbl: { fontSize: 12, fontWeight: '800', marginBottom: 8 },
  bigStepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.slate50, borderRadius: 14, padding: 10 },
  bigBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  bigNum: { fontSize: 28, fontWeight: '900' },
  totalBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.accentLight, borderRadius: 12, padding: 14, marginTop: 6 },
  totalLbl: { fontSize: 13.5, fontWeight: '800', color: '#065f46' },
  totalNum: { fontSize: 18, fontWeight: '900', color: '#047857' },
  saveBtn: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14 },
  saveText: { fontSize: 14, fontWeight: '800', color: colors.white },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: colors.white, borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900 },
  modalSub: { fontSize: 11.5, color: colors.slate500, marginTop: 2, marginBottom: 12 },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, fontWeight: '700', color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 11, borderRadius: 11, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelTxt: { fontSize: 13, fontWeight: '700', color: colors.slate700 },
  applyBtn: { flex: 1, paddingVertical: 11, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center' },
  applyTxt: { fontSize: 13, fontWeight: '800', color: colors.white }
});

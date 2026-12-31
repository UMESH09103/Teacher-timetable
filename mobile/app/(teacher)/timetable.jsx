import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, BookOpen, Utensils, List, LayoutGrid } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import {
  DAYS_OF_WEEK,
  DAY_NAMES_MARATHI,
  DAY_SHORT_MARATHI,
  DEFAULT_PERIOD_TIMINGS,
  getTodayDayName,
  getPeriodTimingsForDay,
  getRecessInfo,
  formatClassLabel,
  getSubjectDisplay
} from '../../src/constants';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

const formatClassName = (clsObj) => {
  if (!clsObj) return '-';
  if (typeof clsObj === 'string') return clsObj;
  if (clsObj.displayName) return clsObj.displayName;
  if (clsObj.className && clsObj.division) return `${clsObj.className}-${clsObj.division}`;
  return clsObj.className || clsObj.name || '-';
};

export default function TeacherTimetableScreen() {
  const { user } = useAuth();
  const { t, isMarathi } = useLanguage();

  const today = getTodayDayName();
  const initialDay = DAYS_OF_WEEK.includes(today) ? today : 'Monday';

  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly'
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const matrix = useMemo(() => {
    const map = new Map();
    schedule.forEach((entry) => map.set(`${entry.day}_${entry.periodNumber}`, entry));
    return map;
  }, [schedule]);

  const teacherId =
    (typeof user?.teacherId === 'object' ? user?.teacherId?._id : user?.teacherId) || null;

  const fetchTimetable = useCallback(async () => {
    if (!teacherId) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get(`/timetable/weekly?type=teacher&id=${teacherId}`);
      if (res.data?.success) {
        setSchedule(res.data.data || []);
      }
    } catch (err) {
      console.warn('Weekly timetable error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [teacherId]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  const timings = getPeriodTimingsForDay(selectedDay);
  const dayMap = new Map();
  schedule
    .filter((entry) => entry.day === selectedDay)
    .forEach((entry) => dayMap.set(entry.periodNumber, entry));

  const lectureCount = timings.filter((slot) => dayMap.has(slot.period)).length;
  const freeCount = Math.max(0, timings.length - lectureCount);
  const beforeBreakSlots = timings.filter((slot) => slot.period <= 4);
  const afterBreakSlots = timings.filter((slot) => slot.period > 4);
  const beforeCount = beforeBreakSlots.filter((s) => dayMap.has(s.period)).length;
  const afterCount = afterBreakSlots.filter((s) => dayMap.has(s.period)).length;
  const beforeRange =
    beforeBreakSlots.length > 0
      ? `${beforeBreakSlots[0].startTime} - ${beforeBreakSlots[beforeBreakSlots.length - 1].endTime}`
      : '';
  const afterRange =
    afterBreakSlots.length > 0
      ? `${afterBreakSlots[0].startTime} - ${afterBreakSlots[afterBreakSlots.length - 1].endTime}`
      : '';
  const recessLabel = getRecessInfo(selectedDay, isMarathi);

  const cleanSubjectName = (subj, fallback) => {
    const raw = getSubjectDisplay(subj, isMarathi, fallback);
    if (!isMarathi) return raw;
    return String(raw).replace(/\s*\([^)]*[A-Za-z][^)]*\)\s*$/g, '').trim() || raw;
  };

  const toMinutes24 = (timeStr) => {
    if (!timeStr) return null;
    const [h, m] = String(timeStr).split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    const adjustedH = h >= 1 && h <= 6 ? h + 12 : h;
    return adjustedH * 60 + m;
  };
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const renderSessionCard = (title, timeRange, count, slots, accentColor) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <Text style={styles.sessionTitle}>{title}</Text>
        <Text style={styles.sessionMeta}>
          {timeRange}  •  {count} {t('तास', 'cls')}
        </Text>
      </View>

      {slots.map((slot, idx) => {
        const entry = dayMap.get(slot.period);
        const hasClass = !!entry;
        const isLast = idx === slots.length - 1;
        const endMin = toMinutes24(slot.endTime);
        const isCompleted = selectedDay === today && endMin !== null && nowMinutes >= endMin;
        return (
          <View
            key={slot.period}
            style={[
              hasClass ? styles.periodRow : styles.periodRowFreeCompact,
              !isLast && styles.periodDivider,
              isCompleted && hasClass && { backgroundColor: '#F8FAFC' }
            ]}
          >
            <View style={styles.timeRail}>
              <Text style={[styles.periodNum, { color: hasClass ? (isCompleted ? '#64748B' : '#0F172A') : '#94A3B8' }]}>
                {isMarathi ? `तास ${slot.period}` : `P${slot.period}`}
              </Text>
              <Text style={styles.timeText}>{slot.startTime}</Text>
            </View>

            <View
              style={[
                styles.railLine,
                { backgroundColor: hasClass ? (isCompleted ? '#94A3B8' : accentColor) : '#E2E8F0' }
              ]}
            />

            {hasClass ? (
              <View style={styles.slotBody}>
                <Text style={[styles.subject, isCompleted && { color: '#475569' }]} numberOfLines={1}>
                  {cleanSubjectName(entry.subjectId || entry.subjectName, t('विषय', 'Subject'))}
                </Text>
                <View style={styles.timeMetaRow}>
                  <Text style={styles.timeRange}>
                    {slot.startTime} – {slot.endTime}
                  </Text>
                  {isCompleted ? (
                    <View style={styles.completedBadge}>
                      <Text style={styles.completedBadgeTxt}>{t('पूर्ण', 'Completed')}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            ) : (
              <View style={styles.freeRow}>
                <Text style={styles.freeText}>
                  {isCompleted
                    ? `${t('मोकळा तास', 'Free Period')} • ${t('पूर्ण', 'Done')}`
                    : t('मोकळा तास', 'Free Period')}
                </Text>
                <Text style={styles.freeTime}>
                  {slot.startTime} – {slot.endTime}
                </Text>
              </View>
            )}

            {hasClass ? (
              <View style={[styles.classBadge, { backgroundColor: isCompleted ? '#E2E8F0' : `${accentColor}12` }]}>
                <Text style={[styles.classBadgeTxt, { color: isCompleted ? '#475569' : accentColor }]} numberOfLines={1}>
                  {formatClassLabel(entry.classId, isMarathi)}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{t('माझे वेळापत्रक', 'My Timetable')}</Text>
          <Text style={styles.sub}>
            {isMarathi ? DAY_NAMES_MARATHI[selectedDay] : selectedDay} •{' '}
            {selectedDay === 'Saturday'
              ? t('सकाळची वेळ (शनिवार)', 'Morning timing (Saturday)')
              : t('दैनंदिन वेळापत्रक', 'Regular weekday timing')}
          </Text>
        </View>
        <View style={styles.headerStats}>
          <View style={styles.miniStat}>
            <Text style={styles.miniStatVal}>{lectureCount}</Text>
            <Text style={styles.miniStatLbl}>{t('तास', 'Class')}</Text>
          </View>
          <View style={[styles.miniStat, { backgroundColor: colors.slate100 }]}>
            <Text style={[styles.miniStatVal, { color: colors.slate600 }]}>{freeCount}</Text>
            <Text style={[styles.miniStatLbl, { color: colors.slate500 }]}>{t('मोकळे', 'Free')}</Text>
          </View>
        </View>
      </View>

      {/* Daily / Weekly Switcher */}
      <View style={styles.toggleWrap}>
        <View style={styles.toggleBar}>
          <Pressable
            onPress={() => setViewMode('daily')}
            style={[styles.toggleBtn, viewMode === 'daily' && styles.toggleActive]}
          >
            <List size={14} color={viewMode === 'daily' ? '#0F172A' : '#64748B'} />
            <Text style={[styles.toggleTxt, viewMode === 'daily' && styles.toggleTxtActive]}>
              {t(`दैनिक (${lectureCount})`, `Daily (${lectureCount})`)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('weekly')}
            style={[styles.toggleBtn, viewMode === 'weekly' && styles.toggleActive]}
          >
            <LayoutGrid size={14} color={viewMode === 'weekly' ? '#0F172A' : '#64748B'} />
            <Text style={[styles.toggleTxt, viewMode === 'weekly' && styles.toggleTxtActive]}>
              {t(`साप्ताहिक (${schedule.length})`, `Weekly (${schedule.length})`)}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Day Chips (Daily View Only) */}
      {viewMode === 'daily' ? (
        <View style={styles.chipsRow}>
          {DAYS_OF_WEEK.map((day) => {
            const active = day === selectedDay;
            return (
              <Pressable
                key={day}
                onPress={() => setSelectedDay(day)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
                  {isMarathi ? DAY_SHORT_MARATHI[day] : day.slice(0, 3)}
                </Text>
                {day === today ? (
                  <View style={[styles.dot, active && { backgroundColor: '#fde047' }]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchTimetable();
            }}
          />
        }
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : viewMode === 'daily' ? (
          <>
            {/* Session 1: Before Madhali Sutti */}
            {beforeBreakSlots.length > 0
              ? renderSessionCard(
                  t('मधली सुट्टीपूर्वी (सत्र १)', 'Before Recess (Session 1)'),
                  beforeRange,
                  beforeCount,
                  beforeBreakSlots,
                  '#4f46e5'
                )
              : null}

            {/* Madhali Sutti Banner */}
            <View style={styles.recessCard}>
              <Utensils size={14} color="#B45309" />
              <Text style={styles.recessTitle}>{recessLabel.title}</Text>
              <Text style={styles.recessTime}>{recessLabel.time}</Text>
            </View>

            {/* Session 2: After Madhali Sutti */}
            {afterBreakSlots.length > 0
              ? renderSessionCard(
                  t('मधली सुट्टीनंतर (सत्र २)', 'After Recess (Session 2)'),
                  afterRange,
                  afterCount,
                  afterBreakSlots,
                  '#059669'
                )
              : null}
          </>
        ) : (
          /* CLEAN WEEKLY MATRIX VIEW */
          <View style={{ gap: 8 }}>
            <View style={styles.weeklyHintRow}>
              <Text style={styles.weeklyHintTxt}>
                {t('↔ सर्व वार पाहण्यासाठी डावीकडे-उजवीकडे स्क्रोल करा', '↔ Scroll sideways to view all days')}
              </Text>
              <Text style={styles.weeklySatHint}>
                {t('शनि: फक्त तास 1–6', 'Sat: P1–P6 only')}
              </Text>
            </View>

            <View style={styles.weeklyCard}>
              <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                <View>
                  {/* Header Row */}
                  <View style={styles.matrixHeader}>
                    <View style={styles.mPeriodHeaderCol}>
                      <Text style={styles.mHeaderPeriodTxt}>{t('तास', 'Period')}</Text>
                      <Text style={styles.mHeaderSubTxt}>{t('वेळ', 'Time')}</Text>
                    </View>
                    {DAYS_OF_WEEK.map((day) => {
                      const isToday = day === today;
                      return (
                        <View
                          key={day}
                          style={[styles.mDayHeaderCol, isToday && styles.mDayHeaderToday]}
                        >
                          <Text style={styles.mHeaderCell}>
                            {isMarathi ? DAY_SHORT_MARATHI[day] : day.slice(0, 3)}
                          </Text>
                          {isToday ? <View style={styles.todayDot} /> : null}
                        </View>
                      );
                    })}
                  </View>

                  {DEFAULT_PERIOD_TIMINGS.map((slot, rowIdx) => (
                    <React.Fragment key={slot.period}>
                      <View
                        style={[
                          styles.matrixRow,
                          rowIdx % 2 === 1 && styles.matrixRowAlt
                        ]}
                      >
                        <View style={styles.mPeriodCol}>
                          <Text style={styles.mPeriodTxt}>
                            {isMarathi ? `तास ${slot.period}` : `P${slot.period}`}
                          </Text>
                          <Text style={styles.mTimeTxt}>{slot.startTime}</Text>
                        </View>
                        {DAYS_OF_WEEK.map((day) => {
                          const isToday = day === today;
                          const isSatOff = day === 'Saturday' && slot.period > 6;
                          const entry = matrix.get(`${day}_${slot.period}`);
                          const subjLabel = getSubjectDisplay(entry?.subjectId || entry?.subjectName, isMarathi, entry?.subjectId?.code || '');
                          return (
                            <View
                              key={`${day}_${slot.period}`}
                              style={[
                                styles.mCell,
                                styles.mDayCol,
                                isToday && styles.mCellTodayCol,
                                isSatOff && styles.mCellOff
                              ]}
                            >
                              {isSatOff ? (
                                <Text style={styles.mOffTxt}>{t('सुट्टी', 'Off')}</Text>
                              ) : entry ? (
                                <View style={[styles.mLectureBox, isToday && styles.mLectureBoxToday]}>
                                  <View style={[styles.mClsPill, isToday && styles.mClsPillToday]}>
                                    <Text style={[styles.mCls, isToday && styles.mClsToday]} numberOfLines={1}>
                                      {formatClassLabel(entry.classId, isMarathi)}
                                    </Text>
                                  </View>
                                  <Text style={styles.mSubj} numberOfLines={2}>
                                    {subjLabel}
                                  </Text>
                                </View>
                              ) : (
                                <Text style={styles.mEmpty}>—</Text>
                              )}
                            </View>
                          );
                        })}
                      </View>

                      {slot.period === 4 ? (
                        <View style={styles.mBreakBar}>
                          <Utensils size={12} color="#b45309" />
                          <Text style={styles.mBreakTxt}>
                            {t(
                              'मधली सुट्टी (01:35 – 02:00 • 25 मि.)  |  शनिवार: 09:50 – 10:05',
                              'Lunch Recess (01:35 – 02:00)  |  Sat: 09:50 – 10:05'
                            )}
                          </Text>
                        </View>
                      ) : null}
                    </React.Fragment>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#E8EEF5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10
  },
  title: { fontSize: 21, fontWeight: '900', color: colors.slate900 },
  sub: { fontSize: 11.5, color: colors.slate500, marginTop: 2, fontWeight: '600' },
  headerStats: { flexDirection: 'row', gap: 6 },
  miniStat: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 42
  },
  miniStatVal: { fontSize: 14, fontWeight: '900', color: colors.primary },
  miniStatLbl: { fontSize: 9.5, fontWeight: '700', color: colors.primaryDark },
  toggleWrap: { paddingHorizontal: 14, paddingBottom: 10 },
  toggleBar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#E2E8F0',
    padding: 3.5,
    borderRadius: 12
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7.5,
    borderRadius: 9
  },
  toggleActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2
  },
  toggleTxt: { fontSize: 12.5, fontWeight: '700', color: '#64748B' },
  toggleTxtActive: { color: '#0F172A', fontWeight: '800' },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 11,
    gap: 6
  },
  chip: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 3,
    minHeight: 38,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '800', color: colors.slate700, lineHeight: 18 },
  chipTextActive: { color: colors.white },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent },
  list: { paddingHorizontal: 14, paddingBottom: 32, gap: 12 },
  center: { padding: 40, alignItems: 'center' },
  sessionCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1'
  },
  sessionTitle: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  sessionMeta: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 11.5,
    backgroundColor: colors.white
  },
  periodRowFreeCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 7.5,
    backgroundColor: '#F8FAFC'
  },
  periodDivider: { borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  timeRail: { width: 46, alignItems: 'flex-start' },
  periodNum: { fontSize: 12, fontWeight: '800' },
  timeText: { fontSize: 10, fontWeight: '600', color: '#94A3B8', marginTop: 1 },
  railLine: { width: 2.5, height: 24, borderRadius: 2 },
  slotBody: { flex: 1, minWidth: 0 },
  classBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8
  },
  classBadgeTxt: { fontSize: 11.5, fontWeight: '800' },
  subject: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  timeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  timeRange: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  completedBadge: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6
  },
  completedBadgeTxt: { fontSize: 9.5, fontWeight: '800', color: '#15803D' },
  freeRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  freeText: { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  freeTime: { fontSize: 11, fontWeight: '500', color: '#94A3B8' },
  recessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    shadowColor: '#92400E',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2
  },
  recessTitle: { fontSize: 12, fontWeight: '800', color: '#92400E' },
  recessTime: { fontSize: 11, fontWeight: '600', color: '#B45309' },

  /* Clean Weekly Matrix */
  weeklyHintRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 },
  weeklyHintTxt: { fontSize: 11, fontWeight: '700', color: colors.slate500 },
  weeklySatHint: { fontSize: 10.5, fontWeight: '800', color: '#92400e', backgroundColor: '#fef3c7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  weeklyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3
  },
  matrixHeader: { flexDirection: 'row', backgroundColor: '#0f172a', alignItems: 'stretch' },
  mPeriodHeaderCol: { width: 54, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, backgroundColor: '#1e293b' },
  mHeaderPeriodTxt: { color: colors.white, fontSize: 11, fontWeight: '900' },
  mHeaderSubTxt: { color: '#94a3b8', fontSize: 9, fontWeight: '700', marginTop: 1 },
  mDayHeaderCol: { width: 82, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderLeftWidth: 1, borderLeftColor: '#1e293b' },
  mDayHeaderToday: { backgroundColor: '#4f46e5' },
  mHeaderCell: { color: colors.white, fontSize: 12.5, fontWeight: '900', textAlign: 'center' },
  todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#fde047', marginTop: 3 },
  matrixRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', alignItems: 'stretch', backgroundColor: colors.white },
  matrixRowAlt: { backgroundColor: '#f8fafc' },
  mPeriodCol: { width: 54, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, backgroundColor: '#f1f5f9', borderRightWidth: 1, borderRightColor: '#cbd5e1' },
  mPeriodTxt: { fontSize: 11.5, fontWeight: '900', color: colors.slate900 },
  mTimeTxt: { fontSize: 9, fontWeight: '700', color: colors.slate500, marginTop: 2 },
  mDayCol: { width: 82, borderLeftWidth: 1, borderLeftColor: '#e2e8f0' },
  mCell: { minHeight: 58, padding: 4, alignItems: 'center', justifyContent: 'center' },
  mCellTodayCol: { backgroundColor: '#f5f3ff' },
  mCellOff: { backgroundColor: '#f8fafc' },
  mLectureBox: {
    width: '100%',
    flex: 1,
    backgroundColor: '#eef2ff',
    borderRadius: 9,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingHorizontal: 5,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  mLectureBoxToday: { backgroundColor: '#e0e7ff', borderLeftColor: '#4338ca' },
  mClsPill: { backgroundColor: colors.white, paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 5, marginBottom: 2 },
  mClsPillToday: { backgroundColor: '#4338ca' },
  mCls: { fontSize: 10.5, fontWeight: '900', color: colors.primaryDark },
  mClsToday: { color: colors.white },
  mSubj: { fontSize: 9.5, fontWeight: '800', color: colors.slate700, textAlign: 'center', lineHeight: 12 },
  mEmpty: { fontSize: 13, color: '#cbd5e1', fontWeight: '700' },
  mOffTxt: { fontSize: 9.5, fontWeight: '700', color: '#94a3b8' },
  mBreakBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fef3c7',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#fde68a',
    paddingVertical: 6,
    paddingHorizontal: 10
  },
  mBreakTxt: { fontSize: 10.5, fontWeight: '900', color: '#92400e' }
});

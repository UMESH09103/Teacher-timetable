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

  const renderSessionCard = (title, timeRange, count, slots, accentColor) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
          <View style={[styles.sessionDot, { backgroundColor: accentColor }]} />
          <Text style={styles.sessionTitle}>{title}</Text>
        </View>
        <Text style={styles.sessionMeta}>
          {timeRange} • {count} {t('तास', 'cls')}
        </Text>
      </View>

      {slots.map((slot, idx) => {
        const entry = dayMap.get(slot.period);
        const hasClass = !!entry;
        const isLast = idx === slots.length - 1;
        return (
          <View
            key={slot.period}
            style={[
              styles.periodRow,
              !hasClass && styles.periodRowFree,
              !isLast && styles.periodDivider
            ]}
          >
            <View
              style={[
                styles.periodBox,
                hasClass
                  ? { backgroundColor: `${accentColor}16` }
                  : styles.freePeriodBox
              ]}
            >
              <Text style={[styles.periodNum, { color: hasClass ? accentColor : colors.slate400 }]}>
                {isMarathi ? `तास ${slot.period}` : `P${slot.period}`}
              </Text>
              <Text style={styles.timeText}>{slot.startTime}</Text>
            </View>

            <View style={styles.slotBody}>
              {hasClass ? (
                <>
                  <View style={styles.topMetaRow}>
                    <View style={[styles.classBadge, { backgroundColor: `${accentColor}14` }]}>
                      <BookOpen size={11} color={accentColor} />
                      <Text style={[styles.classBadgeTxt, { color: accentColor }]} numberOfLines={1}>
                        {formatClassLabel(entry.classId, isMarathi)}
                      </Text>
                    </View>
                    <View style={styles.timeInline}>
                      <Clock size={11} color={colors.slate400} />
                      <Text style={styles.timeRange}>
                        {slot.startTime} - {slot.endTime}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.subject} numberOfLines={1}>
                    {getSubjectDisplay(entry.subjectId || entry.subjectName, isMarathi, t('विषय', 'Subject'))}
                  </Text>
                </>
              ) : (
                <View style={styles.freeRow}>
                  <Text style={styles.freeText}>{t('मोकळा तास', 'Free Period')}</Text>
                  <Text style={styles.timeRange}>
                    {slot.startTime} - {slot.endTime}
                  </Text>
                </View>
              )}
            </View>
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
            <List size={14} color={viewMode === 'daily' ? colors.white : colors.slate600} />
            <Text style={[styles.toggleTxt, viewMode === 'daily' && { color: colors.white }]}>
              {t(`दैनिक (${lectureCount})`, `Daily (${lectureCount})`)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('weekly')}
            style={[styles.toggleBtn, viewMode === 'weekly' && styles.toggleActive]}
          >
            <LayoutGrid size={14} color={viewMode === 'weekly' ? colors.white : colors.slate600} />
            <Text style={[styles.toggleTxt, viewMode === 'weekly' && { color: colors.white }]}>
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
              <View style={styles.recessIcon}>
                <Utensils size={16} color="#b45309" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.recessTitle}>{recessLabel.title}</Text>
                <Text style={styles.recessTime}>{recessLabel.time}</Text>
              </View>
              <View style={styles.recessPill}>
                <Text style={styles.recessPillTxt}>{t('सुट्टी', 'Break')}</Text>
              </View>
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
  safe: { flex: 1, backgroundColor: '#f8fafc' },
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
  toggleBar: { flexDirection: 'row', gap: 6, backgroundColor: colors.white, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 8 },
  toggleActive: { backgroundColor: colors.primary },
  toggleTxt: { fontSize: 12, fontWeight: '800', color: colors.slate600 },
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
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 3,
    minHeight: 38
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '800', color: colors.slate700, lineHeight: 18 },
  chipTextActive: { color: colors.white },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.accent },
  list: { paddingHorizontal: 14, paddingBottom: 32, gap: 12 },
  center: { padding: 40, alignItems: 'center' },
  sessionCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  sessionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0'
  },
  sessionDot: { width: 8, height: 8, borderRadius: 4 },
  sessionTitle: { fontSize: 12, fontWeight: '900', color: colors.slate800 },
  sessionMeta: { fontSize: 10.5, fontWeight: '700', color: colors.slate500 },
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.white
  },
  periodRowFree: { backgroundColor: '#fafbfc' },
  periodDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  periodBox: {
    width: 50,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center'
  },
  freePeriodBox: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#e2e8f0' },
  periodNum: { fontSize: 13.5, fontWeight: '900', color: colors.primary },
  timeText: { fontSize: 9.5, fontWeight: '700', color: colors.slate500, marginTop: 1 },
  slotBody: { flex: 1 },
  topMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  classBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6
  },
  classBadgeTxt: { fontSize: 11, fontWeight: '900', color: colors.primaryDark },
  timeInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  subject: { fontSize: 14, fontWeight: '800', color: colors.slate900, marginTop: 4 },
  timeRange: { fontSize: 11, color: colors.slate500, fontWeight: '600' },
  freeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  freeText: { fontSize: 12.5, fontWeight: '700', color: colors.slate400 },
  recessCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginVertical: 2
  },
  recessIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center'
  },
  recessTitle: { fontSize: 13, fontWeight: '900', color: '#92400e' },
  recessTime: { fontSize: 11, fontWeight: '700', color: '#b45309', marginTop: 1 },
  recessPill: {
    backgroundColor: '#fde68a',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999
  },
  recessPillTxt: { fontSize: 10, fontWeight: '900', color: '#92400e' },

  /* Clean Weekly Matrix */
  weeklyHintRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 },
  weeklyHintTxt: { fontSize: 11, fontWeight: '700', color: colors.slate500 },
  weeklySatHint: { fontSize: 10.5, fontWeight: '800', color: '#92400e', backgroundColor: '#fef3c7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  weeklyCard: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: '#cbd5e1', overflow: 'hidden' },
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

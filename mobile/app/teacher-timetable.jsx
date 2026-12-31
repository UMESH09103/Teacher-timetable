import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Modal,
  TextInput,
  FlatList,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  BookOpen,
  Clock,
  Utensils,
  Share2,
  LayoutGrid,
  List,
  ChevronDown,
  Search,
  Check,
  X,
  Users
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import {
  DAYS_OF_WEEK,
  DAY_SHORT_MARATHI,
  DAY_NAMES_MARATHI,
  DEFAULT_PERIOD_TIMINGS,
  getPeriodTimingsForDay,
  getTodayDayName,
  getRecessInfo,
  formatClassLabel,
  getSubjectDisplay
} from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const formatClassShort = (cls) => {
  if (!cls) return '-';
  if (typeof cls === 'string') return cls;
  if (cls.className && cls.division) return `${cls.className}-${cls.division}`;
  return cls.displayName || cls.className || '-';
};

const getInitials = (name = '') => {
  const cleaned = name
    .replace(/^(श्री\.|श्रीम\.|डॉ\.|प्रा\.|सौ\.|Mr\.|Mrs\.|Ms\.|Dr\.)\s*/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
};

export default function TeacherTimetableAdminScreen() {
  const { t, isMarathi } = useLanguage();
  const todayEn = getTodayDayName();
  const initialDay = DAYS_OF_WEEK.includes(todayEn) ? todayEn : 'Monday';

  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly'
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [schedule, setSchedule] = useState([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let mounted = true;
    api
      .get('/teachers')
      .then((res) => {
        if (!mounted || !res.data?.success) return;
        const list = res.data.data || [];
        setTeachers(list);
        if (list.length > 0) setSelectedTeacherId(list[0]._id);
      })
      .catch((err) => console.warn('Teachers load error:', err?.message))
      .finally(() => {
        if (mounted) setLoadingInit(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchSchedule = useCallback(async () => {
    if (!selectedTeacherId) return;
    setLoadingSchedule(true);
    try {
      const res = await api.get(`/timetable/weekly?type=teacher&id=${selectedTeacherId}`);
      if (res.data?.success) setSchedule(res.data.data || []);
    } catch (err) {
      console.warn('Teacher timetable error:', err?.message);
    } finally {
      setLoadingSchedule(false);
      setRefreshing(false);
    }
  }, [selectedTeacherId]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const selectedTeacher = useMemo(
    () => teachers.find((tr) => tr._id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((tr) => {
      const hay = `${tr.name || ''} ${tr.shortName || ''} ${tr.employeeId || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [teachers, searchQuery]);

  const matrix = useMemo(() => {
    const map = new Map();
    schedule.forEach((e) => map.set(`${e.day}_${e.periodNumber}`, e));
    return map;
  }, [schedule]);

  const timings = getPeriodTimingsForDay(selectedDay);
  const beforeBreakSlots = timings.filter((s) => s.period <= 4);
  const afterBreakSlots = timings.filter((s) => s.period > 4);
  const dayLecturesCount = timings.filter((s) => matrix.has(`${selectedDay}_${s.period}`)).length;

  const recessLabel = getRecessInfo(selectedDay, isMarathi);

  const handleShare = () => {
    if (!selectedTeacher) return;
    const pShort = isMarathi ? 'तास ' : 'P';
    if (viewMode === 'weekly') {
      const sections = DAYS_OF_WEEK.map((day) => {
        const daySlots = getPeriodTimingsForDay(day);
        const dayLines = daySlots
          .map((slot) => {
            const entry = matrix.get(`${day}_${slot.period}`);
            if (!entry) return null;
            return `  ${pShort}${slot.period}: ${formatClassLabel(entry.classId, isMarathi)} — ${getSubjectDisplay(entry.subjectId, isMarathi, '-')}`;
          })
          .filter(Boolean);
        const label = isMarathi ? DAY_NAMES_MARATHI[day] : day;
        const emptyDay = isMarathi ? 'मोकळा दिवस' : 'Free day';
        return `*${label}* (${dayLines.length})\n${dayLines.length ? dayLines.join('\n') : `  ${emptyDay}`}`;
      });
      const header = isMarathi
        ? `📅 *${selectedTeacher.name}*\nसाप्ताहिक वेळापत्रक (एकूण ${schedule.length} तास)`
        : `📅 *${selectedTeacher.name}*\nWeekly Timetable (${schedule.length} lectures)`;
      shareOnWhatsApp(`${header}\n\n${sections.join('\n\n')}`);
      return;
    }

    const lines = timings.map((slot) => {
      const entry = matrix.get(`${selectedDay}_${slot.period}`);
      if (!entry) return `${pShort}${slot.period}: ${isMarathi ? 'मोकळा तास' : 'Free Period'}`;
      return `${pShort}${slot.period} (${slot.startTime}): ${formatClassLabel(entry.classId, isMarathi)} — ${getSubjectDisplay(entry.subjectId, isMarathi, '-')}`;
    });
    const dayTitle = isMarathi ? `${DAY_NAMES_MARATHI[selectedDay]} वेळापत्रक` : `${selectedDay} Timetable`;
    shareOnWhatsApp(`📅 *${selectedTeacher.name}*\n${dayTitle}\n\n${lines.join('\n')}`);
  };

  const handleSelectTeacher = (id) => {
    setSelectedTeacherId(id);
    setPickerVisible(false);
    setSearchQuery('');
  };

  const renderSessionCard = (title, slots, accentColor) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <View style={[styles.sessionDot, { backgroundColor: accentColor }]} />
        <Text style={styles.sessionTitle}>{title}</Text>
      </View>
      {slots.map((slot, idx) => {
        const entry = matrix.get(`${selectedDay}_${slot.period}`);
        const hasClass = !!entry;
        return (
          <View
            key={slot.period}
            style={[
              styles.periodRow,
              !hasClass && styles.periodRowFree,
              idx !== slots.length - 1 && styles.periodDivider
            ]}
          >
            <View
              style={[
                styles.periodBox,
                hasClass ? { backgroundColor: `${accentColor}16` } : styles.freePeriodBox
              ]}
            >
              <Text style={[styles.periodNum, { color: hasClass ? accentColor : colors.slate400 }]}>
                {isMarathi ? `तास ${slot.period}` : `P${slot.period}`}
              </Text>
              <Text style={styles.timeText}>{slot.startTime}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {hasClass ? (
                <>
                  <View style={styles.metaTop}>
                    <View style={[styles.classBadge, { backgroundColor: `${accentColor}14` }]}>
                      <BookOpen size={10} color={accentColor} />
                      <Text style={[styles.classBadgeTxt, { color: accentColor }]}>
                        {formatClassLabel(entry.classId, isMarathi)}
                      </Text>
                    </View>
                    <View style={styles.timeInline}>
                      <Clock size={10} color={colors.slate400} />
                      <Text style={styles.timeRange}>
                        {slot.startTime} - {slot.endTime}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.subjectTxt} numberOfLines={1}>
                    {getSubjectDisplay(entry.subjectId, isMarathi, t('विषय', 'Subject'))}
                  </Text>
                </>
              ) : (
                <View style={styles.freeRow}>
                  <Text style={styles.freeTxt}>{t('मोकळा तास', 'Free Period')}</Text>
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
      <ScreenHeader
        title={t('शिक्षक वेळापत्रक', 'Teacher Timetable')}
        subtitle={
          selectedTeacher
            ? `${selectedTeacher.name} • ${schedule.length} ${t('साप्ताहिक तास', 'weekly')}`
            : t('शिक्षक निवडा', 'Select teacher')
        }
        right={
          <Pressable onPress={handleShare} style={styles.shareBtn} hitSlop={6}>
            <Share2 size={17} color="#059669" />
          </Pressable>
        }
      />

      {loadingInit ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.container}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchSchedule();
              }}
            />
          }
        >
          {/* Select Teacher Dropdown Card */}
          <Pressable
            onPress={() => setPickerVisible(true)}
            style={({ pressed }) => [styles.selectorCard, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.selectorAvatar}>
              <Text style={styles.selectorAvatarTxt}>
                {selectedTeacher ? getInitials(selectedTeacher.name) : '?'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.selectorLabel}>{t('शिक्षक निवडा', 'Select Teacher')}</Text>
              <Text style={styles.selectorName} numberOfLines={1}>
                {selectedTeacher ? selectedTeacher.name : t('शिक्षक निवडा...', 'Choose a teacher...')}
              </Text>
              {selectedTeacher ? (
                <Text style={styles.selectorMeta} numberOfLines={1}>
                  {selectedTeacher.employeeId ? `${selectedTeacher.employeeId} • ` : ''}
                  {t(`एकूण ${schedule.length} साप्ताहिक तास`, `${schedule.length} weekly lectures`)}
                </Text>
              ) : null}
            </View>
            <View style={styles.selectorChevronWrap}>
              <ChevronDown size={18} color={colors.primary} />
            </View>
          </Pressable>

          {/* Daily / Weekly Switcher */}
          <View style={styles.toggleBar}>
            <Pressable
              onPress={() => setViewMode('daily')}
              style={[styles.toggleBtn, viewMode === 'daily' && styles.toggleActive]}
            >
              <List size={14} color={viewMode === 'daily' ? colors.white : colors.slate600} />
              <Text style={[styles.toggleTxt, viewMode === 'daily' && { color: colors.white }]}>
                {t(`दैनिक (${dayLecturesCount})`, `Daily (${dayLecturesCount})`)}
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

          {loadingSchedule ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 36 }} />
          ) : viewMode === 'daily' ? (
            <>
              {/* Day Chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayRow}>
                {DAYS_OF_WEEK.map((day) => {
                  const active = day === selectedDay;
                  return (
                    <Pressable
                      key={day}
                      onPress={() => setSelectedDay(day)}
                      style={[styles.dayChip, active && styles.dayChipActive]}
                    >
                      <Calendar size={11} color={active ? colors.white : colors.slate500} />
                      <Text style={[styles.dayChipTxt, active && { color: colors.white }]}>
                        {isMarathi ? DAY_SHORT_MARATHI[day] : day.slice(0, 3)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={{ gap: 12 }}>
                {beforeBreakSlots.length > 0
                  ? renderSessionCard(
                      t('मधली सुट्टीपूर्वी (सत्र १)', 'Before Recess (Session 1)'),
                      beforeBreakSlots,
                      '#4f46e5'
                    )
                  : null}

                <View style={styles.recessCard}>
                  <View style={styles.recessIcon}>
                    <Utensils size={15} color="#b45309" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.recessTitle}>{recessLabel.title}</Text>
                    <Text style={styles.recessTime}>{recessLabel.time}</Text>
                  </View>
                </View>

                {afterBreakSlots.length > 0
                  ? renderSessionCard(
                      t('मधली सुट्टीनंतर (सत्र २)', 'After Recess (Session 2)'),
                      afterBreakSlots,
                      '#059669'
                    )
                  : null}
              </View>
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
                        const isToday = day === todayEn;
                        return (
                          <View
                            key={day}
                            style={[styles.mDayHeaderCol, isToday && styles.mDayHeaderToday]}
                          >
                            <Text style={[styles.mHeaderCell, isToday && styles.mHeaderCellToday]}>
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
                            const isToday = day === todayEn;
                            const isSatOff = day === 'Saturday' && slot.period > 6;
                            const entry = matrix.get(`${day}_${slot.period}`);
                            const subjLabel = getSubjectDisplay(entry?.subjectId, isMarathi, entry?.subjectId?.code || '');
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
      )}

      {/* Searchable Teacher Picker Modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPickerVisible(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={styles.modalTitleIcon}>
                  <Users size={16} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>{t('शिक्षक निवडा', 'Select Teacher')}</Text>
                  <Text style={styles.modalSubtitle}>
                    {t(`एकूण ${teachers.length} शिक्षक`, `${teachers.length} teachers`)}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => setPickerVisible(false)}
                style={styles.modalCloseBtn}
                hitSlop={8}
              >
                <X size={18} color={colors.slate600} />
              </Pressable>
            </View>

            <View style={styles.searchWrap}>
              <Search size={16} color={colors.slate400} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('शिक्षकाचे नाव किंवा आयडी शोधा...', 'Search teacher name or ID...')}
                placeholderTextColor={colors.slate400}
                style={styles.searchInput}
                autoCorrect={false}
              />
              {searchQuery ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={15} color={colors.slate400} />
                </Pressable>
              ) : null}
            </View>

            <FlatList
              data={filteredTeachers}
              keyExtractor={(item) => item._id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalList}
              ListEmptyComponent={
                <View style={styles.emptySearch}>
                  <Text style={styles.emptySearchTxt}>
                    {t('कोणतेही शिक्षक आढळले नाहीत', 'No teachers found')}
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const active = item._id === selectedTeacherId;
                return (
                  <Pressable
                    onPress={() => handleSelectTeacher(item._id)}
                    style={({ pressed }) => [
                      styles.teacherOption,
                      active && styles.teacherOptionActive,
                      pressed && { opacity: 0.85 }
                    ]}
                  >
                    <View
                      style={[
                        styles.optionAvatar,
                        active && styles.optionAvatarActive
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionAvatarTxt,
                          active && { color: colors.white }
                        ]}
                      >
                        {getInitials(item.name)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.optionName,
                          active && { color: colors.primaryDark }
                        ]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      <Text style={styles.optionMeta} numberOfLines={1}>
                        {item.employeeId || item.shortName || t('शिक्षक', 'Teacher')}
                        {typeof item.todayLoad === 'number'
                          ? ` • ${t(`आजचे तास: ${item.todayLoad}`, `Today: ${item.todayLoad}`)}`
                          : ''}
                      </Text>
                    </View>
                    {active ? (
                      <View style={styles.checkBadge}>
                        <Check size={14} color={colors.white} />
                      </View>
                    ) : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  shareBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 14, paddingBottom: 36 },

  /* Select Teacher Dropdown Card */
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 1.5,
    borderColor: '#e0e7ff',
    marginBottom: 12,
    elevation: 1
  },
  selectorAvatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectorAvatarTxt: { fontSize: 15, fontWeight: '900', color: colors.primary },
  selectorLabel: { fontSize: 10.5, fontWeight: '800', color: colors.primary, textTransform: 'uppercase' },
  selectorName: { fontSize: 15, fontWeight: '900', color: colors.slate900, marginTop: 1 },
  selectorMeta: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  selectorChevronWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#eef2ff',
    alignItems: 'center',
    justifyContent: 'center'
  },

  toggleBar: { flexDirection: 'row', gap: 8, backgroundColor: colors.white, padding: 5, borderRadius: 13, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: 9 },
  toggleActive: { backgroundColor: colors.primary },
  toggleTxt: { fontSize: 12.5, fontWeight: '800', color: colors.slate600 },
  dayRow: { gap: 7, paddingBottom: 12 },
  dayChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  dayChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipTxt: { fontSize: 12, fontWeight: '800', color: colors.slate600 },

  /* Daily Session Cards */
  sessionCard: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', elevation: 1 },
  sessionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  sessionDot: { width: 8, height: 8, borderRadius: 4 },
  sessionTitle: { fontSize: 12, fontWeight: '900', color: colors.slate800 },
  periodRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingVertical: 9, backgroundColor: colors.white },
  periodRowFree: { backgroundColor: '#fafbfc' },
  periodDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  periodBox: { width: 46, paddingVertical: 6, borderRadius: 9, alignItems: 'center' },
  freePeriodBox: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#e2e8f0' },
  periodNum: { fontSize: 12.5, fontWeight: '900' },
  timeText: { fontSize: 9.5, fontWeight: '700', color: colors.slate500 },
  metaTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  classBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  classBadgeTxt: { fontSize: 10.5, fontWeight: '900' },
  timeInline: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  timeRange: { fontSize: 10.5, color: colors.slate500, fontWeight: '600' },
  subjectTxt: { fontSize: 13.5, fontWeight: '800', color: colors.slate900, marginTop: 3 },
  freeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  freeTxt: { fontSize: 12, fontWeight: '700', color: colors.slate400 },
  recessCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 13, paddingVertical: 8, paddingHorizontal: 12 },
  recessIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#fef3c7', alignItems: 'center', justifyContent: 'center' },
  recessTitle: { fontSize: 12.5, fontWeight: '900', color: '#92400e' },
  recessTime: { fontSize: 10.5, fontWeight: '700', color: '#b45309' },

  /* Clean Weekly Matrix */
  weeklyHintRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 },
  weeklyHintTxt: { fontSize: 11, fontWeight: '700', color: colors.slate500 },
  weeklySatHint: { fontSize: 10.5, fontWeight: '800', color: '#b45309', backgroundColor: '#fef3c7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  weeklyCard: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: '#cbd5e1', overflow: 'hidden', elevation: 2 },
  matrixHeader: { flexDirection: 'row', backgroundColor: '#0f172a', alignItems: 'stretch' },
  mPeriodHeaderCol: { width: 54, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, backgroundColor: '#1e293b' },
  mHeaderPeriodTxt: { color: colors.white, fontSize: 11, fontWeight: '900' },
  mHeaderSubTxt: { color: '#94a3b8', fontSize: 9, fontWeight: '700', marginTop: 1 },
  mDayHeaderCol: { width: 82, alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderLeftWidth: 1, borderLeftColor: '#1e293b' },
  mDayHeaderToday: { backgroundColor: '#4f46e5' },
  mHeaderCell: { color: colors.white, fontSize: 12.5, fontWeight: '900', textAlign: 'center' },
  mHeaderCellToday: { color: colors.white },
  todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#fde047', marginTop: 3 },
  matrixRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', alignItems: 'stretch', backgroundColor: colors.white },
  matrixRowAlt: { backgroundColor: '#f8fafc' },
  mPeriodCol: { width: 54, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, backgroundColor: '#f1f5f9', borderRightWidth: 1, borderRightColor: '#cbd5e1' },
  mPeriodTxt: { fontSize: 12, fontWeight: '900', color: colors.slate900 },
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
  mLectureBoxToday: {
    backgroundColor: '#e0e7ff',
    borderLeftColor: '#4338ca'
  },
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
  mBreakTxt: { fontSize: 10.5, fontWeight: '900', color: '#92400e' },

  /* Teacher Picker Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '78%',
    paddingBottom: 18
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  modalTitleIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center' },
  modalTitle: { fontSize: 16, fontWeight: '900', color: colors.slate900 },
  modalSubtitle: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  modalCloseBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.slate900, fontWeight: '600', paddingVertical: 0 },
  modalList: { paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  teacherOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  teacherOptionActive: {
    backgroundColor: '#eef2ff',
    borderColor: colors.primary
  },
  optionAvatar: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  optionAvatarActive: { backgroundColor: colors.primary },
  optionAvatarTxt: { fontSize: 13.5, fontWeight: '900', color: colors.slate700 },
  optionName: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  optionMeta: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  checkBadge: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  emptySearch: { paddingVertical: 32, alignItems: 'center' },
  emptySearchTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate400 }
});

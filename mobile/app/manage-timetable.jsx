import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Calendar,
  BookOpen,
  User,
  Edit3,
  Trash2,
  Plus,
  Utensils,
  X,
  Search
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import {
  DAYS_OF_WEEK,
  DAY_SHORT_MARATHI,
  DAY_NAMES_MARATHI,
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
  if (cls.className && cls.division) return `${cls.className}-${cls.division}`;
  return cls.displayName || cls.className || '-';
};

export default function ManageTimetableScreen() {
  const { t, isMarathi } = useLanguage();
  const todayEn = getTodayDayName();
  const initialDay = DAYS_OF_WEEK.includes(todayEn) ? todayEn : 'Monday';

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [selectedClassId, setSelectedClassId] = useState(null);
  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [schedule, setSchedule] = useState([]);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Assign / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState(null);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [pickedSubjectId, setPickedSubjectId] = useState(null);
  const [pickedTeacherId, setPickedTeacherId] = useState(null);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Load classes, subjects, teachers once
  useEffect(() => {
    let mounted = true;
    Promise.allSettled([api.get('/classes'), api.get('/subjects'), api.get('/teachers')])
      .then(([clsRes, subRes, tRes]) => {
        if (!mounted) return;
        if (clsRes.status === 'fulfilled' && clsRes.value.data?.success) {
          const list = clsRes.value.data.data || [];
          setClasses(list);
          if (list.length > 0) setSelectedClassId(list[0]._id);
        }
        if (subRes.status === 'fulfilled' && subRes.value.data?.success) {
          setSubjects(subRes.value.data.data || []);
        }
        if (tRes.status === 'fulfilled' && tRes.value.data?.success) {
          setTeachers(tRes.value.data.data || []);
        }
      })
      .finally(() => {
        if (mounted) setLoadingInit(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchClassSchedule = useCallback(async () => {
    if (!selectedClassId) return;
    setLoadingSchedule(true);
    try {
      const res = await api.get(`/timetable/weekly?type=class&id=${selectedClassId}`);
      if (res.data?.success) {
        setSchedule(res.data.data || []);
      }
    } catch (err) {
      console.warn('Class timetable fetch error:', err?.message);
    } finally {
      setLoadingSchedule(false);
      setRefreshing(false);
    }
  }, [selectedClassId]);

  useEffect(() => {
    fetchClassSchedule();
  }, [fetchClassSchedule]);

  const selectedClass = useMemo(
    () => classes.find((c) => c._id === selectedClassId) || null,
    [classes, selectedClassId]
  );

  const timings = getPeriodTimingsForDay(selectedDay);
  const beforeBreakSlots = timings.filter((s) => s.period <= 4);
  const afterBreakSlots = timings.filter((s) => s.period > 4);

  const dayMap = useMemo(() => {
    const map = new Map();
    schedule
      .filter((e) => e.day === selectedDay)
      .forEach((e) => map.set(Number(e.periodNumber), e));
    return map;
  }, [schedule, selectedDay]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (tr) =>
        String(tr.name || '').toLowerCase().includes(q) ||
        String(tr.shortName || '').toLowerCase().includes(q)
    );
  }, [teachers, teacherSearch]);

  const openEditor = (slot, existing = null) => {
    setActiveSlot(slot);
    setEditingEntryId(existing?._id || null);
    setPickedSubjectId(existing?.subjectId?._id || existing?.subjectId || null);
    setPickedTeacherId(existing?.teacherId?._id || existing?.teacherId || null);
    setRoomNumber(existing?.roomNumber || selectedClass?.roomNumber || '');
    setTeacherSearch('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!activeSlot || !selectedClassId) return;
    if (!pickedSubjectId || !pickedTeacherId) {
      Alert.alert(
        t('आवश्यक माहिती', 'Required'),
        t('कृपया विषय आणि शिक्षक दोन्ही निवडा.', 'Please select both a Subject and a Teacher.')
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        day: selectedDay,
        periodNumber: activeSlot.period,
        classId: selectedClassId,
        subjectId: pickedSubjectId,
        teacherId: pickedTeacherId,
        roomNumber: roomNumber.trim() || selectedClass?.roomNumber || '101'
      };

      if (editingEntryId) {
        await api.put(`/timetable/${editingEntryId}`, payload);
      } else {
        await api.post('/timetable', payload);
      }

      setModalOpen(false);
      fetchClassSchedule();
    } catch (err) {
      Alert.alert(
        t('वेळापत्रक त्रुटी (Conflict)', 'Schedule Conflict'),
        err.response?.data?.message || 'Failed to save timetable slot'
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await api.delete(`/timetable/${deleteTargetId}`);
      setSchedule((prev) => prev.filter((item) => item._id !== deleteTargetId));
      setDeleteTargetId(null);
    } catch (err) {
      setDeleteTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const recessLabel = getRecessInfo(selectedDay, isMarathi);

  const renderSessionCard = (title, slots, accentColor) => (
    <View style={styles.sessionCard}>
      <View style={styles.sessionHeader}>
        <View style={[styles.sessionDot, { backgroundColor: accentColor }]} />
        <Text style={styles.sessionTitle}>{title}</Text>
      </View>

      {slots.map((slot, idx) => {
        const entry = dayMap.get(slot.period);
        const hasClass = !!entry;
        return (
          <Pressable
            key={slot.period}
            onPress={() => openEditor(slot, entry || null)}
            style={({ pressed }) => [
              styles.periodRow,
              !hasClass && styles.periodRowFree,
              idx !== slots.length - 1 && styles.periodDivider,
              pressed && { backgroundColor: '#f8fafc' }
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

            <View style={{ flex: 1, minWidth: 0 }}>
              {hasClass ? (
                <>
                  <Text style={styles.subjTxt} numberOfLines={1}>
                    {getSubjectDisplay(entry.subjectId, isMarathi, t('विषय', 'Subject'))}
                  </Text>
                  <View style={styles.teacherRow}>
                    <User size={11} color={colors.slate500} />
                    <Text style={styles.teacherTxt} numberOfLines={1}>
                      {entry.teacherId?.name || '-'}
                    </Text>
                  </View>
                </>
              ) : (
                <Text style={styles.freeTxt}>{t('मोकळा तास — नेमण्यासाठी टॅप करा', 'Free — tap to assign')}</Text>
              )}
            </View>

            {hasClass ? (
              <View style={styles.rowActs}>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    openEditor(slot, entry);
                  }}
                  style={styles.miniBtn}
                  hitSlop={6}
                >
                  <Edit3 size={13} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    setDeleteTargetId(entry._id);
                  }}
                  style={[styles.miniBtn, { backgroundColor: colors.dangerLight }]}
                  hitSlop={6}
                >
                  <Trash2 size={13} color={colors.danger} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.assignBtn}>
                <Plus size={12} color={colors.white} />
                <Text style={styles.assignBtnTxt}>{t('नेमा', 'Add')}</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('वर्ग वेळापत्रक संपादन', 'Edit Class Timetable')}
        subtitle={
          selectedClass
            ? `${selectedClass.displayName || formatClassShort(selectedClass)} • ${
                isMarathi ? DAY_NAMES_MARATHI[selectedDay] : selectedDay
              }`
            : t('वर्ग निवडा', 'Select a class')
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
                fetchClassSchedule();
              }}
            />
          }
        >
          {/* Class Selector Chips */}
          <Text style={styles.pickerLbl}>{t('वर्ग निवडा', 'Select Class')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {classes.map((cls) => {
              const active = cls._id === selectedClassId;
              return (
                <Pressable
                  key={cls._id}
                  onPress={() => setSelectedClassId(cls._id)}
                  style={[styles.clsChip, active && styles.clsChipActive]}
                >
                  <Text style={[styles.clsChipTxt, active && { color: colors.white }]}>
                    {formatClassShort(cls)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Day Selector Chips */}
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

          {loadingSchedule ? (
            <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 36 }} />
          ) : (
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
          )}
        </ScrollView>
      )}

      {/* Assign Subject & Teacher Modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {editingEntryId ? t('तासिका बदला', 'Edit Period') : t('विषय व शिक्षक नेमा', 'Assign Subject & Teacher')}
                </Text>
                {activeSlot && selectedClass ? (
                  <Text style={styles.modalSub}>
                    {formatClassShort(selectedClass)} • {isMarathi ? DAY_NAMES_MARATHI[selectedDay] : selectedDay} • P{activeSlot.period} ({activeSlot.startTime}-{activeSlot.endTime})
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Subject Chips */}
              <Text style={styles.lbl}>
                <BookOpen size={12} color={colors.primary} /> {t('विषय निवडा *', 'Select Subject *')}
              </Text>
              <View style={styles.subjectGrid}>
                {subjects.map((sub) => {
                  const active = pickedSubjectId === sub._id;
                  return (
                    <Pressable
                      key={sub._id}
                      onPress={() => setPickedSubjectId(sub._id)}
                      style={[styles.subjChip, active && styles.subjChipActive]}
                    >
                      <Text style={[styles.subjChipTxt, active && { color: colors.white }]} numberOfLines={1}>
                        {sub.marathiName || sub.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Teacher Search & Picker */}
              <Text style={[styles.lbl, { marginTop: 14 }]}>
                <User size={12} color={colors.primary} /> {t('शिक्षक निवडा *', 'Select Teacher *')}
              </Text>
              <View style={styles.searchWrap}>
                <Search size={14} color={colors.slate400} />
                <TextInput
                  style={styles.searchInput}
                  value={teacherSearch}
                  onChangeText={setTeacherSearch}
                  placeholder={t('शिक्षकाचे नाव शोधा...', 'Search teacher...')}
                />
              </View>
              <View style={{ gap: 6, marginTop: 6 }}>
                {filteredTeachers.map((tr) => {
                  const active = pickedTeacherId === tr._id;
                  return (
                    <Pressable
                      key={tr._id}
                      onPress={() => setPickedTeacherId(tr._id)}
                      style={[styles.teacherRowPick, active && styles.teacherRowPickActive]}
                    >
                      <Text style={[styles.teacherPickTxt, active && { color: colors.white }]} numberOfLines={1}>
                        {tr.name}
                      </Text>
                      <Text style={[styles.teacherPickMeta, active && { color: '#e0e7ff' }]}>
                        {tr.employeeId || ''}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Room Number */}
              <Text style={[styles.lbl, { marginTop: 14 }]}>{t('खोली क्रमांक', 'Room Number')}</Text>
              <TextInput
                style={styles.input}
                value={roomNumber}
                onChangeText={setRoomNumber}
                placeholder={t('उदा. 101', 'e.g. 101')}
              />
            </ScrollView>

            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelTxt}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveTxt}>{t('जतन करा', 'Save Slot')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTargetId}
        variant="danger"
        title={t('तासिका हटवायची का?', 'Remove period?')}
        message={t('हा तास वेळापत्रकातून काढून टाकला जाईल.', 'This period will be removed from the class timetable.')}
        cancelText={t('रद्द करा', 'Cancel')}
        confirmText={t('हटवा', 'Delete')}
        loading={deleting}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  container: { padding: 14, paddingBottom: 36 },
  pickerLbl: { fontSize: 11, fontWeight: '800', color: colors.slate500, marginBottom: 6, marginLeft: 2, textTransform: 'uppercase' },
  chipRow: { gap: 7, paddingBottom: 10 },
  clsChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  clsChipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  clsChipTxt: { fontSize: 12.5, fontWeight: '900', color: colors.slate700 },
  dayRow: { gap: 7, paddingBottom: 12 },
  dayChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  dayChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipTxt: { fontSize: 12, fontWeight: '800', color: colors.slate600 },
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
  subjTxt: { fontSize: 13.5, fontWeight: '800', color: colors.slate900 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  teacherTxt: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  freeTxt: { fontSize: 11.5, fontWeight: '600', color: colors.slate400 },
  rowActs: { flexDirection: 'row', gap: 5 },
  miniBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  assignBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.primary, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 },
  assignBtnTxt: { fontSize: 11, fontWeight: '800', color: colors.white },
  recessCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 13, paddingVertical: 8, paddingHorizontal: 12 },
  recessIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#fef3c7', alignItems: 'center', justifyContent: 'center' },
  recessTitle: { fontSize: 12.5, fontWeight: '900', color: '#92400e' },
  recessTime: { fontSize: 10.5, fontWeight: '700', color: '#b45309' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.58)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '90%' },
  modalHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900 },
  modalSub: { fontSize: 11.5, fontWeight: '700', color: colors.primary, marginTop: 2 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '800', color: colors.slate700, marginBottom: 6 },
  subjectGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  subjChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, backgroundColor: colors.slate100, borderWidth: 1, borderColor: colors.border },
  subjChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  subjChipTxt: { fontSize: 12, fontWeight: '700', color: colors.slate800 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: colors.slate50 },
  searchInput: { flex: 1, fontSize: 13, color: colors.slate900, paddingVertical: 0 },
  teacherRowPick: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: colors.slate50, borderWidth: 1, borderColor: colors.border },
  teacherRowPickActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  teacherPickTxt: { fontSize: 13, fontWeight: '700', color: colors.slate900, flex: 1 },
  teacherPickMeta: { fontSize: 10.5, fontWeight: '600', color: colors.slate400 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveTxt: { fontSize: 13.5, fontWeight: '900', color: colors.white }
});

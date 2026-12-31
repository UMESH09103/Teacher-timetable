import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookMarked,
  Trash2,
  Calendar,
  PenLine,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Edit3,
  BookOpen,
  X,
  Download
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { DatePickerModal } from '../src/components/DatePickerModal';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { exportLessonDiaryPdf } from '../src/utils/lessonPlanPdf';
import {
  formatLocalDateStr,
  DAY_NAMES_MARATHI,
  getPeriodTimingsForDay
} from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const shiftDate = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatLocalDateStr(dt);
};

const getEnglishDayName = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'long' });
};

const formatClassName = (clsObj) => {
  if (!clsObj) return '-';
  if (typeof clsObj === 'string') return clsObj;
  if (clsObj.displayName) return clsObj.displayName;
  if (clsObj.className && clsObj.division) {
    return `${clsObj.className}-${clsObj.division}`;
  }
  return clsObj.className || clsObj.name || '-';
};

export default function LessonDiaryScreen() {
  const { user, isPrincipal } = useAuth();
  const { t, isMarathi } = useLanguage();
  const todayStr = formatLocalDateStr();

  const teacherId =
    (typeof user?.teacherId === 'object' ? user?.teacherId?._id : user?.teacherId) || null;

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [showAllDates, setShowAllDates] = useState(false); // Principal toggle

  const [entries, setEntries] = useState([]);
  const [weeklySchedule, setWeeklySchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fill / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [activeSlot, setActiveSlot] = useState(null);
  const [topic, setTopic] = useState('');
  const [homework, setHomework] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const dayNameEn = getEnglishDayName(selectedDate);
  const dayLabel = isMarathi ? DAY_NAMES_MARATHI[dayNameEn] || dayNameEn : dayNameEn;
  const isSunday = dayNameEn === 'Sunday';
  const timings = getPeriodTimingsForDay(dayNameEn);

  const fetchData = useCallback(async () => {
    try {
      const diaryUrl =
        isPrincipal && showAllDates
          ? '/lesson-diary'
          : `/lesson-diary?date=${encodeURIComponent(selectedDate)}`;

      const requests = [api.get(diaryUrl)];
      if (!isPrincipal && teacherId && weeklySchedule.length === 0) {
        requests.push(api.get(`/timetable/weekly?type=teacher&id=${teacherId}`));
      }

      const results = await Promise.allSettled(requests);
      if (results[0].status === 'fulfilled' && results[0].value.data?.success) {
        setEntries(results[0].value.data.data || []);
      }
      if (results[1] && results[1].status === 'fulfilled' && results[1].value.data?.success) {
        setWeeklySchedule(results[1].value.data.data || []);
      }
    } catch (err) {
      console.warn('Lesson diary fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isPrincipal, showAllDates, selectedDate, teacherId, weeklySchedule.length]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  // Map filled entries by periodNumber for the selected date
  const entryByPeriod = useMemo(() => {
    const map = new Map();
    entries.forEach((e) => {
      if ((e.date || '').slice(0, 10) === selectedDate) {
        map.set(Number(e.periodNumber), e);
      }
    });
    return map;
  }, [entries, selectedDate]);

  // Teacher's scheduled periods for the selected day
  const dayPeriods = useMemo(() => {
    if (isPrincipal) return [];
    return weeklySchedule
      .filter((item) => item.day === dayNameEn)
      .sort((a, b) => a.periodNumber - b.periodNumber);
  }, [isPrincipal, weeklySchedule, dayNameEn]);

  const filledCount = dayPeriods.filter((p) => entryByPeriod.has(Number(p.periodNumber))).length;
  const totalDayPeriods = dayPeriods.length;
  const completionPct = totalDayPeriods > 0 ? Math.round((filledCount / totalDayPeriods) * 100) : 0;

  const openFillModal = (periodItem, existingEntry = null) => {
    const classId = periodItem.classId?._id || periodItem.classId;
    const subjectId = periodItem.subjectId?._id || periodItem.subjectId;
    const className =
      formatClassName(periodItem.classId) !== '-'
        ? formatClassName(periodItem.classId)
        : formatClassName(existingEntry?.classId);
    const subjectName =
      periodItem.subjectId?.name || existingEntry?.subjectId?.name || t('विषय', 'Subject');

    setActiveSlot({
      periodNumber: periodItem.periodNumber,
      classId,
      subjectId,
      className,
      subjectName
    });
    setEditingEntryId(existingEntry?._id || null);
    setTopic(existingEntry?.topic || '');
    setHomework(existingEntry?.homework || '');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!activeSlot) return;
    if (!topic.trim()) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया शिकवलेला घटक लिहा.', 'Please enter the topic taught.'));
      return;
    }

    setSaving(true);
    try {
      if (editingEntryId) {
        await api.put(`/lesson-diary/${editingEntryId}`, {
          topic: topic.trim(),
          homework: homework.trim()
        });
      } else {
        await api.post('/lesson-diary', {
          date: selectedDate,
          periodNumber: Number(activeSlot.periodNumber),
          classId: activeSlot.classId,
          subjectId: activeSlot.subjectId,
          topic: topic.trim(),
          homework: homework.trim(),
          completionStatus: 'completed'
        });
      }
      setModalOpen(false);
      setTopic('');
      setHomework('');
      setEditingEntryId(null);
      fetchData();
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await api.delete(`/lesson-diary/${deleteTargetId}`);
      setEntries((prev) => prev.filter((item) => item._id !== deleteTargetId));
      setDeleteTargetId(null);
    } catch (err) {
      setDeleteTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadDatePdf = async () => {
    const mapEntryRow = (e, fallbackClass, fallbackSubject) => {
      const pNum = Number(e?.periodNumber || 0);
      const tm = timings.find((tItem) => tItem.period === pNum);
      return {
        periodNumber: pNum || '-',
        timeSlot: e?.timeSlot || (tm ? `${tm.startTime} ते ${tm.endTime}` : '-'),
        className: formatClassName(e?.classId) !== '-' ? formatClassName(e?.classId) : fallbackClass,
        subjectName: e?.subjectId?.marathiName || e?.subjectId?.name || fallbackSubject || '-',
        teacherName: e?.teacherId?.name || '-',
        topic: e?.topic || e?.topicTaught || '-',
        subTopic: e?.subTopic || '',
        learningOutcomes: e?.learningOutcomes || '',
        teacherActivity: e?.teacherActivity || '',
        studentActivity: e?.studentActivity || '',
        teachingMaterials: e?.teachingMaterials || '',
        assessment: e?.assessment || '',
        homework: e?.homework || ''
      };
    };

    let rows = [];
    if (isPrincipal) {
      rows = entries.map((e) => mapEntryRow(e, '-', '-'));
    } else if (dayPeriods.length > 0) {
      rows = dayPeriods.map((pItem) => {
        const pNum = Number(pItem.periodNumber);
        const e = entryByPeriod.get(pNum);
        const tm = timings.find((tItem) => tItem.period === pNum);
        return mapEntryRow(
          e || { periodNumber: pNum, timeSlot: tm ? `${tm.startTime} ते ${tm.endTime}` : '-' },
          formatClassName(pItem.classId),
          pItem.subjectId?.marathiName || pItem.subjectId?.name || '-'
        );
      });
      // Also include any saved entry whose period wasn't in dayPeriods
      const seen = new Set(dayPeriods.map((p) => Number(p.periodNumber)));
      entries.forEach((e) => {
        if (!seen.has(Number(e.periodNumber))) {
          rows.push(mapEntryRow(e, '-', '-'));
        }
      });
      rows.sort((a, b) => Number(a.periodNumber) - Number(b.periodNumber));
    } else {
      rows = entries.map((e) => mapEntryRow(e, '-', '-'));
    }

    if (!rows.length) {
      Alert.alert(
        t('माहिती नाही', 'No Data'),
        t('या तारखेसाठी PDF डाउनलोड करण्यासाठी कोणतीही नोंद उपलब्ध नाही.', 'No lesson diary records found for this date.')
      );
      return;
    }

    setExportingPdf(true);
    try {
      await exportLessonDiaryPdf({
        date: isPrincipal && showAllDates ? 'All_Dates' : selectedDate,
        dayLabel: isPrincipal && showAllDates ? 'सर्व तारखा' : dayLabel,
        teacherName: user?.name || '',
        isPrincipal,
        rows
      });
    } catch (err) {
      Alert.alert(t('PDF त्रुटी', 'PDF Error'), err?.message || t('PDF तयार करता आली नाही.', 'Could not generate PDF.'));
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('डिजिटल टाचण वही', 'Digital Lesson Diary')}
        subtitle={`${selectedDate} • ${dayLabel}`}
        right={
          <Pressable
            disabled={exportingPdf}
            onPress={handleDownloadDatePdf}
            style={styles.pdfBtn}
            hitSlop={6}
          >
            {exportingPdf ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Download size={14} color={colors.white} />
                <Text style={styles.pdfBtnTxt}>PDF</Text>
              </>
            )}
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
            onPress={() => {
              setShowAllDates(false);
              setSelectedDate((d) => shiftDate(d, -1));
            }}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronLeft size={18} color={colors.slate700} />
          </Pressable>

          <Pressable
            onPress={() => setDatePickerOpen(true)}
            style={styles.dateCenter}
          >
            <Calendar size={14} color={colors.primary} />
            <Text style={styles.dateBarTxt}>
              {isPrincipal && showAllDates
                ? t('सर्व तारखा', 'All Dates')
                : `${selectedDate} • ${dayLabel}`}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setShowAllDates(false);
              setSelectedDate((d) => shiftDate(d, 1));
            }}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronRight size={18} color={colors.slate700} />
          </Pressable>

          {selectedDate !== todayStr || showAllDates ? (
            <Pressable
              onPress={() => {
                setShowAllDates(false);
                setSelectedDate(todayStr);
              }}
              style={styles.todayChip}
            >
              <Text style={styles.todayChipTxt}>{t('आज', 'Today')}</Text>
            </Pressable>
          ) : null}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : !isPrincipal ? (
          /* TEACHER VIEW: All scheduled periods of that specific day */
          <>
            {!isSunday && totalDayPeriods > 0 ? (
              <View style={styles.progressCard}>
                <View style={styles.progressTop}>
                  <Text style={styles.progressTitle}>
                    {t('आजची टाचण वही पूर्णता', 'Daily Diary Progress')}
                  </Text>
                  <Text style={styles.progressRatio}>
                    {filledCount} / {totalDayPeriods} ({completionPct}%)
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${completionPct}%` }]} />
                </View>
              </View>
            ) : null}

            {isSunday ? (
              <View style={styles.emptyCard}>
                <Calendar size={34} color={colors.slate400} />
                <Text style={styles.emptyTitle}>{t('रविवार सुट्टी आहे', 'Sunday Holiday')}</Text>
                <Text style={styles.emptySub}>
                  {t('इतर दिवसाच्या तासिका पाहण्यासाठी वरील बाण वापरा.', 'Use arrows above to view another day.')}
                </Text>
              </View>
            ) : dayPeriods.length === 0 ? (
              <View style={styles.emptyCard}>
                <BookMarked size={34} color={colors.slate400} />
                <Text style={styles.emptyTitle}>
                  {t('या दिवशी कोणतीही तासिका नेमलेली नाही', 'No lectures scheduled for this day')}
                </Text>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {dayPeriods.map((periodItem) => {
                  const pNum = Number(periodItem.periodNumber);
                  const existing = entryByPeriod.get(pNum);
                  const isFilled = Boolean(existing);
                  const slotTime = timings.find((tm) => tm.period === pNum);
                  const clsName = formatClassName(periodItem.classId);
                  const subjName = periodItem.subjectId?.name || t('विषय', 'Subject');

                  return (
                    <Pressable
                      key={periodItem._id || pNum}
                      onPress={() => openFillModal(periodItem, existing || null)}
                      style={({ pressed }) => [styles.card, pressed && { opacity: 0.88 }]}
                    >
                      <View
                        style={[
                          styles.stripe,
                          { backgroundColor: isFilled ? '#059669' : '#f59e0b' }
                        ]}
                      />

                      <View style={styles.topRow}>
                        <View
                          style={[
                            styles.periodPill,
                            isFilled
                              ? { backgroundColor: colors.accentLight }
                              : { backgroundColor: colors.amberLight }
                          ]}
                        >
                          <Text
                            style={[
                              styles.periodTxt,
                              { color: isFilled ? '#047857' : '#b45309' }
                            ]}
                          >
                            P{pNum}
                          </Text>
                        </View>

                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={styles.classSubjectRow}>
                            <View style={styles.classPill}>
                              <BookOpen size={10} color={colors.primary} />
                              <Text style={styles.classPillTxt} numberOfLines={1}>
                                {clsName}
                              </Text>
                            </View>
                            {slotTime ? (
                              <View style={styles.timeRow}>
                                <Clock size={10} color={colors.slate400} />
                                <Text style={styles.timeTxt}>
                                  {slotTime.startTime}-{slotTime.endTime}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.subjectTxt} numberOfLines={1}>
                            {subjName}
                          </Text>
                        </View>

                        {isFilled ? (
                          <View style={styles.compactRight}>
                            <CheckCircle2 size={16} color="#059669" />
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                openFillModal(periodItem, existing);
                              }}
                              hitSlop={6}
                              style={styles.miniIconBtn}
                            >
                              <Edit3 size={13} color={colors.primary} />
                            </Pressable>
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                setDeleteTargetId(existing._id);
                              }}
                              hitSlop={6}
                              style={[styles.miniIconBtn, { backgroundColor: colors.dangerLight }]}
                            >
                              <Trash2 size={13} color={colors.danger} />
                            </Pressable>
                          </View>
                        ) : (
                          <View style={styles.compactFillPill}>
                            <PenLine size={12} color={colors.white} />
                            <Text style={styles.compactFillTxt}>{t('भरा', 'Fill')}</Text>
                          </View>
                        )}
                      </View>

                      {isFilled ? (
                        <View style={styles.filledCompact}>
                          <Text style={styles.topicCompact} numberOfLines={1}>
                            {existing.topic}
                          </Text>
                          {existing.homework ? (
                            <Text style={styles.hwCompact} numberOfLines={1}>
                              {t('गृहपाठ:', 'HW:')} {existing.homework}
                            </Text>
                          ) : null}
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          /* PRINCIPAL VIEW: Compact date-wise overview with proper class names */
          entries.length === 0 ? (
            <View style={styles.emptyCard}>
              <BookMarked size={34} color={colors.slate400} />
              <Text style={styles.emptyTitle}>
                {t('या तारखेसाठी कोणतीही टाचण वही नोंद नाही', 'No lesson diary entries for this date')}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {entries.map((item) => (
                <View key={item._id} style={styles.card}>
                  <View style={[styles.stripe, { backgroundColor: colors.primary }]} />
                  <View style={styles.topRow}>
                    <View style={styles.periodPill}>
                      <Text style={styles.periodTxt}>P{item.periodNumber}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.classSubjectRow}>
                        <View style={styles.classPill}>
                          <BookOpen size={10} color={colors.primary} />
                          <Text style={styles.classPillTxt} numberOfLines={1}>
                            {formatClassName(item.classId)}
                          </Text>
                        </View>
                        <Text style={styles.timeTxt}>
                          {(item.date || '').slice(0, 10)}
                        </Text>
                      </View>
                      <Text style={styles.subjectTxt} numberOfLines={1}>
                        {item.subjectId?.name || t('विषय', 'Subject')}
                      </Text>
                      <Text style={styles.teacherTag} numberOfLines={1}>
                        {item.teacherId?.name || '-'}
                      </Text>
                    </View>
                    <CheckCircle2 size={16} color="#059669" />
                  </View>
                  <View style={styles.filledCompact}>
                    <Text style={styles.topicCompact}>{item.topic}</Text>
                    {item.homework ? (
                      <Text style={styles.hwCompact}>
                        {t('गृहपाठ:', 'HW:')} {item.homework}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          )
        )}
      </ScrollView>

      {/* Fill / Edit Entry Modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {editingEntryId ? t('टाचण वही बदला', 'Edit Diary Entry') : t('टाचण वही भरा', 'Fill Lesson Diary')}
                </Text>
                {activeSlot ? (
                  <Text style={styles.modalSub}>
                    P{activeSlot.periodNumber} • {activeSlot.className} • {activeSlot.subjectName}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <Text style={styles.lbl}>{t('शिकवलेला घटक / विषय *', 'Topic Taught *')}</Text>
            <TextInput
              style={styles.input}
              value={topic}
              onChangeText={setTopic}
              placeholder={t('उदा. सरावसंच ३.२ — समीकरणे', 'e.g. Chapter 3 — Equations')}
              autoFocus
            />

            <Text style={styles.lbl}>{t('गृहपाठ (ऐच्छिक)', 'Homework (Optional)')}</Text>
            <TextInput
              style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
              value={homework}
              onChangeText={setHomework}
              placeholder={t('विद्यार्थ्यांसाठी गृहपाठ लिहा...', 'Enter homework details...')}
              multiline
            />

            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>{t('जतन करा', 'Save Entry')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={datePickerOpen}
        value={showAllDates ? '' : selectedDate}
        title={t('टाचण वही तारीख निवडा', 'Select Lesson Diary Date')}
        allowAll={isPrincipal}
        onSelect={(d) => {
          setShowAllDates(false);
          setSelectedDate(d);
        }}
        onSelectAll={() => setShowAllDates(true)}
        onClose={() => setDatePickerOpen(false)}
      />

      <ConfirmModal
        visible={!!deleteTargetId}
        variant="danger"
        title={t('नोंद हटवायची का?', 'Delete diary entry?')}
        message={t('ही टाचण वही नोंद कायमची काढून टाकली जाईल.', 'This lesson diary entry will be permanently deleted.')}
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
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e11d48',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10
  },
  pdfBtnTxt: { fontSize: 11.5, fontWeight: '900', color: colors.white },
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
  dateNavBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  dateCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dateBarTxt: { fontSize: 12.5, fontWeight: '900', color: colors.slate900 },
  todayChip: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  todayChipTxt: { fontSize: 11, fontWeight: '800', color: colors.white },
  progressCard: { backgroundColor: colors.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.border, marginBottom: 14 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  progressTitle: { fontSize: 12.5, fontWeight: '800', color: colors.slate800 },
  progressRatio: { fontSize: 12.5, fontWeight: '900', color: '#059669' },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: '#e2e8f0', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#059669', borderRadius: 4 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 20, padding: 34, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 14.5, fontWeight: '800', color: colors.slate800, textAlign: 'center' },
  emptySub: { fontSize: 12, color: colors.slate500, textAlign: 'center' },
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 11,
    paddingLeft: 13,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3.5 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  periodPill: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  periodTxt: { fontSize: 12.5, fontWeight: '900', color: colors.primary },
  classSubjectRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  classPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6
  },
  classPillTxt: { fontSize: 10.5, fontWeight: '900', color: colors.primaryDark },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  subjectTxt: { fontSize: 13, fontWeight: '800', color: colors.slate900, marginTop: 3 },
  timeTxt: { fontSize: 10.5, fontWeight: '600', color: colors.slate500 },
  teacherTag: { fontSize: 10.5, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  compactRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  miniIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  compactFillPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9
  },
  compactFillTxt: { fontSize: 11.5, fontWeight: '800', color: colors.white },
  filledCompact: {
    marginTop: 7,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 2
  },
  topicCompact: { fontSize: 12, fontWeight: '700', color: colors.slate800 },
  hwCompact: { fontSize: 11, fontWeight: '600', color: colors.slate500 },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900 },
  modalSub: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelText: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveText: { fontSize: 13.5, fontWeight: '800', color: colors.white }
});

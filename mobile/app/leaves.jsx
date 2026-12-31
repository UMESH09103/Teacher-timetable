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
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  CalendarOff,
  Share2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Download
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { DatePickerModal } from '../src/components/DatePickerModal';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { downloadLeavePdf } from '../src/utils/leavePdf';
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

const LEAVE_TYPES = [
  { key: 'CL', mr: 'किरकोळ', en: 'CL' },
  { key: 'ML', mr: 'वैद्यकीय', en: 'ML' },
  { key: 'EL', mr: 'अर्जित', en: 'EL' },
  { key: 'DL', mr: 'कर्तव्य', en: 'DL' }
];

const STATUS_META = {
  pending: { bg: colors.amberLight, border: '#fde68a', text: '#b45309', mr: 'प्रलंबित', en: 'Pending' },
  approved: { bg: colors.accentLight, border: '#a7f3d0', text: '#047857', mr: 'मंजूर', en: 'Approved' },
  rejected: { bg: colors.dangerLight, border: '#fecdd3', text: colors.danger, mr: 'नामंजूर', en: 'Rejected' }
};

export default function LeavesScreen() {
  const { isPrincipal } = useAuth();
  const { t, isMarathi } = useLanguage();

  const today = formatLocalDateStr();
  const [leaves, setLeaves] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [selectedDate, setSelectedDate] = useState(null); // null = All dates, 'YYYY-MM-DD' = date-wise
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [remarksMap, setRemarksMap] = useState({});

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const dateKey = selectedDate || 'all-dates';
      const dateLabel = selectedDate
        ? `${selectedDate} (${getDayLabel(selectedDate, isMarathi)})`
        : t('सर्व तारखा', 'All Dates');
      const result = await downloadLeavePdf({
        dateKey,
        dateLabel,
        leaves: filteredLeaves,
        isMarathi
      });
      setPdfModalOpen(false);
      if (result?.savedDirectly) {
        Alert.alert(
          t('डाउनलोड पूर्ण!', 'Download Complete!'),
          t(
            `${result.fileName} फाईल तुमच्या मोबाईलमध्ये यशस्वीरित्या सेव्ह झाली आहे.`,
            `${result.fileName} has been saved to your selected Downloads folder.`
          )
        );
      }
    } catch (err) {
      Alert.alert(
        t('PDF त्रुटी', 'PDF Error'),
        err?.message || t('PDF डाउनलोड करता आले नाही.', 'Failed to download PDF.')
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const [leaveType, setLeaveType] = useState('CL');
  const [dayMode, setDayMode] = useState('full'); // 'full' | 'firstHalf' | 'secondHalf'
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [datePickerTarget, setDatePickerTarget] = useState(null); // 'filter' | 'from' | 'to' | null
  const [reason, setReason] = useState('');

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await api.get('/leaves');
      if (res.data?.success) setLeaves(res.data.data || []);
    } catch (err) {
      console.warn('Leaves fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const dateFilteredLeaves = useMemo(() => {
    if (!selectedDate) return leaves;
    return leaves.filter((l) => {
      const from = (l.fromDate || '').slice(0, 10);
      const to = (l.toDate || '').slice(0, 10);
      return from <= selectedDate && selectedDate <= to;
    });
  }, [leaves, selectedDate]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    dateFilteredLeaves.forEach((l) => {
      const s = String(l.status || 'pending').toLowerCase();
      if (s === 'approved') approved += 1;
      else if (s === 'rejected') rejected += 1;
      else pending += 1;
    });
    return { all: dateFilteredLeaves.length, pending, approved, rejected };
  }, [dateFilteredLeaves]);

  const filteredLeaves = useMemo(() => {
    if (filter === 'all') return dateFilteredLeaves;
    return dateFilteredLeaves.filter((l) => String(l.status || 'pending').toLowerCase() === filter);
  }, [dateFilteredLeaves, filter]);

  const handleApply = async () => {
    if (!reason.trim()) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया रजेचे कारण लिहा.', 'Please enter a reason.'));
      return;
    }
    const isHalf = dayMode === 'firstHalf' || dayMode === 'secondHalf';
    const effectiveToDate = isHalf ? fromDate : toDate;
    const affectedPeriods =
      dayMode === 'firstHalf'
        ? [1, 2, 3, 4]
        : dayMode === 'secondHalf'
          ? [5, 6, 7, 8]
          : [1, 2, 3, 4, 5, 6, 7, 8];

    if (fromDate > effectiveToDate) {
      Alert.alert(t('त्रुटी', 'Invalid Dates'), t('शेवट तारीख सुरुवातीपेक्षा आधी असू शकत नाही.', 'End date cannot be earlier than start date.'));
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/leaves', {
        leaveType,
        fromDate,
        toDate: effectiveToDate,
        affectedPeriods,
        reason: reason.trim()
      });
      if (res.data?.success) {
        setModalOpen(false);
        setDayMode('full');
        setReason('');
        fetchLeaves();
        Alert.alert(t('यशस्वी!', 'Submitted!'), t('रजा अर्ज प्राचार्यांकडे पाठवला आहे.', 'Leave request submitted for approval.'));
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to apply leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = (id, status, teacherName) => {
    const isApprove = status === 'approved';
    setConfirmState({
      variant: isApprove ? 'success' : 'reject',
      title: isApprove ? t('रजा अर्ज मंजूर करायचा?', 'Approve leave request?') : t('रजा अर्ज नामंजूर करायचा?', 'Reject leave request?'),
      message: isApprove
        ? t(
            `${teacherName || 'शिक्षकांचा'} रजा अर्ज मंजूर केल्यानंतर गैरहजेरी नोंद व बदली तास आपोआप तयार होतील.`,
            `Approving ${teacherName || 'this teacher'}'s leave automatically logs absence & creates substitution tickets.`
          )
        : t(
            `${teacherName || 'शिक्षकांचा'} रजा अर्ज नामंजूर करायचा का?`,
            `Are you sure you want to reject ${teacherName || 'this teacher'}'s leave request?`
          ),
      confirmText: isApprove ? t('मंजूर करा', 'Approve') : t('नामंजूर', 'Reject'),
      onConfirm: async () => {
        setProcessingId(id);
        try {
          const res = await api.put(`/leaves/${id}/review`, {
            status,
            reviewRemarks: (remarksMap[id] || '').trim()
          });
          if (res.data?.success) {
            setLeaves((prev) => prev.map((item) => (item._id === id ? res.data.data : item)));
            setConfirmState(null);
          }
        } catch (err) {
          setConfirmState(null);
          Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to update leave');
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const handleDelete = (id) => {
    setConfirmState({
      variant: 'danger',
      title: t('अर्ज हटवायचा का?', 'Delete leave request?'),
      message: t('हा रजा अर्ज कायमचा काढून टाकला जाईल.', 'This leave request will be permanently deleted.'),
      confirmText: t('हटवा', 'Delete'),
      onConfirm: async () => {
        setProcessingId(id);
        try {
          await api.delete(`/leaves/${id}`);
          setLeaves((prev) => prev.filter((item) => item._id !== id));
          setConfirmState(null);
        } catch (err) {
          setConfirmState(null);
          Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
        } finally {
          setProcessingId(null);
        }
      }
    });
  };

  const shareLeaveItem = (item) => {
    const st = STATUS_META[String(item.status || 'pending').toLowerCase()] || STATUS_META.pending;
    shareOnWhatsApp(
      `📋 *रजा अर्ज (${item.leaveType || 'CL'})*\n` +
        `शिक्षक: ${item.teacherId?.name || '-'}\n` +
        `कालावधी: ${(item.fromDate || '').slice(0, 10)} ते ${(item.toDate || '').slice(0, 10)}\n` +
        `कारण: ${item.reason}\n` +
        `स्थिती: *${st.mr} (${st.en})*` +
        (item.reviewRemarks ? `\nशेरा: ${item.reviewRemarks}` : '')
    );
  };

  const filterChips = [
    { key: 'all', label: `${t('सर्व', 'All')} (${counts.all})` },
    { key: 'pending', label: `${t('प्रलंबित', 'Pending')} (${counts.pending})` },
    { key: 'approved', label: `${t('मंजूर', 'Approved')} (${counts.approved})` },
    { key: 'rejected', label: `${t('नामंजूर', 'Rejected')} (${counts.rejected})` }
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={isPrincipal ? t('रजा मंजुरी कक्ष', 'Leave Approvals') : t('रजा अर्ज', 'Leave Requests')}
        subtitle={
          isPrincipal
            ? t('मंजुरीनंतर बदली तास आपोआप तयार होतात', 'Auto-queues substitution on approval')
            : `${counts.all} ${t('नोंदी', 'requests')}`
        }
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => setPdfModalOpen(true)}
              style={styles.pdfIconBtn}
              accessibilityLabel={t('PDF डाउनलोड', 'Download PDF')}
            >
              <FileDown size={18} color={colors.primary} />
            </Pressable>
            {!isPrincipal ? (
              <Pressable onPress={() => setModalOpen(true)} style={styles.addBtn}>
                <Plus size={18} color={colors.white} />
              </Pressable>
            ) : null}
          </View>
        }
      />

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchLeaves();
            }}
          />
        }
      >
        {/* Date-wise Teacher Filter Bar */}
        <View style={styles.dateBar}>
          <Pressable
            onPress={() => setSelectedDate((d) => shiftDate(d || today, -1))}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronLeft size={18} color={colors.slate700} />
          </Pressable>

          <Pressable
            onPress={() => setDatePickerTarget('filter')}
            style={styles.dateCenter}
          >
            <Calendar size={14} color={colors.primary} />
            <Text style={styles.dateBarTxt}>
              {selectedDate
                ? `${selectedDate} • ${getDayLabel(selectedDate, isMarathi)}`
                : t('सर्व तारखा', 'All Dates')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedDate((d) => shiftDate(d || today, 1))}
            style={styles.dateNavBtn}
            hitSlop={6}
          >
            <ChevronRight size={18} color={colors.slate700} />
          </Pressable>

          <Pressable
            onPress={() => setSelectedDate(selectedDate === today ? null : today)}
            style={[styles.modeChip, selectedDate === today && styles.modeChipActive]}
          >
            <Text style={[styles.modeChipTxt, selectedDate === today && { color: colors.white }]}>
              {selectedDate ? t('सर्व', 'All') : t('आज', 'Today')}
            </Text>
          </Pressable>
        </View>

        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#d97706' }]} />
            <Text style={styles.summaryVal}>{counts.pending}</Text>
            <Text style={styles.summaryLbl}>{t('प्रलंबित', 'Pending')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.summaryVal}>{counts.approved}</Text>
            <Text style={styles.summaryLbl}>{t('मंजूर', 'Approved')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#e11d48' }]} />
            <Text style={styles.summaryVal}>{counts.rejected}</Text>
            <Text style={styles.summaryLbl}>{t('नामंजूर', 'Rejected')}</Text>
          </View>
        </View>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          style={{ marginBottom: 14 }}
        >
          {filterChips.map((fc) => {
            const active = filter === fc.key;
            return (
              <Pressable
                key={fc.key}
                onPress={() => setFilter(fc.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {fc.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filteredLeaves.length === 0 ? (
          <View style={styles.empty}>
            <CalendarOff size={34} color={colors.slate400} />
            <Text style={styles.emptyTitle}>
              {t('या श्रेणीत कोणतेही रजा अर्ज नाहीत', 'No leave requests in this filter')}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filteredLeaves.map((item) => {
              const statusKey = String(item.status || 'pending').toLowerCase();
              const st = STATUS_META[statusKey] || STATUS_META.pending;
              const teacherName = item.teacherId?.name || item.teacherName || t('शिक्षक', 'Teacher');
              const designation = item.teacherId?.designation || '';
              const isBusy = processingId === item._id;

              return (
                <View key={item._id} style={styles.card}>
                  {/* Top Header */}
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <View style={styles.titleRow}>
                        <Text style={styles.typePill}>{item.leaveType || 'CL'}</Text>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {teacherName}
                        </Text>
                      </View>
                      {designation ? <Text style={styles.desig}>{designation}</Text> : null}
                      <View style={styles.dateRow}>
                        <Calendar size={12} color={colors.slate500} />
                        <Text style={styles.cardDate}>
                          {(item.fromDate || '').slice(0, 10)} → {(item.toDate || '').slice(0, 10)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.rightTop}>
                      <View style={[styles.badge, { backgroundColor: st.bg, borderColor: st.border }]}>
                        <Text style={[styles.badgeText, { color: st.text }]}>
                          {isMarathi ? st.mr : st.en}
                        </Text>
                      </View>
                      <Pressable onPress={() => shareLeaveItem(item)} hitSlop={8} style={styles.shareIcon}>
                        <Share2 size={14} color={colors.accent} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Reason */}
                  <View style={styles.reasonBox}>
                    <Text style={styles.reason}>{item.reason}</Text>
                    {Array.isArray(item.affectedPeriods) && item.affectedPeriods.length > 0 ? (
                      <Text style={styles.periodsTxt}>
                        {t('प्रभावित तासिका:', 'Periods:')} P{item.affectedPeriods.join(', P')}
                      </Text>
                    ) : null}
                  </View>

                  {/* Reviewed Remarks */}
                  {item.reviewRemarks ? (
                    <Text style={styles.reviewedNote}>
                      {t('प्राचार्य शेरा:', 'Principal Remark:')} {item.reviewRemarks}
                    </Text>
                  ) : null}

                  {/* Principal Review Controls (only for pending requests) */}
                  {isPrincipal && statusKey === 'pending' ? (
                    <View style={styles.reviewBox}>
                      <TextInput
                        style={styles.remarkInput}
                        value={remarksMap[item._id] || ''}
                        onChangeText={(val) =>
                          setRemarksMap((prev) => ({ ...prev, [item._id]: val }))
                        }
                        placeholder={t('शेरा लिहा (ऐच्छिक)...', 'Add remark (optional)...')}
                        placeholderTextColor={colors.slate400}
                      />
                      <View style={styles.actions}>
                        <Pressable
                          disabled={isBusy}
                          onPress={() => handleReview(item._id, 'approved', teacherName)}
                          style={[styles.actBtn, { backgroundColor: '#059669' }]}
                        >
                          {isBusy ? (
                            <ActivityIndicator size="small" color={colors.white} />
                          ) : (
                            <>
                              <CheckCircle2 size={15} color={colors.white} />
                              <Text style={styles.actTextWhite}>{t('मंजूर करा', 'Approve')}</Text>
                            </>
                          )}
                        </Pressable>

                        <Pressable
                          disabled={isBusy}
                          onPress={() => handleReview(item._id, 'rejected', teacherName)}
                          style={[styles.actBtn, { backgroundColor: colors.dangerLight, borderWidth: 1, borderColor: '#fecdd3' }]}
                        >
                          <XCircle size={15} color={colors.danger} />
                          <Text style={[styles.actText, { color: colors.danger }]}>
                            {t('नामंजूर', 'Reject')}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}

                  {/* Teacher Delete Pending Request */}
                  {!isPrincipal && statusKey === 'pending' ? (
                    <Pressable onPress={() => handleDelete(item._id)} style={styles.delBtn}>
                      <Trash2 size={14} color={colors.danger} />
                      <Text style={styles.delText}>{t('अर्ज हटवा', 'Delete Request')}</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Teacher Apply Leave Modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('नवीन रजा अर्ज', 'Apply for Leave')}</Text>

            <View style={styles.typeRow}>
              {LEAVE_TYPES.map((lt) => (
                <Pressable
                  key={lt.key}
                  onPress={() => setLeaveType(lt.key)}
                  style={[styles.typeChip, leaveType === lt.key && styles.typeChipActive]}
                >
                  <Text style={[styles.typeText, leaveType === lt.key && { color: colors.white }]} numberOfLines={1}>
                    {isMarathi ? lt.mr : lt.en}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.lbl}>{t('रजेचा कालावधी', 'Duration')}</Text>
            <View style={styles.typeRow}>
              {[
                { key: 'full', mr: 'पूर्ण दिवस', en: 'Full Day' },
                { key: 'firstHalf', mr: 'अर्ध दिवस (सत्र १)', en: '1st Half' },
                { key: 'secondHalf', mr: 'अर्ध दिवस (सत्र २)', en: '2nd Half' }
              ].map((dm) => (
                <Pressable
                  key={dm.key}
                  onPress={() => {
                    setDayMode(dm.key);
                    if (dm.key !== 'full') setToDate(fromDate);
                  }}
                  style={[
                    styles.typeChip,
                    dayMode === dm.key && { backgroundColor: '#0D9488', borderColor: '#0D9488' }
                  ]}
                >
                  <Text
                    style={[styles.typeText, { fontSize: 11 }, dayMode === dm.key && { color: colors.white }]}
                    numberOfLines={1}
                  >
                    {isMarathi ? dm.mr : dm.en}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.lbl}>
              {dayMode === 'full' ? t('सुरुवात तारीख', 'From Date') : t('दिनांक', 'Date')}
            </Text>
            <Pressable
              onPress={() => setDatePickerTarget('from')}
              style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}
            >
              <Calendar size={15} color={colors.primary} />
              <Text style={{ fontSize: 14, color: colors.slate900, fontWeight: '700' }}>{fromDate}</Text>
            </Pressable>

            {dayMode === 'full' ? (
              <>
                <Text style={styles.lbl}>{t('शेवट तारीख', 'To Date')}</Text>
                <Pressable
                  onPress={() => setDatePickerTarget('to')}
                  style={[styles.input, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}
                >
                  <Calendar size={15} color={colors.primary} />
                  <Text style={{ fontSize: 14, color: colors.slate900, fontWeight: '700' }}>{toDate}</Text>
                </Pressable>
              </>
            ) : null}

            <Text style={styles.lbl}>{t('कारण', 'Reason')}</Text>
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top' }]}
              value={reason}
              onChangeText={setReason}
              placeholder={t('रजेचे कारण लिहा...', 'Enter leave reason...')}
              multiline
            />

            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleApply} disabled={submitting} style={styles.saveBtn}>
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>{t('अर्ज पाठवा', 'Submit')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={!!datePickerTarget}
        value={
          datePickerTarget === 'from'
            ? fromDate
            : datePickerTarget === 'to'
              ? toDate
              : selectedDate || ''
        }
        title={
          datePickerTarget === 'from'
            ? t('सुरुवात तारीख निवडा', 'Select From Date')
            : datePickerTarget === 'to'
              ? t('शेवट तारीख निवडा', 'Select To Date')
              : t('रजा तारीख निवडा', 'Filter by Date')
        }
        allowAll={datePickerTarget === 'filter'}
        onSelect={(d) => {
          if (datePickerTarget === 'from') {
            setFromDate(d);
            if (toDate < d) setToDate(d);
          } else if (datePickerTarget === 'to') {
            setToDate(d);
          } else {
            setSelectedDate(d);
          }
        }}
        onSelectAll={() => setSelectedDate(null)}
        onClose={() => setDatePickerTarget(null)}
      />

      {/* Date-wise PDF Download Modal */}
      <Modal
        visible={pdfModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPdfModalOpen(false)}
      >
        <View style={styles.pdfModalBg}>
          <View style={styles.pdfModalCard}>
            <View style={styles.pdfModalIconBox}>
              <FileDown size={28} color={colors.primary} />
            </View>
            <Text style={styles.pdfModalTitle}>
              {t('PDF डाउनलोड करा', 'Download Leave PDF')}
            </Text>
            <Text style={styles.pdfModalSub}>
              {selectedDate
                ? `${selectedDate} • ${getDayLabel(selectedDate, isMarathi)}`
                : t('सर्व तारखांचा रजा अहवाल', 'Leave report for all dates')}
            </Text>
            <View style={styles.pdfMetaPill}>
              <Text style={styles.pdfMetaTxt}>
                {`VNRAJAPUR-Leave-${selectedDate || 'all-dates'}.pdf • ${filteredLeaves.length} ${t('नोंदी', 'records')}`}
              </Text>
            </View>
            <View style={styles.pdfModalBtns}>
              <Pressable
                onPress={() => setPdfModalOpen(false)}
                disabled={downloadingPdf}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={handleDownloadPdf}
                disabled={downloadingPdf}
                style={[styles.pdfDownloadBtn, downloadingPdf && { opacity: 0.7 }]}
              >
                {downloadingPdf ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Download size={15} color={colors.white} />
                    <Text style={styles.saveText}>{t('डाउनलोड करा', 'Download')}</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!confirmState}
        variant={confirmState?.variant || 'danger'}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || t('पुष्टी करा', 'Confirm')}
        cancelText={t('रद्द करा', 'Cancel')}
        loading={!!processingId}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.onConfirm?.()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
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
  dateNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center'
  },
  dateCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dateBarTxt: { fontSize: 12.5, fontWeight: '900', color: colors.slate900 },
  modeChip: {
    backgroundColor: colors.slate100,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9
  },
  modeChipActive: { backgroundColor: colors.primary },
  modeChipTxt: { fontSize: 11, fontWeight: '800', color: colors.slate700 },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 11
  },
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryVal: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  summaryLbl: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  summarySep: { width: 1, height: 18, backgroundColor: '#e2e8f0' },
  filterRow: { gap: 7 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6.5,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  filterChipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  filterText: { fontSize: 11.5, fontWeight: '700', color: colors.slate600 },
  filterTextActive: { color: colors.white },
  empty: { alignItems: 'center', padding: 48, gap: 10 },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.slate500, textAlign: 'center' },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  typePill: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6
  },
  cardTitle: { fontSize: 15, fontWeight: '900', color: colors.slate900, flexShrink: 1 },
  desig: { fontSize: 11, color: colors.slate500, marginTop: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  cardDate: { fontSize: 12, color: colors.slate600, fontWeight: '600' },
  rightTop: { alignItems: 'flex-end', gap: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  badgeText: { fontSize: 10.5, fontWeight: '800' },
  shareIcon: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.accentLight
  },
  reasonBox: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    padding: 11,
    marginTop: 10
  },
  reason: { fontSize: 13, color: colors.slate800, lineHeight: 18, fontWeight: '500' },
  periodsTxt: { fontSize: 11, color: colors.primary, fontWeight: '700', marginTop: 5 },
  reviewedNote: {
    fontSize: 11.5,
    color: colors.slate600,
    fontWeight: '600',
    marginTop: 8,
    fontStyle: 'italic'
  },
  reviewBox: { marginTop: 12, gap: 8 },
  remarkInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: colors.slate900,
    backgroundColor: colors.slate50
  },
  actions: { flexDirection: 'row', gap: 10 },
  actBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12
  },
  actTextWhite: { fontSize: 13, fontWeight: '800', color: colors.white },
  actText: { fontSize: 13, fontWeight: '800' },
  delBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, alignSelf: 'flex-start' },
  delText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900, marginBottom: 12 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  typeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center'
  },
  typeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeText: { fontSize: 12, fontWeight: '800', color: colors.slate700 },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginBottom: 4, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.slate900,
    backgroundColor: colors.slate50
  },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center'
  },
  cancelText: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveText: { fontSize: 13.5, fontWeight: '800', color: colors.white },
  pdfIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center'
  },
  pdfBarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 9,
    paddingHorizontal: 11,
    marginBottom: 10
  },
  pdfBarIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center'
  },
  pdfBarTitle: { fontSize: 12.5, fontWeight: '800', color: colors.slate900 },
  pdfBarSub: { fontSize: 11, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  pdfBarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9
  },
  pdfBarBtnTxt: { fontSize: 11.5, fontWeight: '800', color: colors.white },
  pdfModalBg: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22
  },
  pdfModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1'
  },
  pdfModalIconBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  pdfModalTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900, textAlign: 'center' },
  pdfModalSub: { fontSize: 12.5, fontWeight: '600', color: colors.slate500, marginTop: 4, textAlign: 'center' },
  pdfMetaPill: {
    backgroundColor: '#F1F5F9',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 12
  },
  pdfMetaTxt: { fontSize: 11, fontWeight: '700', color: colors.slate700, textAlign: 'center' },
  pdfModalBtns: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 18 },
  pdfDownloadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.primary
  }
});

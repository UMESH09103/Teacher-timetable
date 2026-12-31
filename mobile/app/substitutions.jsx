import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Repeat,
  CheckCircle2,
  Share2,
  Calendar,
  Trash2,
  Sparkles,
  X,
  Info,
  ChevronLeft,
  ChevronRight,
  User
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { DatePickerModal } from '../src/components/DatePickerModal';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { formatClassLabel, formatLocalDateStr, getRoomLabel, getSubjectDisplay } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const normalizeStatus = (s) => String(s || 'pending').toLowerCase();

const getInitials = (name = '') => {
  const cleaned = name
    .replace(/^(श्री\.|श्रीम\.|डॉ\.|प्रा\.|सौ\.|Mr\.|Mrs\.|Ms\.|Dr\.)\s*/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
};

const STATUS_META = {
  pending: { bg: colors.amberLight, text: '#b45309', bar: '#d97706', mr: 'प्रलंबित', en: 'Pending' },
  assigned: { bg: colors.primaryLight, text: colors.primaryDark, bar: colors.primary, mr: 'नेमलेले', en: 'Assigned' },
  accepted: { bg: colors.skyLight, text: colors.sky, bar: colors.sky, mr: 'स्वीकारले', en: 'Accepted' },
  completed: { bg: colors.accentLight, text: '#047857', bar: '#059669', mr: 'पूर्ण', en: 'Completed' }
};

export default function SubstitutionsScreen() {
  const { user, isPrincipal } = useAuth();
  const { t, isMarathi } = useLanguage();
  const router = useRouter();

  const ownTeacherId =
    (typeof user?.teacherId === 'object' ? user?.teacherId?._id : user?.teacherId) || null;

  const todayStr = formatLocalDateStr();
  const [items, setItems] = useState([]);
  const [selectedDate, setSelectedDate] = useState(''); // '' = all dates, 'YYYY-MM-DD' = specific date
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [expandedGroups, setExpandedGroups] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Smart candidate assignment modal
  const [activeSub, setActiveSub] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [assigningId, setAssigningId] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [canceling, setCanceling] = useState(false);
  const [statusBusyKey, setStatusBusyKey] = useState(null);
  const [statusModal, setStatusModal] = useState({
    visible: false,
    phase: 'processing', // 'processing' | 'success'
    action: 'accepted',
    label: ''
  });

  const fetchSubs = useCallback(async () => {
    try {
      // Teachers must ONLY see substitutions assigned specifically to them
      if (!isPrincipal && !ownTeacherId) {
        setItems([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }
      const url = isPrincipal
        ? '/substitutions'
        : `/substitutions?teacherId=${encodeURIComponent(ownTeacherId)}`;
      const res = await api.get(url);
      if (res.data?.success) {
        const list = res.data.data || [];
        if (isPrincipal) {
          setItems(list);
        } else {
          // Strict client-side guard: only classes where THIS teacher is the substitute
          const mine = list.filter((s) => {
            const subId =
              typeof s.substituteTeacherId === 'object'
                ? s.substituteTeacherId?._id
                : s.substituteTeacherId;
            return subId && String(subId) === String(ownTeacherId);
          });
          setItems(mine);
        }
      }
    } catch (err) {
      console.warn('Substitutions error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isPrincipal, ownTeacherId]);

  useEffect(() => {
    fetchSubs();
  }, [fetchSubs]);

  const shiftDate = (days) => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date(`${todayStr}T00:00:00`);
    base.setDate(base.getDate() + days);
    setSelectedDate(formatLocalDateStr(base));
  };

  const dateScopedItems = useMemo(() => {
    if (!selectedDate) return items;
    return items.filter((s) => String(s.date || '').slice(0, 10) === selectedDate);
  }, [items, selectedDate]);

  const counts = useMemo(() => {
    let pending = 0;
    let assigned = 0;
    let completed = 0;
    dateScopedItems.forEach((s) => {
      const st = normalizeStatus(s.status);
      if (st === 'completed') completed += 1;
      else if (st === 'assigned' || st === 'accepted') assigned += 1;
      else pending += 1;
    });
    return { all: dateScopedItems.length, pending, assigned, completed };
  }, [dateScopedItems]);

  const filtered = useMemo(() => {
    if (filter === 'all') return dateScopedItems;
    if (filter === 'assigned') {
      return dateScopedItems.filter((s) => ['assigned', 'accepted'].includes(normalizeStatus(s.status)));
    }
    return dateScopedItems.filter((s) => normalizeStatus(s.status) === filter);
  }, [dateScopedItems, filter]);

  const groupedByTeacher = useMemo(() => {
    const map = new Map();
    filtered.forEach((sub) => {
      const tid =
        typeof sub.originalTeacherId === 'object'
          ? sub.originalTeacherId?._id
          : sub.originalTeacherId;
      const tName = sub.originalTeacherId?.name || t('अज्ञात शिक्षक', 'Unknown Teacher');
      const dateKey = (sub.date || '').slice(0, 10) || 'no-date';
      const groupKey = `${tid || tName}__${dateKey}`;

      if (!map.has(groupKey)) {
        map.set(groupKey, {
          key: groupKey,
          teacherId: tid,
          teacherName: tName,
          date: dateKey,
          periods: [],
          pending: 0,
          assigned: 0,
          completed: 0
        });
      }
      const grp = map.get(groupKey);
      grp.periods.push(sub);
      const st = normalizeStatus(sub.status);
      if (st === 'completed') grp.completed += 1;
      else if (st === 'assigned' || st === 'accepted') grp.assigned += 1;
      else grp.pending += 1;
    });

    const groups = Array.from(map.values());
    groups.forEach((g) => g.periods.sort((a, b) => Number(a.periodNumber) - Number(b.periodNumber)));
    return groups;
  }, [filtered, t]);

  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openAssignModal = async (sub) => {
    setActiveSub(sub);
    setCandidates([]);
    setLoadingCandidates(true);
    try {
      const classId = sub.classId?._id || sub.classId;
      const subjectId = sub.subjectId?._id || sub.subjectId;
      const absentTeacherId = sub.originalTeacherId?._id || sub.originalTeacherId;
      const res = await api.get(
        `/substitutions/candidates?date=${encodeURIComponent(sub.date)}&periodNumber=${
          sub.periodNumber
        }&classId=${classId}&subjectId=${subjectId}&absentTeacherId=${absentTeacherId || ''}`
      );
      if (res.data?.success) {
        setCandidates(res.data.data || []);
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to load candidates');
    } finally {
      setLoadingCandidates(false);
    }
  };

  const handleAssign = async (candidate) => {
    if (!activeSub) return;
    const teacherId = candidate.teacher?._id || candidate._id || candidate.teacherId;
    const teacherName = candidate.teacher?.name || candidate.name || t('शिक्षक', 'Teacher');

    setAssigningId(teacherId);
    try {
      const res = await api.post('/substitutions/assign', {
        substitutionId: activeSub._id,
        substituteTeacherId: teacherId
      });
      if (res.data?.success) {
        setActiveSub(null);
        fetchSubs();
        Alert.alert(
          t('यशस्वी!', 'Assigned!'),
          `${teacherName} ${t('यांची बदली शिक्षक म्हणून नेमणूक झाली.', 'has been assigned as substitute.')}`
        );
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Conflict / Error'), err.response?.data?.message || 'Assignment failed');
    } finally {
      setAssigningId(null);
    }
  };

  const handleStatus = async (subOrId, status) => {
    const id = typeof subOrId === 'object' ? subOrId._id : subOrId;
    const pShort = isMarathi ? 'तास ' : 'P';
    const label =
      typeof subOrId === 'object'
        ? `${pShort}${subOrId.periodNumber} • ${formatClassLabel(subOrId.classId, isMarathi)}`
        : '';

    setStatusBusyKey(`${id}_${status}`);
    setStatusModal({
      visible: true,
      phase: 'processing',
      action: status,
      label
    });

    try {
      const res = await api.put(`/substitutions/${id}/status`, { status });
      if (res.data?.success) {
        await fetchSubs();
        setStatusModal({
          visible: true,
          phase: 'success',
          action: status,
          label
        });
      } else {
        setStatusModal((prev) => ({ ...prev, visible: false }));
      }
    } catch (err) {
      setStatusModal((prev) => ({ ...prev, visible: false }));
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Status update failed');
    } finally {
      setStatusBusyKey(null);
    }
  };

  const handleCancel = (id) => {
    setCancelTargetId(id);
  };

  const confirmCancel = async () => {
    if (!cancelTargetId) return;
    setCanceling(true);
    try {
      await api.delete(`/substitutions/${cancelTargetId}`);
      setItems((prev) => prev.filter((item) => item._id !== cancelTargetId));
      setCancelTargetId(null);
    } catch (err) {
      setCancelTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setCanceling(false);
    }
  };

  const shareAll = () => {
    const pShort = isMarathi ? 'तास ' : 'P';
    const lines = filtered.slice(0, 15).map((s) => {
      const cls = formatClassLabel(s.classId, isMarathi);
      const subj = getSubjectDisplay(s.subjectId, isMarathi, '-');
      const subT = s.substituteTeacherId?.name || t('प्रलंबित', 'Pending');
      return `• ${pShort}${s.periodNumber} ${cls} (${subj}) → ${subT}`;
    });
    shareOnWhatsApp(`🔄 *${t('पर्यायी तास नियोजन', 'Substitutions')}*\n${lines.join('\n') || t('कोणतीही नोंद नाही', 'No entries')}`);
  };

  const shareOne = (s) => {
    const pShort = isMarathi ? 'तास ' : 'P';
    const cls = formatClassLabel(s.classId, isMarathi);
    const subj = getSubjectDisplay(s.subjectId, isMarathi, '-');
    shareOnWhatsApp(
      `🔄 *${t('पर्यायी तास सूचना', 'Substitution Notice')}*\n` +
        `${t('तारीख', 'Date')}: ${(s.date || '').slice(0, 10)} • ${pShort}${s.periodNumber}\n` +
        `${t('वर्ग', 'Class')}: ${cls} • ${t('विषय', 'Subject')}: ${subj}\n` +
        `${t('गैरहजर', 'Absent')}: ${s.originalTeacherId?.name || '-'}\n` +
        `${t('बदली शिक्षक', 'Substitute')}: *${s.substituteTeacherId?.name || t('प्रलंबित', 'Pending')}*`
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('पर्यायी तास नियोजन', 'Substitutions Center')}
        subtitle={
          isPrincipal
            ? t('स्वयंचलित मुक्त शिक्षक शिफारसींसह', 'Smart free-teacher assignment')
            : t('आपल्याला नेमलेले बदली तास', 'Assigned relief classes')
        }
        right={
          <Pressable onPress={shareAll} style={styles.shareBtn}>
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
              fetchSubs();
            }}
          />
        }
      >
        {/* Date Filter Bar */}
        <View style={styles.dateBar}>
          <Pressable onPress={() => shiftDate(-1)} style={styles.dateArrowBtn}>
            <ChevronLeft size={16} color={colors.slate700} />
          </Pressable>
          <Pressable onPress={() => setDatePickerOpen(true)} style={styles.dateCenterBtn}>
            <Calendar size={14} color={colors.primary} />
            <Text style={styles.dateCenterTxt}>
              {selectedDate
                ? `${selectedDate}${selectedDate === todayStr ? ` • ${t('आज', 'Today')}` : ''}`
                : t('सर्व तारखा (निवडा)', 'All Dates (Select)')}
            </Text>
          </Pressable>
          <Pressable onPress={() => shiftDate(1)} style={styles.dateArrowBtn}>
            <ChevronRight size={16} color={colors.slate700} />
          </Pressable>
          {selectedDate ? (
            <Pressable onPress={() => setSelectedDate('')} style={styles.dateClearBtn}>
              <Text style={styles.dateClearTxt}>{t('सर्व', 'All')}</Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => setSelectedDate(todayStr)} style={styles.dateTodayBtn}>
              <Text style={styles.dateTodayTxt}>{t('आज', 'Today')}</Text>
            </Pressable>
          )}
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
            <View style={[styles.summaryDot, { backgroundColor: '#4f46e5' }]} />
            <Text style={styles.summaryVal}>{counts.assigned}</Text>
            <Text style={styles.summaryLbl}>{t('नेमलेले', 'Assigned')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.summaryVal}>{counts.completed}</Text>
            <Text style={styles.summaryLbl}>{t('पूर्ण', 'Done')}</Text>
          </View>
        </View>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {[
            { key: 'all', label: `${t('सर्व', 'All')} (${counts.all})` },
            { key: 'pending', label: `${t('प्रलंबित', 'Pending')} (${counts.pending})` },
            { key: 'assigned', label: `${t('नेमलेले', 'Assigned')} (${counts.assigned})` },
            { key: 'completed', label: `${t('पूर्ण', 'Done')} (${counts.completed})` }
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
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Repeat size={36} color={colors.primary} />
            <Text style={styles.emptyTitle}>
              {t('सध्या कोणतेही पर्यायी तास तिकीट नाही', 'No substitution tickets yet')}
            </Text>
            <View style={styles.howBox}>
              <Info size={14} color={colors.primary} style={{ marginTop: 2 }} />
              <Text style={styles.howText}>
                {t(
                  'रजा अर्ज मंजूर केल्यावर किंवा गैरहजेरी नोंदवल्यावर त्या शिक्षकाच्या सर्व तासिकांची बदली तिकिटे येथे आपोआप तयार होतात.',
                  'When a Principal approves a leave request, substitution tickets for all affected periods are automatically generated here.'
                )}
              </Text>
            </View>
          </View>
        ) : isPrincipal ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.groupHint}>
              {t('नियोजन करण्यासाठी शिक्षकाच्या नावावर क्लिक करा', 'Tap a teacher to open their periods & assign substitutes')}
            </Text>
            <View style={styles.groupListCard}>
              {groupedByTeacher.map((group, idx) => {
                const hasPending = group.pending > 0;
                return (
                  <Pressable
                    key={group.key}
                    onPress={() =>
                      router.push({
                        pathname: '/substitution-detail',
                        params: {
                          teacherId: String(group.teacherId || ''),
                          teacherName: group.teacherName,
                          date: group.date
                        }
                      })
                    }
                    style={({ pressed }) => [
                      styles.groupHeader,
                      idx !== groupedByTeacher.length - 1 && styles.groupDivider,
                      pressed && { backgroundColor: '#f8fafc' }
                    ]}
                  >
                    <View style={styles.groupAvatar}>
                      <User size={18} color={hasPending ? '#b45309' : colors.slate500} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.groupName} numberOfLines={1}>{group.teacherName}</Text>
                      <Text style={styles.groupSub} numberOfLines={1}>
                        {group.date}  •  {group.periods.length} {t('तास', 'periods')}
                        {group.assigned > 0 ? `  •  ${group.assigned} ${t('नेमलेले', 'assigned')}` : ''}
                        {group.completed > 0 ? `  •  ${group.completed} ${t('पूर्ण', 'done')}` : ''}
                      </Text>
                    </View>
                    {hasPending ? (
                      <View style={[styles.miniBadge, { backgroundColor: '#fef3c7' }]}>
                        <Text style={[styles.miniBadgeTxt, { color: '#92400e' }]}>
                          {group.pending} {t('बाकी', 'left')}
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.miniBadge, { backgroundColor: '#ecfdf5' }]}>
                        <Text style={[styles.miniBadgeTxt, { color: '#047857' }]}>
                          {t('पूर्ण', 'Done')}
                        </Text>
                      </View>
                    )}
                    <ChevronRight size={17} color={colors.slate400} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((sub) => {
              const stKey = normalizeStatus(sub.status);
              const meta = STATUS_META[stKey] || STATUS_META.pending;
              const cls = formatClassLabel(sub.classId, isMarathi);
              const subj = getSubjectDisplay(sub.subjectId, isMarathi, t('विषय', 'Subject'));
              const roomStr = getRoomLabel(sub.classId?.roomNumber, isMarathi);

              return (
                <View key={sub._id} style={styles.card}>
                  <View style={[styles.stripe, { backgroundColor: meta.bar }]} />

                  <View style={styles.topRow}>
                    <View style={styles.periodPill}>
                      <Text style={styles.periodTxt}>
                        {isMarathi ? `तास ${sub.periodNumber}` : `P${sub.periodNumber}`}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title} numberOfLines={1}>
                        {cls} • {subj}
                      </Text>
                      <View style={styles.dateRow}>
                        <Calendar size={11} color={colors.slate400} />
                        <Text style={styles.meta}>{(sub.date || '').slice(0, 10)}</Text>
                        {roomStr ? <Text style={styles.meta}>• {roomStr}</Text> : null}
                      </View>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                      <Text style={[styles.statusTxt, { color: meta.text }]}>
                        {isMarathi ? meta.mr : meta.en}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoGrid}>
                    <View style={styles.infoCell}>
                      <Text style={styles.infoLbl}>{t('गैरहजर शिक्षक', 'Absent Teacher')}</Text>
                      <Text style={styles.infoVal} numberOfLines={1}>
                        {sub.originalTeacherId?.name || '-'}
                      </Text>
                    </View>
                    <View style={styles.infoCell}>
                      <Text style={styles.infoLbl}>{t('बदली शिक्षक', 'Substitute')}</Text>
                      <Text
                        style={[styles.infoVal, { color: sub.substituteTeacherId ? colors.primary : '#b45309' }]}
                        numberOfLines={1}
                      >
                        {sub.substituteTeacherId?.name || t('नियुक्त करा', 'Unassigned')}
                      </Text>
                    </View>
                  </View>

                  {/* Action Bar */}
                  <View style={styles.actionRow}>
                    {stKey === 'assigned' ? (
                      <Pressable
                        disabled={!!statusBusyKey}
                        onPress={() => handleStatus(sub, 'accepted')}
                        style={({ pressed }) => [
                          styles.primaryAct,
                          { flex: 1, backgroundColor: colors.sky },
                          statusBusyKey && { opacity: 0.7 },
                          pressed && { opacity: 0.9 }
                        ]}
                      >
                        {statusBusyKey === `${sub._id}_accepted` ? (
                          <>
                            <ActivityIndicator size="small" color={colors.white} />
                            <Text style={styles.primaryActTxt}>{t('प्रक्रिया सुरू...', 'Processing...')}</Text>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={14} color={colors.white} />
                            <Text style={styles.primaryActTxt}>{t('स्वीकारा', 'Accept')}</Text>
                          </>
                        )}
                      </Pressable>
                    ) : null}
                    {stKey === 'accepted' ? (
                      <View style={styles.acceptedChip}>
                        <CheckCircle2 size={14} color="#059669" />
                        <Text style={styles.acceptedChipTxt}>{t('स्वीकारले', 'Accepted')}</Text>
                      </View>
                    ) : null}
                    {stKey === 'assigned' || stKey === 'accepted' ? (
                      <Pressable
                        disabled={!!statusBusyKey}
                        onPress={() => handleStatus(sub, 'completed')}
                        style={({ pressed }) => [
                          styles.primaryAct,
                          { flex: 1, backgroundColor: '#059669' },
                          statusBusyKey && { opacity: 0.7 },
                          pressed && { opacity: 0.9 }
                        ]}
                      >
                        {statusBusyKey === `${sub._id}_completed` ? (
                          <>
                            <ActivityIndicator size="small" color={colors.white} />
                            <Text style={styles.primaryActTxt}>{t('प्रक्रिया सुरू...', 'Processing...')}</Text>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={14} color={colors.white} />
                            <Text style={styles.primaryActTxt}>{t('पूर्ण नोंदवा', 'Complete')}</Text>
                          </>
                        )}
                      </Pressable>
                    ) : null}
                    <Pressable onPress={() => shareOne(sub)} style={styles.iconAct}>
                      <Share2 size={15} color="#059669" />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Smart Candidate Picker Modal */}
      <Modal visible={!!activeSub} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={16} color={colors.primary} />
                  <Text style={styles.modalTitle}>{t('मुक्त शिक्षक शिफारसी', 'Smart Substitute Picker')}</Text>
                </View>
                {activeSub ? (
                  <Text style={styles.modalSub}>
                    {isMarathi ? `तास ${activeSub.periodNumber}` : `P${activeSub.periodNumber}`} •{' '}
                    {formatClassLabel(activeSub.classId, isMarathi)} •{' '}
                    {getSubjectDisplay(activeSub.subjectId, isMarathi, '-')}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setActiveSub(null)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 390 }} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {loadingCandidates ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 36 }} />
              ) : candidates.length === 0 ? (
                <Text style={styles.noCand}>
                  {t('या तासिकेसाठी सध्या कोणताही मुक्त शिक्षक उपलब्ध नाही.', 'No free teachers available for this period.')}
                </Text>
              ) : (
                candidates.map((cand, idx) => {
                  const teacher = cand.teacher || cand;
                  const tid = teacher._id || cand.teacherId;
                  const busy = assigningId === tid;
                  return (
                    <Pressable
                      key={tid || idx}
                      disabled={busy}
                      onPress={() => handleAssign(cand)}
                      style={({ pressed }) => [styles.candRow, pressed && { backgroundColor: colors.primaryLight }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.candName}>{teacher.name}</Text>
                        <Text style={styles.candMeta}>
                          {cand.isSameSubject ? t('✓ समान विषय शिक्षक', '✓ Same subject match') : t('मुक्त तासिका', 'Free period')}
                          {typeof cand.todayLoad === 'number' ? ` • ${t('आजचे तास:', 'Load:')} ${cand.todayLoad}` : ''}
                        </Text>
                      </View>
                      <View style={styles.assignPill}>
                        {busy ? (
                          <ActivityIndicator size="small" color={colors.white} />
                        ) : (
                          <Text style={styles.assignPillTxt}>{t('नेमा', 'Assign')}</Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Designed Processing -> Accepted / Completed Modal */}
      <Modal
        visible={statusModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (statusModal.phase === 'success') {
            setStatusModal((prev) => ({ ...prev, visible: false }));
          }
        }}
      >
        <View style={styles.feedbackBg}>
          <View style={styles.feedbackCard}>
            {statusModal.phase === 'processing' ? (
              <>
                <View style={styles.feedbackSpinnerRing}>
                  <ActivityIndicator size="large" color={colors.primary} />
                </View>
                <Text style={styles.feedbackTitle}>
                  {t('प्रक्रिया सुरू आहे...', 'Processing...')}
                </Text>
                <Text style={styles.feedbackSub}>
                  {statusModal.action === 'accepted'
                    ? t('बदली तास स्वीकारला जात आहे, कृपया थांबा.', 'Accepting substitution class, please wait.')
                    : t('तास पूर्ण नोंदवला जात आहे, कृपया थांबा.', 'Marking class as completed, please wait.')}
                </Text>
                {statusModal.label ? (
                  <View style={styles.feedbackPill}>
                    <Text style={styles.feedbackPillTxt}>{statusModal.label}</Text>
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <View style={styles.feedbackSuccessOuter}>
                  <View style={styles.feedbackSuccessInner}>
                    <CheckCircle2 size={34} color="#059669" strokeWidth={2.4} />
                  </View>
                </View>
                <Text style={styles.feedbackSuccessTitle}>
                  {statusModal.action === 'accepted'
                    ? t('स्वीकारले!', 'Accepted!')
                    : t('पूर्ण झाले!', 'Completed!')}
                </Text>
                <Text style={styles.feedbackSub}>
                  {statusModal.action === 'accepted'
                    ? t(
                        'आपण हा बदली तास यशस्वीरित्या स्वीकारला आहे.',
                        'You have accepted this substitution class successfully.'
                      )
                    : t(
                        'हा बदली तास यशस्वीरित्या पूर्ण म्हणून नोंदवला आहे.',
                        'This substitution class has been marked as completed.'
                      )}
                </Text>
                {statusModal.label ? (
                  <View style={styles.feedbackSuccessPill}>
                    <CheckCircle2 size={13} color="#047857" />
                    <Text style={styles.feedbackSuccessPillTxt}>{statusModal.label}</Text>
                  </View>
                ) : null}
                <Pressable
                  onPress={() => setStatusModal((prev) => ({ ...prev, visible: false }))}
                  style={({ pressed }) => [styles.feedbackOkBtn, pressed && { opacity: 0.9 }]}
                >
                  <Text style={styles.feedbackOkTxt}>{t('ठीक आहे', 'Done')}</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={datePickerOpen}
        value={selectedDate || todayStr}
        onSelect={(d) => {
          setSelectedDate(d);
          setDatePickerOpen(false);
        }}
        onClose={() => setDatePickerOpen(false)}
      />

      <ConfirmModal
        visible={!!cancelTargetId}
        variant="danger"
        title={t('तिकीट रद्द करायचे?', 'Cancel substitution?')}
        message={t('हे बदली तासाचे तिकीट कायमचे काढून टाकले जाईल.', 'This substitution ticket will be permanently deleted.')}
        cancelText={t('नाही', 'Keep')}
        confirmText={t('रद्द करा', 'Delete')}
        loading={canceling}
        onCancel={() => setCancelTargetId(null)}
        onConfirm={confirmCancel}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  shareBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  container: { padding: 14, paddingBottom: 32 },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10
  },
  dateArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center'
  },
  dateCenterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10
  },
  dateCenterTxt: { fontSize: 12.5, fontWeight: '800', color: colors.slate900 },
  dateClearBtn: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center'
  },
  dateClearTxt: { fontSize: 11.5, fontWeight: '800', color: colors.slate700 },
  dateTodayBtn: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center'
  },
  dateTodayTxt: { fontSize: 11.5, fontWeight: '800', color: colors.primaryDark },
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
  filterRow: { gap: 7, marginBottom: 12 },
  chip: { paddingHorizontal: 13, paddingVertical: 6.5, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: '#e2e8f0' },
  chipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  chipTxt: { fontSize: 11.5, fontWeight: '700', color: colors.slate600 },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 26,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 10
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: colors.slate900, textAlign: 'center' },
  howBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 4
  },
  howText: { flex: 1, fontSize: 12, color: colors.primaryDark, lineHeight: 17 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 14,
    paddingLeft: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  groupHint: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginLeft: 2 },
  groupListCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden'
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
    paddingHorizontal: 13
  },
  groupDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  groupAvatar: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  groupName: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  groupSub: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginTop: 2 },
  miniBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  miniBadgeTxt: { fontSize: 10.5, fontWeight: '800' },
  groupBody: { borderTopWidth: 1, borderTopColor: '#e2e8f0', backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 6 },
  nestedCard: { paddingVertical: 11 },
  nestedDivider: { borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  periodPill: { minWidth: 48, paddingHorizontal: 8, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  periodTxt: { fontSize: 12, fontWeight: '900', color: colors.primary },
  title: { fontSize: 14.5, fontWeight: '900', color: colors.slate900 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'wrap' },
  meta: { fontSize: 11, color: colors.slate500, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusTxt: { fontSize: 10.5, fontWeight: '800' },
  infoGrid: { flexDirection: 'row', gap: 10, marginTop: 12, backgroundColor: colors.slate50, borderRadius: 12, padding: 10 },
  infoCell: { flex: 1 },
  infoLbl: { fontSize: 10, fontWeight: '700', color: colors.slate400, marginBottom: 2 },
  infoVal: { fontSize: 12.5, fontWeight: '800', color: colors.slate800 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10, alignItems: 'center' },
  primaryAct: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 11,
    paddingVertical: 10,
    paddingHorizontal: 12
  },
  primaryActTxt: { fontSize: 12.5, fontWeight: '800', color: colors.white },
  iconAct: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  modalTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900 },
  modalSub: { fontSize: 12, fontWeight: '600', color: colors.slate500, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  noCand: { textAlign: 'center', color: colors.slate500, fontWeight: '600', paddingVertical: 30 },
  candRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: colors.slate50
  },
  candName: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  candMeta: { fontSize: 11.5, color: '#047857', fontWeight: '600', marginTop: 2 },
  assignPill: { backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  assignPillTxt: { fontSize: 12, fontWeight: '800', color: colors.white },

  acceptedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9
  },
  acceptedChipTxt: { fontSize: 12, fontWeight: '800', color: '#047857' },

  /* Designed Processing -> Success Modal */
  feedbackBg: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  feedbackCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 10,
    shadowColor: '#0f172a',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 }
  },
  feedbackSpinnerRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#eef2ff',
    borderWidth: 1.5,
    borderColor: '#c7d2fe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  feedbackSuccessOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  feedbackSuccessInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#d1fae5',
    borderWidth: 1.5,
    borderColor: '#6ee7b7',
    alignItems: 'center',
    justifyContent: 'center'
  },
  feedbackTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900, textAlign: 'center' },
  feedbackSuccessTitle: { fontSize: 20, fontWeight: '900', color: '#047857', textAlign: 'center' },
  feedbackSub: { fontSize: 13, fontWeight: '600', color: colors.slate600, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  feedbackPill: {
    backgroundColor: '#f1f5f9',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 12
  },
  feedbackPillTxt: { fontSize: 12, fontWeight: '800', color: colors.slate700 },
  feedbackSuccessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 12
  },
  feedbackSuccessPillTxt: { fontSize: 12, fontWeight: '800', color: '#047857' },
  feedbackOkBtn: {
    width: '100%',
    backgroundColor: '#059669',
    borderRadius: 13,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 18
  },
  feedbackOkTxt: { fontSize: 14, fontWeight: '900', color: colors.white }
});

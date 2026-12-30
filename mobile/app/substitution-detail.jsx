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
import { useLocalSearchParams } from 'expo-router';
import {
  Repeat,
  CheckCircle2,
  Clock,
  Share2,
  Calendar,
  UserPlus,
  Trash2,
  Sparkles,
  X,
  Award,
  AlertCircle
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { formatClassLabel, getRoomLabel, getSubjectDisplay } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const normalizeStatus = (s) => String(s || 'pending').toLowerCase();

const STATUS_META = {
  pending: { bg: '#fef3c7', text: '#92400e', dot: '#d97706', mr: 'प्रलंबित', en: 'Pending' },
  assigned: { bg: '#eef2ff', text: '#4338ca', dot: '#4f46e5', mr: 'नेमलेले', en: 'Assigned' },
  accepted: { bg: '#e0f2fe', text: '#0369a1', dot: '#0284c7', mr: 'स्वीकारले', en: 'Accepted' },
  completed: { bg: '#ecfdf5', text: '#047857', dot: '#059669', mr: 'पूर्ण', en: 'Completed' }
};

const getEfficiencyStyle = (pct) => {
  if (pct >= 80) return { color: '#059669', bg: '#ecfdf5', border: '#a7f3d0', mr: 'उत्कृष्ट', en: 'Excellent' };
  if (pct >= 60) return { color: '#4f46e5', bg: '#eef2ff', border: '#c7d2fe', mr: 'चांगला', en: 'Good' };
  return { color: '#d97706', bg: '#fffbeb', border: '#fde68a', mr: 'सामान्य', en: 'Fair' };
};

const translateReason = (text, isMarathi) => {
  if (!isMarathi || !text) return text || '';
  const s = String(text);
  let m;
  if ((m = s.match(/^Free during Period (\d+)/i))) {
    return `तास ${m[1]} मध्ये मोकळे`;
  }
  if ((m = s.match(/^Specialist in (.+)/i))) {
    return `${m[1]} विषयाचे तज्ञ`;
  }
  if ((m = s.match(/^Different subject specialization \((.+)\)/i))) {
    return `इतर विषय (${m[1]})`;
  }
  if ((m = s.match(/^Experienced with Grade (.+)/i))) {
    return `इयत्ता ${m[1]} चा अनुभव`;
  }
  if ((m = s.match(/^Low workload today \((\d+) of (\d+) periods\)/i))) {
    return `कमी कार्यभार (आज ${m[1]}/${m[2]} तास)`;
  }
  if ((m = s.match(/^Moderate workload today \((\d+) of (\d+) periods\)/i))) {
    return `मध्यम कार्यभार (आज ${m[1]}/${m[2]} तास)`;
  }
  if ((m = s.match(/^Heavy workload today \((\d+) of (\d+) periods\)/i))) {
    return `जास्त कार्यभार (आज ${m[1]}/${m[2]} तास)`;
  }
  return s;
};

export default function SubstitutionDetailScreen() {
  const params = useLocalSearchParams();
  const teacherId = params.teacherId ? String(params.teacherId) : '';
  const teacherName = params.teacherName ? String(params.teacherName) : '';
  const dateParam = params.date ? String(params.date) : '';

  const { t, isMarathi } = useLanguage();

  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Smart substitute picker modal
  const [activeSub, setActiveSub] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [assigningId, setAssigningId] = useState(null);

  // Delete confirmation
  const [cancelTargetId, setCancelTargetId] = useState(null);
  const [canceling, setCanceling] = useState(false);

  const fetchPeriods = useCallback(async () => {
    if (!teacherId) {
      setLoading(false);
      return;
    }
    try {
      const qs = new URLSearchParams();
      qs.set('teacherId', teacherId);
      if (dateParam && dateParam !== 'no-date') qs.set('date', dateParam);
      const res = await api.get(`/substitutions?${qs.toString()}`);
      if (res.data?.success) {
        const list = (res.data.data || []).filter((s) => {
          const origId =
            typeof s.originalTeacherId === 'object'
              ? s.originalTeacherId?._id
              : s.originalTeacherId;
          return String(origId) === String(teacherId);
        });
        list.sort((a, b) => Number(a.periodNumber) - Number(b.periodNumber));
        setPeriods(list);
      }
    } catch (err) {
      console.warn('Substitution detail fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [teacherId, dateParam]);

  useEffect(() => {
    fetchPeriods();
  }, [fetchPeriods]);

  const counts = useMemo(() => {
    let pending = 0;
    let assigned = 0;
    let completed = 0;
    periods.forEach((s) => {
      const st = normalizeStatus(s.status);
      if (st === 'completed') completed += 1;
      else if (st === 'assigned' || st === 'accepted') assigned += 1;
      else pending += 1;
    });
    return { pending, assigned, completed };
  }, [periods]);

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
    const candTeacherId = candidate.teacher?._id || candidate._id || candidate.teacherId;
    const candName = candidate.teacher?.name || candidate.name || t('शिक्षक', 'Teacher');

    setAssigningId(candTeacherId);
    try {
      const res = await api.post('/substitutions/assign', {
        substitutionId: activeSub._id,
        substituteTeacherId: candTeacherId
      });
      if (res.data?.success) {
        setActiveSub(null);
        fetchPeriods();
        Alert.alert(
          t('यशस्वी!', 'Assigned!'),
          `${candName} ${t('यांची बदली शिक्षक म्हणून नेमणूक झाली.', 'has been assigned as substitute.')}`
        );
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Conflict / Error'), err.response?.data?.message || 'Assignment failed');
    } finally {
      setAssigningId(null);
    }
  };

  const confirmCancel = async () => {
    if (!cancelTargetId) return;
    setCanceling(true);
    try {
      await api.delete(`/substitutions/${cancelTargetId}`);
      setPeriods((prev) => prev.filter((item) => item._id !== cancelTargetId));
      setCancelTargetId(null);
    } catch (err) {
      setCancelTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setCanceling(false);
    }
  };

  const shareTeacherPlan = () => {
    const pShort = isMarathi ? 'तास ' : 'P';
    const lines = periods.map((s) => {
      const cls = formatClassLabel(s.classId, isMarathi);
      const subj = getSubjectDisplay(s.subjectId, isMarathi, '-');
      const subT = s.substituteTeacherId?.name || t('प्रलंबित', 'Pending');
      return `• ${pShort}${s.periodNumber}: ${cls} (${subj}) → *${subT}*`;
    });
    shareOnWhatsApp(
      `🔄 *${t('पर्यायी तास नियोजन', 'Substitution Plan')}*\n` +
        `${t('गैरहजर शिक्षक', 'Absent Teacher')}: ${teacherName || '-'}\n` +
        `${t('तारीख', 'Date')}: ${dateParam || '-'}\n\n` +
        (lines.join('\n') || t('कोणतीही नोंद नाही', 'No entries'))
    );
  };

  const shareOne = (s) => {
    const pShort = isMarathi ? 'तास ' : 'P';
    const cls = formatClassLabel(s.classId, isMarathi);
    const subj = getSubjectDisplay(s.subjectId, isMarathi, '-');
    shareOnWhatsApp(
      `🔄 *${t('पर्यायी तास सूचना', 'Substitution Notice')}*\n` +
        `${t('तारीख', 'Date')}: ${(s.date || '').slice(0, 10)} • ${pShort}${s.periodNumber}\n` +
        `${t('वर्ग', 'Class')}: ${cls} • ${t('विषय', 'Subject')}: ${subj}\n` +
        `${t('गैरहजर', 'Absent')}: ${teacherName || s.originalTeacherId?.name || '-'}\n` +
        `${t('बदली शिक्षक', 'Substitute')}: *${s.substituteTeacherId?.name || t('प्रलंबित', 'Pending')}*`
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={teacherName || t('पर्यायी तास तपशील', 'Teacher Substitutions')}
        subtitle={`${dateParam && dateParam !== 'no-date' ? dateParam : ''} • ${periods.length} ${t('तासिका', 'periods')}`}
        right={
          <Pressable onPress={shareTeacherPlan} style={styles.shareBtn} hitSlop={6}>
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
              fetchPeriods();
            }}
          />
        }
      >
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

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : periods.length === 0 ? (
          <View style={styles.emptyCard}>
            <Repeat size={32} color={colors.slate400} />
            <Text style={styles.emptyTitle}>
              {t('कोणतीही प्रलंबित तासिका नाही', 'No substitution periods found')}
            </Text>
          </View>
        ) : (
          <View style={styles.listCard}>
            {periods.map((sub, idx) => {
              const stKey = normalizeStatus(sub.status);
              const meta = STATUS_META[stKey] || STATUS_META.pending;
              const cls = formatClassLabel(sub.classId, isMarathi);
              const subj = getSubjectDisplay(sub.subjectId, isMarathi, t('विषय', 'Subject'));
              const roomStr = getRoomLabel(sub.classId?.roomNumber, isMarathi);
              const isAssigned = !!sub.substituteTeacherId;

              return (
                <View
                  key={sub._id}
                  style={[
                    styles.rowItem,
                    idx !== periods.length - 1 && styles.rowDivider
                  ]}
                >
                  {/* Period Badge */}
                  <View style={styles.periodPill}>
                    <Text style={styles.periodTxt}>
                      {isMarathi ? `तास ${sub.periodNumber}` : `P${sub.periodNumber}`}
                    </Text>
                  </View>

                  {/* Main Info */}
                  <View style={styles.rowBody}>
                    <View style={styles.rowTop}>
                      <Text style={styles.title} numberOfLines={1}>
                        {cls} • {subj}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: meta.dot }]} />
                        <Text style={[styles.statusTxt, { color: meta.text }]}>
                          {isMarathi ? meta.mr : meta.en}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.subLine} numberOfLines={1}>
                      {isAssigned
                        ? sub.substituteTeacherId.name
                        : t('बदली शिक्षक निवडणे बाकी', 'Needs substitute')}
                      {roomStr ? `  •  ${roomStr}` : ''}
                    </Text>

                    <View style={styles.rowActions}>
                      <Pressable
                        onPress={() => openAssignModal(sub)}
                        style={({ pressed }) => [
                          isAssigned ? styles.actOutline : styles.actPrimary,
                          pressed && { opacity: 0.85 }
                        ]}
                      >
                        <UserPlus size={12} color={isAssigned ? colors.primary : colors.white} />
                        <Text style={isAssigned ? styles.actOutlineTxt : styles.actPrimaryTxt}>
                          {isAssigned
                            ? t('शिक्षक बदला', 'Change')
                            : t('शिक्षक निवडा', 'Assign')}
                        </Text>
                      </Pressable>

                      <View style={styles.quietBtns}>
                        <Pressable onPress={() => shareOne(sub)} style={styles.quietBtn} hitSlop={6}>
                          <Share2 size={14} color={colors.slate500} />
                        </Pressable>
                        <Pressable
                          onPress={() => setCancelTargetId(sub._id)}
                          style={styles.quietBtn}
                          hitSlop={6}
                        >
                          <Trash2 size={14} color={colors.slate400} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Smart Substitute Picker Modal WITH Efficiency Score */}
      <Modal visible={!!activeSub} transparent animationType="slide" onRequestClose={() => setActiveSub(null)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={16} color={colors.primary} />
                  <Text style={styles.modalTitle}>
                    {t('शिक्षक पात्रता व शिफारसी', 'Teacher Efficiency & Match')}
                  </Text>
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

            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 10, paddingBottom: 14 }}>
              {loadingCandidates ? (
                <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 40 }} />
              ) : candidates.length === 0 ? (
                <Text style={styles.noCand}>
                  {t('या तासिकेसाठी सध्या कोणताही मुक्त शिक्षक उपलब्ध नाही.', 'No free teachers available for this period.')}
                </Text>
              ) : (
                candidates.map((cand, idx) => {
                  const teacher = cand.teacher || cand;
                  const tid = teacher._id || cand.teacherId;
                  const busy = assigningId === tid;
                  const pct = typeof cand.matchPercentage === 'number'
                    ? cand.matchPercentage
                    : Math.min(98, Math.max(30, Number(cand.score) || 50));
                  const eff = getEfficiencyStyle(pct);
                  const load = typeof cand.workloadToday === 'number' ? cand.workloadToday : cand.todayLoad;
                  const reasons = Array.isArray(cand.reasons) ? cand.reasons : [];

                  return (
                    <View
                      key={tid || idx}
                      style={[
                        styles.candCard,
                        cand.isBestMatch && styles.candCardBest
                      ]}
                    >
                      {cand.isBestMatch ? (
                        <View style={styles.bestTag}>
                          <Award size={11} color="#047857" />
                          <Text style={styles.bestTagTxt}>
                            {t('सर्वोत्तम पर्याय', 'Best Match')}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.candTopRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.candName} numberOfLines={1}>{teacher.name}</Text>
                          <Text style={styles.candLoad}>
                            {typeof load === 'number'
                              ? t(`आजचा कार्यभार: ${load}/8 तास`, `Workload today: ${load}/8 periods`)
                              : t('मुक्त तासिका', 'Free period')}
                          </Text>
                        </View>

                        {/* Efficiency % Badge */}
                        <View style={[styles.effBadge, { backgroundColor: eff.bg, borderColor: eff.border }]}>
                          <Text style={[styles.effPct, { color: eff.color }]}>{pct}%</Text>
                          <Text style={[styles.effLbl, { color: eff.color }]}>
                            {isMarathi ? eff.mr : eff.en}
                          </Text>
                        </View>
                      </View>

                      {/* Efficiency Progress Bar */}
                      <View style={styles.barTrack}>
                        <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: eff.color }]} />
                      </View>

                      {/* Reasons Breakdown */}
                      {reasons.length > 0 ? (
                        <View style={styles.reasonsBox}>
                          {reasons.map((r, rIdx) => (
                            <View key={rIdx} style={styles.reasonRow}>
                              {r.positive ? (
                                <CheckCircle2 size={12} color="#059669" />
                              ) : (
                                <AlertCircle size={12} color="#d97706" />
                              )}
                              <Text
                                style={[
                                  styles.reasonTxt,
                                  { color: r.positive ? colors.slate700 : '#b45309' }
                                ]}
                              >
                                {translateReason(r.text, isMarathi)}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      <Pressable
                        disabled={busy}
                        onPress={() => handleAssign(cand)}
                        style={({ pressed }) => [
                          styles.assignFullBtn,
                          { backgroundColor: cand.isBestMatch ? '#059669' : colors.primary },
                          pressed && { opacity: 0.9 }
                        ]}
                      >
                        {busy ? (
                          <ActivityIndicator size="small" color={colors.white} />
                        ) : (
                          <>
                            <UserPlus size={14} color={colors.white} />
                            <Text style={styles.assignFullTxt}>
                              {t(`या शिक्षकाला नेमा (${pct}% योग्य)`, `Assign Teacher (${pct}% match)`)}
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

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
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  shareBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  container: { padding: 14, paddingBottom: 32 },

  /* Compact Inline Summary Strip */
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 12
  },
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryVal: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  summaryLbl: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  summarySep: { width: 1, height: 18, backgroundColor: '#e2e8f0' },

  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 32,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 8
  },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.slate600 },

  /* Unified Compact List Card */
  listCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden'
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingHorizontal: 13,
    paddingVertical: 12
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  periodPill: {
    minWidth: 46,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 9,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1
  },
  periodTxt: { fontSize: 11.5, fontWeight: '900', color: colors.slate700 },
  rowBody: { flex: 1, minWidth: 0 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 14, fontWeight: '800', color: colors.slate900, flex: 1 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 999 },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusTxt: { fontSize: 10, fontWeight: '800' },
  subLine: { fontSize: 12, fontWeight: '600', color: colors.slate500, marginTop: 3 },
  rowActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 },
  actPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 8
  },
  actPrimaryTxt: { fontSize: 11.5, fontWeight: '800', color: colors.white },
  actOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8
  },
  actOutlineTxt: { fontSize: 11.5, fontWeight: '800', color: colors.primary },
  quietBtns: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quietBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center'
  },

  /* Smart Candidate Modal with Efficiency */
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.58)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '88%' },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  modalTitle: { fontSize: 16.5, fontWeight: '900', color: colors.slate900 },
  modalSub: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 2 },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  noCand: { textAlign: 'center', color: colors.slate500, fontWeight: '600', paddingVertical: 30 },
  candCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    padding: 12,
    elevation: 1
  },
  candCardBest: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4'
  },
  bestTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    marginBottom: 6
  },
  bestTagTxt: { fontSize: 10, fontWeight: '900', color: '#047857' },
  candTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  candName: { fontSize: 14.5, fontWeight: '900', color: colors.slate900 },
  candLoad: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginTop: 2 },
  effBadge: {
    minWidth: 64,
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 11,
    borderWidth: 1
  },
  effPct: { fontSize: 16, fontWeight: '900', lineHeight: 18 },
  effLbl: { fontSize: 9.5, fontWeight: '800', marginTop: 1 },
  barTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
    marginTop: 9
  },
  barFill: { height: '100%', borderRadius: 4 },
  reasonsBox: { marginTop: 8, gap: 4 },
  reasonRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reasonTxt: { fontSize: 11.5, fontWeight: '600', flex: 1 },
  assignFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    paddingVertical: 9.5,
    marginTop: 10
  },
  assignFullTxt: { fontSize: 12.5, fontWeight: '800', color: colors.white }
});

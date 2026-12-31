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
  Trophy,
  Calendar,
  Search,
  X,
  Share2,
  Trash2
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { formatLocalDateStr } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const COMMITTEE_COLORS = ['#c026d3', '#4f46e5', '#059669', '#d97706', '#0284c7', '#e11d48'];

export default function CommitteesScreen() {
  const { t } = useLanguage();

  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [committeeName, setCommitteeName] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchReports = useCallback(async () => {
    try {
      const res = await api.get('/committees');
      if (res.data?.success) setReports(res.data.data || []);
    } catch (err) {
      console.warn('Committees error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const committeeNames = useMemo(() => {
    const set = new Set();
    reports.forEach((r) => {
      if (r.committeeName) set.add(r.committeeName);
    });
    return Array.from(set);
  }, [reports]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (selectedFilter !== 'ALL' && r.committeeName !== selectedFilter) return false;
      if (!q) return true;
      return (
        String(r.committeeName || '').toLowerCase().includes(q) ||
        String(r.title || '').toLowerCase().includes(q) ||
        String(r.summary || '').toLowerCase().includes(q)
      );
    });
  }, [reports, selectedFilter, search]);

  const handleSave = async () => {
    if (!committeeName.trim() || !title.trim()) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया समितीचे नाव व शीर्षक भरा.', 'Please enter committee and title.'));
      return;
    }
    setSaving(true);
    try {
      await api.post('/committees', {
        committeeName: committeeName.trim(),
        title: title.trim(),
        summary: summary.trim(),
        date: formatLocalDateStr()
      });
      setModalOpen(false);
      setCommitteeName('');
      setTitle('');
      setSummary('');
      fetchReports();
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await api.delete(`/committees/${deleteTargetId}`);
      setReports((prev) => prev.filter((r) => r._id !== deleteTargetId));
      setDeleteTargetId(null);
    } catch (err) {
      setDeleteTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('क्रीडा व समित्या अहवाल', 'Sports & Committees')}
        subtitle={`${reports.length} ${t('अहवाल', 'reports')} • ${committeeNames.length} ${t('समित्या', 'committees')}`}
        right={
          <Pressable onPress={() => setModalOpen(true)} style={styles.addBtn}>
            <Plus size={18} color={colors.white} />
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
              fetchReports();
            }}
          />
        }
      >
        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#7c3aed' }]} />
            <Text style={styles.summaryVal}>{reports.length}</Text>
            <Text style={styles.summaryLbl}>{t('एकूण अहवाल', 'Reports')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#4f46e5' }]} />
            <Text style={styles.summaryVal}>{committeeNames.length}</Text>
            <Text style={styles.summaryLbl}>{t('सक्रिय समित्या', 'Committees')}</Text>
          </View>
        </View>

        {/* Search Box */}
        <View style={styles.searchWrap}>
          <Search size={15} color={colors.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t('समिती किंवा अहवाल शोधा...', 'Search committee or report...')}
            placeholderTextColor={colors.slate400}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={15} color={colors.slate400} />
            </Pressable>
          ) : null}
        </View>

        {/* Committee Filter Chips */}
        {committeeNames.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <Pressable
              onPress={() => setSelectedFilter('ALL')}
              style={[styles.chip, selectedFilter === 'ALL' && styles.chipActive]}
            >
              <Text style={[styles.chipTxt, selectedFilter === 'ALL' && { color: colors.white }]}>
                {t('सर्व', 'All')}
              </Text>
            </Pressable>
            {committeeNames.map((name) => (
              <Pressable
                key={name}
                onPress={() => setSelectedFilter(name)}
                style={[styles.chip, selectedFilter === name && styles.chipActive]}
              >
                <Text style={[styles.chipTxt, selectedFilter === name && { color: colors.white }]}>
                  {name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Trophy size={36} color="#c026d3" />
            <Text style={styles.emptyTitle}>
              {t('कोणतेही समिती अहवाल आढळले नाहीत', 'No committee reports yet')}
            </Text>
            <Text style={styles.emptySub}>
              {t('नवीन अहवाल जोडण्यासाठी वरच्या + बटणावर क्लिक करा.', 'Tap + in the top bar to add a new report.')}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filtered.map((r, idx) => {
              const accent = COMMITTEE_COLORS[idx % COMMITTEE_COLORS.length];
              return (
                <View key={r._id} style={styles.card}>
                  <View style={[styles.stripe, { backgroundColor: accent }]} />
                  <View style={styles.topRow}>
                    <View style={[styles.iconWrap, { backgroundColor: `${accent}16` }]}>
                      <Trophy size={18} color={accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.committee, { color: accent }]} numberOfLines={1}>
                        {r.committeeName || 'Committee'}
                      </Text>
                      <Text style={styles.title}>{r.title}</Text>
                      <View style={styles.dateRow}>
                        <Calendar size={11} color={colors.slate400} />
                        <Text style={styles.date}>{(r.date || r.createdAt || '').slice(0, 10)}</Text>
                      </View>
                    </View>
                  </View>

                  {r.summary ? <Text style={styles.summary}>{r.summary}</Text> : null}

                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() =>
                        shareOnWhatsApp(
                          `🏆 *${r.committeeName || 'समिती अहवाल'}*\n*${r.title}*\n${
                            r.summary ? `\n${r.summary}\n` : ''
                          }दिनांक: ${(r.date || r.createdAt || '').slice(0, 10)}`
                        )
                      }
                      style={[styles.actPill, { backgroundColor: colors.accentLight }]}
                    >
                      <Share2 size={13} color="#047857" />
                      <Text style={[styles.actTxt, { color: '#047857' }]}>WhatsApp</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTargetId(r._id)}
                      style={[styles.actPill, { backgroundColor: colors.dangerLight }]}
                    >
                      <Trash2 size={13} color={colors.danger} />
                      <Text style={[styles.actTxt, { color: colors.danger }]}>{t('हटवा', 'Delete')}</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{t('नवीन समिती अहवाल', 'Add Committee Report')}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>
            <Text style={styles.lbl}>{t('समितीचे नाव *', 'Committee Name *')}</Text>
            <TextInput
              style={styles.input}
              value={committeeName}
              onChangeText={setCommitteeName}
              placeholder={t('उदा. क्रीडा समिती, सांस्कृतिक समिती', 'e.g. Sports Committee')}
            />
            <Text style={styles.lbl}>{t('कार्यक्रम / अहवाल शीर्षक *', 'Title *')}</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={t('अहवालाचे शीर्षक लिहा...', 'Enter report title...')}
            />
            <Text style={styles.lbl}>{t('सारांश', 'Summary')}</Text>
            <TextInput
              style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
              value={summary}
              onChangeText={setSummary}
              placeholder={t('कार्यक्रमाचा थोडक्यात सारांश...', 'Short summary...')}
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
                  <Text style={styles.saveText}>{t('जतन करा', 'Save')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTargetId}
        variant="danger"
        title={t('अहवाल हटवायचा का?', 'Delete report?')}
        message={t('हा समिती अहवाल कायमचा काढून टाकला जाईल.', 'This committee report will be permanently deleted.')}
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
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.slate900, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 14, paddingBottom: 32 },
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
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryVal: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  summaryLbl: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  summarySep: { width: 1, height: 18, backgroundColor: '#e2e8f0' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10
  },
  searchInput: { flex: 1, fontSize: 13.5, color: colors.slate900, paddingVertical: 0 },
  chipRow: { gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 13, paddingVertical: 6.5, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: '#e2e8f0' },
  chipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  chipTxt: { fontSize: 11.5, fontWeight: '800', color: colors.slate600 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 18, padding: 34, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 14.5, fontWeight: '800', color: colors.slate800, textAlign: 'center' },
  emptySub: { fontSize: 12, color: colors.slate500, textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 14, paddingLeft: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', elevation: 1 },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  committee: { fontSize: 10.5, fontWeight: '900', textTransform: 'uppercase' },
  title: { fontSize: 15, fontWeight: '800', color: colors.slate900, marginTop: 1 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  date: { fontSize: 11, color: colors.slate500, fontWeight: '600' },
  summary: { fontSize: 13, color: colors.slate700, marginTop: 10, lineHeight: 19, backgroundColor: colors.slate50, padding: 10, borderRadius: 10 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  actTxt: { fontSize: 11.5, fontWeight: '800' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelText: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#c026d3', alignItems: 'center' },
  saveText: { fontSize: 13.5, fontWeight: '800', color: colors.white }
});

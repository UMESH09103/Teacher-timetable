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
  Megaphone,
  Pin,
  Share2,
  Trash2,
  Calendar,
  Search,
  X
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

export default function CircularsScreen() {
  const { isPrincipal } = useAuth();
  const { t } = useLanguage();

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'pinned'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCirculars = useCallback(async () => {
    try {
      const res = await api.get('/circulars');
      if (res.data?.success) setItems(res.data.data || []);
    } catch (err) {
      console.warn('Circulars fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCirculars();
  }, [fetchCirculars]);

  const pinnedCount = items.filter((c) => c.isPinned).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (filter === 'pinned' && !c.isPinned) return false;
      if (!q) return true;
      return (
        String(c.title || '').toLowerCase().includes(q) ||
        String(c.content || '').toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  const handleCreate = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया शीर्षक व मजकूर भरा.', 'Please enter title and content.'));
      return;
    }
    setSaving(true);
    try {
      await api.post('/circulars', { title: title.trim(), content: content.trim() });
      setModalOpen(false);
      setTitle('');
      setContent('');
      fetchCirculars();
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to publish');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await api.delete(`/circulars/${deleteTargetId}`);
      setItems((prev) => prev.filter((c) => c._id !== deleteTargetId));
      setDeleteTargetId(null);
    } catch (err) {
      setDeleteTargetId(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const handlePin = async (id) => {
    try {
      await api.put(`/circulars/${id}/pin`);
      fetchCirculars();
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('परिपत्रके व सूचना', 'Circulars & Notices')}
        subtitle={`${items.length} ${t('एकूण', 'total')} • ${pinnedCount} ${t('पिन केलेल्या', 'pinned')}`}
        right={
          isPrincipal ? (
            <Pressable onPress={() => setModalOpen(true)} style={styles.addBtn}>
              <Plus size={18} color={colors.white} />
            </Pressable>
          ) : null
        }
      />

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchCirculars();
            }}
          />
        }
      >
        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#e11d48' }]} />
            <Text style={styles.summaryVal}>{items.length}</Text>
            <Text style={styles.summaryLbl}>{t('एकूण परिपत्रके', 'Total')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#d97706' }]} />
            <Text style={styles.summaryVal}>{pinnedCount}</Text>
            <Text style={styles.summaryLbl}>{t('महत्त्वाच्या', 'Pinned')}</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Search size={15} color={colors.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t('परिपत्रक किंवा सूचना शोधा...', 'Search notices...')}
            placeholderTextColor={colors.slate400}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={15} color={colors.slate400} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter Chips */}
        <View style={styles.chipRow}>
          <Pressable
            onPress={() => setFilter('all')}
            style={[styles.chip, filter === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, filter === 'all' && { color: colors.white }]}>
              {t(`सर्व (${items.length})`, `All (${items.length})`)}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilter('pinned')}
            style={[styles.chip, filter === 'pinned' && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, filter === 'pinned' && { color: colors.white }]}>
              {t(`पिन केलेल्या (${pinnedCount})`, `Pinned (${pinnedCount})`)}
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Megaphone size={36} color={colors.danger} />
            <Text style={styles.emptyTitle}>{t('कोणतीही परिपत्रके नाहीत', 'No circulars found')}</Text>
            {isPrincipal ? (
              <Text style={styles.emptySub}>
                {t('नवीन सूचना प्रसिद्ध करण्यासाठी + बटण दाबा.', 'Tap + above to publish a notice.')}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filtered.map((c) => (
              <View key={c._id} style={[styles.card, c.isPinned && styles.pinnedCard]}>
                <View style={[styles.stripe, { backgroundColor: c.isPinned ? '#d97706' : colors.danger }]} />
                <View style={styles.topRow}>
                  <View style={[styles.iconWrap, c.isPinned ? { backgroundColor: '#fef3c7' } : { backgroundColor: colors.dangerLight }]}>
                    {c.isPinned ? (
                      <Pin size={16} color="#b45309" />
                    ) : (
                      <Megaphone size={16} color={colors.danger} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    {c.isPinned ? (
                      <Text style={styles.pinnedTag}>{t('महत्त्वाची सूचना • PINNED', 'PINNED NOTICE')}</Text>
                    ) : null}
                    <Text style={styles.title}>{c.title}</Text>
                    <View style={styles.dateRow}>
                      <Calendar size={11} color={colors.slate400} />
                      <Text style={styles.date}>{(c.createdAt || '').slice(0, 10)}</Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.body}>{c.content}</Text>

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => shareOnWhatsApp(`📢 *${c.title}*\n\n${c.content}`)}
                    style={[styles.actPill, { backgroundColor: colors.accentLight }]}
                  >
                    <Share2 size={13} color="#047857" />
                    <Text style={[styles.actTxt, { color: '#047857' }]}>WhatsApp</Text>
                  </Pressable>

                  {isPrincipal ? (
                    <>
                      <Pressable
                        onPress={() => handlePin(c._id)}
                        style={[styles.actPill, { backgroundColor: colors.amberLight }]}
                      >
                        <Pin size={13} color="#b45309" />
                        <Text style={[styles.actTxt, { color: '#b45309' }]}>
                          {c.isPinned ? t('अनपिन', 'Unpin') : t('पिन करा', 'Pin')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setDeleteTargetId(c._id)}
                        style={[styles.actPill, { backgroundColor: colors.dangerLight }]}
                      >
                        <Trash2 size={13} color={colors.danger} />
                        <Text style={[styles.actTxt, { color: colors.danger }]}>{t('हटवा', 'Delete')}</Text>
                      </Pressable>
                    </>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{t('नवीन परिपत्रक प्रसिद्ध करा', 'Publish New Circular')}</Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>
            <Text style={styles.lbl}>{t('शीर्षक *', 'Title *')}</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={t('सूचनेचे शीर्षक लिहा...', 'Enter notice title...')}
            />
            <Text style={styles.lbl}>{t('संदेश / तपशील *', 'Message *')}</Text>
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
              value={content}
              onChangeText={setContent}
              placeholder={t('संपूर्ण सूचना लिहा...', 'Write full circular...')}
              multiline
            />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleCreate} disabled={saving} style={styles.saveBtn}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveText}>{t('प्रसिद्ध करा', 'Publish')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTargetId}
        variant="danger"
        title={t('परिपत्रक हटवायचे का?', 'Delete circular?')}
        message={t('हे परिपत्रक कायमचे काढून टाकले जाईल.', 'This notice will be permanently deleted.')}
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
  safe: { flex: 1, backgroundColor: '#f8fafc' },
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
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 13, paddingVertical: 6.5, borderRadius: 999, backgroundColor: colors.white, borderWidth: 1, borderColor: '#e2e8f0' },
  chipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  chipTxt: { fontSize: 11.5, fontWeight: '800', color: colors.slate600 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 18, padding: 34, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 14.5, fontWeight: '800', color: colors.slate800, textAlign: 'center' },
  emptySub: { fontSize: 12, color: colors.slate500, textAlign: 'center' },
  card: { backgroundColor: colors.white, borderRadius: 16, padding: 13, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden' },
  pinnedCard: { borderColor: '#fcd34d', backgroundColor: '#fffbeb' },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  iconWrap: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pinnedTag: { fontSize: 9.5, fontWeight: '900', color: '#b45309', letterSpacing: 0.4, marginBottom: 2 },
  title: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  date: { fontSize: 11, color: colors.slate500, fontWeight: '600' },
  body: { fontSize: 13, color: colors.slate700, marginTop: 10, lineHeight: 19, backgroundColor: 'rgba(241,245,249,0.7)', padding: 10, borderRadius: 10 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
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
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.danger, alignItems: 'center' },
  saveText: { fontSize: 13.5, fontWeight: '800', color: colors.white }
});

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
  Plus,
  Search,
  Edit3,
  Trash2,
  X,
  BookOpen,
  Users
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import { getSubjectDisplay } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const CATEGORIES = [
  { key: 'Core', mr: 'मुख्य', en: 'Core' },
  { key: 'Language', mr: 'भाषा', en: 'Language' },
  { key: 'Science & Tech', mr: 'विज्ञान व तंत्रज्ञान', en: 'Science & Tech' },
  { key: 'Arts & Physical', mr: 'कला व क्रीडा', en: 'Arts & Physical' },
  { key: 'Elective', mr: 'ऐच्छिक', en: 'Elective' }
];

const COLOR_SWATCHES = [
  '#4F46E5',
  '#059669',
  '#0284C7',
  '#7C3AED',
  '#D97706',
  '#E11D48',
  '#0D9488',
  '#C026D3'
];

const getCategoryLabel = (key, isMarathi) => {
  const found = CATEGORIES.find((c) => c.key === key);
  if (!found) return key || '-';
  return isMarathi ? found.mr : found.en;
};

export default function ManageSubjectsScreen() {
  const { t, isMarathi } = useLanguage();

  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [marathiName, setMarathiName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('Core');
  const [colorHex, setColorHex] = useState(COLOR_SWATCHES[0]);
  const [saving, setSaving] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSubjects = useCallback(async () => {
    try {
      const res = await api.get('/subjects');
      if (res.data?.success) {
        setSubjects(res.data.data || []);
      }
    } catch (err) {
      console.warn('Subjects fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter((sub) => {
      if (catFilter !== 'ALL' && sub.category !== catFilter) return false;
      if (!q) return true;
      const hay = `${sub.name || ''} ${sub.marathiName || ''} ${sub.code || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [subjects, search, catFilter]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setMarathiName('');
    setCode('');
    setCategory('Core');
    setColorHex(COLOR_SWATCHES[0]);
    setModalOpen(true);
  };

  const openEdit = (sub) => {
    setEditing(sub);
    setName(sub.name || '');
    setMarathiName(sub.marathiName || '');
    setCode(sub.code || '');
    setCategory(sub.category || 'Core');
    setColorHex(sub.colorHex || COLOR_SWATCHES[0]);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !code.trim()) {
      Alert.alert(
        t('आवश्यक माहिती', 'Required'),
        t('कृपया विषयाचे नाव आणि कोड टाका.', 'Please enter both subject name and code.')
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        marathiName: marathiName.trim() || undefined,
        code: code.trim().toUpperCase(),
        category,
        colorHex
      };

      if (editing?._id) {
        await api.put(`/subjects/${editing._id}`, payload);
      } else {
        await api.post('/subjects', payload);
      }

      setModalOpen(false);
      fetchSubjects();
    } catch (err) {
      Alert.alert(
        t('त्रुटी', 'Error'),
        err.response?.data?.message || t('विषय जतन करता आला नाही.', 'Failed to save subject.')
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      await api.delete(`/subjects/${deleteTarget._id}`);
      setSubjects((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      Alert.alert(
        t('त्रुटी', 'Error'),
        err.response?.data?.message || t('विषय हटवता आला नाही.', 'Failed to delete subject.')
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('विषय व्यवस्थापन', 'Manage Subjects')}
        subtitle={t(`एकूण ${subjects.length} विषय`, `${subjects.length} active subjects`)}
        right={
          <Pressable onPress={openAdd} style={styles.addHeaderBtn} hitSlop={6}>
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
              fetchSubjects();
            }}
          />
        }
      >
        {/* Search Bar */}
        <View style={styles.searchWrap}>
          <Search size={16} color={colors.slate400} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('विषयाचे नाव किंवा कोड शोधा...', 'Search subject name or code...')}
            placeholderTextColor={colors.slate400}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={6}>
              <X size={15} color={colors.slate400} />
            </Pressable>
          ) : null}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setCatFilter('ALL')}
            style={[styles.filterChip, catFilter === 'ALL' && styles.filterChipActive]}
          >
            <Text style={[styles.filterTxt, catFilter === 'ALL' && { color: colors.white }]}>
              {t('सर्व', 'All')} ({subjects.length})
            </Text>
          </Pressable>
          {CATEGORIES.map((cat) => {
            const active = catFilter === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => setCatFilter(cat.key)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterTxt, active && { color: colors.white }]}>
                  {isMarathi ? cat.mr : cat.en}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Subject List */}
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filteredSubjects.length === 0 ? (
          <View style={styles.emptyCard}>
            <BookOpen size={34} color={colors.slate300 || '#cbd5e1'} />
            <Text style={styles.emptyTitle}>{t('कोणताही विषय आढळला नाही', 'No subjects found')}</Text>
            <Text style={styles.emptySub}>
              {t('नवीन विषय जोडण्यासाठी वरच्या + बटणावर क्लिक करा.', 'Tap the + button above to add a subject.')}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 9 }}>
            {filteredSubjects.map((sub) => {
              const accent = sub.colorHex || colors.primary;
              return (
                <View key={sub._id} style={styles.card}>
                  <View style={[styles.stripe, { backgroundColor: accent }]} />
                  <View style={[styles.codeBadge, { backgroundColor: `${accent}18` }]}>
                    <Text style={[styles.codeTxt, { color: accent }]} numberOfLines={1}>
                      {sub.code}
                    </Text>
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.subName} numberOfLines={1}>
                      {getSubjectDisplay(sub, isMarathi, sub.name)}
                    </Text>
                    {sub.marathiName && sub.name && sub.marathiName !== sub.name ? (
                      <Text style={styles.subAlt} numberOfLines={1}>
                        {isMarathi ? sub.name : sub.marathiName}
                      </Text>
                    ) : null}
                    <View style={styles.metaRow}>
                      <View style={styles.catPill}>
                        <Text style={styles.catPillTxt}>{getCategoryLabel(sub.category, isMarathi)}</Text>
                      </View>
                      <View style={styles.teacherBadge}>
                        <Users size={11} color={colors.slate500} />
                        <Text style={styles.teacherBadgeTxt}>
                          {sub.teacherCount || 0} {t('शिक्षक', 'teachers')}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.actions}>
                    <Pressable onPress={() => openEdit(sub)} style={styles.iconBtn} hitSlop={6}>
                      <Edit3 size={15} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTarget(sub)}
                      style={[styles.iconBtn, { backgroundColor: colors.dangerLight }]}
                      hitSlop={6}
                    >
                      <Trash2 size={15} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Subject Modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {editing ? t('विषय संपादित करा', 'Edit Subject') : t('नवीन विषय जोडा', 'Add New Subject')}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.lbl}>{t('विषयाचे नाव (मराठी)', 'Marathi Name')}</Text>
              <TextInput
                style={styles.input}
                value={marathiName}
                onChangeText={setMarathiName}
                placeholder={t('उदा. गणित', 'e.g. गणित')}
              />

              <Text style={styles.lbl}>{t('विषयाचे नाव (इंग्रजी) *', 'Subject Name (English) *')}</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder={t('उदा. Mathematics', 'e.g. Mathematics')}
              />

              <Text style={styles.lbl}>{t('विषय कोड *', 'Subject Code *')}</Text>
              <TextInput
                style={styles.input}
                value={code}
                onChangeText={(txt) => setCode(txt.toUpperCase())}
                placeholder={t('उदा. MATH', 'e.g. MATH')}
                autoCapitalize="characters"
              />

              <Text style={styles.lbl}>{t('प्रकार (श्रेणी)', 'Category')}</Text>
              <View style={styles.catGrid}>
                {CATEGORIES.map((cat) => {
                  const active = category === cat.key;
                  return (
                    <Pressable
                      key={cat.key}
                      onPress={() => setCategory(cat.key)}
                      style={[styles.catChip, active && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipTxt, active && { color: colors.white }]}>
                        {isMarathi ? cat.mr : cat.en}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.lbl}>{t('रंग निवडा', 'Color')}</Text>
              <View style={styles.swatchRow}>
                {COLOR_SWATCHES.map((hex) => {
                  const active = colorHex.toUpperCase() === hex.toUpperCase();
                  return (
                    <Pressable
                      key={hex}
                      onPress={() => setColorHex(hex)}
                      style={[
                        styles.swatch,
                        { backgroundColor: hex },
                        active && styles.swatchActive
                      ]}
                    />
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelTxt}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
                {saving ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.saveTxt}>
                    {editing ? t('अद्ययावत करा', 'Update') : t('जतन करा', 'Save Subject')}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTarget}
        variant="danger"
        title={t('विषय हटवायचा का?', 'Delete subject?')}
        message={
          deleteTarget
            ? t(
                `"${getSubjectDisplay(deleteTarget, true, deleteTarget.name)}" हा विषय सूचीतून काढला जाईल.`,
                `"${deleteTarget.name}" will be deactivated and removed from the subject list.`
              )
            : ''
        }
        cancelText={t('रद्द करा', 'Cancel')}
        confirmText={t('हटवा', 'Delete')}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  addHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  container: { padding: 14, paddingBottom: 36 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10
  },
  searchInput: { flex: 1, fontSize: 13.5, color: colors.slate900, fontWeight: '600', paddingVertical: 0 },
  filterRow: { gap: 7, paddingBottom: 12 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border
  },
  filterChipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  filterTxt: { fontSize: 12, fontWeight: '800', color: colors.slate600 },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 30,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: 10
  },
  emptyTitle: { fontSize: 14.5, fontWeight: '800', color: colors.slate700, marginTop: 10 },
  emptySub: { fontSize: 12, color: colors.slate500, marginTop: 4, textAlign: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.white,
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 11,
    paddingLeft: 13,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  codeBadge: {
    minWidth: 50,
    paddingHorizontal: 7,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  codeTxt: { fontSize: 11, fontWeight: '900' },
  subName: { fontSize: 14.5, fontWeight: '900', color: colors.slate900 },
  subAlt: { fontSize: 11.5, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 },
  catPill: { backgroundColor: '#f1f5f9', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  catPillTxt: { fontSize: 10, fontWeight: '800', color: colors.slate600 },
  teacherBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  teacherBadgeTxt: { fontSize: 10.5, fontWeight: '700', color: colors.slate500 },
  actions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '88%'
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  modalTitle: { fontSize: 17, fontWeight: '900', color: colors.slate900 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 12, fontWeight: '800', color: colors.slate700, marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.slate900,
    backgroundColor: colors.slate50
  },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.border
  },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catChipTxt: { fontSize: 12, fontWeight: '700', color: colors.slate700 },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6 },
  swatch: { width: 32, height: 32, borderRadius: 16 },
  swatchActive: { borderWidth: 3, borderColor: '#0f172a', transform: [{ scale: 1.08 }] },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9'
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center'
  },
  cancelTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center'
  },
  saveTxt: { fontSize: 13.5, fontWeight: '900', color: colors.white }
});

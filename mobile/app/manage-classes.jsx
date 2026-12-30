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
  School,
  Search,
  X,
  Edit3,
  Trash2,
  Users,
  UserCheck,
  MapPin
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const EMPTY_FORM = {
  className: '',
  division: 'A',
  roomNumber: '',
  studentCount: '45',
  classTeacher: null
};

const formatClassCode = (cls) => {
  if (!cls) return '-';
  if (cls.className && cls.division) return `${cls.className}-${cls.division}`;
  return cls.className || '-';
};

export default function ManageClassesScreen() {
  const { t } = useLanguage();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [clsRes, tRes] = await Promise.allSettled([api.get('/classes'), api.get('/teachers')]);
      if (clsRes.status === 'fulfilled' && clsRes.value.data?.success) {
        setClasses(clsRes.value.data.data || []);
      }
      if (tRes.status === 'fulfilled' && tRes.value.data?.success) {
        setTeachers(tRes.value.data.data || []);
      }
    } catch (err) {
      console.warn('Classes fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const stats = useMemo(() => {
    let totalStudents = 0;
    let assigned = 0;
    classes.forEach((c) => {
      totalStudents += Number(c.studentCount || 0);
      if (c.classTeacher) assigned += 1;
    });
    return { total: classes.length, totalStudents, assigned };
  }, [classes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        String(c.displayName || '').toLowerCase().includes(q) ||
        formatClassCode(c).toLowerCase().includes(q) ||
        String(c.roomNumber || '').toLowerCase().includes(q) ||
        String(c.classTeacher?.name || '').toLowerCase().includes(q)
    );
  }, [classes, search]);

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((tr) => String(tr.name || '').toLowerCase().includes(q));
  }, [teachers, teacherSearch]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setTeacherSearch('');
    setModalOpen(true);
  };

  const openEdit = (cls) => {
    setEditingId(cls._id);
    setForm({
      className: String(cls.className || ''),
      division: String(cls.division || 'A'),
      roomNumber: String(cls.roomNumber || ''),
      studentCount: String(cls.studentCount ?? 45),
      classTeacher: cls.classTeacher?._id || cls.classTeacher || null
    });
    setTeacherSearch('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.className.trim() || !form.division.trim()) {
      Alert.alert(
        t('आवश्यक माहिती', 'Required'),
        t('कृपया इयत्ता व तुकडी प्रविष्ट करा.', 'Please enter standard and division.')
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        className: form.className.trim(),
        division: form.division.trim().toUpperCase(),
        roomNumber: form.roomNumber.trim(),
        studentCount: Number(form.studentCount) || 0,
        classTeacher: form.classTeacher || null
      };

      if (editingId) {
        await api.put(`/classes/${editingId}`, payload);
      } else {
        await api.post('/classes', payload);
      }

      setModalOpen(false);
      fetchData();
      Alert.alert(
        t('जतन केले!', 'Saved!'),
        editingId
          ? t('वर्ग माहिती अद्ययावत झाली.', 'Class updated successfully.')
          : t('नवीन वर्ग तयार झाला.', 'New class added successfully.')
      );
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to save class');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/classes/${deleteTarget._id}`);
      setClasses((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('वर्ग व्यवस्थापन', 'Manage Classes')}
        subtitle={`${stats.total} ${t('एकूण वर्ग', 'classes')} • ${stats.totalStudents} ${t('विद्यार्थी', 'students')}`}
        right={
          <Pressable onPress={openAdd} style={styles.addBtn} hitSlop={6}>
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
              fetchData();
            }}
          />
        }
      >
        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#4f46e5' }]} />
            <Text style={styles.summaryVal}>{stats.total}</Text>
            <Text style={styles.summaryLbl}>{t('वर्ग', 'Classes')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.summaryVal}>{stats.totalStudents}</Text>
            <Text style={styles.summaryLbl}>{t('विद्यार्थी', 'Students')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#0284c7' }]} />
            <Text style={styles.summaryVal}>{stats.assigned}</Text>
            <Text style={styles.summaryLbl}>{t('वर्गशिक्षक', 'Assigned')}</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Search size={15} color={colors.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t('वर्ग, खोली किंवा वर्गशिक्षक शोधा...', 'Search class, room, or teacher...')}
            placeholderTextColor={colors.slate400}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={15} color={colors.slate400} />
            </Pressable>
          ) : null}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <School size={34} color={colors.slate400} />
            <Text style={styles.emptyTxt}>{t('कोणतेही वर्ग आढळले नाहीत', 'No classes found')}</Text>
          </View>
        ) : (
          <View style={{ gap: 9 }}>
            {filtered.map((cls) => (
              <View key={cls._id} style={styles.card}>
                <View style={styles.stripe} />
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>{formatClassCode(cls)}</Text>
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.clsName} numberOfLines={1}>
                    {cls.displayName || formatClassCode(cls)}
                  </Text>
                  <Text style={styles.teacherTxt} numberOfLines={1}>
                    {t('वर्गशिक्षक:', 'Teacher:')} {cls.classTeacher?.name || t('नेमलेले नाहीत', 'Unassigned')}
                  </Text>
                  <View style={styles.metaRow}>
                    {cls.roomNumber ? (
                      <View style={styles.metaItem}>
                        <MapPin size={10} color={colors.slate400} />
                        <Text style={styles.metaTxt}>{cls.roomNumber}</Text>
                      </View>
                    ) : null}
                    <View style={styles.metaItem}>
                      <Users size={10} color={colors.slate400} />
                      <Text style={styles.metaTxt}>{cls.studentCount || 0} {t('विद्यार्थी', 'stu')}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.acts}>
                  <Pressable onPress={() => openEdit(cls)} style={styles.iconBtn} hitSlop={6}>
                    <Edit3 size={14} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteTarget(cls)}
                    style={[styles.iconBtn, { backgroundColor: colors.dangerLight }]}
                    hitSlop={6}
                  >
                    <Trash2 size={14} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Class Modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {editingId ? t('वर्ग माहिती बदला', 'Edit Class') : t('नवीन वर्ग जोडा', 'Add New Class')}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>{t('इयत्ता (Standard) *', 'Standard *')}</Text>
                  <TextInput
                    style={styles.input}
                    value={form.className}
                    onChangeText={(v) => setForm((p) => ({ ...p, className: v }))}
                    placeholder="e.g. 11"
                    keyboardType="default"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>{t('तुकडी (Division) *', 'Division *')}</Text>
                  <TextInput
                    style={styles.input}
                    value={form.division}
                    onChangeText={(v) => setForm((p) => ({ ...p, division: v.toUpperCase() }))}
                    placeholder="A / B"
                    autoCapitalize="characters"
                    maxLength={2}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>{t('खोली क्रमांक (Room)', 'Room Number')}</Text>
                  <TextInput
                    style={styles.input}
                    value={form.roomNumber}
                    onChangeText={(v) => setForm((p) => ({ ...p, roomNumber: v }))}
                    placeholder="Room 101"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lbl}>{t('विद्यार्थी संख्या', 'Student Count')}</Text>
                  <TextInput
                    style={styles.input}
                    value={form.studentCount}
                    onChangeText={(v) => setForm((p) => ({ ...p, studentCount: v }))}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                </View>
              </View>

              <Text style={[styles.lbl, { marginTop: 12 }]}>{t('वर्गशिक्षक निवडा', 'Assign Class Teacher')}</Text>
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
                  const active = form.classTeacher === tr._id;
                  return (
                    <Pressable
                      key={tr._id}
                      onPress={() => setForm((p) => ({ ...p, classTeacher: tr._id }))}
                      style={[styles.teacherRow, active && styles.teacherRowActive]}
                    >
                      <Text style={[styles.teacherPickTxt, active && { color: colors.white }]} numberOfLines={1}>
                        {tr.name}
                      </Text>
                    </Pressable>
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
                  <Text style={styles.saveTxt}>{editingId ? t('अद्ययावत करा', 'Update') : t('जोडा', 'Add Class')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTarget}
        variant="danger"
        title={t('वर्ग हटवायचा का?', 'Delete class?')}
        message={`${deleteTarget?.displayName || formatClassCode(deleteTarget)} ${t(
          'हा वर्ग काढून टाकला जाईल.',
          'will be removed from active classes.'
        )}`}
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
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryVal: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  summaryLbl: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  summarySep: { width: 1, height: 18, backgroundColor: '#e2e8f0' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 13.5, color: colors.slate900, paddingVertical: 0 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 18, padding: 34, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: colors.slate500 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 11,
    paddingLeft: 13,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3.5, backgroundColor: colors.primary },
  badge: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  badgeTxt: { fontSize: 12.5, fontWeight: '900', color: colors.primaryDark },
  clsName: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  teacherTxt: { fontSize: 11.5, fontWeight: '600', color: colors.slate600, marginTop: 1 },
  metaRow: { flexDirection: 'row', gap: 10, marginTop: 3 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaTxt: { fontSize: 10.5, fontWeight: '700', color: colors.slate500 },
  acts: { flexDirection: 'row', gap: 5 },
  iconBtn: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '90%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  teacherRow: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: colors.slate50, borderWidth: 1, borderColor: colors.border },
  teacherRowActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  teacherPickTxt: { fontSize: 13, fontWeight: '700', color: colors.slate900 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveTxt: { fontSize: 13.5, fontWeight: '900', color: colors.white }
});

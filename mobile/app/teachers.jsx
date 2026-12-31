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
  Linking,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Plus,
  Users,
  Search,
  X,
  Phone,
  Edit3,
  Trash2,
  UserCheck,
  UserX,
  Info
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ConfirmModal } from '../src/components/ConfirmModal';
import { useLanguage } from '../src/context/LanguageContext';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const EMPTY_FORM = {
  name: '',
  employeeId: '',
  email: '',
  phone: '',
  maxDailyPeriods: '6'
};

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export default function TeachersScreen() {
  const { t } = useLanguage();

  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTeachers = useCallback(async () => {
    try {
      const res = await api.get('/teachers');
      if (res.data?.success) setTeachers(res.data.data || []);
    } catch (err) {
      console.warn('Teachers fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  const counts = useMemo(() => {
    const absent = teachers.filter((tItem) => tItem.isAbsentToday).length;
    return { total: teachers.length, present: teachers.length - absent, absent };
  }, [teachers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.employeeId || '').toLowerCase().includes(q) ||
        String(item.email || '').toLowerCase().includes(q) ||
        String(item.phone || '').toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (teacher) => {
    setEditingId(teacher._id);
    setForm({
      name: teacher.name || '',
      employeeId: teacher.employeeId || '',
      email: teacher.email || '',
      phone: teacher.phone || '',
      maxDailyPeriods: String(teacher.maxDailyPeriods || 6)
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.employeeId.trim() || !form.email.trim()) {
      Alert.alert(
        t('आवश्यक माहिती', 'Required'),
        t('कृपया शिक्षकाचे नाव, Employee ID आणि ईमेल भरा.', 'Please enter Name, Employee ID, and Email.')
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        employeeId: form.employeeId.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        maxDailyPeriods: Number(form.maxDailyPeriods) || 6
      };

      if (editingId) {
        const res = await api.put(`/teachers/${editingId}`, payload);
        if (res.data?.success) {
          setModalOpen(false);
          fetchTeachers();
          Alert.alert(t('अद्ययावत झाले!', 'Updated!'), t('शिक्षक माहिती अद्ययावत झाली.', 'Teacher profile updated.'));
        }
      } else {
        const res = await api.post('/teachers', payload);
        if (res.data?.success) {
          setModalOpen(false);
          setForm(EMPTY_FORM);
          fetchTeachers();
          Alert.alert(
            t('शिक्षक जोडले!', 'Teacher Added!'),
            t(
              'नवीन शिक्षकाचे लॉगिन खाते तयार झाले आहे.\nडीफॉल्ट पासवर्ड: Teacher@123',
              'Teacher login created.\nDefault password: Teacher@123'
            )
          );
        }
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to save teacher');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/teachers/${deleteTarget._id}`);
      setTeachers((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to delete teacher');
    } finally {
      setDeleting(false);
    }
  };

  const callTeacher = (phone) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('शिक्षक व्यवस्थापन', 'Manage Teachers')}
        subtitle={`${counts.total} ${t('एकूण शिक्षक', 'teachers')}`}
        right={
          <Pressable onPress={openAddModal} style={styles.addBtn} hitSlop={6}>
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
              fetchTeachers();
            }}
          />
        }
      >
        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#4f46e5' }]} />
            <Text style={styles.summaryVal}>{counts.total}</Text>
            <Text style={styles.summaryLbl}>{t('एकूण', 'Total')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.summaryVal}>{counts.present}</Text>
            <Text style={styles.summaryLbl}>{t('उपस्थित', 'Present')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#e11d48' }]} />
            <Text style={styles.summaryVal}>{counts.absent}</Text>
            <Text style={styles.summaryLbl}>{t('गैरहजर', 'Absent')}</Text>
          </View>
        </View>

        {/* Search Box */}
        <View style={styles.searchWrap}>
          <Search size={15} color={colors.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t('शिक्षकाचे नाव, फोन किंवा ID शोधा...', 'Search name, phone, or ID...')}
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
            <Users size={34} color={colors.slate400} />
            <Text style={styles.emptyTxt}>{t('कोणतेही शिक्षक आढळले नाहीत', 'No teachers found')}</Text>
          </View>
        ) : (
          <View style={{ gap: 9 }}>
            {filtered.map((teacher) => {
              const isAbsent = Boolean(teacher.isAbsentToday);
              return (
                <View key={teacher._id} style={styles.card}>
                  <View style={[styles.stripe, { backgroundColor: isAbsent ? colors.danger : '#059669' }]} />
                  <View style={[styles.avatar, isAbsent ? { backgroundColor: colors.dangerLight } : { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.avatarTxt, { color: isAbsent ? colors.danger : colors.primary }]}>
                      {getInitials(teacher.name)}
                    </Text>
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.name} numberOfLines={1}>{teacher.name}</Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {teacher.employeeId || '-'} • {t('आजचे तास:', 'Today:')} {teacher.todayLoad || 0}
                    </Text>
                    {teacher.phone ? (
                      <Text style={styles.phone} numberOfLines={1}>{teacher.phone}</Text>
                    ) : null}
                  </View>

                  <View style={styles.actions}>
                    {teacher.phone ? (
                      <Pressable
                        onPress={() => callTeacher(teacher.phone)}
                        style={[styles.iconBtn, { backgroundColor: colors.accentLight }]}
                        hitSlop={5}
                      >
                        <Phone size={14} color="#059669" />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => openEditModal(teacher)}
                      style={styles.iconBtn}
                      hitSlop={5}
                    >
                      <Edit3 size={14} color={colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTarget(teacher)}
                      style={[styles.iconBtn, { backgroundColor: colors.dangerLight }]}
                      hitSlop={5}
                    >
                      <Trash2 size={14} color={colors.danger} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Teacher Modal */}
      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {editingId ? t('शिक्षक माहिती बदला', 'Edit Teacher') : t('नवीन शिक्षक जोडा', 'Add New Teacher')}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} style={styles.closeBtn}>
                <X size={18} color={colors.slate700} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!editingId ? (
                <View style={styles.infoNote}>
                  <Info size={13} color={colors.primary} />
                  <Text style={styles.infoNoteTxt}>
                    {t('डीफॉल्ट लॉगिन पासवर्ड: Teacher@123', 'Default login password: Teacher@123')}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.lbl}>{t('पूर्ण नाव *', 'Full Name *')}</Text>
              <TextInput
                style={styles.input}
                value={form.name}
                onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
                placeholder={t('उदा. श्री. पाटील राजेंद्र', 'e.g. Shri. Patil Rajendra')}
              />

              <Text style={styles.lbl}>{t('कर्मचारी क्रमांक (Employee ID) *', 'Employee ID *')}</Text>
              <TextInput
                style={styles.input}
                value={form.employeeId}
                onChangeText={(v) => setForm((p) => ({ ...p, employeeId: v }))}
                placeholder="e.g. EMP019"
                autoCapitalize="characters"
              />

              <Text style={styles.lbl}>{t('ईमेल (Email) *', 'Email *')}</Text>
              <TextInput
                style={styles.input}
                value={form.email}
                onChangeText={(v) => setForm((p) => ({ ...p, email: v }))}
                placeholder="teacher@school.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.lbl}>{t('मोबाईल नंबर (Phone)', 'Mobile Number')}</Text>
              <TextInput
                style={styles.input}
                value={form.phone}
                onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
                placeholder="98XXXXXXXX"
                keyboardType="phone-pad"
                maxLength={10}
              />

              <Text style={styles.lbl}>{t('कमाल दैनंदिन तासिका', 'Max Daily Periods')}</Text>
              <TextInput
                style={styles.input}
                value={form.maxDailyPeriods}
                onChangeText={(v) => setForm((p) => ({ ...p, maxDailyPeriods: v }))}
                keyboardType="number-pad"
                maxLength={2}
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
                  <Text style={styles.saveTxt}>{editingId ? t('अद्ययावत करा', 'Update') : t('जोडा', 'Add Teacher')}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={!!deleteTarget}
        variant="danger"
        title={t('शिक्षक हटवायचे का?', 'Delete teacher?')}
        message={`${deleteTarget?.name || ''} ${t(
          'यांचे खाते व शिक्षक नोंद कायमची काढून टाकली जाईल.',
          'will be permanently removed from the system.'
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
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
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
    marginBottom: 12
  },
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
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3.5 },
  avatar: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 13, fontWeight: '900' },
  name: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  meta: { fontSize: 11, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  phone: { fontSize: 11, fontWeight: '700', color: '#059669', marginTop: 1 },
  actions: { flexDirection: 'row', gap: 5 },
  iconBtn: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '88%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  infoNote: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primaryLight, padding: 10, borderRadius: 10, marginBottom: 6 },
  infoNoteTxt: { fontSize: 11.5, fontWeight: '700', color: colors.primaryDark },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginTop: 9, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveTxt: { fontSize: 13.5, fontWeight: '800', color: colors.white }
});

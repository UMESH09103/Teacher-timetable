import React, { useState, useEffect, useCallback } from 'react';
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
import { Plus, Utensils, Users, Calendar } from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { formatLocalDateStr } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

export default function MidDayMealScreen() {
  const { isPrincipal } = useAuth();
  const { t } = useLanguage();

  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [date, setDate] = useState(formatLocalDateStr());
  const [menuItem, setMenuItem] = useState('');
  const [totalStudentsServed, setTotalStudentsServed] = useState('');

  const fetchMeals = useCallback(async () => {
    try {
      const res = await api.get('/mid-day-meal');
      if (res.data?.success) setMeals(res.data.data || []);
    } catch (err) {
      console.warn('MDM error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMeals();
  }, [fetchMeals]);

  const handleSave = async () => {
    if (!menuItem.trim()) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया मेनू लिहा.', 'Please enter the meal menu.'));
      return;
    }
    setSaving(true);
    try {
      await api.post('/mid-day-meal', {
        date,
        menuItem: menuItem.trim(),
        totalStudentsServed: Number(totalStudentsServed) || 0
      });
      setModalOpen(false);
      setMenuItem('');
      setTotalStudentsServed('');
      fetchMeals();
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const totalServedAll = meals.reduce(
    (sum, m) => sum + Number(m.totalStudentsServed ?? m.beneficiaries ?? 0),
    0
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('शालेय पोषण आहार', 'Mid-Day Meal (MDM)')}
        subtitle={`${meals.length} ${t('नोंदी', 'days')} • ${totalServedAll} ${t('एकूण लाभार्थी', 'served')}`}
        right={
          isPrincipal ? (
            <Pressable onPress={() => setModalOpen(true)} style={styles.addBtn}>
              <Plus size={18} color={colors.white} />
            </Pressable>
          ) : null
        }
      />

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchMeals();
            }}
          />
        }
      >
        {/* Compact Inline Summary Strip */}
        <View style={styles.summaryBar}>
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#ea580c' }]} />
            <Text style={styles.summaryVal}>{meals.length}</Text>
            <Text style={styles.summaryLbl}>{t('एकूण दिवस', 'Days Logged')}</Text>
          </View>
          <View style={styles.summarySep} />
          <View style={styles.summaryItem}>
            <View style={[styles.summaryDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.summaryVal}>{totalServedAll}</Text>
            <Text style={styles.summaryLbl}>{t('एकूण लाभार्थी', 'Total Served')}</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : meals.length === 0 ? (
          <View style={styles.empty}>
            <Utensils size={34} color={colors.slate400} />
            <Text style={styles.emptyText}>{t('कोणत्याही पोषण आहार नोंदी नाहीत', 'No meal records yet')}</Text>
          </View>
        ) : (
          meals.map((m) => (
            <View key={m._id} style={styles.card}>
              <View style={styles.iconWrap}>
                <Utensils size={18} color="#ea580c" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.dateRow}>
                  <Calendar size={11} color={colors.slate400} />
                  <Text style={styles.date}>{(m.date || '').slice(0, 10)}</Text>
                </View>
                <Text style={styles.menu}>{m.menuItem || m.menu || '-'}</Text>
              </View>
              <View style={styles.servedPill}>
                <Users size={12} color="#047857" />
                <Text style={styles.servedNum}>
                  {m.totalStudentsServed ?? m.beneficiaries ?? 0}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('पोषण आहार नोंद', 'Add Meal Record')}</Text>
            <Text style={styles.lbl}>{t('तारीख (YYYY-MM-DD)', 'Date')}</Text>
            <TextInput style={styles.input} value={date} onChangeText={setDate} />
            <Text style={styles.lbl}>{t('आजचा आहार (मेनू)', 'Menu Item')}</Text>
            <TextInput style={styles.input} value={menuItem} onChangeText={setMenuItem} />
            <Text style={styles.lbl}>{t('लाभार्थी विद्यार्थी संख्या', 'Students Served')}</Text>
            <TextInput style={styles.input} value={totalStudentsServed} onChangeText={setTotalStudentsServed} keyboardType="number-pad" />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>{t('रद्द करा', 'Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
                {saving ? <ActivityIndicator size="small" color={colors.white} /> : <Text style={styles.saveText}>{t('जतन करा', 'Save')}</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  addBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.slate900, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 14, gap: 9, paddingBottom: 32 },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginBottom: 4
  },
  summaryItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryVal: { fontSize: 15, fontWeight: '900', color: colors.slate900 },
  summaryLbl: { fontSize: 11.5, fontWeight: '600', color: colors.slate500 },
  summarySep: { width: 1, height: 18, backgroundColor: '#e2e8f0' },
  empty: { alignItems: 'center', padding: 48, gap: 10 },
  emptyText: { fontSize: 14, fontWeight: '700', color: colors.slate500 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1
  },
  iconWrap: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#fff7ed', alignItems: 'center', justifyContent: 'center' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  date: { fontSize: 11, fontWeight: '700', color: colors.slate500 },
  menu: { fontSize: 14.5, fontWeight: '800', color: colors.slate900, marginTop: 2 },
  servedPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.accentLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  servedNum: { fontSize: 13, fontWeight: '900', color: '#047857' },
  modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900, marginBottom: 10 },
  lbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate600, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: colors.slate900, backgroundColor: colors.slate50 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  cancelText: { fontSize: 13.5, fontWeight: '700', color: colors.slate700 },
  saveBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' },
  saveText: { fontSize: 13.5, fontWeight: '800', color: colors.white }
});

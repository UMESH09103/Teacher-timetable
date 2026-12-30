import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Users, Edit3, UserCheck } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import { getCurrentMonthLabel } from '../../src/constants';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

const CAT_META = [
  { key: 'sc', labelMr: 'अनुसूचित जाती (SC)', labelEn: 'SC', color: '#0284c7' },
  { key: 'st', labelMr: 'अनुसूचित जमाती (ST)', labelEn: 'ST', color: '#0d9488' },
  { key: 'ntvj', labelMr: 'वि.जा./भ.ज. (VJNT)', labelEn: 'VJNT', color: '#7c3aed' },
  { key: 'sbc', labelMr: 'वि.मा.प्र. (SBC)', labelEn: 'SBC', color: '#c026d3' },
  { key: 'obc', labelMr: 'इतर मागासवर्ग (OBC)', labelEn: 'OBC', color: '#4f46e5' },
  { key: 'open', labelMr: 'खुला प्रवर्ग (OPEN)', labelEn: 'OPEN', color: '#059669' },
  { key: 'minority', labelMr: 'अल्पसंख्याक (विशेष नोंद)', labelEn: 'Minority (Note)', color: '#d97706' }
];

export default function TeacherAttendanceScreen() {
  const { t, isMarathi } = useLanguage();
  const router = useRouter();
  const month = getCurrentMonthLabel();

  const [classInfo, setClassInfo] = useState(null);
  const [categories, setCategories] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStrength = useCallback(async () => {
    try {
      const res = await api.get(`/category-strength/my-class?month=${encodeURIComponent(month)}`);
      if (res.data?.success) {
        setClassInfo(res.data.classInfo);
        setCategories(res.data.data?.categories || {});
      }
    } catch (err) {
      console.warn('Category strength load error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month]);

  useEffect(() => {
    fetchStrength();
  }, [fetchStrength]);

  let totalBoys = 0;
  let totalGirls = 0;
  if (categories) {
    ['sc', 'st', 'ntvj', 'sbc', 'obc', 'open'].forEach((k) => {
      totalBoys += categories[k]?.boys || 0;
      totalGirls += categories[k]?.girls || 0;
    });
  }
  const grandTotal = totalBoys + totalGirls;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchStrength();
            }}
          />
        }
      >
        <Text style={styles.title}>{t('वर्ग पटसंख्या व प्रवर्ग', 'Class Strength & Categories')}</Text>
        <Text style={styles.sub}>
          {classInfo?.displayName || t('माझा वर्ग', 'My Class')} • {month}
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              <View style={[styles.kpi, { backgroundColor: colors.skyLight }]}>
                <Text style={[styles.kpiLbl, { color: colors.sky }]}>{t('मुले', 'Boys')}</Text>
                <Text style={[styles.kpiVal, { color: colors.sky }]}>{totalBoys}</Text>
              </View>
              <View style={[styles.kpi, { backgroundColor: colors.pinkLight }]}>
                <Text style={[styles.kpiLbl, { color: colors.pink }]}>{t('मुली', 'Girls')}</Text>
                <Text style={[styles.kpiVal, { color: colors.pink }]}>{totalGirls}</Text>
              </View>
              <View style={[styles.kpi, { backgroundColor: colors.accentLight }]}>
                <Text style={[styles.kpiLbl, { color: '#047857' }]}>{t('एकूण', 'Total')}</Text>
                <Text style={[styles.kpiVal, { color: '#047857' }]}>{grandTotal}</Text>
              </View>
            </View>

            <View style={{ gap: 10, marginTop: 14 }}>
              {CAT_META.map((cat) => {
                const b = categories?.[cat.key]?.boys || 0;
                const g = categories?.[cat.key]?.girls || 0;
                return (
                  <View key={cat.key} style={styles.catRow}>
                    <View style={[styles.colorBar, { backgroundColor: cat.color }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.catName}>{isMarathi ? cat.labelMr : cat.labelEn}</Text>
                      <Text style={styles.catSub}>
                        {t('मुले', 'B')}: {b} • {t('मुली', 'G')}: {g}
                      </Text>
                    </View>
                    <View style={styles.totalPill}>
                      <Users size={12} color={colors.slate600} />
                      <Text style={styles.totalText}>{b + g}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
              <Pressable
                onPress={() => router.push('/mark-attendance')}
                style={[styles.actionBtn, { backgroundColor: colors.accent }]}
              >
                <UserCheck size={16} color={colors.white} />
                <Text style={styles.actionText}>{t('दैनिक हजेरी नोंदवा', 'Mark Attendance')}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/category-strength')}
                style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              >
                <Edit3 size={16} color={colors.white} />
                <Text style={styles.actionText}>{t('पटसंख्या बदला', 'Edit Categories')}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 21, fontWeight: '900', color: colors.slate900 },
  sub: { fontSize: 12.5, color: colors.slate500, fontWeight: '600', marginTop: 2, marginBottom: 16 },
  center: { padding: 40, alignItems: 'center' },
  summaryRow: { flexDirection: 'row', gap: 10 },
  kpi: { flex: 1, borderRadius: 16, padding: 14, alignItems: 'center' },
  kpiLbl: { fontSize: 11, fontWeight: '700' },
  kpiVal: { fontSize: 24, fontWeight: '900', marginTop: 2 },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border
  },
  colorBar: { width: 5, height: 32, borderRadius: 3 },
  catName: { fontSize: 13.5, fontWeight: '800', color: colors.slate900 },
  catSub: { fontSize: 11.5, color: colors.slate500, marginTop: 2, fontWeight: '600' },
  totalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.slate100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999
  },
  totalText: { fontSize: 13, fontWeight: '900', color: colors.slate900 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 13
  },
  actionText: { fontSize: 12.5, fontWeight: '800', color: colors.white }
});

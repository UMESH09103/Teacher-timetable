import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  ActivityIndicator,
  Animated,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Users,
  Layers,
  UserCheck,
  CalendarOff,
  Repeat,
  BookMarked,
  Utensils,
  Megaphone,
  Bell,
  Calendar,
  CalendarCog,
  ChevronRight,
  User,
  LogOut,
  CheckCircle2
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import { getCurrentMonthLabel, localizeMonthLabel, formatLocalDateStr } from '../../src/constants';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

export default function PrincipalDashboardScreen() {
  const { user, logout } = useAuth();
  const { t, isMarathi } = useLanguage();
  const router = useRouter();
  const month = getCurrentMonthLabel();
  const todayStr = formatLocalDateStr();

  const [totals, setTotals] = useState(null);
  const [classCount, setClassCount] = useState(0);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const heroSlide = useRef(new Animated.Value(8)).current;
  const cardsSlide = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(heroSlide, { toValue: 0, friction: 9, tension: 80, useNativeDriver: true }),
      Animated.spring(cardsSlide, { toValue: 0, friction: 9, tension: 75, useNativeDriver: true })
    ]).start();
  }, [heroSlide, cardsSlide]);

  const confirmLogout = async () => {
    setLogoutOpen(false);
    await logout();
    router.replace('/login');
  };

  const fetchSummary = useCallback(async () => {
    try {
      const [catRes, subRes] = await Promise.allSettled([
        api.get(`/category-strength/all?month=${encodeURIComponent(month)}`),
        api.get('/substitutions')
      ]);
      if (catRes.status === 'fulfilled' && catRes.value.data?.success) {
        setTotals(catRes.value.data.schoolTotals || null);
        setClassCount((catRes.value.data.data || []).length);
      }
      if (subRes.status === 'fulfilled' && subRes.value.data?.success) {
        setSubs(subRes.value.data.data || []);
      }
    } catch (err) {
      console.warn('Principal summary error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const absentGroups = useMemo(() => {
    const map = new Map();
    subs.forEach((sub) => {
      const dateKey = (sub.date || '').slice(0, 10) || '';
      const st = String(sub.status || 'pending').toLowerCase();
      // Show today's absent teachers plus any teacher with pending substitutions
      if (dateKey !== todayStr && st !== 'pending') return;

      const tid =
        typeof sub.originalTeacherId === 'object'
          ? sub.originalTeacherId?._id
          : sub.originalTeacherId;
      const tName = sub.originalTeacherId?.name || t('शिक्षक', 'Teacher');
      const key = `${tid || tName}__${dateKey}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          teacherId: tid,
          teacherName: tName,
          date: dateKey,
          total: 0,
          pending: 0
        });
      }
      const grp = map.get(key);
      grp.total += 1;
      if (st === 'pending') grp.pending += 1;
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.date === todayStr && b.date !== todayStr) return -1;
      if (b.date === todayStr && a.date !== todayStr) return 1;
      return b.pending - a.pending;
    });
  }, [subs, todayStr, t]);

  const grandTotal = totals?.grandTotal || 0;
  const totalBoys = totals?.totalBoys || 0;
  const totalGirls = totals?.totalGirls || 0;
  const boysPct = grandTotal ? Math.round((totalBoys / grandTotal) * 100) : 50;

  const primaryTools = [
    {
      icon: UserCheck,
      label: t('उपस्थिती', 'Attendance'),
      desc: t('दैनिक वर्ग हजेरी', 'Daily class report'),
      route: '/mark-attendance',
      bg: '#ecfdf5',
      color: '#059669'
    },
    {
      icon: Repeat,
      label: t('बदली तास', 'Substitutions'),
      desc: t('पर्यायी तास नियोजन', 'Manage relief classes'),
      route: '/substitutions',
      bg: '#f5f3ff',
      color: '#7c3aed'
    },
    {
      icon: CalendarOff,
      label: t('रजा मंजुरी', 'Leave Approvals'),
      desc: t('शिक्षक रजा अर्ज', 'Review teacher leaves'),
      route: '/leaves',
      bg: '#fffbeb',
      color: '#d97706'
    },
    {
      icon: Calendar,
      label: t('शिक्षक वेळापत्रक', 'Teacher Schedule'),
      desc: t('दैनिक व साप्ताहिक', 'Daily & weekly view'),
      route: '/teacher-timetable',
      bg: '#ecfeff',
      color: '#0891b2'
    }
  ];

  const otherTools = [
    { icon: Layers, label: t('प्रवर्ग', 'Categories'), route: '/category-strength', bg: '#eef2ff', color: '#4f46e5' },
    { icon: CalendarCog, label: t('वेळापत्रक संपादन', 'Edit Timetable'), route: '/manage-timetable', bg: '#e0f2fe', color: '#0284c7' },
    { icon: BookMarked, label: t('टाचण वही', 'Diary'), route: '/lesson-diary', bg: '#f0f9ff', color: '#0369a1' },
    { icon: Utensils, label: t('पोषण आहार', 'MDM'), route: '/mid-day-meal', bg: '#fff7ed', color: '#ea580c' },
    { icon: Megaphone, label: t('परिपत्रके', 'Circulars'), route: '/circulars', bg: '#fff1f2', color: '#e11d48' },
    { icon: Bell, label: t('सूचना', 'Alerts'), route: '/notifications', bg: '#f1f5f9', color: '#475569' }
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchSummary();
            }}
          />
        }
      >
        {/* Executive Hero */}
        <Animated.View style={{ transform: [{ translateY: heroSlide }] }}>
        <LinearGradient
          colors={['#0F172A', '#1E3A8A', '#0F172A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View style={styles.logoBox}>
              <Image
                source={require('../../assets/school-logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.monthPill}>
                <Text style={styles.monthTxt}>{localizeMonthLabel(month, isMarathi)}</Text>
              </View>
              <Pressable
                onPress={() => setLogoutOpen(true)}
                style={({ pressed }) => [styles.profileBtn, pressed && { opacity: 0.75 }]}
                hitSlop={8}
                accessibilityLabel={t('लॉगआउट', 'Logout')}
              >
                <LogOut size={19} color="#fecdd3" strokeWidth={2.2} />
              </Pressable>
            </View>
          </View>

          <Text style={styles.heroRole}>{t('प्रशासकीय कक्ष', 'ADMIN CONSOLE')}</Text>
          <Text style={styles.heroTitle}>{user?.name || t('मुख्याध्यापक', 'Principal')}</Text>
          <Text style={styles.heroSub}>
            {t('माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर', 'Vidyamandir High School & Jr. College, Rajapur')}
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStatCard}>
              <Users size={16} color="#6ee7b7" />
              <Text style={styles.heroStatNum}>{grandTotal}</Text>
              <Text style={styles.heroStatLbl}>{t('एकूण विद्यार्थी', 'Total Students')}</Text>
            </View>
            <View style={styles.heroStatCard}>
              <Layers size={16} color="#a5b4fc" />
              <Text style={styles.heroStatNum}>{classCount}</Text>
              <Text style={styles.heroStatLbl}>{t('नोंदवलेले वर्ग', 'Active Classes')}</Text>
            </View>
          </View>
        </LinearGradient>
        </Animated.View>

        {/* Gender Split Card */}
        {!loading && grandTotal > 0 ? (
          <View style={styles.splitCard}>
            <View style={styles.splitHeader}>
              <Text style={[styles.splitLbl, { color: colors.sky }]}>
                {t('मुले', 'Boys')}: {totalBoys} ({boysPct}%)
              </Text>
              <Text style={[styles.splitLbl, { color: colors.pink }]}>
                {t('मुली', 'Girls')}: {totalGirls} ({100 - boysPct}%)
              </Text>
            </View>
            <View style={styles.splitBar}>
              <View style={[styles.splitFill, { width: `${boysPct}%`, backgroundColor: '#3b82f6' }]} />
              <View style={[styles.splitFill, { width: `${100 - boysPct}%`, backgroundColor: '#ec4899' }]} />
            </View>
          </View>
        ) : null}

        {/* Frequently Used Tools (Prominent 2x2 Cards) */}
        <Animated.View style={{ transform: [{ translateY: cardsSlide }] }}>
        <Text style={styles.sectionTitle}>{t('नेहमी लागणाऱ्या सुविधा', 'Frequently Used')}</Text>
        <View style={styles.primaryGrid}>
          {primaryTools.map((tool) => (
            <Pressable
              key={tool.route}
              onPress={() => router.push(tool.route)}
              style={({ pressed }) => [styles.primaryCard, pressed && { transform: [{ scale: 0.97 }] }]}
            >
              <View style={styles.primaryTop}>
                <View style={[styles.primaryIcon, { backgroundColor: tool.bg }]}>
                  <tool.icon size={22} color={tool.color} strokeWidth={2.2} />
                </View>
                <ChevronRight size={16} color={colors.slate400} />
              </View>
              <Text style={styles.primaryLbl} numberOfLines={1}>{tool.label}</Text>
              <Text style={styles.primaryDesc} numberOfLines={1}>{tool.desc}</Text>
            </Pressable>
          ))}
        </View>

        {/* Other Admin Modules Grid */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>{t('इतर विभाग', 'More Modules')}</Text>
        <View style={styles.grid}>
          {otherTools.map((tool) => (
            <Pressable
              key={tool.route}
              onPress={() => router.push(tool.route)}
              style={({ pressed }) => [styles.gridItem, pressed && { transform: [{ scale: 0.96 }] }]}
            >
              <View style={[styles.gridIcon, { backgroundColor: tool.bg }]}>
                <tool.icon size={20} color={tool.color} />
              </View>
              <Text style={styles.gridLbl} numberOfLines={1}>
                {tool.label}
              </Text>
            </Pressable>
          ))}
        </View>
        </Animated.View>

        {/* Absent Teachers Today / Pending Substitutions */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
            {t('गैरहजर शिक्षक', 'Absent Teachers')}
          </Text>
          <Pressable
            onPress={() => router.push('/substitutions')}
            style={styles.seeAllBtn}
            hitSlop={6}
          >
            <Text style={styles.seeAllTxt}>{t('सर्व पहा', 'View all')}</Text>
            <ChevronRight size={14} color={colors.primary} />
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 18 }} />
        ) : absentGroups.length === 0 ? (
          <View style={styles.allPresentCard}>
            <View style={styles.allPresentIcon}>
              <CheckCircle2 size={20} color="#059669" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.allPresentTitle}>
                {t('सर्व शिक्षक उपस्थित आहेत!', 'All Teachers Present!')}
              </Text>
              <Text style={styles.allPresentSub}>
                {t('सध्या कोणतेही बदली तास प्रलंबित नाहीत.', 'No pending substitution tickets right now.')}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.absentListCard}>
            {absentGroups.map((group, idx) => {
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
                    styles.absentRow,
                    idx !== absentGroups.length - 1 && styles.absentDivider,
                    pressed && { backgroundColor: '#f8fafc' }
                  ]}
                >
                  <View style={styles.absentAvatar}>
                    <User size={17} color={hasPending ? '#b45309' : colors.slate500} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.absentName} numberOfLines={1}>{group.teacherName}</Text>
                    <Text style={styles.absentSub} numberOfLines={1}>
                      {group.date === todayStr ? t('आज', 'Today') : group.date} • {group.total} {t('तास', 'periods')}
                    </Text>
                  </View>
                  {hasPending ? (
                    <View style={[styles.absentBadge, { backgroundColor: '#fef3c7' }]}>
                      <Text style={[styles.absentBadgeTxt, { color: '#92400e' }]}>
                        {group.pending} {t('बाकी', 'left')}
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.absentBadge, { backgroundColor: '#ecfdf5' }]}>
                      <Text style={[styles.absentBadgeTxt, { color: '#047857' }]}>
                        {t('पूर्ण', 'Done')}
                      </Text>
                    </View>
                  )}
                  <ChevronRight size={16} color={colors.slate400} />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ConfirmModal
        visible={logoutOpen}
        variant="logout"
        title={t('लॉगआउट करायचे का?', 'Sign out?')}
        message={t('आपण खात्रीने बाहेर पडू इच्छिता का?', 'Are you sure you want to log out of your account?')}
        cancelText={t('रद्द करा', 'Cancel')}
        confirmText={t('लॉगआउट', 'Sign Out')}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={confirmLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  container: { padding: 16, paddingBottom: 32 },
  hero: {
    borderRadius: 26,
    padding: 20,
    marginBottom: 14,
    elevation: 8,
    shadowColor: '#1e1b4b',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  logoBox: { width: 44, height: 44, borderRadius: 13, backgroundColor: colors.white, padding: 4 },
  logo: { width: '100%', height: '100%' },
  monthPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999
  },
  monthTxt: { fontSize: 11, fontWeight: '700', color: '#fde68a' },
  profileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroRole: { fontSize: 10.5, fontWeight: '800', color: '#a5b4fc', letterSpacing: 0.6 },
  heroTitle: { fontSize: 22, fontWeight: '900', color: colors.white, marginTop: 2 },
  heroSub: { fontSize: 11.5, color: '#cbd5e1', marginTop: 3 },
  heroStats: { flexDirection: 'row', gap: 10, marginTop: 18 },
  heroStatCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)'
  },
  heroStatNum: { fontSize: 24, fontWeight: '900', color: colors.white, marginTop: 6 },
  heroStatLbl: { fontSize: 11, fontWeight: '600', color: '#e2e8f0', marginTop: 1 },
  splitCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18
  },
  splitHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  splitLbl: { fontSize: 12, fontWeight: '800' },
  splitBar: { height: 9, borderRadius: 6, overflow: 'hidden', flexDirection: 'row', backgroundColor: '#fce7f3' },
  splitFill: { height: '100%' },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: colors.slate900, marginBottom: 10 },
  primaryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  primaryCard: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  primaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  primaryIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  primaryLbl: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  primaryDesc: { fontSize: 11, fontWeight: '500', color: '#64748B', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: {
    width: '31%',
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 1
  },
  gridIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  gridLbl: { fontSize: 11.5, fontWeight: '800', color: colors.slate800 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 10 },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllTxt: { fontSize: 12, fontWeight: '700', color: colors.primary },
  allPresentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#ecfdf5',
    borderRadius: 15,
    padding: 13,
    borderWidth: 1,
    borderColor: '#a7f3d0'
  },
  allPresentIcon: { width: 38, height: 38, borderRadius: 11, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center' },
  allPresentTitle: { fontSize: 13.5, fontWeight: '800', color: '#065f46' },
  allPresentSub: { fontSize: 11.5, fontWeight: '600', color: '#047857', marginTop: 1 },
  absentListCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden'
  },
  absentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 12,
    paddingHorizontal: 13
  },
  absentDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  absentAvatar: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  absentName: { fontSize: 13.5, fontWeight: '800', color: colors.slate900 },
  absentSub: { fontSize: 11, fontWeight: '600', color: colors.slate500, marginTop: 1 },
  absentBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  absentBadgeTxt: { fontSize: 10.5, fontWeight: '800' }
});

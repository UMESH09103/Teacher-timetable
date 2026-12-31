import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  Calendar,
  Clock,
  BookOpen,
  UserCheck,
  ChevronRight,
  Layers,
  Repeat,
  CalendarOff,
  BookMarked,
  Megaphone,
  Bell,
  LogOut,
  KeyRound
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useIsClassTeacher } from '../../src/hooks/useIsClassTeacher';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import {
  getTodayDayName,
  DAY_NAMES_MARATHI,
  getPeriodTimingsForDay,
  formatLocalDateStr,
  formatClassLabel,
  getSubjectDisplay
} from '../../src/constants';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

const formatClassName = (clsObj) => {
  if (!clsObj) return '-';
  if (typeof clsObj === 'string') return clsObj;
  if (clsObj.displayName) return clsObj.displayName;
  if (clsObj.className && clsObj.division) return `${clsObj.className}-${clsObj.division}`;
  return clsObj.className || clsObj.name || '-';
};

export default function TeacherHomeScreen() {
  const { user, logout } = useAuth();
  const { t, isMarathi } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();
  const router = useRouter();

  const [schedule, setSchedule] = useState([]);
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

  const teacherId =
    (typeof user?.teacherId === 'object' ? user?.teacherId?._id : user?.teacherId) || null;
  const todayName = getTodayDayName();
  const todayDateStr = formatLocalDateStr();
  const isSunday = todayName === 'Sunday';

  const fetchToday = useCallback(async () => {
    if (!teacherId) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get(`/timetable/weekly?type=teacher&id=${teacherId}`);
      if (res.data?.success) setSchedule(res.data.data || []);
    } catch (err) {
      console.warn('Timetable fetch failed:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [teacherId]);

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  const todayLectures = schedule
    .filter((entry) => entry.day === todayName)
    .sort((a, b) => a.periodNumber - b.periodNumber);

  const timings = getPeriodTimingsForDay(todayName);
  const getTiming = (pNum) => timings.find((p) => p.period === pNum);

  const primaryTools = [
    isClassTeacher
      ? {
          icon: UserCheck,
          label: t('हजेरी नोंदवा', 'Mark Attendance'),
          desc: t('आजचे उपस्थित विद्यार्थी', 'Today’s present count'),
          route: '/mark-attendance',
          bg: '#F0FDFA',
          color: '#0D9488'
        }
      : {
          icon: Calendar,
          label: t('माझे वेळापत्रक', 'My Timetable'),
          desc: t('दैनिक व साप्ताहिक तास', 'Daily & weekly plan'),
          route: '/(teacher)/timetable',
          bg: '#EFF6FF',
          color: '#2563EB'
        },
    {
      icon: BookMarked,
      label: t('टाचण वही', 'Lesson Diary'),
      desc: t('घटक व गृहपाठ नोंद', 'Topics & homework'),
      route: '/lesson-diary',
      bg: '#EFF6FF',
      color: '#2563EB'
    },
    {
      icon: Repeat,
      label: t('बदली तास', 'Substitutions'),
      desc: t('नेमलेले पर्यायी तास', 'Assigned relief classes'),
      route: '/substitutions',
      bg: '#F1F5F9',
      color: '#334155'
    },
    {
      icon: CalendarOff,
      label: t('रजा अर्ज', 'Leave Requests'),
      desc: t('अर्ज व मंजुरी स्थिती', 'Apply & track status'),
      route: '/leaves',
      bg: '#FFFBEB',
      color: '#D97706'
    }
  ];

  const otherTools = [
    ...(isClassTeacher
      ? [{ icon: Layers, label: t('प्रवर्ग पटसंख्या', 'Categories'), route: '/category-strength', bg: '#eff6ff', color: '#2563EB' }]
      : []),
    { icon: Megaphone, label: t('परिपत्रके', 'Circulars'), route: '/circulars', bg: '#fef2f2', color: '#DC2626' },
    { icon: Bell, label: t('सूचना', 'Alerts'), route: '/notifications', bg: '#f0fdfa', color: '#0D9488' },
    { icon: KeyRound, label: t('पासवर्ड', 'Password'), route: '/change-password', bg: '#f1f5f9', color: '#334155' }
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
              fetchToday();
            }}
          />
        }
      >
        {/* Executive Hero Card */}
        <Animated.View style={{ transform: [{ translateY: heroSlide }] }}>
        <LinearGradient
          colors={['#0F172A', '#1E3A8A', '#0F172A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.heroLogoBox}>
              <Image
                source={require('../../assets/school-logo.png')}
                style={styles.heroLogo}
                resizeMode="contain"
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.heroDatePill}>
                <Text style={styles.heroDateText}>
                  {isMarathi ? DAY_NAMES_MARATHI[todayName] : todayName} • {todayDateStr}
                </Text>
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

          <Text style={styles.heroGreeting}>
            {t('नमस्कार,', 'Welcome back,')}
          </Text>
          <Text style={styles.heroName} numberOfLines={1}>
            {user?.name || t('शिक्षक', 'Teacher')}
          </Text>
          <Text style={styles.heroSub}>
            {t('माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर', 'Vidyamandir High School & Jr. College, Rajapur')}
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.statPill}>
              <Text style={styles.statNum}>{todayLectures.length}</Text>
              <Text style={styles.statLbl}>{t('आजचे तास', 'Today')}</Text>
            </View>
            <View style={styles.statPill}>
              <Text style={styles.statNum}>{schedule.length}</Text>
              <Text style={styles.statLbl}>{t('साप्ताहिक', 'Weekly')}</Text>
            </View>
            <Pressable
              onPress={() => router.push('/(teacher)/timetable')}
              style={[styles.statPill, styles.statCta]}
            >
              <Calendar size={18} color="#a5b4fc" />
              <Text style={styles.statLbl}>{t('वेळापत्रक', 'Schedule')}</Text>
            </Pressable>
          </View>
        </LinearGradient>
        </Animated.View>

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

        {/* Other Tools Row */}
        <Text style={[styles.sectionTitle, { marginTop: 18 }]}>{t('इतर सुविधा', 'More Tools')}</Text>
        <View style={styles.grid}>
          {otherTools.map((tool) => (
            <Pressable
              key={tool.route}
              onPress={() => router.push(tool.route)}
              style={({ pressed }) => [styles.gridItem, pressed && { transform: [{ scale: 0.96 }] }]}
            >
              <View style={[styles.gridIconWrap, { backgroundColor: tool.bg }]}>
                <tool.icon size={20} color={tool.color} />
              </View>
              <Text style={styles.gridLabel} numberOfLines={1}>
                {tool.label}
              </Text>
            </Pressable>
          ))}
        </View>
        </Animated.View>

        {/* Today's Schedule */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('आजच्या तासिका', "Today's Lectures")}</Text>
          <Pressable
            onPress={() => router.push('/(teacher)/timetable')}
            style={styles.seeAllBtn}
          >
            <Text style={styles.seeAllText}>{t('सर्व पहा', 'See all')}</Text>
            <ChevronRight size={14} color={colors.primary} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : isSunday ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{t('आज रविवार सुट्टी आहे', 'Sunday Holiday')}</Text>
            <Text style={styles.emptySub}>
              {t('वेळापत्रक टॅबमध्ये पूर्ण आठवड्याचे नियोजन पहा.', 'Open the Timetable tab to view your weekly plan.')}
            </Text>
          </View>
        ) : todayLectures.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              {t('आज कोणतीही तासिका नोंदवलेली नाही', 'No lectures scheduled today')}
            </Text>
            <Text style={styles.emptySub}>
              {t('रिफ्रेश करण्यासाठी खाली खेचा.', 'Pull down to refresh your schedule.')}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {todayLectures.map((entry, idx) => {
              const slot = getTiming(entry.periodNumber);
              const accentColors = ['#4f46e5', '#059669', '#0284c7', '#7c3aed', '#d97706', '#e11d48'];
              const accent = accentColors[idx % accentColors.length];
              return (
                <View key={entry._id || `${entry.day}-${entry.periodNumber}`} style={styles.lectureCard}>
                  <View style={[styles.accentStripe, { backgroundColor: accent }]} />
                  <View style={[styles.periodBadge, { backgroundColor: `${accent}15` }]}>
                    <Text style={[styles.periodText, { color: accent }]}>
                      {isMarathi ? `तास ${entry.periodNumber}` : `P${entry.periodNumber}`}
                    </Text>
                  </View>
                  <View style={styles.lectureInfo}>
                    <Text style={styles.subjectText} numberOfLines={1}>
                      {getSubjectDisplay(entry.subjectId || entry.subjectName, isMarathi, t('विषय', 'Subject'))}
                    </Text>
                    <View style={styles.metaRow}>
                      <BookOpen size={12} color={colors.primary} />
                      <Text style={[styles.metaText, { color: colors.primary, fontWeight: '800' }]}>
                        {formatClassLabel(entry.classId, isMarathi)}
                      </Text>
                      {slot ? (
                        <>
                          <Clock size={12} color={colors.slate400} style={{ marginLeft: 8 }} />
                          <Text style={styles.metaText}>
                            {slot.startTime} - {slot.endTime}
                          </Text>
                        </>
                      ) : null}
                    </View>
                  </View>
                </View>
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
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#1e1b4b',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  heroLogoBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.white,
    padding: 4
  },
  heroLogo: { width: '100%', height: '100%' },
  heroDatePill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999
  },
  heroDateText: { fontSize: 11.5, fontWeight: '700', color: '#fde68a' },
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
  heroGreeting: { fontSize: 13, color: '#cbd5e1', fontWeight: '600' },
  heroName: { fontSize: 23, fontWeight: '900', color: colors.white, marginTop: 2 },
  heroSub: { fontSize: 11.5, color: '#a5b4fc', marginTop: 4, fontWeight: '600' },
  heroStats: { flexDirection: 'row', gap: 10, marginTop: 18 },
  statPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)'
  },
  statCta: { justifyContent: 'center', gap: 2 },
  statNum: { fontSize: 21, fontWeight: '900', color: colors.white },
  statLbl: { fontSize: 10.5, fontWeight: '700', color: '#e2e8f0', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 10
  },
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
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, marginBottom: 10 },
  seeAllText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  gridItem: {
    width: '31%',
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 1
  },
  gridIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6
  },
  gridLabel: { fontSize: 10.5, fontWeight: '800', color: colors.slate700 },
  centerBox: { padding: 30, alignItems: 'center' },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center'
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: colors.slate800, textAlign: 'center' },
  emptySub: { fontSize: 12, color: colors.slate500, textAlign: 'center', marginTop: 4 },
  lectureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  accentStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4
  },
  periodBadge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4
  },
  periodText: { fontSize: 14, fontWeight: '900' },
  lectureInfo: { flex: 1 },
  subjectText: { fontSize: 14.5, fontWeight: '800', color: colors.slate900 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaText: { fontSize: 12, color: colors.slate500, fontWeight: '600' }
});

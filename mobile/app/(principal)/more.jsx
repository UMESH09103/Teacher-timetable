import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Globe,
  LogOut,
  ShieldCheck,
  CalendarOff,
  Repeat,
  Utensils,
  Megaphone,
  Trophy,
  BookMarked,
  Layers,
  UserCheck,
  KeyRound,
  Bell,
  ChevronRight,
  Users,
  Calendar,
  School,
  BookOpen,
  Clock
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import { ThemeSettingsRows } from '../../src/components/ThemeSettingsRows';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

export default function PrincipalMoreScreen() {
  const { user, logout } = useAuth();
  const { isMarathi, toggleLanguage, t } = useLanguage();
  const router = useRouter();

  const [pendingLeaves, setPendingLeaves] = useState(0);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const loadBadges = useCallback(async () => {
    try {
      const [leavesRes, notifRes] = await Promise.allSettled([
        api.get('/leaves?status=pending'),
        api.get('/notifications')
      ]);
      if (leavesRes.status === 'fulfilled' && leavesRes.value.data?.success) {
        setPendingLeaves((leavesRes.value.data.data || []).length);
      }
      if (notifRes.status === 'fulfilled' && notifRes.value.data?.success) {
        const list = notifRes.value.data.data || [];
        setUnreadAlerts(list.filter((n) => !n.isRead).length);
      }
    } catch {
      // silent fallback
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBadges();
  }, [loadBadges]);

  const handleLogout = () => {
    setLogoutOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutOpen(false);
    await logout();
    router.replace('/login');
  };

  const groups = [
    {
      title: t('उपस्थिती व पटसंख्या', 'Attendance & Strength'),
      items: [
        {
          icon: UserCheck,
          title: t('वर्ग उपस्थिती अहवाल', 'Class Attendance'),
          desc: t('आजची वर्गनिहाय हजेरी व टक्केवारी पहा', 'Daily class-wise attendance & stats'),
          route: '/mark-attendance',
          bg: '#ecfdf5',
          color: '#059669'
        },
        {
          icon: Layers,
          title: t('प्रवर्गनिहाय पटसंख्या नोंदवही', 'Category Strength Register'),
          desc: t('अ.जा., अ.ज., वि.जा./भ.ज., वि.मा.प्र., इ.मा.व., खुला सारांश', 'School-wide social category register'),
          route: '/category-strength',
          bg: '#eef2ff',
          color: '#4f46e5'
        }
      ]
    },
    {
      title: t('कर्मचारी व दैनंदिन नियोजन', 'Staff & Daily Operations'),
      items: [
        {
          icon: Users,
          title: t('शिक्षक व्यवस्थापन', 'Manage Teachers'),
          desc: t('शिक्षक जोडा, माहिती बदला किंवा हटवा', 'Add, edit, call, or delete teachers'),
          route: '/teachers',
          bg: '#eef2ff',
          color: '#4f46e5'
        },
        {
          icon: Calendar,
          title: t('वर्ग वेळापत्रक संपादन', 'Edit Class Timetable'),
          desc: t('वर्गानुसार विषय व शिक्षक नेमा', 'Assign teachers per subject & class'),
          route: '/manage-timetable',
          bg: '#f0f9ff',
          color: '#0284c7'
        },
        {
          icon: Clock,
          title: t('तासिका वेळा सेटिंग्ज', 'Period Timings'),
          desc: t('वारानुसार तासिकांची वेळ व संख्या बदला', 'Customize period times per day'),
          route: '/period-timings',
          bg: '#fffbeb',
          color: '#d97706'
        },
        {
          icon: Calendar,
          title: t('शिक्षक वेळापत्रक', 'Teacher Timetable'),
          desc: t('शिक्षकानुसार दैनिक व साप्ताहिक वेळापत्रक', 'View daily & weekly schedule per teacher'),
          route: '/teacher-timetable',
          bg: '#ecfeff',
          color: '#0891b2'
        },
        {
          icon: School,
          title: t('वर्ग व्यवस्थापन', 'Manage Classes'),
          desc: t('नवीन वर्ग, तुकडी व वर्गशिक्षक नेमा', 'Add, edit, or delete classes & teachers'),
          route: '/manage-classes',
          bg: '#ecfdf5',
          color: '#059669'
        },
        {
          icon: BookOpen,
          title: t('विषय व्यवस्थापन', 'Manage Subjects'),
          desc: t('नवीन विषय जोडा, बदला किंवा हटवा', 'Add, edit, or delete school subjects'),
          route: '/manage-subjects',
          bg: '#f5f3ff',
          color: '#7c3aed'
        },
        {
          icon: CalendarOff,
          title: t('रजा अर्ज मंजुरी', 'Leave Approvals'),
          desc: t('शिक्षकांचे प्रलंबित रजा अर्ज मंजूर किंवा नामंजूर करा', 'Approve or reject teacher leave requests'),
          route: '/leaves',
          bg: '#fffbeb',
          color: '#d97706',
          badge: pendingLeaves > 0 ? pendingLeaves : null,
          badgeColor: '#d97706'
        },
        {
          icon: Repeat,
          title: t('पर्यायी तास नियोजन', 'Substitutions Center'),
          desc: t('गैरहजर शिक्षकांचे बदली तास व स्थिती', 'Track relief classes & WhatsApp share'),
          route: '/substitutions',
          bg: '#f5f3ff',
          color: '#7c3aed'
        },
        {
          icon: BookMarked,
          title: t('टाचण वही आढावा', 'Lesson Diary Overview'),
          desc: t('शिक्षकांच्या दैनंदिन पाठ नोंदी व गृहपाठ', 'Review daily teaching logs & homework'),
          route: '/lesson-diary',
          bg: '#f0f9ff',
          color: '#0284c7'
        }
      ]
    },
    {
      title: t('उपक्रम व संवाद', 'Schemes & Communication'),
      items: [
        {
          icon: Utensils,
          title: t('शालेय पोषण आहार', 'Mid-Day Meal (MDM)'),
          desc: t('दैनंदिन आहार मेनू व लाभार्थी विद्यार्थी', 'Daily meal menu & students served'),
          route: '/mid-day-meal',
          bg: '#fff7ed',
          color: '#ea580c'
        },
        {
          icon: Trophy,
          title: t('क्रीडा व समित्या अहवाल', 'Sports & Committees'),
          desc: t('विविध समित्यांचे कार्यक्रम व अहवाल', 'Activity logs & committee reports'),
          route: '/committees',
          bg: '#fdf4ff',
          color: '#c026d3'
        },
        {
          icon: Megaphone,
          title: t('परिपत्रके व सूचना', 'Circulars & Notices'),
          desc: t('नवीन सूचना प्रसिद्ध करा व व्हॉट्सॲपवर पाठवा', 'Publish notices, pin & share updates'),
          route: '/circulars',
          bg: '#fff1f2',
          color: '#e11d48'
        },
        {
          icon: Bell,
          title: t('सूचना', 'Notifications'),
          desc: t('रजा अर्ज व प्रणाली संदेश', 'Leave alerts & system updates'),
          route: '/notifications',
          bg: '#f1f5f9',
          color: '#475569',
          badge: unreadAlerts > 0 ? unreadAlerts : null,
          badgeColor: colors.primary
        }
      ]
    }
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
              loadBadges();
            }}
          />
        }
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.title}>{t('सर्व प्रशासकीय विभाग', 'Admin Modules')}</Text>
          <Text style={styles.subtitle}>
            {t('सर्व शालेय सुविधा एकाच ठिकाणी व्यवस्थित वर्गीकृत', 'All school management tools organized clearly')}
          </Text>
        </View>

        {/* Admin Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <ShieldCheck size={28} color="#d97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user?.name || t('मुख्याध्यापक', 'Principal')}</Text>
            <Text style={styles.meta}>
              {user?.phone || user?.teacherId?.phone
                ? `📞 ${user?.phone || user?.teacherId?.phone}`
                : user?.email || ''}
            </Text>
            {user?.email && (user?.phone || user?.teacherId?.phone) ? (
              <Text style={styles.meta}>{user.email}</Text>
            ) : null}
          </View>
          <View style={styles.rolePill}>
            <Text style={styles.rolePillTxt}>{t('प्रशासक', 'Admin')}</Text>
          </View>
        </View>

        {/* Grouped Module Cards */}
        {groups.map((group) => (
          <View key={group.title} style={styles.groupBlock}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.groupCard}>
              {group.items.map((item, idx) => (
                <Pressable
                  key={item.route}
                  onPress={() => router.push(item.route)}
                  style={({ pressed }) => [
                    styles.rowItem,
                    idx !== group.items.length - 1 && styles.rowBorder,
                    pressed && styles.rowPressed
                  ]}
                >
                  <View style={[styles.iconBadge, { backgroundColor: item.bg }]}>
                    <item.icon size={20} color={item.color} strokeWidth={2.2} />
                  </View>

                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.rowDesc} numberOfLines={1}>
                      {item.desc}
                    </Text>
                  </View>

                  {item.badge ? (
                    <View style={[styles.countBadge, { backgroundColor: item.badgeColor }]}>
                      <Text style={styles.countBadgeTxt}>{item.badge}</Text>
                    </View>
                  ) : null}

                  <ChevronRight size={17} color={colors.slate400} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Account & Settings */}
        <View style={styles.groupBlock}>
          <Text style={styles.groupTitle}>{t('खाते व सेटिंग्ज', 'Account & Settings')}</Text>
          <View style={styles.groupCard}>
            <Pressable
              onPress={() => router.push('/change-password')}
              style={({ pressed }) => [styles.rowItem, styles.rowBorder, pressed && styles.rowPressed]}
            >
              <View style={[styles.iconBadge, { backgroundColor: '#f1f5f9' }]}>
                <KeyRound size={20} color={colors.slate700} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{t('पासवर्ड बदला', 'Change Password')}</Text>
                <Text style={styles.rowDesc}>{t('आपल्या खात्याची सुरक्षा अद्ययावत करा', 'Update your login password')}</Text>
              </View>
              <ChevronRight size={17} color={colors.slate400} />
            </Pressable>

            <Pressable
              onPress={toggleLanguage}
              style={({ pressed }) => [styles.rowItem, pressed && styles.rowPressed]}
            >
              <View style={[styles.iconBadge, { backgroundColor: colors.primaryLight }]}>
                <Globe size={20} color={colors.primary} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{t('भाषा बदला', 'App Language')}</Text>
                <Text style={styles.rowDesc}>{t('मराठी किंवा इंग्रजी निवडा', 'Switch between Marathi & English')}</Text>
              </View>
              <View style={styles.langBadge}>
                <Text style={styles.langBadgeTxt}>{isMarathi ? 'मराठी' : 'EN'}</Text>
              </View>
            </Pressable>
            <ThemeSettingsRows />
          </View>
        </View>

        {/* Logout */}
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
        >
          <LogOut size={18} color={colors.danger} />
          <Text style={styles.logoutText}>{t('लॉगआउट करा', 'Sign Out')}</Text>
        </Pressable>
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
  container: { padding: 16, paddingBottom: 36 },
  pageHeader: { marginBottom: 14 },
  title: { fontSize: 22, fontWeight: '900', color: colors.slate900 },
  subtitle: { fontSize: 12, fontWeight: '600', color: colors.slate500, marginTop: 2 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 18,
    elevation: 1
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  name: { fontSize: 15.5, fontWeight: '900', color: colors.slate900 },
  meta: { fontSize: 12, color: colors.slate500, marginTop: 2 },
  rolePill: {
    backgroundColor: colors.amberLight,
    borderWidth: 1,
    borderColor: '#fde68a',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  rolePillTxt: { fontSize: 10.5, fontWeight: '800', color: '#b45309' },
  groupBlock: { marginBottom: 16 },
  groupTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.slate500,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 8,
    marginLeft: 4
  },
  groupCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
    elevation: 1
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  rowPressed: {
    backgroundColor: '#f8fafc'
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  rowDesc: { fontSize: 11.5, color: colors.slate500, marginTop: 2, fontWeight: '500' },
  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  countBadgeTxt: { fontSize: 11, fontWeight: '900', color: colors.white },
  langBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  langBadgeTxt: { fontSize: 11, fontWeight: '800', color: colors.primary },
  logoutBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 16,
    paddingVertical: 14
  },
  logoutText: { fontSize: 14, fontWeight: '800', color: colors.danger }
});

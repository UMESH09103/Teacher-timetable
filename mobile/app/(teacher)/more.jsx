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
  UserCircle,
  CalendarOff,
  Repeat,
  BookMarked,
  Megaphone,
  Trophy,
  Bell,
  KeyRound,
  Layers,
  UserCheck,
  ChevronRight
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useIsClassTeacher } from '../../src/hooks/useIsClassTeacher';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import { ThemeSettingsRows } from '../../src/components/ThemeSettingsRows';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

export default function TeacherMoreScreen() {
  const { user, logout } = useAuth();
  const { isMarathi, toggleLanguage, t } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();
  const router = useRouter();

  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const loadBadges = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data?.success) {
        setUnreadAlerts((res.data.data || []).filter((n) => !n.isRead).length);
      }
    } catch {
      // silent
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
    ...(isClassTeacher
      ? [
          {
            title: t('उपस्थिती व पटसंख्या', 'Attendance & Strength'),
            items: [
              {
                icon: UserCheck,
                title: t('दैनिक उपस्थिती नोंदवा', 'Mark Attendance'),
                desc: t('आजचे उपस्थित मुले व मुली नोंदवा', 'Submit daily boys & girls present count'),
                route: '/mark-attendance',
                bg: '#ecfdf5',
                color: '#059669'
              },
              {
                icon: Layers,
                title: t('प्रवर्गनिहाय पटसंख्या', 'Category Strength'),
                desc: t('अ.जा., अ.ज., वि.जा./भ.ज., वि.मा.प्र., इ.मा.व., खुला नोंद', 'Edit class social category counts'),
                route: '/category-strength',
                bg: '#eef2ff',
                color: '#4f46e5'
              }
            ]
          }
        ]
      : []),
    {
      title: t('माझे शालेय कामकाज', 'Daily Teaching Work'),
      items: [
        {
          icon: Repeat,
          title: t('पर्यायी तास (बदली)', 'Substitutions'),
          desc: t('नेमलेले बदली तास पहा व पूर्ण करा', 'View & complete assigned relief classes'),
          route: '/substitutions',
          bg: '#f5f3ff',
          color: '#7c3aed'
        },
        {
          icon: CalendarOff,
          title: t('ऑनलाइन रजा अर्ज', 'Leave Requests'),
          desc: t('नवीन रजा अर्ज करा व मंजुरी स्थिती पहा', 'Apply for leave & track approval status'),
          route: '/leaves',
          bg: '#fffbeb',
          color: '#d97706'
        },
        {
          icon: BookMarked,
          title: t('डिजिटल टाचण वही व गृहपाठ', 'Lesson Diary & Homework'),
          desc: t('शिकवलेले घटक व गृहपाठ नोंदवा', 'Log daily topics taught & homework'),
          route: '/lesson-diary',
          bg: '#f0f9ff',
          color: '#0284c7'
        }
      ]
    },
    {
      title: t('संवाद व उपक्रम', 'Updates & Activities'),
      items: [
        {
          icon: Trophy,
          title: t('क्रीडा व समित्या अहवाल', 'Sports & Committees'),
          desc: t('कार्यक्रम व समिती अहवाल जोडा', 'Post committee & sports reports'),
          route: '/committees',
          bg: '#fdf4ff',
          color: '#c026d3'
        },
        {
          icon: Megaphone,
          title: t('परिपत्रके व सूचना', 'Circulars & Notices'),
          desc: t('प्राचार्यांच्या सूचना व परिपत्रके वाचा', 'Read official notices & circulars'),
          route: '/circulars',
          bg: '#fff1f2',
          color: '#e11d48'
        },
        {
          icon: Bell,
          title: t('सूचना', 'Notifications'),
          desc: t('बदली तास व रजा मंजुरी अलर्ट', 'Alerts for relief & leave status'),
          route: '/notifications',
          bg: '#f1f5f9',
          color: '#475569',
          badge: unreadAlerts > 0 ? unreadAlerts : null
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
        <View style={styles.pageHeader}>
          <Text style={styles.title}>{t('सर्व सुविधा व प्रोफाइल', 'Features & Profile')}</Text>
          <Text style={styles.subtitle}>
            {t('आपले सर्व दैनंदिन शालेय विभाग एकाच ठिकाणी', 'All your daily school tools in one place')}
          </Text>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <UserCircle size={32} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.name || t('शिक्षक', 'Teacher')}</Text>
            <Text style={styles.userMeta}>
              {user?.phone || user?.teacherId?.phone
                ? `📞 ${user?.phone || user?.teacherId?.phone}`
                : user?.email || ''}
            </Text>
            {user?.email && (user?.phone || user?.teacherId?.phone) ? (
              <Text style={styles.userMeta}>{user.email}</Text>
            ) : null}
          </View>
          <View style={styles.rolePill}>
            <Text style={styles.rolePillTxt}>{t('शिक्षक', 'Teacher')}</Text>
          </View>
        </View>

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
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeTxt}>{item.badge}</Text>
                    </View>
                  ) : null}
                  <ChevronRight size={17} color={colors.slate400} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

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
                <Text style={styles.rowDesc}>{t('आपला लॉगिन पासवर्ड अद्ययावत करा', 'Update your account password')}</Text>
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
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center'
  },
  userName: { fontSize: 15.5, fontWeight: '900', color: colors.slate900 },
  userMeta: { fontSize: 12, color: colors.slate500, marginTop: 2 },
  rolePill: {
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  rolePillTxt: { fontSize: 10.5, fontWeight: '800', color: '#047857' },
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
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  rowPressed: { backgroundColor: '#f8fafc' },
  iconBadge: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: 14, fontWeight: '800', color: colors.slate900 },
  rowDesc: { fontSize: 11.5, color: colors.slate500, marginTop: 2, fontWeight: '500' },
  countBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  countBadgeTxt: { fontSize: 11, fontWeight: '900', color: colors.white },
  langBadge: { backgroundColor: colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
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

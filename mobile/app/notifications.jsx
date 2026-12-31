import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bell, CheckCheck, Clock } from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useLanguage } from '../src/context/LanguageContext';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

export default function NotificationsScreen() {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data?.success) setItems(res.data.data || []);
    } catch (err) {
      console.warn('Notifications error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    const unread = items.filter((n) => !n.isRead);
    await Promise.allSettled(unread.map((n) => api.put(`/notifications/${n._id}/read`)));
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('सूचना (Notifications)', 'Notifications')}
        subtitle={`${unreadCount} ${t('न वाचलेल्या', 'unread')} • ${items.length} ${t('एकूण', 'total')}`}
        right={
          unreadCount > 0 ? (
            <Pressable onPress={markAllRead} style={styles.markBtn}>
              <CheckCheck size={17} color={colors.primary} />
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
              fetchList();
            }}
          />
        }
      >
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Bell size={34} color={colors.slate400} />
            <Text style={styles.emptyTxt}>{t('कोणत्याही नवीन सूचना नाहीत', 'No notifications yet')}</Text>
          </View>
        ) : (
          items.map((n) => (
            <Pressable
              key={n._id}
              onPress={() => (!n.isRead ? markRead(n._id) : null)}
              style={[styles.card, !n.isRead && styles.unread]}
            >
              <View style={[styles.iconBox, !n.isRead ? { backgroundColor: colors.primaryLight } : { backgroundColor: '#f1f5f9' }]}>
                <Bell size={17} color={!n.isRead ? colors.primary : colors.slate500} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.title} numberOfLines={1}>
                    {n.title || t('सूचना', 'Alert')}
                  </Text>
                  {!n.isRead ? <View style={styles.dot} /> : null}
                </View>
                <Text style={styles.msg}>{n.message}</Text>
                <View style={styles.dateRow}>
                  <Clock size={11} color={colors.slate400} />
                  <Text style={styles.date}>{(n.createdAt || '').slice(0, 10)}</Text>
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  markBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, gap: 10, paddingBottom: 36 },
  empty: { alignItems: 'center', padding: 48, gap: 10 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: colors.slate500 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1
  },
  unread: { borderColor: '#a5b4fc', backgroundColor: '#f5f7ff' },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 14, fontWeight: '800', color: colors.slate900, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  msg: { fontSize: 12.5, color: colors.slate700, marginTop: 3, lineHeight: 18 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  date: { fontSize: 11, color: colors.slate400, fontWeight: '600' }
});

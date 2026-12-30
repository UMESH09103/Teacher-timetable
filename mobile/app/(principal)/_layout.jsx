import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { LayoutDashboard, Radio, Repeat, CalendarOff, LayoutGrid } from 'lucide-react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import { colors } from '../../src/theme/colors';

export default function PrincipalTabsLayout() {
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.slate400,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopWidth: 0,
          height: Platform.OS === 'ios' ? 82 : 66,
          paddingBottom: Platform.OS === 'ios' ? 22 : 10,
          paddingTop: 8,
          elevation: 16,
          shadowColor: '#0f172a',
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 }
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '800',
          marginTop: 2
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('डॅशबोर्ड', 'Dashboard'),
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: t('लाइव्ह तास', 'Live'),
          tabBarIcon: ({ color, size }) => <Radio size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="substitutions"
        options={{
          title: t('बदली तास', 'Relief'),
          tabBarIcon: ({ color, size }) => <Repeat size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="leaves"
        options={{
          title: t('रजा अर्ज', 'Leaves'),
          tabBarIcon: ({ color, size }) => <CalendarOff size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('सर्व विभाग', 'Modules'),
          tabBarIcon: ({ color, size }) => <LayoutGrid size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
    </Tabs>
  );
}

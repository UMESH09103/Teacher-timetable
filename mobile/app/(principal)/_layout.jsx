import React from 'react';
import { View, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { LayoutDashboard, Radio, Repeat, CalendarOff, LayoutGrid } from 'lucide-react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAppTheme } from '../../src/context/ThemeContext';

const TabIconPill = ({ Icon, color, focused, activeBg }) => (
  <View
    style={{
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: focused ? activeBg : 'transparent',
      alignItems: 'center',
      justifyContent: 'center'
    }}
  >
    <Icon size={20} color={color} strokeWidth={focused ? 2.4 : 2} />
  </View>
);

export default function PrincipalTabsLayout() {
  const { t } = useLanguage();
  const { colors } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 86 : 70,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          paddingTop: 7,
          elevation: 8
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '700',
          marginTop: 2
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('मुख्यपृष्ठ', 'Dashboard'),
          tabBarIcon: ({ color, focused }) => (
            <TabIconPill Icon={LayoutDashboard} color={color} focused={focused} activeBg={colors.primaryLight} />
          )
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          title: t('लाइव्ह तास', 'Live'),
          tabBarIcon: ({ color, focused }) => (
            <TabIconPill Icon={Radio} color={color} focused={focused} activeBg={colors.primaryLight} />
          )
        }}
      />
      <Tabs.Screen
        name="substitutions"
        options={{
          title: t('बदली तास', 'Relief'),
          tabBarIcon: ({ color, focused }) => (
            <TabIconPill Icon={Repeat} color={color} focused={focused} activeBg={colors.primaryLight} />
          )
        }}
      />
      <Tabs.Screen
        name="leaves"
        options={{
          title: t('रजा अर्ज', 'Leaves'),
          tabBarIcon: ({ color, focused }) => (
            <TabIconPill Icon={CalendarOff} color={color} focused={focused} activeBg={colors.primaryLight} />
          )
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t('अधिक', 'More'),
          tabBarIcon: ({ color, focused }) => (
            <TabIconPill Icon={LayoutGrid} color={color} focused={focused} activeBg={colors.primaryLight} />
          )
        }}
      />
    </Tabs>
  );
}

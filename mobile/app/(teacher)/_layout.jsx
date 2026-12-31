import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Home, Calendar, UserCheck, Repeat, LayoutGrid } from 'lucide-react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import { useIsClassTeacher } from '../../src/hooks/useIsClassTeacher';
import { colors } from '../../src/theme/colors';

export default function TeacherTabsLayout() {
  const { t } = useLanguage();
  const { isClassTeacher } = useIsClassTeacher();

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
          fontSize: 10.5,
          fontWeight: '800',
          marginTop: 2
        }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('मुख्य', 'Home'),
          tabBarIcon: ({ color, size }) => <Home size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="timetable"
        options={{
          title: t('वेळापत्रक', 'Timetable'),
          tabBarIcon: ({ color, size }) => <Calendar size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          href: isClassTeacher ? undefined : null,
          title: t('उपस्थिती', 'Strength'),
          tabBarIcon: ({ color, size }) => <UserCheck size={size - 2} color={color} strokeWidth={2.3} />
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
        name="more"
        options={{
          title: t('सुविधा', 'More'),
          tabBarIcon: ({ color, size }) => <LayoutGrid size={size - 2} color={color} strokeWidth={2.3} />
        }}
      />
    </Tabs>
  );
}

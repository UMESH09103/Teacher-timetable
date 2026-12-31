import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_500Medium,
  NotoSansDevanagari_600SemiBold,
  NotoSansDevanagari_700Bold,
  NotoSansDevanagari_800ExtraBold,
  NotoSansDevanagari_900Black
} from '@expo-google-fonts/noto-sans-devanagari';
import { AuthProvider } from '../src/context/AuthContext';
import { LanguageProvider } from '../src/context/LanguageContext';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { applyMarathiFont } from '../src/utils/applyMarathiFont';

function AppShell() {
  const { isDark, colors } = useAppTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bg} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.bg }
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(teacher)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(principal)" options={{ animation: 'fade' }} />
        <Stack.Screen name="leaves" />
        <Stack.Screen name="substitutions" />
        <Stack.Screen name="substitution-detail" />
        <Stack.Screen name="lesson-diary" />
        <Stack.Screen name="circulars" />
        <Stack.Screen name="category-strength" />
        <Stack.Screen name="mark-attendance" />
        <Stack.Screen name="mid-day-meal" />
        <Stack.Screen name="committees" />
        <Stack.Screen name="change-password" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="teachers" />
        <Stack.Screen name="manage-timetable" />
        <Stack.Screen name="period-timings" />
        <Stack.Screen name="manage-classes" />
        <Stack.Screen name="manage-subjects" />
        <Stack.Screen name="teacher-timetable" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_500Medium,
    NotoSansDevanagari_600SemiBold,
    NotoSansDevanagari_700Bold,
    NotoSansDevanagari_800ExtraBold,
    NotoSansDevanagari_900Black
  });

  useEffect(() => {
    if (fontsLoaded && !fontError) {
      applyMarathiFont();
    }
  }, [fontsLoaded, fontError]);

  if (fontsLoaded && !fontError) {
    applyMarathiFont();
  }

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

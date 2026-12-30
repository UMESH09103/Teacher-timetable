import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  Pressable,
  Animated,
  StyleSheet
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { WifiOff, RefreshCw, CheckCircle2, ArrowRight } from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { checkBackendHealth, API_BASE_URL } from '../src/services/api';
import { colors } from '../src/theme/colors';

/**
 * Startup flow:
 * Splash → Initialization → Backend Connectivity Check → Auth Check
 *   → Valid Session: Dashboard (Principal / Teacher)
 *   → No Session: Login Page
 *   → Connection Failed: Error UI + Retry Button
 */
export default function StartupGate() {
  const router = useRouter();
  const { loading: authLoading, isAuthenticated, isPrincipal } = useAuth();
  const { t } = useLanguage();

  // 'init' | 'connectivity' | 'auth' | 'error'
  const [stage, setStage] = useState('init');
  const [errorDetail, setErrorDetail] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 7, useNativeDriver: true })
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const runConnectivityCheck = useCallback(async () => {
    setStage('init');
    setErrorDetail('');

    // Brief smooth splash step so branding renders cleanly
    await new Promise((r) => setTimeout(r, 350));

    setStage('connectivity');
    try {
      const ok = await checkBackendHealth();
      if (!ok) {
        throw new Error('Server returned an unexpected response.');
      }
      setStage('auth');
    } catch (err) {
      setErrorDetail(
        err?.message ||
          t(
            'सर्व्हरशी संपर्क साधता आला नाही. कृपया इंटरनेट किंवा सर्व्हर तपासा.',
            'Could not reach the backend server. Please check your internet or server status.'
          )
      );
      setStage('error');
    }
  }, [t]);

  useEffect(() => {
    runConnectivityCheck();
  }, [runConnectivityCheck, retryTick]);

  // Once connectivity passes AND auth restore completes, route to Dashboard or Login
  useEffect(() => {
    if (stage !== 'auth' || authLoading) return;

    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace(isPrincipal ? '/(principal)' : '/(teacher)');
      } else {
        router.replace('/login');
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [stage, authLoading, isAuthenticated, isPrincipal, router]);

  const handleRetry = () => {
    setRetryTick((n) => n + 1);
  };

  const steps = [
    {
      key: 'init',
      label: t('अॅप सुरू होत आहे', 'Application initialization'),
      done: stage === 'connectivity' || stage === 'auth'
    },
    {
      key: 'connectivity',
      label: t('सर्व्हर कनेक्शन तपासत आहे', 'Backend connectivity check'),
      done: stage === 'auth'
    },
    {
      key: 'auth',
      label: t('लॉगिन सत्र तपासत आहे', 'Authentication check'),
      done: stage === 'auth' && !authLoading
    }
  ];

  return (
    <LinearGradient colors={['#0f172a', '#1e1b4b', '#0f172a']} style={styles.container}>
      <StatusBar style="light" />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }
        ]}
      >
        {/* School Emblem */}
        <View style={styles.logoBox}>
          <Image
            source={require('../assets/school-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.schoolName}>
          {t('विद्यामंदिर राजापूर', 'Vidyamandir Rajapur')}
        </Text>
        <Text style={styles.schoolSub}>
          {t('स्मार्ट वेळापत्रक व उपस्थिती पोर्टल', 'Smart Timetable & Attendance Portal')}
        </Text>

        {stage === 'error' ? (
          <View style={styles.errorCard}>
            <View style={styles.errorIconWrap}>
              <WifiOff size={26} color={colors.danger} />
            </View>
            <Text style={styles.errorTitle}>
              {t('सर्व्हर कनेक्शन अयशस्वी', 'Connection Failed')}
            </Text>
            <Text style={styles.errorMsg}>
              {t(
                'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही. कृपया आपले इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.',
                'Unable to connect to the backend server. Please verify your internet connection and try again.'
              )}
            </Text>
            {errorDetail ? (
              <Text style={styles.urlHint} numberOfLines={2}>
                {API_BASE_URL}
              </Text>
            ) : null}

            <Pressable
              onPress={handleRetry}
              style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.85 }]}
            >
              <RefreshCw size={16} color={colors.white} />
              <Text style={styles.retryText}>{t('पुन्हा प्रयत्न करा', 'Retry Connection')}</Text>
            </Pressable>

            <Pressable
              onPress={() => router.replace('/login')}
              style={styles.skipBtn}
            >
              <Text style={styles.skipText}>{t('लॉगिन पृष्ठावर जा', 'Open Login Page')}</Text>
              <ArrowRight size={14} color="#cbd5e1" />
            </Pressable>
          </View>
        ) : (
          <View style={styles.stepsCard}>
            {steps.map((step) => {
              const active = stage === step.key && !step.done;
              return (
                <View key={step.key} style={styles.stepRow}>
                  {step.done ? (
                    <CheckCircle2 size={18} color={colors.accent} />
                  ) : active ? (
                    <ActivityIndicator size="small" color="#818cf8" />
                  ) : (
                    <View style={styles.stepDot} />
                  )}
                  <Text
                    style={[
                      styles.stepLabel,
                      step.done && styles.stepDone,
                      active && styles.stepActive
                    ]}
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Animated.View>

      <Text style={styles.footer}>
        क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24
  },
  content: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center'
  },
  logoBox: {
    width: 92,
    height: 92,
    borderRadius: 24,
    backgroundColor: colors.white,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 }
  },
  logo: { width: '100%', height: '100%' },
  schoolName: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.white,
    textAlign: 'center'
  },
  schoolSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#cbd5e1',
    marginTop: 4,
    textAlign: 'center',
    marginBottom: 28
  },
  stepsCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)'
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)'
  },
  stepLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.55)'
  },
  stepActive: {
    color: colors.white,
    fontWeight: '700'
  },
  stepDone: {
    color: '#6ee7b7',
    fontWeight: '700'
  },
  errorCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center'
  },
  errorIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.slate900,
    marginBottom: 6
  },
  errorMsg: {
    fontSize: 12.5,
    color: colors.slate600,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 8
  },
  urlHint: {
    fontSize: 10.5,
    color: colors.slate400,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center'
  },
  retryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 13
  },
  retryText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white
  },
  skipBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    backgroundColor: colors.slate800,
    paddingHorizontal: 14,
    borderRadius: 999
  },
  skipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#e2e8f0'
  },
  footer: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    textAlign: 'center',
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.55)',
    fontWeight: '600'
  }
});

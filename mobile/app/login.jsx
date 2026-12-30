import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  ActivityIndicator,
  Animated,
  StyleSheet
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Globe,
  ShieldCheck,
  AlertCircle,
  Info
} from 'lucide-react-native';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors } from '../src/theme/colors';

export default function LoginScreen() {
  const { login } = useAuth();
  const { isMarathi, toggleLanguage, t } = useLanguage();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Smooth native entrance & logo float animations
  const cardAnim = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(cardAnim, {
      toValue: 1,
      friction: 8,
      tension: 50,
      useNativeDriver: true
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -5, duration: 2200, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 2200, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cardAnim, floatAnim]);

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -7, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true })
    ]).start();
  };

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setErrorMsg(
        t(
          'कृपया मोबाईल नंबर किंवा ईमेल आणि पासवर्ड प्रविष्ट करा.',
          'Please enter your mobile number/email and password.'
        )
      );
      triggerShake();
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const user = await login(identifier.trim(), password);
      if (user.role === 'principal') {
        router.replace('/(principal)');
      } else {
        router.replace('/(teacher)');
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        t(
          'लॉगिन अयशस्वी. कृपया लॉगिन आयडी व पासवर्ड तपासा.',
          'Login failed. Please check your credentials.'
        );
      setErrorMsg(msg);
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  const cardTranslateY = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [28, 0] });
  const cardScale = cardAnim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

  return (
    <ImageBackground
      source={require('../assets/school-bg.jpg')}
      style={styles.bg}
      resizeMode="cover"
      blurRadius={4}
    >
      <StatusBar style="light" />
      <LinearGradient
        colors={['rgba(2,6,23,0.78)', 'rgba(15,23,42,0.62)', 'rgba(30,27,75,0.85)']}
        style={StyleSheet.absoluteFill}
      />

      {/* Top-right Language Switcher */}
      <Pressable onPress={toggleLanguage} style={styles.langPill}>
        <Globe size={14} color={colors.primary} />
        <Text style={styles.langText}>{isMarathi ? 'English' : 'मराठी'}</Text>
      </Pressable>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.card,
              {
                opacity: cardAnim,
                transform: [{ translateY: cardTranslateY }, { scale: cardScale }]
              }
            ]}
          >
            {/* Header & Emblem */}
            <View style={styles.header}>
              <Animated.View style={[styles.logoBox, { transform: [{ translateY: floatAnim }] }]}>
                <Image
                  source={require('../assets/school-logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </Animated.View>

              <Text style={styles.sanstha}>
                क्रांतिवीर वसंतराव नारायणराव नाईक शिक्षण प्रसारक संस्था, नाशिक
              </Text>
              <Text style={styles.schoolName}>
                {t(
                  'माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर',
                  'Vidyamandir High School & Jr. College, Rajapur'
                )}
              </Text>
              <Text style={styles.subtitle}>
                {t('ता. येवला, जि. नाशिक • शालेय पोर्टल', 'Tal. Yeola, Dist. Nashik • School Portal')}
              </Text>

              <View style={styles.roleRow}>
                <View style={[styles.roleBadge, styles.principalBadge]}>
                  <Text style={styles.principalBadgeText}>{t('मुख्याध्यापक', 'Principal')}</Text>
                </View>
                <View style={[styles.roleBadge, styles.teacherBadge]}>
                  <Text style={styles.teacherBadgeText}>{t('शिक्षक', 'Teacher')}</Text>
                </View>
              </View>
            </View>

            {/* Error Alert */}
            {errorMsg ? (
              <Animated.View style={[styles.errorBox, { transform: [{ translateX: shakeAnim }] }]}>
                <AlertCircle size={16} color={colors.danger} style={{ marginTop: 1 }} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </Animated.View>
            ) : null}

            {/* Login ID Input */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>
                  {t('मोबाईल नंबर किंवा ईमेल', 'Mobile Number or Email')}
                </Text>
                <Text style={styles.labelHint}>{t('लॉगिन आयडी', 'Login ID')}</Text>
              </View>
              <View style={styles.inputWrap}>
                <User size={18} color={colors.slate400} style={styles.leftIcon} />
                <TextInput
                  style={styles.input}
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder={t('9822001122 किंवा admin@school.com', '9822001122 or admin@school.com')}
                  placeholderTextColor={colors.slate400}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>{t('पासवर्ड', 'Password')}</Text>
                <Text style={styles.labelHint}>{t('सुरक्षित पासवर्ड', 'Secure Pass')}</Text>
              </View>
              <View style={styles.inputWrap}>
                <Lock size={18} color={colors.slate400} style={styles.leftIcon} />
                <TextInput
                  style={[styles.input, { paddingRight: 46 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('आपला पासवर्ड प्रविष्ट करा', 'Enter your password')}
                  placeholderTextColor={colors.slate400}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <Pressable
                  onPress={() => setShowPassword((s) => !s)}
                  style={styles.eyeBtn}
                  hitSlop={10}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={colors.slate500} />
                  ) : (
                    <Eye size={18} color={colors.slate400} />
                  )}
                </Pressable>
              </View>
            </View>

            {/* Help Toggle */}
            <Pressable onPress={() => setShowHelp((h) => !h)} style={styles.helpToggle}>
              <Text style={styles.helpLink}>{t('मदत आवश्यक?', 'Need help?')}</Text>
            </Pressable>

            {showHelp ? (
              <View style={styles.helpBox}>
                <Info size={15} color={colors.primary} style={{ marginTop: 1 }} />
                <Text style={styles.helpText}>
                  {t(
                    'पासवर्ड विसरल्यास कृपया मुख्याध्यापक किंवा शाळा प्रशासकाशी संपर्क साधा.',
                    'If you forgot your password, please contact the Principal or school administrator.'
                  )}
                </Text>
              </View>
            ) : null}

            {/* Submit Button */}
            <Pressable
              onPress={handleLogin}
              disabled={isLoading}
              style={({ pressed }) => [
                styles.submitBtn,
                pressed && styles.submitBtnPressed,
                isLoading && { opacity: 0.7 }
              ]}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.submitText}>{t('लॉगिन होत आहे...', 'Signing in...')}</Text>
                </>
              ) : (
                <>
                  <Text style={styles.submitText}>{t('पोर्टलमध्ये प्रवेश करा', 'Sign In')}</Text>
                  <ArrowRight size={18} color={colors.white} />
                </>
              )}
            </Pressable>

            {/* Security Footer */}
            <View style={styles.footer}>
              <ShieldCheck size={14} color={colors.accent} />
              <Text style={styles.footerText}>
                {t('केवळ अधिकृत शिक्षक व प्रशासनासाठी', 'Authorized staff & administration only')}
              </Text>
            </View>
          </Animated.View>

          <Text style={styles.copyright}>
            © {new Date().getFullYear()}{' '}
            {t('माध्यमिक व उच्च माध्यमिक विद्यामंदिर, राजापूर', 'Vidyamandir Rajapur')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  flex: { flex: 1 },
  langPill: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 40,
    right: 18,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    elevation: 4
  },
  langText: { fontSize: 12, fontWeight: '700', color: colors.slate800 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 40
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
    elevation: 14,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 }
  },
  header: { alignItems: 'center', marginBottom: 20 },
  logoBox: {
    width: 78,
    height: 78,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 2
  },
  logo: { width: '100%', height: '100%' },
  sanstha: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 4
  },
  schoolName: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.slate900,
    textAlign: 'center',
    lineHeight: 24
  },
  subtitle: {
    fontSize: 11.5,
    color: colors.slate500,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '500'
  },
  roleRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  principalBadge: { backgroundColor: colors.primaryLight, borderColor: '#c7d2fe' },
  principalBadgeText: { fontSize: 10.5, fontWeight: '700', color: colors.primaryDark },
  teacherBadge: { backgroundColor: colors.accentLight, borderColor: '#a7f3d0' },
  teacherBadgeText: { fontSize: 10.5, fontWeight: '700', color: '#047857' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.danger },
  fieldGroup: { marginBottom: 14 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  label: { fontSize: 12, fontWeight: '700', color: colors.slate700 },
  labelHint: { fontSize: 10, fontWeight: '600', color: colors.primary },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14
  },
  leftIcon: { marginLeft: 12 },
  input: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.slate900,
    fontWeight: '500'
  },
  eyeBtn: { position: 'absolute', right: 8, padding: 8 },
  helpToggle: { alignSelf: 'flex-end', marginBottom: 10 },
  helpLink: { fontSize: 12, fontWeight: '700', color: colors.primary },
  helpBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12
  },
  helpText: { flex: 1, fontSize: 11.5, color: colors.primaryDark, lineHeight: 16 },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    elevation: 4,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },
  submitBtnPressed: { transform: [{ scale: 0.98 }], backgroundColor: colors.primaryDark },
  submitText: { fontSize: 14.5, fontWeight: '800', color: colors.white },
  footer: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  footerText: { fontSize: 11, color: colors.slate400, fontWeight: '600' },
  copyright: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 14
  }
});

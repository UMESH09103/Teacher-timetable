import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyRound, Eye, EyeOff } from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useLanguage } from '../src/context/LanguageContext';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

export default function ChangePasswordScreen() {
  const { t } = useLanguage();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert(t('त्रुटी', 'Required'), t('कृपया सर्व रकाने भरा.', 'Please fill all fields.'));
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(t('त्रुटी', 'Weak Password'), t('नवीन पासवर्ड किमान ६ अक्षरांचा असावा.', 'Password must be at least 6 characters.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(t('त्रुटी', 'Mismatch'), t('नवीन पासवर्ड जुळत नाहीत.', 'New passwords do not match.'));
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword,
        newPassword
      });
      if (res.data?.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        Alert.alert(t('यशस्वी!', 'Success!'), t('पासवर्ड यशस्वीरित्या बदलला गेला.', 'Password changed successfully.'));
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('पासवर्ड बदला', 'Change Password')}
        subtitle={t('खाते सुरक्षा', 'Account security')}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <KeyRound size={24} color={colors.primary} />
          </View>

          <Text style={styles.lbl}>{t('सध्याचा पासवर्ड', 'Current Password')}</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry={!showPass}
              autoCapitalize="none"
            />
            <Pressable onPress={() => setShowPass((s) => !s)} style={styles.eye}>
              {showPass ? <EyeOff size={18} color={colors.slate500} /> : <Eye size={18} color={colors.slate400} />}
            </Pressable>
          </View>

          <Text style={styles.lbl}>{t('नवीन पासवर्ड', 'New Password')}</Text>
          <TextInput
            style={styles.boxInput}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry={!showPass}
            autoCapitalize="none"
          />

          <Text style={styles.lbl}>{t('नवीन पासवर्ड पुन्हा टाका', 'Confirm New Password')}</Text>
          <TextInput
            style={styles.boxInput}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPass}
            autoCapitalize="none"
          />

          <Pressable onPress={handleSave} disabled={saving} style={styles.btn}>
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.btnTxt}>{t('पासवर्ड अद्ययावत करा', 'Update Password')}</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 16 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  lbl: { fontSize: 12, fontWeight: '700', color: colors.slate700, marginTop: 10, marginBottom: 5 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.slate50
  },
  input: { flex: 1, paddingHorizontal: 12, paddingVertical: 11, fontSize: 14, color: colors.slate900 },
  eye: { padding: 10 },
  boxInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.slate50,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.slate900
  },
  btn: {
    marginTop: 20,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center'
  },
  btnTxt: { fontSize: 14, fontWeight: '800', color: colors.white }
});

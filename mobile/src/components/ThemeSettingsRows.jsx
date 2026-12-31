import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { Info } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { useLanguage } from '../context/LanguageContext';

export const ThemeSettingsRows = () => {
  const { t } = useLanguage();
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <View style={[styles.row, { borderTopWidth: 1, borderTopColor: colors.border }]}>
      <View style={[styles.iconBadge, { backgroundColor: colors.accentLight }]}>
        <Info size={19} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t('अ‍ॅप आवृत्ती', 'App Version')}
        </Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>
          VNRAJAPUR v{appVersion}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontSize: 14, fontWeight: '800' },
  desc: { fontSize: 11.5, fontWeight: '600', marginTop: 1 }
});

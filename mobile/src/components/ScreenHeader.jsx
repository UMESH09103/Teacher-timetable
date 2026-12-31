import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useAppTheme } from '../context/ThemeContext';

export const ScreenHeader = ({ title, subtitle, right }) => {
  const router = useRouter();
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.card,
          borderBottomColor: colors.border
        }
      ]}
    >
      <Pressable
        onPress={() => router.back()}
        android_ripple={{ color: colors.primaryLight, borderless: false }}
        style={({ pressed }) => [
          styles.backBtn,
          { backgroundColor: colors.slate100 },
          pressed && { opacity: 0.78 }
        ]}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <ArrowLeft size={20} color={colors.textPrimary} />
      </Pressable>
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.primary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.rightWrap}>{right}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    minHeight: 62
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  textWrap: { flex: 1, minWidth: 0 },
  title: { fontSize: 18, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  rightWrap: { flexShrink: 0 }
});

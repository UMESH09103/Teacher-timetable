import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Clock, Plus, Trash2, Save, Copy, RotateCcw } from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useLanguage } from '../src/context/LanguageContext';
import {
  DAYS_OF_WEEK,
  DAY_SHORT_MARATHI,
  DAY_NAMES_MARATHI,
  DEFAULT_PERIOD_TIMINGS,
  DEFAULT_SATURDAY_TIMINGS
} from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const cloneSlots = (slots = []) =>
  slots.map((s, idx) => ({
    period: Number(s.period || idx + 1),
    startTime: String(s.startTime || ''),
    endTime: String(s.endTime || '')
  }));

const buildDefaultMap = () => ({
  Monday: cloneSlots(DEFAULT_PERIOD_TIMINGS),
  Tuesday: cloneSlots(DEFAULT_PERIOD_TIMINGS),
  Wednesday: cloneSlots(DEFAULT_PERIOD_TIMINGS),
  Thursday: cloneSlots(DEFAULT_PERIOD_TIMINGS),
  Friday: cloneSlots(DEFAULT_PERIOD_TIMINGS),
  Saturday: cloneSlots(DEFAULT_SATURDAY_TIMINGS)
});

export default function PeriodTimingsScreen() {
  const { t, isMarathi } = useLanguage();

  const [selectedDay, setSelectedDay] = useState('Monday');
  const [dailyMap, setDailyMap] = useState(() => buildDefaultMap());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/settings');
      if (res.data?.success && res.data.data) {
        const srv = res.data.data;
        const base = buildDefaultMap();
        const fallback = Array.isArray(srv.periodTimings) && srv.periodTimings.length > 0
          ? cloneSlots(srv.periodTimings)
          : cloneSlots(DEFAULT_PERIOD_TIMINGS);

        DAYS_OF_WEEK.forEach((day) => {
          const daySlots = srv.dailyPeriodTimings?.[day];
          if (Array.isArray(daySlots) && daySlots.length > 0) {
            base[day] = cloneSlots(daySlots);
          } else if (day === 'Saturday') {
            base[day] = cloneSlots(DEFAULT_SATURDAY_TIMINGS);
          } else {
            base[day] = cloneSlots(fallback);
          }
        });
        setDailyMap(base);
      }
    } catch (err) {
      console.warn('Settings load error:', err?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const currentSlots = dailyMap[selectedDay] || [];

  const updateSlotField = (idx, field, val) => {
    setDailyMap((prev) => {
      const copy = [...(prev[selectedDay] || [])];
      copy[idx] = { ...copy[idx], [field]: val };
      return { ...prev, [selectedDay]: copy };
    });
  };

  const addPeriod = () => {
    setDailyMap((prev) => {
      const list = [...(prev[selectedDay] || [])];
      const nextNum = list.length + 1;
      const lastEnd = list.length > 0 ? list[list.length - 1].endTime : '08:00';
      list.push({ period: nextNum, startTime: lastEnd || '', endTime: '' });
      return { ...prev, [selectedDay]: list };
    });
  };

  const removePeriod = (idx) => {
    if (currentSlots.length <= 1) {
      Alert.alert(t('सूचना', 'Notice'), t('किमान एक तासिका आवश्यक आहे.', 'At least one period is required.'));
      return;
    }
    setDailyMap((prev) => {
      const filtered = (prev[selectedDay] || []).filter((_, i) => i !== idx);
      const renumbered = filtered.map((s, i) => ({ ...s, period: i + 1 }));
      return { ...prev, [selectedDay]: renumbered };
    });
  };

  const copyToWeekdays = () => {
    const source = cloneSlots(dailyMap[selectedDay] || []);
    setDailyMap((prev) => ({
      ...prev,
      Monday: cloneSlots(source),
      Tuesday: cloneSlots(source),
      Wednesday: cloneSlots(source),
      Thursday: cloneSlots(source),
      Friday: cloneSlots(source)
    }));
    Alert.alert(
      t('कॉपी पूर्ण!', 'Copied!'),
      t(
        'ही वेळ सोमवार ते शुक्रवार सर्व वारांवर लागू केली आहे. आता "वेळ जतन करा" दाबा.',
        'Applied to Monday–Friday. Tap Save to store on the server.'
      )
    );
  };

  const resetDayDefault = () => {
    const def = selectedDay === 'Saturday' ? DEFAULT_SATURDAY_TIMINGS : DEFAULT_PERIOD_TIMINGS;
    setDailyMap((prev) => ({ ...prev, [selectedDay]: cloneSlots(def) }));
  };

  const handleSave = async () => {
    const payloadMap = {};
    for (const day of DAYS_OF_WEEK) {
      const cleaned = (dailyMap[day] || []).map((s, i) => ({
        period: i + 1,
        startTime: String(s.startTime || '').trim(),
        endTime: String(s.endTime || '').trim(),
        label: `Period ${i + 1} (${String(s.startTime || '').trim()} - ${String(s.endTime || '').trim()})`
      }));
      if (cleaned.some((s) => !s.startTime || !s.endTime)) {
        Alert.alert(
          t('अपूर्ण माहिती', 'Incomplete'),
          `${isMarathi ? DAY_NAMES_MARATHI[day] : day}: ${t(
            'कृपया सर्व तासिकांची सुरुवात व शेवटची वेळ भरा.',
            'Please fill start and end time for all periods.'
          )}`
        );
        return;
      }
      payloadMap[day] = cleaned;
    }

    setSaving(true);
    try {
      const res = await api.put('/settings', { dailyPeriodTimings: payloadMap });
      if (res.data?.success) {
        Alert.alert(
          t('जतन केले!', 'Saved!'),
          t(
            'सर्व वारांच्या तासिकांच्या वेळा यशस्वीरित्या अद्ययावत झाल्या.',
            'Daily period timings updated successfully.'
          )
        );
      }
    } catch (err) {
      Alert.alert(
        t('त्रुटी', 'Error'),
        err.response?.data?.message || t('वेळा जतन करता आल्या नाहीत.', 'Failed to save timings.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('तासिका वेळा सेटिंग्ज', 'Period Timings')}
        subtitle={t('प्रत्येक वारानुसार स्वतंत्र वेळ बदला', 'Customize schedule per day')}
        right={
          <Pressable onPress={resetDayDefault} style={styles.resetBtn} hitSlop={6}>
            <RotateCcw size={16} color={colors.slate600} />
          </Pressable>
        }
      />

      {/* Unclipped Full-Width Day Selector */}
      <View style={styles.dayRow}>
        {DAYS_OF_WEEK.map((day) => {
          const active = day === selectedDay;
          return (
            <Pressable
              key={day}
              onPress={() => setSelectedDay(day)}
              style={[styles.dayChip, active && styles.dayChipActive]}
            >
              <Text style={[styles.dayTxt, active && { color: colors.white }]} numberOfLines={1}>
                {isMarathi ? DAY_SHORT_MARATHI[day] : day.slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Quick Bar */}
          <View style={styles.quickRow}>
            <Text style={styles.dayHeading}>
              {isMarathi ? DAY_NAMES_MARATHI[selectedDay] : selectedDay} ({currentSlots.length} {t('तास', 'periods')})
            </Text>
            {selectedDay !== 'Saturday' ? (
              <Pressable onPress={copyToWeekdays} style={styles.copyBtn}>
                <Copy size={12} color={colors.primary} />
                <Text style={styles.copyTxt}>{t('सोम–शुक्र कॉपी', 'Copy Mon–Fri')}</Text>
              </Pressable>
            ) : (
              <View style={styles.satTag}>
                <Text style={styles.satTagTxt}>{t('शनिवार सकाळ', 'Morning')}</Text>
              </View>
            )}
          </View>

          {/* Period Timing Rows */}
          <View style={styles.listCard}>
            {currentSlots.map((slot, idx) => (
              <View
                key={`${selectedDay}-${idx}`}
                style={[styles.slotRow, idx !== currentSlots.length - 1 && styles.slotDivider]}
              >
                <View style={styles.pBadge}>
                  <Text style={styles.pBadgeTxt}>
                    {isMarathi ? `तास ${idx + 1}` : `P${idx + 1}`}
                  </Text>
                </View>

                <View style={styles.inputsWrap}>
                  <View style={styles.inputBox}>
                    <Clock size={12} color={colors.slate400} />
                    <TextInput
                      style={styles.timeInput}
                      value={slot.startTime}
                      onChangeText={(v) => updateSlotField(idx, 'startTime', v)}
                      placeholder="11:10"
                      placeholderTextColor={colors.slate400}
                    />
                  </View>
                  <Text style={styles.dash}>—</Text>
                  <View style={styles.inputBox}>
                    <Clock size={12} color={colors.slate400} />
                    <TextInput
                      style={styles.timeInput}
                      value={slot.endTime}
                      onChangeText={(v) => updateSlotField(idx, 'endTime', v)}
                      placeholder="11:50"
                      placeholderTextColor={colors.slate400}
                    />
                  </View>
                </View>

                <Pressable onPress={() => removePeriod(idx)} style={styles.delBtn} hitSlop={6}>
                  <Trash2 size={15} color={colors.slate400} />
                </Pressable>
              </View>
            ))}
          </View>

          {/* Add Period */}
          <Pressable onPress={addPeriod} style={styles.addBtn}>
            <Plus size={16} color={colors.primary} />
            <Text style={styles.addTxt}>{t('नवीन तासिका जोडा', 'Add Period')}</Text>
          </Pressable>

          {/* Save Button */}
          <Pressable
            disabled={saving}
            onPress={handleSave}
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.9 }]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Save size={16} color={colors.white} />
                <Text style={styles.saveTxt}>{t('सर्व वारांच्या वेळा जतन करा', 'Save All Day Timings')}</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  resetBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  dayRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  dayChip: {
    flex: 1,
    minHeight: 38,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center'
  },
  dayChipActive: { backgroundColor: colors.slate900, borderColor: colors.slate900 },
  dayTxt: { fontSize: 12, fontWeight: '800', color: colors.slate700, lineHeight: 18 },
  container: { padding: 14, paddingBottom: 36 },
  quickRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  dayHeading: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999
  },
  copyTxt: { fontSize: 11, fontWeight: '800', color: colors.primary },
  satTag: { backgroundColor: '#fef3c7', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  satTagTxt: { fontSize: 10.5, fontWeight: '800', color: '#92400e' },
  listCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden'
  },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, paddingVertical: 10 },
  slotDivider: { borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  pBadge: { minWidth: 48, paddingVertical: 7, paddingHorizontal: 6, borderRadius: 9, backgroundColor: '#f1f5f9', alignItems: 'center' },
  pBadgeTxt: { fontSize: 11.5, fontWeight: '900', color: colors.slate700 },
  inputsWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  timeInput: { flex: 1, fontSize: 13.5, fontWeight: '800', color: colors.slate900, paddingVertical: 0 },
  dash: { fontSize: 13, fontWeight: '800', color: colors.slate400 },
  delBtn: { width: 32, height: 32, borderRadius: 9, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#eef2ff',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#a5b4fc',
    borderRadius: 13,
    paddingVertical: 11,
    marginTop: 12
  },
  addTxt: { fontSize: 13, fontWeight: '800', color: colors.primary },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 14
  },
  saveTxt: { fontSize: 14, fontWeight: '900', color: colors.white }
});

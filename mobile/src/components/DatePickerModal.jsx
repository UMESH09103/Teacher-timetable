import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet
} from 'react-native';
import { ChevronLeft, ChevronRight, X, Calendar } from 'lucide-react-native';
import { useLanguage } from '../context/LanguageContext';
import { formatLocalDateStr } from '../constants';
import { colors } from '../theme/colors';

const MONTHS_MR = [
  'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
  'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'
];
const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const WEEKDAYS_MR = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const parseDateStr = (str) => {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return new Date();
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const DatePickerModal = ({
  visible,
  value,
  title,
  allowAll = false,
  onSelect,
  onSelectAll,
  onClose
}) => {
  const { t, isMarathi } = useLanguage();
  const todayStr = formatLocalDateStr();

  const [viewYear, setViewYear] = useState(() => parseDateStr(value).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parseDateStr(value).getMonth());

  useEffect(() => {
    if (visible) {
      const dt = parseDateStr(value);
      setViewYear(dt.getFullYear());
      setViewMonth(dt.getMonth());
    }
  }, [visible, value]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < firstDay; i += 1) arr.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) arr.push(d);
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const pickDay = (dayNum) => {
    const dtStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    onSelect?.(dtStr);
    onClose?.();
  };

  const pickToday = () => {
    onSelect?.(todayStr);
    onClose?.();
  };

  const weekdays = isMarathi ? WEEKDAYS_MR : WEEKDAYS_EN;
  const monthName = isMarathi ? MONTHS_MR[viewMonth] : MONTHS_EN[viewMonth];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <Calendar size={16} color={colors.primary} />
              </View>
              <Text style={styles.title}>{title || t('तारीख निवडा', 'Select Date')}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={17} color={colors.slate600} />
            </Pressable>
          </View>

          {/* Month Switcher */}
          <View style={styles.monthBar}>
            <Pressable onPress={prevMonth} style={styles.navBtn} hitSlop={6}>
              <ChevronLeft size={19} color={colors.slate800} />
            </Pressable>
            <Text style={styles.monthTxt}>{monthName} {viewYear}</Text>
            <Pressable onPress={nextMonth} style={styles.navBtn} hitSlop={6}>
              <ChevronRight size={19} color={colors.slate800} />
            </Pressable>
          </View>

          {/* Weekday Headers */}
          <View style={styles.weekRow}>
            {weekdays.map((wd, idx) => (
              <Text
                key={wd}
                style={[styles.weekTxt, idx === 0 && { color: colors.danger }]}
              >
                {wd}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.grid}>
            {cells.map((dayNum, idx) => {
              if (!dayNum) {
                return <View key={`e-${idx}`} style={styles.cell} />;
              }
              const dtStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = value === dtStr;
              const isToday = dtStr === todayStr;
              const isSunday = idx % 7 === 0;

              return (
                <Pressable
                  key={dtStr}
                  onPress={() => pickDay(dayNum)}
                  style={[
                    styles.cell,
                    isToday && !isSelected && styles.cellToday,
                    isSelected && styles.cellSelected
                  ]}
                >
                  <Text
                    style={[
                      styles.dayTxt,
                      isSunday && !isSelected && { color: colors.danger },
                      isToday && !isSelected && { color: colors.primary, fontWeight: '900' },
                      isSelected && { color: colors.white, fontWeight: '900' }
                    ]}
                  >
                    {dayNum}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Quick Actions Footer */}
          <View style={styles.footer}>
            <Pressable onPress={pickToday} style={styles.todayBtn}>
              <Text style={styles.todayTxt}>{t('आज निवडा', 'Today')}</Text>
            </Pressable>

            {allowAll && onSelectAll ? (
              <Pressable
                onPress={() => {
                  onSelectAll();
                  onClose?.();
                }}
                style={styles.allBtn}
              >
                <Text style={styles.allTxt}>{t('सर्व तारखा', 'All Dates')}</Text>
              </Pressable>
            ) : null}

            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelTxt}>{t('रद्द करा', 'Cancel')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 10
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  iconBox: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#eef2ff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15.5, fontWeight: '900', color: colors.slate900 },
  closeBtn: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  navBtn: { width: 32, height: 32, borderRadius: 9, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  monthTxt: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  weekRow: { flexDirection: 'row', marginBottom: 4 },
  weekTxt: { width: '14.28%', textAlign: 'center', fontSize: 11, fontWeight: '800', color: colors.slate500, paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10
  },
  cellToday: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#eef2ff' },
  cellSelected: { backgroundColor: colors.primary },
  dayTxt: { fontSize: 13.5, fontWeight: '700', color: colors.slate800 },
  footer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9'
  },
  todayBtn: { flex: 1, backgroundColor: '#eef2ff', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  todayTxt: { fontSize: 12, fontWeight: '800', color: colors.primary },
  allBtn: { flex: 1, backgroundColor: '#f1f5f9', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  allTxt: { fontSize: 12, fontWeight: '800', color: colors.slate700 },
  cancelBtn: { flex: 1, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  cancelTxt: { fontSize: 12, fontWeight: '700', color: colors.slate600 }
});

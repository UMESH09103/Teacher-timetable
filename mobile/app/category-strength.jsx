import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Save,
  Share2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info
} from 'lucide-react-native';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { shareOnWhatsApp } from '../src/utils/shareUtils';
import { ACADEMIC_MONTHS, getCurrentMonthLabel } from '../src/constants';
import { colors } from '../src/theme/colors';
import api from '../src/services/api';

const CATS = [
  { key: 'sc', short: 'SC', labelMr: 'अ.जा. (SC)', labelEn: 'SC', color: '#0284c7', bg: '#f0f9ff' },
  { key: 'st', short: 'ST', labelMr: 'अ.ज. (ST)', labelEn: 'ST', color: '#0d9488', bg: '#f0fdfa' },
  { key: 'ntvj', short: 'VJNT', labelMr: 'वि.जा./भ.ज. (VJNT)', labelEn: 'VJNT', color: '#7c3aed', bg: '#f5f3ff' },
  { key: 'sbc', short: 'SBC', labelMr: 'वि.मा.प्र. (SBC)', labelEn: 'SBC', color: '#c026d3', bg: '#fdf4ff' },
  { key: 'obc', short: 'OBC', labelMr: 'इ.मा.व. (OBC)', labelEn: 'OBC', color: '#4f46e5', bg: '#eef2ff' },
  { key: 'open', short: 'OPEN', labelMr: 'खुला (OPEN)', labelEn: 'OPEN', color: '#059669', bg: '#ecfdf5' },
  { key: 'minority', short: 'MIN', labelMr: 'अल्पसंख्याक (विशेष नोंद)', labelEn: 'Minority (Note)', color: '#d97706', bg: '#fffbeb' }
];

const EMPTY = {
  sc: { boys: 0, girls: 0 },
  st: { boys: 0, girls: 0 },
  ntvj: { boys: 0, girls: 0 },
  sbc: { boys: 0, girls: 0 },
  obc: { boys: 0, girls: 0 },
  open: { boys: 0, girls: 0 },
  minority: { boys: 0, girls: 0 }
};

export default function CategoryStrengthScreen() {
  const { isPrincipal } = useAuth();
  const { t, isMarathi } = useLanguage();

  const initialIdx = Math.max(
    0,
    ACADEMIC_MONTHS.findIndex((m) => m.value === getCurrentMonthLabel())
  );
  const [monthIdx, setMonthIdx] = useState(initialIdx);
  const monthObj = ACADEMIC_MONTHS[monthIdx] || ACADEMIC_MONTHS[0];
  const month = monthObj.value;

  const [classInfo, setClassInfo] = useState(null);
  const [data, setData] = useState(EMPTY);
  const [schoolTotals, setSchoolTotals] = useState(null);
  const [classRows, setClassRows] = useState([]);
  const [expandedClass, setExpandedClass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      if (isPrincipal) {
        const res = await api.get(`/category-strength/all?month=${encodeURIComponent(month)}`);
        if (res.data?.success) {
          setSchoolTotals(res.data.schoolTotals || null);
          setClassRows(res.data.data || []);
        }
      } else {
        const res = await api.get(`/category-strength/my-class?month=${encodeURIComponent(month)}`);
        if (res.data?.success) {
          setClassInfo(res.data.classInfo);
          const cats = res.data.data?.categories || {};
          const next = {};
          CATS.forEach((c) => {
            next[c.key] = { boys: cats[c.key]?.boys || 0, girls: cats[c.key]?.girls || 0 };
          });
          setData(next);
        }
      }
    } catch (err) {
      console.warn('Category strength error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isPrincipal, month]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const setCount = (key, field, text) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    const num = cleaned === '' ? 0 : parseInt(cleaned, 10);
    setData((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: num
      }
    }));
  };

  let totalBoys = 0;
  let totalGirls = 0;
  CATS.slice(0, 6).forEach((c) => {
    totalBoys += data[c.key]?.boys || 0;
    totalGirls += data[c.key]?.girls || 0;
  });
  const grandTotal = totalBoys + totalGirls;

  const handleSave = async () => {
    if (!classInfo?.classId) {
      Alert.alert(t('त्रुटी', 'No Class'), t('आपल्याला कोणताही वर्ग नेमलेला नाही.', 'No class assigned.'));
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/category-strength/my-class', {
        classId: classInfo.classId,
        month,
        categories: data
      });
      if (res.data?.success) {
        Alert.alert(t('जतन केले!', 'Saved!'), t('प्रवर्गनिहाय पटसंख्या यशस्वीरित्या जतन झाली.', 'Category strength saved.'));
      }
    } catch (err) {
      Alert.alert(t('त्रुटी', 'Error'), err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleShare = () => {
    if (isPrincipal && schoolTotals) {
      shareOnWhatsApp(
        `📋 *प्रवर्गनिहाय पटसंख्या (${month})*\nएकूण: ${schoolTotals.grandTotal} (मुले: ${schoolTotals.totalBoys}, मुली: ${schoolTotals.totalGirls})\nSC: ${schoolTotals.sc?.total || 0} | ST: ${schoolTotals.st?.total || 0} | VJNT: ${schoolTotals.ntvj?.total || 0}\nSBC: ${schoolTotals.sbc?.total || 0} | OBC: ${schoolTotals.obc?.total || 0} | OPEN: ${schoolTotals.open?.total || 0}`
      );
      return;
    }
    shareOnWhatsApp(
      `📋 *प्रवर्गनिहाय पटसंख्या - ${classInfo?.displayName || 'Class'} (${month})*\nएकूण: ${grandTotal} (मुले: ${totalBoys}, मुली: ${totalGirls})`
    );
  };

  const sBoys = schoolTotals?.totalBoys || 0;
  const sGirls = schoolTotals?.totalGirls || 0;
  const sGrand = schoolTotals?.grandTotal || 0;
  const sBoysPct = sGrand > 0 ? Math.round((sBoys / sGrand) * 100) : 50;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('प्रवर्गनिहाय पटसंख्या', 'Category Strength')}
        subtitle={isPrincipal ? (isMarathi ? monthObj.mr : monthObj.en) : `${classInfo?.displayName || '-'} • ${month}`}
        right={
          <Pressable onPress={handleShare} style={styles.shareBtn}>
            <Share2 size={17} color="#059669" />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData();
            }}
          />
        }
      >
        {/* Month Switcher Bar */}
        <View style={styles.monthBar}>
          <Pressable
            onPress={() => setMonthIdx((i) => Math.max(0, i - 1))}
            disabled={monthIdx === 0}
            style={[styles.monthNav, monthIdx === 0 && { opacity: 0.35 }]}
          >
            <ChevronLeft size={18} color={colors.slate700} />
          </Pressable>
          <Text style={styles.monthLabel}>
            {isMarathi ? `${monthObj.mr} (${monthObj.en})` : monthObj.en}
          </Text>
          <Pressable
            onPress={() => setMonthIdx((i) => Math.min(ACADEMIC_MONTHS.length - 1, i + 1))}
            disabled={monthIdx === ACADEMIC_MONTHS.length - 1}
            style={[styles.monthNav, monthIdx === ACADEMIC_MONTHS.length - 1 && { opacity: 0.35 }]}
          >
            <ChevronRight size={18} color={colors.slate700} />
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : isPrincipal ? (
          <>
            {/* KPI Cards */}
            <View style={styles.kpiRow}>
              <View style={[styles.kpi, { backgroundColor: colors.skyLight, borderColor: '#bae6fd' }]}>
                <Text style={[styles.kpiLbl, { color: colors.sky }]}>{t('मुले', 'Boys')}</Text>
                <Text style={[styles.kpiVal, { color: colors.sky }]}>{sBoys}</Text>
              </View>
              <View style={[styles.kpi, { backgroundColor: colors.pinkLight, borderColor: '#fbcfe8' }]}>
                <Text style={[styles.kpiLbl, { color: colors.pink }]}>{t('मुली', 'Girls')}</Text>
                <Text style={[styles.kpiVal, { color: colors.pink }]}>{sGirls}</Text>
              </View>
              <View style={[styles.kpi, { backgroundColor: colors.accentLight, borderColor: '#a7f3d0' }]}>
                <Text style={[styles.kpiLbl, { color: '#047857' }]}>{t('एकूण', 'Total')}</Text>
                <Text style={[styles.kpiVal, { color: '#047857' }]}>{sGrand}</Text>
              </View>
            </View>

            {/* Split Bar */}
            {sGrand > 0 ? (
              <View style={styles.splitWrap}>
                <View style={[styles.splitSeg, { width: `${sBoysPct}%`, backgroundColor: '#3b82f6' }]} />
                <View style={[styles.splitSeg, { width: `${100 - sBoysPct}%`, backgroundColor: '#ec4899' }]} />
              </View>
            ) : null}

            {/* Category Totals Strip */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catStrip}>
              {CATS.map((c) => {
                const tot = schoolTotals?.[c.key]?.total || 0;
                return (
                  <View key={c.key} style={[styles.catChip, { backgroundColor: c.bg, borderColor: `${c.color}33` }]}>
                    <Text style={[styles.catChipKey, { color: c.color }]}>{c.short}</Text>
                    <Text style={styles.catChipVal}>{tot}</Text>
                  </View>
                );
              })}
            </ScrollView>

            {/* Expandable Class Cards */}
            <View style={{ gap: 10, marginTop: 4 }}>
              {classRows.map((row) => {
                const isOpen = expandedClass === row.classId;
                const shortCode = String(row.displayName || '').split(' ')[0] || 'C';
                const cats = row.categories || {};
                const hasData = (row.grandTotal || 0) > 0;

                return (
                  <Pressable
                    key={row.classId}
                    onPress={() => setExpandedClass(isOpen ? null : row.classId)}
                    style={styles.classCard}
                  >
                    <View style={styles.classTop}>
                      <View style={[styles.classBadge, hasData ? { backgroundColor: colors.primaryLight } : { backgroundColor: colors.slate100 }]}>
                        <Text style={[styles.classBadgeTxt, { color: hasData ? colors.primary : colors.slate500 }]}>
                          {shortCode}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.className} numberOfLines={1}>{row.displayName}</Text>
                        <Text style={styles.classTeacher} numberOfLines={1}>{row.classTeacher?.name || '-'}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', marginRight: 6 }}>
                        <Text style={[styles.classTotalNum, { color: hasData ? '#047857' : colors.slate400 }]}>
                          {row.grandTotal || 0}
                        </Text>
                        <Text style={styles.classBG}>
                          {row.totalBoys || 0}B • {row.totalGirls || 0}G
                        </Text>
                      </View>
                      {isOpen ? (
                        <ChevronUp size={16} color={colors.slate400} />
                      ) : (
                        <ChevronDown size={16} color={colors.slate400} />
                      )}
                    </View>

                    {isOpen ? (
                      <View style={styles.expandGrid}>
                        {CATS.map((c) => {
                          const cb = cats[c.key]?.boys || 0;
                          const cg = cats[c.key]?.girls || 0;
                          return (
                            <View key={c.key} style={[styles.miniCatBox, { backgroundColor: c.bg }]}>
                              <Text style={[styles.miniCatKey, { color: c.color }]}>{c.short}</Text>
                              <Text style={styles.miniCatTot}>{cb + cg}</Text>
                              <Text style={styles.miniCatBG}>{cb}B/{cg}G</Text>
                            </View>
                          );
                        })}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          /* CLEAN, FAST TEACHER ENTRY TABLE (direct keyboard input) */
          <>
            <View style={styles.tableCard}>
              {/* Header Row */}
              <View style={styles.tableHeader}>
                <Text style={[styles.thText, { flex: 1.45, textAlign: 'left' }]}>
                  {t('प्रवर्ग', 'Category')}
                </Text>
                <Text style={[styles.thText, { flex: 0.95, color: colors.sky }]}>
                  {t('मुले', 'Boys')}
                </Text>
                <Text style={[styles.thText, { flex: 0.95, color: colors.pink }]}>
                  {t('मुली', 'Girls')}
                </Text>
                <Text style={[styles.thText, { flex: 0.75, color: colors.slate900 }]}>
                  {t('एकूण', 'Total')}
                </Text>
              </View>

              {/* 6 Main Category Rows */}
              {CATS.slice(0, 6).map((cat, idx) => {
                const b = data[cat.key]?.boys || 0;
                const g = data[cat.key]?.girls || 0;
                return (
                  <View
                    key={cat.key}
                    style={[styles.tableRow, idx !== 5 && styles.tableRowBorder]}
                  >
                    <View style={[styles.catCell, { flex: 1.45 }]}>
                      <View style={[styles.catPill, { backgroundColor: cat.bg }]}>
                        <Text style={[styles.catPillTxt, { color: cat.color }]}>{cat.short}</Text>
                      </View>
                      <Text style={styles.catSubLbl} numberOfLines={1}>
                        {isMarathi ? cat.labelMr.split(' ')[0] : cat.short}
                      </Text>
                    </View>

                    <View style={{ flex: 0.95, paddingHorizontal: 3 }}>
                      <TextInput
                        style={[styles.numInput, styles.boysInput]}
                        value={b === 0 ? '' : String(b)}
                        placeholder="0"
                        placeholderTextColor="#93c5fd"
                        keyboardType="number-pad"
                        maxLength={3}
                        onChangeText={(txt) => setCount(cat.key, 'boys', txt)}
                      />
                    </View>

                    <View style={{ flex: 0.95, paddingHorizontal: 3 }}>
                      <TextInput
                        style={[styles.numInput, styles.girlsInput]}
                        value={g === 0 ? '' : String(g)}
                        placeholder="0"
                        placeholderTextColor="#f9a8d4"
                        keyboardType="number-pad"
                        maxLength={3}
                        onChangeText={(txt) => setCount(cat.key, 'girls', txt)}
                      />
                    </View>

                    <Text style={[styles.rowTotalCell, { flex: 0.75 }]}>
                      {b + g}
                    </Text>
                  </View>
                );
              })}

              {/* Total Footer Row */}
              <View style={styles.tableFooter}>
                <Text style={[styles.tfLabel, { flex: 1.45 }]}>
                  {t('एकूण पटसंख्या', 'Grand Total')}
                </Text>
                <Text style={[styles.tfNum, { flex: 0.95, color: colors.sky }]}>{totalBoys}</Text>
                <Text style={[styles.tfNum, { flex: 0.95, color: colors.pink }]}>{totalGirls}</Text>
                <Text style={[styles.tfNum, { flex: 0.75, color: '#047857' }]}>{grandTotal}</Text>
              </View>
            </View>

            {/* Separate Highlighted Minority Card */}
            <View style={styles.minorityCard}>
              <View style={styles.minorityTop}>
                <View style={styles.minorityBadge}>
                  <Text style={styles.minorityBadgeTxt}>MINORITY</Text>
                </View>
                <Text style={styles.minorityTitle}>
                  {t('अल्पसंख्याक (विशेष नोंद)', 'Minority (Separate Note)')}
                </Text>
                <Text style={styles.minorityTotal}>
                  {(data.minority?.boys || 0) + (data.minority?.girls || 0)}
                </Text>
              </View>

              <View style={styles.minorityNoteRow}>
                <Info size={12} color="#b45309" />
                <Text style={styles.minorityNote}>
                  {t(
                    'ही संख्या एकूण पटसंख्येत पुन्हा मोजली जात नाही.',
                    'Not double-counted in Grand Total.'
                  )}
                </Text>
              </View>

              <View style={styles.minorityInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.minInputLbl, { color: colors.sky }]}>{t('मुले (Boys)', 'Boys')}</Text>
                  <TextInput
                    style={[styles.numInput, styles.boysInput]}
                    value={(data.minority?.boys || 0) === 0 ? '' : String(data.minority.boys)}
                    placeholder="0"
                    placeholderTextColor="#93c5fd"
                    keyboardType="number-pad"
                    maxLength={3}
                    onChangeText={(txt) => setCount('minority', 'boys', txt)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.minInputLbl, { color: colors.pink }]}>{t('मुली (Girls)', 'Girls')}</Text>
                  <TextInput
                    style={[styles.numInput, styles.girlsInput]}
                    value={(data.minority?.girls || 0) === 0 ? '' : String(data.minority.girls)}
                    placeholder="0"
                    placeholderTextColor="#f9a8d4"
                    keyboardType="number-pad"
                    maxLength={3}
                    onChangeText={(txt) => setCount('minority', 'girls', txt)}
                  />
                </View>
              </View>
            </View>

            <Pressable onPress={handleSave} disabled={saving} style={styles.saveBtn}>
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <>
                  <Save size={16} color={colors.white} />
                  <Text style={styles.saveText}>
                    {t(`पटसंख्या जतन करा (एकूण ${grandTotal})`, `Save Strength (Total ${grandTotal})`)}
                  </Text>
                </>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  shareBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, paddingBottom: 36 },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
    elevation: 1
  },
  monthNav: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.slate100, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { fontSize: 13.5, fontWeight: '900', color: colors.slate900 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpi: { flex: 1, borderRadius: 16, padding: 12, alignItems: 'center', borderWidth: 1 },
  kpiLbl: { fontSize: 11, fontWeight: '700' },
  kpiVal: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  splitWrap: { height: 7, borderRadius: 4, overflow: 'hidden', flexDirection: 'row', marginTop: 10, backgroundColor: '#fce7f3' },
  splitSeg: { height: '100%' },
  catStrip: { gap: 8, paddingVertical: 12 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1, alignItems: 'center', minWidth: 62 },
  catChipKey: { fontSize: 10.5, fontWeight: '900' },
  catChipVal: { fontSize: 16, fontWeight: '900', color: colors.slate900, marginTop: 1 },
  classCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1
  },
  classTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  classBadge: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  classBadgeTxt: { fontSize: 12, fontWeight: '900' },
  className: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  classTeacher: { fontSize: 11.5, color: colors.slate500, marginTop: 1 },
  classTotalNum: { fontSize: 17, fontWeight: '900' },
  classBG: { fontSize: 10.5, fontWeight: '700', color: colors.slate400 },
  expandGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  miniCatBox: { width: '23%', borderRadius: 10, paddingVertical: 6, alignItems: 'center' },
  miniCatKey: { fontSize: 9.5, fontWeight: '900' },
  miniCatTot: { fontSize: 14, fontWeight: '900', color: colors.slate900 },
  miniCatBG: { fontSize: 9.5, color: colors.slate500, fontWeight: '600' },
  tableCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 1.5,
    borderBottomColor: '#e2e8f0'
  },
  thText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: colors.slate600,
    textAlign: 'center'
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9'
  },
  catCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7
  },
  catPill: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    minWidth: 42,
    alignItems: 'center'
  },
  catPillTxt: { fontSize: 10.5, fontWeight: '900' },
  catSubLbl: { fontSize: 11.5, fontWeight: '700', color: colors.slate700, flexShrink: 1 },
  numInput: {
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '900',
    paddingVertical: 0
  },
  boysInput: {
    backgroundColor: '#f0f9ff',
    borderColor: '#bae6fd',
    color: '#0369a1'
  },
  girlsInput: {
    backgroundColor: '#fdf2f8',
    borderColor: '#fbcfe8',
    color: '#be185d'
  },
  rowTotalCell: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '900',
    color: colors.slate900
  },
  tableFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderTopWidth: 1.5,
    borderTopColor: '#a7f3d0',
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  tfLabel: { fontSize: 12.5, fontWeight: '900', color: '#065f46' },
  tfNum: { fontSize: 16, fontWeight: '900', textAlign: 'center' },
  minorityCard: {
    marginTop: 14,
    backgroundColor: '#fffbeb',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#fde68a',
    padding: 14
  },
  minorityTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  minorityBadge: {
    backgroundColor: '#fef3c7',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2
  },
  minorityBadgeTxt: { fontSize: 9.5, fontWeight: '900', color: '#b45309' },
  minorityTitle: { flex: 1, fontSize: 13.5, fontWeight: '900', color: '#92400e' },
  minorityTotal: { fontSize: 18, fontWeight: '900', color: '#b45309' },
  minorityNoteRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginBottom: 10 },
  minorityNote: { fontSize: 11, fontWeight: '600', color: '#b45309' },
  minorityInputs: { flexDirection: 'row', gap: 10 },
  minInputLbl: { fontSize: 11, fontWeight: '800', marginBottom: 4, textAlign: 'center' },
  saveBtn: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 14 },
  saveText: { fontSize: 14, fontWeight: '900', color: colors.white }
});

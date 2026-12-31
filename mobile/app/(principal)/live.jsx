import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Radio, Clock, UserCheck, Repeat, AlertCircle, Moon, Utensils, Sunrise } from 'lucide-react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import {
  formatLocalDateStr,
  DAY_NAMES_MARATHI,
  getPeriodTimingsForDay,
  getRecessInfo,
  getTodayDayName,
  formatClockLocalized,
  formatClassLabel,
  getRoomLabel,
  getSubjectDisplay
} from '../../src/constants';
import { colors } from '../../src/theme/colors';
import api from '../../src/services/api';

const formatClassName = (clsObj) => {
  if (!clsObj) return '-';
  if (typeof clsObj === 'string') return clsObj;
  if (clsObj.displayName) return clsObj.displayName;
  if (clsObj.className && clsObj.division) return `${clsObj.className}-${clsObj.division}`;
  return clsObj.className || clsObj.name || '-';
};

const toMinutes24 = (timeStr) => {
  if (!timeStr) return null;
  const [h, m] = String(timeStr).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  // Convert school afternoon 12-hour strings (01:00 - 06:59) to 24-hour minutes
  const adjustedH = h >= 1 && h <= 6 ? h + 12 : h;
  return adjustedH * 60 + m;
};

const getSchoolDayState = (nowDate, dayName, timings, isMarathi) => {
  if (dayName === 'Sunday') {
    return {
      phase: 'holiday',
      nextOpen: isMarathi ? 'सोमवार • सकाळी 11:10 वा.' : 'Monday • 11:10 AM'
    };
  }
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const firstStart = toMinutes24(timings[0]?.startTime);
  const lastEnd = toMinutes24(timings[timings.length - 1]?.endTime);

  const isSaturday = dayName === 'Saturday';
  const recessStart = isSaturday ? 9 * 60 + 50 : 13 * 60 + 35;
  const recessEnd = isSaturday ? 10 * 60 + 5 : 14 * 60 + 0;

  if (firstStart !== null && nowMin < firstStart) {
    return {
      phase: 'before',
      currentPeriod: null,
      nextOpen: isSaturday
        ? isMarathi ? 'आज • सकाळी 07:30 वा.' : 'Today • 07:30 AM'
        : isMarathi ? 'आज • सकाळी 11:10 वा.' : 'Today • 11:10 AM'
    };
  }
  if (nowMin >= recessStart && nowMin < recessEnd) {
    return {
      phase: 'recess',
      currentPeriod: null,
      nextOpen: isSaturday
        ? (isMarathi ? 'सकाळी 10:05 वा.' : '10:05 AM')
        : (isMarathi ? 'दुपारी 02:00 वा.' : '02:00 PM')
    };
  }
  if (lastEnd !== null && nowMin >= lastEnd) {
    const nextDate = new Date(nowDate);
    nextDate.setDate(nextDate.getDate() + (isSaturday ? 2 : 1));
    const nextDayEn = nextDate.toLocaleDateString('en-US', { weekday: 'long' });
    const nextDayLabel = isMarathi ? DAY_NAMES_MARATHI[nextDayEn] || nextDayEn : nextDayEn;
    const nextTime = nextDayEn === 'Saturday'
      ? isMarathi ? 'सकाळी 07:30 वा.' : '07:30 AM'
      : isMarathi ? 'सकाळी 11:10 वा.' : '11:10 AM';
    return {
      phase: 'after',
      currentPeriod: null,
      nextOpen: `${nextDayLabel} • ${nextTime}`
    };
  }

  // Exact matching against today's schedule (works for Mon-Fri and Saturday)
  let currentPeriod = timings[0]?.period || 1;
  for (let i = 0; i < timings.length; i += 1) {
    const slot = timings[i];
    const startMin = toMinutes24(slot.startTime);
    const endMin = toMinutes24(slot.endTime);
    if (startMin !== null && endMin !== null) {
      if (nowMin >= startMin && (i === timings.length - 1 ? nowMin <= endMin : nowMin < endMin)) {
        currentPeriod = slot.period;
        break;
      }
    }
  }
  return { phase: 'live', currentPeriod, nextOpen: null };
};

const getStatusStyle = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'substituted' || s === 'substitute') {
    return { bar: '#7c3aed', bg: '#f5f3ff', text: '#6d28d9', mr: 'बदली तास', en: 'Substituted' };
  }
  if (s === 'unassigned' || s === 'absent' || s === 'vacant' || s === 'pending') {
    return { bar: '#e11d48', bg: colors.dangerLight, text: colors.danger, mr: 'बदली बाकी', en: 'Vacant' };
  }
  if (s === 'holiday') {
    return { bar: '#d97706', bg: colors.amberLight, text: '#b45309', mr: 'सुट्टी', en: 'Holiday' };
  }
  if (s === 'free') {
    return { bar: '#94a3b8', bg: '#f1f5f9', text: colors.slate500, mr: 'मोकळा', en: 'Free' };
  }
  return { bar: '#059669', bg: colors.accentLight, text: '#047857', mr: 'चालू', en: 'Live' };
};

export default function PrincipalLiveScreen() {
  const { t, isMarathi } = useLanguage();
  const todayStr = formatLocalDateStr();
  const todayDayName = getTodayDayName();
  const timings = getPeriodTimingsForDay(todayDayName);
  const recessInfo = useMemo(() => getRecessInfo(todayDayName, isMarathi), [todayDayName, isMarathi]);
  const recessAfterPeriod = todayDayName === 'Saturday' ? 3 : 4;
  const recessEndMin = todayDayName === 'Saturday' ? 10 * 60 + 5 : 14 * 60 + 0;

  const [now, setNow] = useState(() => new Date());
  const [selectedPeriod, setSelectedPeriod] = useState(null); // null = auto live, 'recess' = recess slot, number = period
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const dayState = useMemo(
    () => getSchoolDayState(now, todayDayName, timings, isMarathi),
    [now, todayDayName, timings, isMarathi]
  );
  const currentLocalPeriod = dayState.phase === 'live' ? dayState.currentPeriod : null;
  const isRecessSelected = selectedPeriod === 'recess';
  const targetPeriod = isRecessSelected ? null : (selectedPeriod !== null ? selectedPeriod : currentLocalPeriod);
  const isRecessCompleted = useMemo(() => {
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return nowMin >= recessEndMin;
  }, [now, recessEndMin]);

  // Live clock ticking every second
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchLive = useCallback(async (overridePeriod) => {
    if (overridePeriod === 'recess' || (overridePeriod === undefined && isRecessSelected)) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const periodToLoad = overridePeriod !== undefined ? overridePeriod : targetPeriod;
    try {
      const qs = periodToLoad
        ? `date=${todayStr}&periodNumber=${periodToLoad}`
        : `date=${todayStr}`;
      const res = await api.get(`/timetable/live?${qs}`);
      if (res.data?.success) {
        setLiveData(res.data);
      }
    } catch (err) {
      console.warn('Live timetable fetch error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [todayStr, targetPeriod, isRecessSelected]);

  useEffect(() => {
    setLoading(true);
    fetchLive();
  }, [fetchLive]);

  const classes = useMemo(() => liveData?.classes || [], [liveData]);
  const activePeriodNum = targetPeriod || liveData?.activePeriod || 0;
  const activePeriodInfo = useMemo(
    () => timings.find((p) => p.period === activePeriodNum) || liveData?.periodInfo,
    [timings, activePeriodNum, liveData]
  );
  const isAutoMode = selectedPeriod === null;
  const isSchoolOver = isAutoMode && dayState.phase === 'after';
  const isRecessNow = isAutoMode && dayState.phase === 'recess';
  const isBeforeSchool = isAutoMode && dayState.phase === 'before';
  const isPeriodCompleted = useMemo(() => {
    if (liveData?.isHoliday || !activePeriodInfo?.endTime) return false;
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const endMin = toMinutes24(activePeriodInfo.endTime);
    return endMin !== null && nowMin >= endMin;
  }, [liveData?.isHoliday, activePeriodInfo, now]);

  const counts = useMemo(() => {
    let active = 0;
    let substituted = 0;
    let vacant = 0;
    classes.forEach((c) => {
      const s = String(c.status || '').toLowerCase();
      if (s === 'substituted' || s === 'substitute') substituted += 1;
      else if (s === 'unassigned' || s === 'absent' || s === 'vacant' || s === 'pending') vacant += 1;
      else if (s !== 'free' && s !== 'holiday') active += 1;
    });
    return { active, substituted, vacant };
  }, [classes]);

  const timeString = formatClockLocalized(now, isMarathi);

  const isLiveNow = dayState.phase === 'live';
  const isHolidayNow = dayState.phase === 'holiday' || !!liveData?.isHoliday;
  const isAfterNow = dayState.phase === 'after';
  const isRecessTime = dayState.phase === 'recess';
  const isBeforeNow = dayState.phase === 'before';
  const heroBadgeLabel = isHolidayNow
    ? t('साप्ताहिक सुट्टी', 'HOLIDAY')
    : isAfterNow
      ? t('शाळा सुटली', 'SCHOOL OVER')
      : isRecessTime
        ? t('मधली सुट्टी', 'RECESS BREAK')
        : isBeforeNow
          ? t('लवकरच सुरू', 'STARTS SOON')
          : t('लाइव्ह शाळा', 'LIVE SCHOOL');
  const heroPeriodText = liveData?.isHoliday
    ? t('आज रविवार साप्ताहिक सुट्टी', 'Sunday Weekly Holiday')
    : isRecessSelected
      ? `${recessInfo.title} • ${recessInfo.time}${isRecessCompleted ? ` • ${t('पूर्ण', 'Completed')}` : ''}`
      : !isAutoMode && activePeriodInfo
        ? `${t('तास', 'Period')} ${activePeriodNum} (${activePeriodInfo.startTime} - ${activePeriodInfo.endTime})${isPeriodCompleted ? ` • ${t('पूर्ण', 'Completed')}` : ''}`
      : isAfterNow
        ? `${t('पुढील शाळा:', 'Next opens:')} ${dayState.nextOpen}`
        : isRecessTime
          ? `${t('पुढील तास सुरू:', 'Next bell at')} ${dayState.nextOpen}`
          : isBeforeNow
            ? `${t('शाळा सुरू:', 'Starts at')} ${dayState.nextOpen}`
            : activePeriodInfo
              ? `${t('तास', 'Period')} ${activePeriodNum} (${activePeriodInfo.startTime} - ${activePeriodInfo.endTime})`
              : t('सध्याची वेळ तपासत आहे...', 'Checking active bell...');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchLive();
            }}
          />
        }
      >
        {/* Live Clock Hero */}
        <LinearGradient
          colors={['#0f172a', '#1e1b4b', '#312e81']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View
              style={[
                styles.liveBadge,
                !isLiveNow && {
                  backgroundColor: 'rgba(148,163,184,0.22)',
                  borderColor: 'rgba(203,213,225,0.35)'
                },
                isRecessTime && {
                  backgroundColor: 'rgba(245,158,11,0.22)',
                  borderColor: 'rgba(252,211,77,0.45)'
                }
              ]}
            >
              <View
                style={[
                  styles.liveDot,
                  (isAfterNow || isHolidayNow) && { backgroundColor: '#94a3b8' },
                  isRecessTime && { backgroundColor: '#fbbf24' },
                  isBeforeNow && { backgroundColor: '#a5b4fc' }
                ]}
              />
              <Text style={styles.liveTxt}>{heroBadgeLabel}</Text>
            </View>
            <Text style={styles.dateTxt}>
              {isMarathi ? DAY_NAMES_MARATHI[todayDayName] || todayDayName : todayDayName} • {todayStr}
            </Text>
          </View>

          <View style={styles.clockRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.clockTxt}>{timeString}</Text>
              <Text style={styles.activePeriodLbl}>{heroPeriodText}</Text>
            </View>
            <View style={styles.radioWrap}>
              <Radio size={26} color={isLiveNow ? '#34d399' : '#94a3b8'} />
            </View>
          </View>

          {/* Compact Live Counters */}
          <View style={styles.statRow}>
            <View style={styles.statBox}>
              <UserCheck size={14} color="#6ee7b7" />
              <Text style={styles.statNum}>{counts.active}</Text>
              <Text style={styles.statLbl}>{t('चालू', 'Active')}</Text>
            </View>
            <View style={styles.statBox}>
              <Repeat size={14} color="#c4b5fd" />
              <Text style={styles.statNum}>{counts.substituted}</Text>
              <Text style={styles.statLbl}>{t('बदली', 'Substituted')}</Text>
            </View>
            <View style={styles.statBox}>
              <AlertCircle size={14} color="#fda4af" />
              <Text style={styles.statNum}>{counts.vacant}</Text>
              <Text style={styles.statLbl}>{t('रिक्त', 'Vacant')}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Period Selector Chips (Auto Live + P1..Pn) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => {
              const freshNow = new Date();
              setNow(freshNow);
              setSelectedPeriod(null);
              const freshState = getSchoolDayState(freshNow, todayDayName, timings, isMarathi);
              setLoading(true);
              fetchLive(freshState.phase === 'live' ? freshState.currentPeriod : null);
            }}
            style={[styles.chip, selectedPeriod === null && styles.chipActiveLive]}
          >
            <Clock size={12} color={selectedPeriod === null ? colors.white : '#059669'} />
            <Text style={[styles.chipTxt, selectedPeriod === null && { color: colors.white }]}>
              {t('सध्याचा तास', 'Now')}
            </Text>
          </Pressable>

          {timings.map((slot) => {
            const active = selectedPeriod === slot.period || (selectedPeriod === null && activePeriodNum === slot.period && isLiveNow);
            const showRecessAfter = slot.period === recessAfterPeriod;
            const recessActive = isRecessSelected || (selectedPeriod === null && isRecessTime);
            return (
              <React.Fragment key={slot.period}>
                <Pressable
                  onPress={() => setSelectedPeriod(slot.period)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipTxt, active && { color: colors.white }]}>
                    {isMarathi ? `तास ${slot.period}` : `P${slot.period}`}
                  </Text>
                </Pressable>
                {showRecessAfter ? (
                  <Pressable
                    onPress={() => setSelectedPeriod('recess')}
                    style={[
                      styles.chip,
                      styles.chipRecess,
                      recessActive && styles.chipRecessActive
                    ]}
                  >
                    <Utensils size={12} color={recessActive ? colors.white : '#b45309'} />
                    <Text style={[styles.chipTxt, { color: recessActive ? colors.white : '#92400e' }]}>
                      {t('मधली सुट्टी', 'Recess')}
                    </Text>
                  </Pressable>
                ) : null}
              </React.Fragment>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 36 }} />
        ) : liveData?.isHoliday ? (
          <View style={styles.emptyCard}>
            <Moon size={36} color="#d97706" />
            <Text style={styles.emptyTitle}>{t('आज रविवार सुट्टी आहे', 'Sunday Holiday')}</Text>
            <Text style={styles.emptySub}>
              {t('पुढील शाळा उघडेल:', 'School reopens:')} {dayState.nextOpen}
            </Text>
          </View>
        ) : isSchoolOver ? (
          <View style={styles.statusBannerCard}>
            <View style={[styles.statusIconBox, { backgroundColor: '#eef2ff' }]}>
              <Moon size={32} color={colors.primary} />
            </View>
            <Text style={styles.statusBannerTitle}>
              {t('आजची शाळा सुटली आहे!', "Today's School is Over")}
            </Text>
            <Text style={styles.statusBannerSub}>
              {t(
                'आजचे सर्व तास पूर्ण झाले आहेत. पुढील शाळा उघडण्याची वेळ:',
                'All lectures for today are complete. School will open next on:'
              )}
            </Text>
            <View style={styles.nextOpenPill}>
              <Clock size={14} color={colors.primary} />
              <Text style={styles.nextOpenTxt}>{dayState.nextOpen}</Text>
            </View>
            <Text style={styles.reviewHint}>
              {t(
                'आजचे पूर्ण झालेले तास पाहण्यासाठी वरील तास 1–8 बटणावर क्लिक करा.',
                'Tap any P1–P8 chip above to review today’s completed periods.'
              )}
            </Text>
          </View>
        ) : (isRecessNow || isRecessSelected) ? (
          <View style={[styles.statusBannerCard, { borderColor: '#fcd34d', backgroundColor: '#fffbeb' }]}>
            <View style={[styles.statusIconBox, { backgroundColor: '#fef3c7' }]}>
              <Utensils size={30} color="#b45309" />
            </View>
            <Text style={[styles.statusBannerTitle, { color: '#92400e' }]}>
              {recessInfo.title}
            </Text>
            <View style={[styles.nextOpenPill, { backgroundColor: '#fef3c7', borderColor: '#fcd34d' }]}>
              <Clock size={14} color="#b45309" />
              <Text style={[styles.nextOpenTxt, { color: '#92400e' }]}>{recessInfo.time}</Text>
            </View>
            <Text style={[styles.statusBannerSub, { color: '#b45309', marginTop: 10 }]}>
              {isRecessTime
                ? t(`सध्या मधली सुट्टी चालू आहे • पुढील तास: ${dayState.nextOpen}`, `Ongoing break • Next period starts at ${dayState.nextOpen}`)
                : isRecessCompleted
                  ? t('आजची मधली सुट्टी पूर्ण झाली आहे.', 'Today’s recess break is completed.')
                  : t('आजच्या मधल्या सुट्टीची वेळ.', 'Scheduled recess break time for today.')}
            </Text>
          </View>
        ) : isBeforeSchool ? (
          <View style={styles.statusBannerCard}>
            <View style={[styles.statusIconBox, { backgroundColor: '#e0f2fe' }]}>
              <Sunrise size={30} color="#0284c7" />
            </View>
            <Text style={styles.statusBannerTitle}>
              {t('शाळा लवकरच सुरू होईल', 'School Will Start Soon')}
            </Text>
            <Text style={styles.statusBannerSub}>
              {t(`पहिले तास सुरू होण्याची वेळ: ${dayState.nextOpen}`, `First period starts: ${dayState.nextOpen}`)}
            </Text>
          </View>
        ) : classes.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{t('कोणतीही वर्ग माहिती उपलब्ध नाही', 'No class schedule found')}</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {classes.map((item, idx) => {
              const cls = item.class || item.classId;
              const clsName = isMarathi ? formatClassLabel(cls, true) : String(formatClassName(cls)).split(' ')[0] || 'C';
              const rawMeta = getStatusStyle(item.status);
              const isFreeOrHoliday = ['free', 'holiday'].includes(String(item.status || '').toLowerCase());
              const meta = isPeriodCompleted && !isFreeOrHoliday
                ? { bar: '#64748b', bg: '#f1f5f9', text: '#475569', mr: 'पूर्ण', en: 'Completed' }
                : rawMeta;
              const subjectName = getSubjectDisplay(item.subject, isMarathi, t('मोकळा तास', 'Free'));
              const teacherShort =
                item.activeTeacher?.shortName ||
                item.teacher?.shortName ||
                item.activeTeacher?.name ||
                item.teacher?.name ||
                t('रिक्त', 'Vacant');

              return (
                <View key={cls?._id || idx} style={styles.gridCard}>
                  <View style={[styles.stripe, { backgroundColor: meta.bar }]} />
                  <View style={styles.gridTop}>
                    <Text style={styles.gridCls} numberOfLines={1}>{clsName}</Text>
                    <View style={[styles.dotStatus, { backgroundColor: meta.bar }]} />
                    <Text style={[styles.gridStatus, { color: meta.text }]} numberOfLines={1}>
                      {isMarathi ? meta.mr : meta.en}
                    </Text>
                  </View>

                  <Text style={styles.gridSubj} numberOfLines={1}>{subjectName}</Text>

                  <View style={styles.gridBottom}>
                    <Text style={styles.gridTeacher} numberOfLines={1}>{teacherShort}</Text>
                    {item.roomNumber ? (
                      <Text style={styles.gridRoom}>{getRoomLabel(item.roomNumber, isMarathi)}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F1F5F9' },
  container: { padding: 14, paddingBottom: 32 },
  hero: {
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
    elevation: 5,
    shadowColor: '#1e1b4b',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 }
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(225,29,72,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(251,113,133,0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fb7185' },
  liveTxt: { fontSize: 10, fontWeight: '900', color: '#fecdd3', letterSpacing: 0.5 },
  dateTxt: { fontSize: 11, fontWeight: '700', color: '#fde68a' },
  clockRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clockTxt: { fontSize: 22, fontWeight: '900', color: colors.white, letterSpacing: 0.4 },
  activePeriodLbl: { fontSize: 11.5, fontWeight: '700', color: '#a5b4fc', marginTop: 1 },
  radioWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  statRow: { flexDirection: 'row', gap: 7, marginTop: 10 },
  statBox: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)'
  },
  statNum: { fontSize: 15, fontWeight: '900', color: colors.white },
  statLbl: { fontSize: 10, fontWeight: '700', color: '#cbd5e1' },
  chipsRow: { gap: 7, paddingBottom: 12 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipActiveLive: { backgroundColor: '#059669', borderColor: '#059669' },
  chipRecess: { backgroundColor: '#fffbeb', borderColor: '#fcd34d' },
  chipRecessActive: { backgroundColor: '#d97706', borderColor: '#d97706' },
  chipTxt: { fontSize: 12, fontWeight: '800', color: colors.slate700 },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 32,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center'
  },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: colors.slate800 },
  emptySub: { fontSize: 12, color: colors.slate500, marginTop: 4, textAlign: 'center' },
  statusBannerCard: {
    backgroundColor: colors.white,
    borderRadius: 22,
    paddingVertical: 30,
    paddingHorizontal: 22,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    elevation: 2
  },
  statusIconBox: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  statusBannerTitle: { fontSize: 18, fontWeight: '900', color: colors.slate900, textAlign: 'center' },
  statusBannerSub: { fontSize: 13, color: colors.slate600, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  nextOpenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    marginTop: 14
  },
  nextOpenTxt: { fontSize: 13, fontWeight: '900', color: colors.primaryDark },
  reviewHint: { fontSize: 11.5, color: colors.slate400, textAlign: 'center', marginTop: 12, fontWeight: '600' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 7
  },
  gridCard: {
    width: '48.8%',
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 9,
    paddingLeft: 11,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1
  },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3.5 },
  gridTop: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  gridCls: { fontSize: 13.5, fontWeight: '900', color: colors.slate900, flex: 1 },
  dotStatus: { width: 6, height: 6, borderRadius: 3 },
  gridStatus: { fontSize: 9.5, fontWeight: '800' },
  gridSubj: { fontSize: 12, fontWeight: '800', color: colors.primary, marginTop: 2 },
  gridBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginTop: 2 },
  gridTeacher: { fontSize: 10.5, fontWeight: '600', color: colors.slate600, flex: 1 },
  gridRoom: { fontSize: 9.5, fontWeight: '700', color: colors.slate400 }
});

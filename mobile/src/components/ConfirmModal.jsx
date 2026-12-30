import React from 'react';
import { View, Text, Modal, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { LogOut, Trash2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react-native';
import { colors } from '../theme/colors';

const VARIANT_META = {
  danger: { bg: '#fff1f2', border: '#fecdd3', color: '#e11d48', btnBg: '#e11d48', Icon: Trash2 },
  logout: { bg: '#fff1f2', border: '#fecdd3', color: '#e11d48', btnBg: '#e11d48', Icon: LogOut },
  success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#059669', btnBg: '#059669', Icon: CheckCircle2 },
  warning: { bg: '#fffbeb', border: '#fde68a', color: '#d97706', btnBg: '#d97706', Icon: AlertTriangle },
  reject: { bg: '#fff1f2', border: '#fecdd3', color: '#e11d48', btnBg: '#e11d48', Icon: XCircle }
};

/**
 * Modern custom confirmation dialog replacing ugly default Android Alert.alert popups.
 */
export const ConfirmModal = ({
  visible,
  variant = 'danger',
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  loading = false,
  onConfirm,
  onCancel
}) => {
  const meta = VARIANT_META[variant] || VARIANT_META.danger;
  const IconComp = meta.Icon;

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={loading ? undefined : onCancel}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={[styles.iconCircle, { backgroundColor: meta.bg, borderColor: meta.border }]}>
            <IconComp size={26} color={meta.color} strokeWidth={2.3} />
          </View>

          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.btnRow}>
            <Pressable
              disabled={loading}
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelBtn, pressed && { backgroundColor: '#f1f5f9' }]}
            >
              <Text style={styles.cancelTxt}>{cancelText}</Text>
            </Pressable>

            <Pressable
              disabled={loading}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.confirmBtn,
                { backgroundColor: meta.btnBg },
                pressed && { opacity: 0.88 }
              ]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.confirmTxt}>{confirmText}</Text>
              )}
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.white,
    borderRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: 'center',
    elevation: 18,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 }
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  title: {
    fontSize: 18.5,
    fontWeight: '900',
    color: colors.slate900,
    textAlign: 'center',
    marginBottom: 6
  },
  message: {
    fontSize: 13.5,
    color: colors.slate600,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
    fontWeight: '500'
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%'
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center'
  },
  cancelTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.slate700
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmTxt: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.white
  }
});

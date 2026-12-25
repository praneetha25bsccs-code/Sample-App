import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import theme from '../theme';
import confirmAction from '../utils/confirmAction';
import { startOfDay } from '../utils/dateUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;

const UTILITY_STEPS = ['Not Started', 'Scheduled', 'Completed'];

const DEFAULT_UTILITIES = [
  { id: 'electricity', emoji: '⚡', name: 'Electricity', status: 'Not Started', reminderDate: null },
  { id: 'water', emoji: '💧', name: 'Water', status: 'Not Started', reminderDate: null },
  { id: 'gas', emoji: '🔥', name: 'Gas', status: 'Not Started', reminderDate: null },
  { id: 'internet', emoji: '📶', name: 'Internet', status: 'Not Started', reminderDate: null },
];

const DEFAULT_ADDRESS_UPDATES = [
  { id: 'addr-postal', organisation: 'Postal Service', note: 'Set up mail forwarding', reminderDate: null, done: false },
  { id: 'addr-bank', organisation: 'Bank & Credit Cards', note: 'Update billing address', reminderDate: null, done: false },
  { id: 'addr-employer', organisation: 'Employer / HR', note: 'Update payroll & records', reminderDate: null, done: false },
];

const STATUS_META = {
  'Not Started': { bg: colors.surfaceSubtle, fg: colors.mutedText },
  Scheduled: { bg: colors.warningLight, fg: colors.warningDark },
  Completed: { bg: colors.successLight, fg: colors.successDark },
};

function getStorageKey(userId) {
  return `@movingmate/relocation_setup_${userId}`;
}

function formatShortDate(iso) {
  if (!iso) {
    return 'No reminder';
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return 'No reminder';
  }
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function AddressUtilitiesScreen({ navigation }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id || null;
  const loadedRef = useRef(false);

  const [utilities, setUtilities] = useState(DEFAULT_UTILITIES);
  const [addressUpdates, setAddressUpdates] = useState(DEFAULT_ADDRESS_UPDATES);
  const [orgName, setOrgName] = useState('');
  const [orgNote, setOrgNote] = useState('');
  const [reminderTarget, setReminderTarget] = useState(null); // { kind: 'utility' | 'address', id }
  const [pickerDate, setPickerDate] = useState(() => new Date());

  useEffect(() => {
    let mounted = true;
    loadedRef.current = false;

    async function load() {
      if (!userId) {
        loadedRef.current = true;
        return;
      }
      try {
        const raw = await AsyncStorage.getItem(getStorageKey(userId));
        if (mounted && raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.utilities)) {
            setUtilities(parsed.utilities);
          }
          if (Array.isArray(parsed.addressUpdates)) {
            setAddressUpdates(parsed.addressUpdates);
          }
        }
      } catch {
        if (mounted) {
          showToast('Could not load saved address & utility info.', 'error');
        }
      } finally {
        if (mounted) {
          loadedRef.current = true;
        }
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [showToast, userId]);

  useEffect(() => {
    if (!userId || !loadedRef.current) {
      return;
    }
    AsyncStorage.setItem(
      getStorageKey(userId),
      JSON.stringify({ utilities, addressUpdates })
    ).catch(() => {
      showToast('Could not save address & utility updates.', 'error');
    });
  }, [addressUpdates, showToast, userId, utilities]);

  const handleCycleUtilityStatus = (utility) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const currentIndex = UTILITY_STEPS.indexOf(utility.status);
    const nextStatus = UTILITY_STEPS[(currentIndex + 1) % UTILITY_STEPS.length];

    setUtilities((prev) =>
      prev.map((entry) =>
        entry.id === utility.id ? { ...entry, status: nextStatus } : entry
      )
    );
    showToast(
      `${utility.name} marked as ${nextStatus}.`,
      nextStatus === 'Completed' ? 'success' : 'info'
    );
  };

  const handleAddAddressUpdate = () => {
    const trimmed = orgName.trim();
    if (!trimmed) {
      showToast('Please enter an organisation or provider name.', 'warning');
      return;
    }

    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    const nextItem = {
      id: `addr-${Date.now()}`,
      organisation: trimmed,
      note: orgNote.trim(),
      reminderDate: null,
      done: false,
    };

    setAddressUpdates((prev) => [nextItem, ...prev]);
    setOrgName('');
    setOrgNote('');
    showToast(`Added "${trimmed}" address update!`, 'success');
  };

  const handleToggleAddressDone = (item) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextDone = !item.done;
    setAddressUpdates((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, done: nextDone } : entry
      )
    );
    showToast(
      nextDone
        ? `${item.organisation} address updated!`
        : `${item.organisation} reopened.`,
      nextDone ? 'success' : 'info'
    );
  };

  const handleDeleteAddress = (item) => {
    confirmAction({
      title: 'Remove reminder',
      message: `Remove "${item.organisation}" from address updates?`,
      confirmText: 'Remove',
      destructive: true,
      onConfirm: () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setAddressUpdates((prev) =>
          prev.filter((entry) => entry.id !== item.id)
        );
        showToast(`Removed "${item.organisation}".`, 'info');
      },
    });
  };

  const openReminderPicker = (kind, id, existingIso) => {
    const base = existingIso ? new Date(existingIso) : new Date();
    setPickerDate(Number.isNaN(base.getTime()) ? new Date() : base);
    setReminderTarget({ kind, id });
  };

  const applyReminderDate = (date) => {
    if (!reminderTarget) {
      return;
    }
    const normalized = startOfDay(date) || new Date();
    normalized.setHours(9, 0, 0, 0);
    const iso = normalized.toISOString();

    if (reminderTarget.kind === 'utility') {
      setUtilities((prev) =>
        prev.map((entry) =>
          entry.id === reminderTarget.id ? { ...entry, reminderDate: iso } : entry
        )
      );
      showToast(`Utility reminder set for ${formatShortDate(iso)}.`, 'success');
    } else {
      setAddressUpdates((prev) =>
        prev.map((entry) =>
          entry.id === reminderTarget.id ? { ...entry, reminderDate: iso } : entry
        )
      );
      showToast(`Address reminder set for ${formatShortDate(iso)}.`, 'success');
    }
    setReminderTarget(null);
  };

  const handlePickerChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      if (event?.type === 'dismissed' || !selectedDate) {
        setReminderTarget(null);
        return;
      }
      applyReminderDate(selectedDate);
    } else if (selectedDate) {
      setPickerDate(selectedDate);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() =>
              navigation?.canGoBack()
                ? navigation.goBack()
                : navigation?.navigate('Dashboard')
            }
            activeOpacity={0.75}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Address & Utilities</Text>
          <Text style={styles.subtitle}>
            Track service transfers, address updates, and reminders.
          </Text>

          {/* Utilities Section */}
          <Text style={styles.sectionTitle}>Utility Transfers</Text>
          <View style={styles.sectionList}>
            {utilities.map((utility) => {
              const meta = STATUS_META[utility.status] || STATUS_META['Not Started'];
              return (
                <View key={utility.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.iconLabelRow}>
                      <Text style={styles.utilityEmoji}>{utility.emoji}</Text>
                      <Text style={styles.cardTitle}>{utility.name}</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.statusPill, { backgroundColor: meta.bg }]}
                      onPress={() => handleCycleUtilityStatus(utility)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.statusPillText, { color: meta.fg }]}>
                        {utility.status} ↻
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.reminderRow}>
                    <Text style={styles.metaText}>
                      🔔 {formatShortDate(utility.reminderDate)}
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        openReminderPicker('utility', utility.id, utility.reminderDate)
                      }
                      activeOpacity={0.75}
                    >
                      <Text style={styles.reminderLink}>
                        {utility.reminderDate ? 'Change reminder' : 'Set reminder'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Add Address Change Form */}
          <Text style={styles.sectionTitle}>Address Change Tracker</Text>
          <View style={styles.formCard}>
            <AppTextInput
              label="Organisation / Service Provider"
              value={orgName}
              onChangeText={setOrgName}
              placeholder="e.g., Health Insurance"
            />
            <AppTextInput
              label="Reminder Note"
              value={orgNote}
              onChangeText={setOrgNote}
              placeholder="e.g., Call support after getting keys"
            />
            <AppButton
              title="Add Address Update"
              onPress={handleAddAddressUpdate}
              disabled={!orgName.trim()}
            />
          </View>

          {/* Address Updates List */}
          <View style={styles.sectionList}>
            {addressUpdates.map((item) => (
              <View
                key={item.id}
                style={[styles.card, item.done && styles.cardDone]}
              >
                <View style={styles.addressRow}>
                  <TouchableOpacity
                    style={styles.checkHit}
                    onPress={() => handleToggleAddressDone(item)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        item.done && styles.checkboxDone,
                      ]}
                    >
                      {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
                    </View>
                  </TouchableOpacity>

                  <View style={styles.addressInfo}>
                    <Text
                      style={[
                        styles.cardTitle,
                        item.done && styles.textStrike,
                      ]}
                    >
                      {item.organisation}
                    </Text>
                    {item.note ? (
                      <Text style={styles.metaText}>{item.note}</Text>
                    ) : null}
                    <View style={styles.reminderRow}>
                      <Text style={styles.metaText}>
                        🔔 {formatShortDate(item.reminderDate)}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          openReminderPicker('address', item.id, item.reminderDate)
                        }
                        activeOpacity={0.75}
                      >
                        <Text style={styles.reminderLink}>
                          {item.reminderDate ? 'Change' : 'Set reminder'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteAddress(item)}
                  >
                    <Text style={styles.deleteIcon}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>

          {/* Shared Reminder Date Picker */}
          {reminderTarget ? (
            <View style={styles.pickerCard}>
              <Text style={styles.cardTitle}>Pick Reminder Date</Text>
              <DateTimePicker
                value={pickerDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={startOfDay(new Date()) || new Date()}
                onChange={handlePickerChange}
                themeVariant="light"
              />
              {Platform.OS === 'ios' ? (
                <View style={styles.pickerActions}>
                  <AppButton
                    title="Save Reminder"
                    onPress={() => applyReminderDate(pickerDate)}
                  />
                  <AppButton
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setReminderTarget(null)}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  backButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.text,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  cardDone: {
    backgroundColor: colors.surfaceSubtle,
    opacity: 0.75,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  iconLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  utilityEmoji: {
    fontSize: 20,
  },
  cardTitle: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.text,
  },
  textStrike: {
    textDecorationLine: 'line-through',
    color: colors.mutedText,
  },
  statusPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
  },
  statusPillText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  metaText: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
  },
  reminderLink: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.primary,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  checkHit: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.pill,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: colors.white,
    fontSize: fontSizes.sm,
    fontWeight: '800',
  },
  addressInfo: {
    flex: 1,
    gap: 2,
  },
  deleteButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteIcon: {
    fontSize: 18,
  },
  pickerCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  pickerActions: {
    gap: spacing.sm,
  },
});

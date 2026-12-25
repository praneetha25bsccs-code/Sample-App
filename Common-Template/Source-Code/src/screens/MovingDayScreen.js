import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  LayoutAnimation,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import theme from '../theme';
import confirmAction from '../utils/confirmAction';

const { colors, spacing, borderRadius, fontSizes } = theme;

const DEFAULT_MOVING_DAY_ITEMS = [
  { id: 'md-1', emoji: '📦', title: 'Load all labelled boxes onto the truck', done: false },
  { id: 'md-2', emoji: '🚪', title: 'Check every room, closet, and cabinet', done: false },
  { id: 'md-3', emoji: '🔌', title: 'Confirm lights, taps, and appliances are off', done: false },
  { id: 'md-4', emoji: '🚚', title: 'Transport belongings safely to new home', done: false },
  { id: 'md-5', emoji: '🔑', title: 'Collect keys to the new home & hand over old keys', done: false },
  { id: 'md-6', emoji: '📸', title: 'Take meter readings & complete final home inspection', done: false },
];

function getStorageKey(userId) {
  return `@movingmate/moving_day_${userId}`;
}

export default function MovingDayScreen({ navigation }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id || null;
  const loadedRef = useRef(false);

  const [items, setItems] = useState(DEFAULT_MOVING_DAY_ITEMS);
  const [newStep, setNewStep] = useState('');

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
          if (Array.isArray(parsed) && parsed.length > 0) {
            setItems(parsed);
          }
        }
      } catch {
        if (mounted) {
          showToast('Could not load Moving Day checklist.', 'error');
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
    AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(items)).catch(
      () => {
        showToast('Could not save Moving Day checklist.', 'error');
      }
    );
  }, [items, showToast, userId]);

  const doneCount = items.filter((item) => item.done).length;
  const progressPercent =
    items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  const handleToggle = (item) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextDone = !item.done;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, done: nextDone } : entry
      )
    );
    showToast(
      nextDone ? `Checked off: ${item.title}` : `Unchecked: ${item.title}`,
      nextDone ? 'success' : 'info'
    );
  };

  const handleAddStep = () => {
    const trimmed = newStep.trim();
    if (!trimmed) {
      return;
    }
    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setItems((prev) => [
      ...prev,
      { id: `md-${Date.now()}`, emoji: '✅', title: trimmed, done: false },
    ]);
    setNewStep('');
    showToast('Added step to Moving Day checklist!', 'success');
  };

  const handleReset = () => {
    confirmAction({
      title: 'Reset checklist',
      message: 'Reset all Moving Day steps back to unchecked?',
      confirmText: 'Reset',
      destructive: true,
      onConfirm: () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setItems(DEFAULT_MOVING_DAY_ITEMS);
        showToast('Moving Day checklist reset.', 'info');
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View>
            <View style={styles.topRow}>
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
              <TouchableOpacity onPress={handleReset} activeOpacity={0.75}>
                <Text style={styles.resetText}>Reset</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.title}>Moving Day Checklist</Text>
            <Text style={styles.subtitle}>
              {doneCount} of {items.length} steps completed ({progressPercent}%)
            </Text>

            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${progressPercent}%` }]}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.stepCard, item.done && styles.stepCardDone]}
            onPress={() => handleToggle(item)}
            activeOpacity={0.8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
          >
            <View
              style={[styles.checkbox, item.done && styles.checkboxDone]}
            >
              {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
            </View>
            <Text style={styles.emoji}>{item.emoji}</Text>
            <Text style={[styles.stepTitle, item.done && styles.textStrike]}>
              {item.title}
            </Text>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          <View style={styles.addCard}>
            <AppTextInput
              label="Add Custom Moving Day Step"
              value={newStep}
              onChangeText={setNewStep}
              placeholder="e.g., Lock garage door & take spare key"
              returnKeyType="done"
              onSubmitEditing={handleAddStep}
            />
            <AppButton
              title="Add Step"
              onPress={handleAddStep}
              disabled={!newStep.trim()}
            />
          </View>
        }
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  backButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surfaceSubtle,
  },
  backButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.text,
  },
  resetText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.dangerDark,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.mutedText,
    marginBottom: spacing.md,
  },
  progressTrack: {
    height: 10,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.xl,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: borderRadius.pill,
  },
  separator: {
    height: spacing.md,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  stepCardDone: {
    backgroundColor: colors.surfaceSubtle,
    opacity: 0.72,
  },
  checkbox: {
    width: 26,
    height: 26,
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
  emoji: {
    fontSize: 20,
  },
  stepTitle: {
    flex: 1,
    fontSize: fontSizes.base,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 22,
  },
  textStrike: {
    textDecorationLine: 'line-through',
    color: colors.mutedText,
  },
  addCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
});

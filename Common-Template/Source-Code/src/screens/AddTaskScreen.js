import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import { useTasks } from '../context/TasksContext';
import { useToast } from '../context/ToastContext';
import theme from '../theme';
import confirmAction from '../utils/confirmAction';

const { colors, spacing, borderRadius, fontSizes } = theme;

const CATEGORIES = [
  'Packing',
  'Transportation',
  'Documentation',
  'Utilities',
  'Moving Day',
];

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function getTomorrow() {
  const tomorrow = new Date();
  tomorrow.setHours(12, 0, 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow;
}

function parseInitialDueDate(existingTask) {
  if (existingTask?.dueDate) {
    const parsed = new Date(existingTask.dueDate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return getTomorrow();
}

function formatDueDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function AddTaskScreen({ navigation, route }) {
  const existingTask = route?.params?.task || null;
  const isEditing = Boolean(existingTask);

  const { addTask, updateTask, deleteTask } = useTasks();
  const { showToast } = useToast();

  const [title, setTitle] = useState(existingTask?.title || '');
  const [category, setCategory] = useState(existingTask?.category || '');
  const [notes, setNotes] = useState(existingTask?.notes || '');
  const [dueDate, setDueDate] = useState(() => parseInitialDueDate(existingTask));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({ title: '', category: '' });
  const [isSaving, setIsSaving] = useState(false);

  // Synchronous guard against rapid double-taps before navigation completes.
  const isSavingRef = useRef(false);

  const minimumDate = getStartOfToday();

  const goBackToDashboard = () => {
    if (navigation?.canGoBack()) {
      navigation.goBack();
    } else {
      navigation?.navigate('Dashboard');
    }
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (event?.type === 'dismissed' || !selectedDate) {
      return;
    }

    const picked = new Date(selectedDate);
    picked.setHours(12, 0, 0, 0);

    if (picked < minimumDate) {
      setDueDate(getStartOfToday());
      showToast('Past dates are blocked. Set to today instead.', 'warning');
      return;
    }

    setDueDate(picked);
  };

  const validateForm = () => {
    const nextErrors = { title: '', category: '' };
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Title is required.';
    } else if (trimmedTitle.length < 3) {
      nextErrors.title = 'Title must be at least 3 characters.';
    }

    if (!category) {
      nextErrors.category = 'Please select a category.';
    }

    setErrors(nextErrors);
    return !nextErrors.title && !nextErrors.category;
  };

  const handleSave = () => {
    if (isSavingRef.current) {
      return;
    }

    if (!validateForm()) {
      showToast('Please fix the highlighted fields.', 'warning');
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    Keyboard.dismiss();

    const payload = {
      title,
      category,
      notes,
      dueDate: dueDate.toISOString(),
    };

    if (isEditing) {
      updateTask({ id: existingTask.id, ...payload });
      showToast('Task updated successfully!', 'success');
    } else {
      addTask(payload);
      showToast('New moving task added!', 'success');
    }

    goBackToDashboard();
  };

  const handleDeletePress = () => {
    if (!isEditing || isSavingRef.current) {
      return;
    }

    confirmAction({
      title: 'Delete task',
      message: `Are you sure you want to delete "${existingTask.title}"?`,
      confirmText: 'Delete',
      destructive: true,
      onConfirm: () => {
        isSavingRef.current = true;
        setIsSaving(true);
        deleteTask(existingTask.id);
        showToast('Task deleted.', 'info');
        goBackToDashboard();
      },
    });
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
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={goBackToDashboard}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Cancel and go back"
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>

            <Text style={styles.screenTitle}>
              {isEditing ? 'Edit Task' : 'New Moving Task'}
            </Text>
            <Text style={styles.screenSubtitle}>
              {isEditing
                ? 'Update task details or reschedule it for a new day.'
                : 'Add a task to keep your relocation on track.'}
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* Title */}
            <AppTextInput
              label="Title"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (errors.title) {
                  setErrors((prev) => ({ ...prev, title: '' }));
                }
              }}
              error={errors.title}
              placeholder="e.g., Book moving truck"
              returnKeyType="next"
            />

            {/* Category Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Category</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((item) => {
                  const isSelected = category === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.categoryChip,
                        isSelected && styles.categoryChipSelected,
                      ]}
                      onPress={() => {
                        setCategory(item);
                        if (errors.category) {
                          setErrors((prev) => ({ ...prev, category: '' }));
                        }
                      }}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Category ${item}`}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          isSelected && styles.categoryChipTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {errors.category ? (
                <Text style={styles.errorText}>{errors.category}</Text>
              ) : null}
            </View>

            {/* Due Date Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Due Date</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker((prev) => !prev)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`Due date ${formatDueDate(dueDate)}. Tap to change`}
              >
                <Text style={styles.dateButtonText}>
                  📅  {formatDueDate(dueDate)}
                </Text>
                <Text style={styles.dateChangeText}>Change</Text>
              </TouchableOpacity>

              {showDatePicker ? (
                <View style={styles.pickerWrapper}>
                  <DateTimePicker
                    value={dueDate}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    minimumDate={minimumDate}
                    onChange={handleDateChange}
                    themeVariant="light"
                  />
                  {Platform.OS === 'ios' ? (
                    <TouchableOpacity
                      style={styles.iosDoneButton}
                      onPress={() => setShowDatePicker(false)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel="Done selecting date"
                    >
                      <Text style={styles.iosDoneButtonText}>Done</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* Multiline Notes */}
            <AppTextInput
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Add helpful details, contacts, or box counts..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              inputStyle={styles.notesInput}
            />

            {/* Actions */}
            <View style={styles.actions}>
              <AppButton
                title={isEditing ? 'Save Changes' : 'Save'}
                onPress={handleSave}
                disabled={isSaving}
                loading={isSaving}
              />
              <AppButton
                title="Cancel"
                onPress={goBackToDashboard}
                variant="secondary"
                disabled={isSaving}
              />
              {isEditing ? (
                <AppButton
                  title="Delete Task"
                  onPress={handleDeletePress}
                  variant="danger"
                  disabled={isSaving}
                />
              ) : null}
            </View>
          </View>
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
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  header: {
    marginBottom: spacing.xl,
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
  screenTitle: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  screenSubtitle: {
    fontSize: fontSizes.base,
    color: colors.mutedText,
    lineHeight: 22,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 14,
      },
      android: {
        elevation: 2,
        shadowColor: colors.text,
      },
    }),
  },
  fieldGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  categoryChipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  categoryChipText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
  categoryChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  errorText: {
    marginTop: spacing.xs,
    fontSize: fontSizes.sm,
    color: colors.danger,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  dateButtonText: {
    fontSize: fontSizes.base,
    fontWeight: '600',
    color: colors.text,
  },
  dateChangeText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.primary,
  },
  pickerWrapper: {
    marginTop: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  iosDoneButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
  },
  iosDoneButtonText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.primary,
  },
  notesInput: {
    minHeight: 100,
    paddingTop: spacing.md,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
});

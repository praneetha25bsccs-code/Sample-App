import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import theme from '../theme';
import { formatDueLabel, getStatusColor } from '../utils/dateUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;

const CATEGORY_STYLES = {
  Packing: {
    bg: colors.successLight,
    text: colors.successDark,
  },
  Transportation: {
    bg: colors.primaryLight,
    text: colors.primary,
  },
  Documentation: {
    bg: colors.secondaryLight,
    text: colors.secondary,
  },
  Utilities: {
    bg: colors.warningLight,
    text: colors.warningDark,
  },
  'Moving Day': {
    bg: colors.dangerLight,
    text: colors.dangerDark,
  },
};

const DEFAULT_CATEGORY_STYLE = {
  bg: colors.surfaceSubtle,
  text: colors.mutedText,
};

/**
 * Presentational moving checklist card displaying a 44x44+ circle checkbox,
 * task title, status accents (red overdue / orange today / green completed),
 * coloured category badge, due label, and delete action (long-press or trash icon).
 */
export default function TaskCard({
  task,
  onToggle,
  onPress,
  onDelete,
  style,
}) {
  if (!task) {
    return null;
  }

  const { title, category, dueDate, completed = false } = task;
  const categoryStyle = CATEGORY_STYLES[category] || DEFAULT_CATEGORY_STYLE;
  const statusMeta = getStatusColor(task);
  const dueLabel = formatDueLabel(dueDate, { completed });

  const showLeftAccent =
    statusMeta.status === 'overdue' ||
    statusMeta.status === 'today' ||
    statusMeta.status === 'completed';

  const dueTextColor =
    statusMeta.status === 'overdue'
      ? colors.dangerDark
      : statusMeta.status === 'today'
        ? colors.warningDark
        : statusMeta.status === 'completed'
          ? colors.successDark
          : colors.mutedText;

  const CardWrapper = onPress || onDelete ? TouchableOpacity : View;
  const cardWrapperProps =
    onPress || onDelete
      ? {
          onPress: onPress ? () => onPress(task) : undefined,
          onLongPress: onDelete ? () => onDelete(task) : undefined,
          delayLongPress: 350,
          activeOpacity: 0.85,
          accessibilityRole: 'button',
          accessibilityLabel: `${title}${completed ? ', completed' : ''}. Tap to edit`,
          accessibilityHint: onDelete ? 'Long press to delete task' : undefined,
        }
      : {};

  return (
    <CardWrapper
      style={[
        styles.card,
        showLeftAccent && {
          borderLeftWidth: 4,
          borderLeftColor: statusMeta.color,
        },
        completed && styles.cardCompleted,
        style,
      ]}
      {...cardWrapperProps}
    >
      {/* 44x44+ Accessible Circle Checkbox Tap Area */}
      <TouchableOpacity
        style={styles.checkboxHitArea}
        onPress={() => onToggle?.(task)}
        disabled={!onToggle}
        activeOpacity={0.75}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
        accessibilityLabel={`Mark ${title} as ${completed ? 'incomplete' : 'complete'}`}
      >
        <View
          style={[
            styles.checkboxCircle,
            completed && styles.checkboxChecked,
          ]}
        >
          {completed ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.title,
              completed && styles.titleCompleted,
            ]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {statusMeta.badgeLabel === 'OVERDUE' ? (
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: statusMeta.lightBg },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: statusMeta.darkText },
                ]}
              >
                OVERDUE
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          {category ? (
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: categoryStyle.bg },
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  { color: categoryStyle.text },
                ]}
              >
                {category}
              </Text>
            </View>
          ) : null}

          <Text
            style={[
              styles.dueDate,
              { color: dueTextColor },
            ]}
            numberOfLines={1}
          >
            {dueLabel}
          </Text>
        </View>
      </View>

      {/* Trash Delete Action (44x44+ tap target) */}
      {onDelete ? (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => onDelete(task)}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${title}`}
        >
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      ) : null}
    </CardWrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: spacing.xs + 2,
    paddingRight: spacing.xs + 2,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
        shadowColor: colors.text,
      },
      default: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
    }),
  },
  cardCompleted: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    opacity: 0.72,
  },
  checkboxHitArea: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCircle: {
    width: 26,
    height: 26,
    borderRadius: borderRadius.pill,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: '800',
    lineHeight: 16,
  },
  content: {
    flex: 1,
    gap: spacing.xs + 2,
    paddingVertical: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 22,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.mutedText,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  categoryText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
  },
  dueDate: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
  },
  deleteButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.pill,
  },
  deleteIcon: {
    fontSize: 18,
  },
});

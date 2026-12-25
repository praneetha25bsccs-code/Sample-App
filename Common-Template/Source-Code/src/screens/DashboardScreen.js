import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import TaskCard from '../components/TaskCard';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { useToast } from '../context/ToastContext';
import theme from '../theme';
import confirmAction from '../utils/confirmAction';
import { groupTasks, isDueToday, isOverdue } from '../utils/dateUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;

const PACKING_CATEGORIES = [
  { id: 'Packing', emoji: '📦', label: 'Packing' },
  { id: 'Transportation', emoji: '🚚', label: 'Transportation' },
  { id: 'Documentation', emoji: '📄', label: 'Documentation' },
  { id: 'Utilities', emoji: '💡', label: 'Utilities' },
  { id: 'Moving Day', emoji: '🔑', label: 'Moving Day' },
];

function formatToday() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function TaskSeparator() {
  return <View style={styles.taskSeparator} />;
}

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const {
    tasks,
    isLoading,
    storageError,
    toggleComplete,
    deleteTask,
    refreshTasks,
    clearTasks,
  } = useTasks();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const displayName = user?.name?.trim() || 'Mover';
  const todayLabel = formatToday();

  const counts = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    let completed = 0;

    for (const task of tasks) {
      if (task.completed) {
        completed += 1;
      } else if (isOverdue(task)) {
        overdue += 1;
      } else if (isDueToday(task)) {
        today += 1;
      } else {
        upcoming += 1;
      }
    }

    return {
      total: tasks.length,
      overdue,
      today,
      upcoming,
      completed,
    };
  }, [tasks]);

  const progressPercent =
    counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0;

  const filteredSections = useMemo(() => {
    const grouped = groupTasks(tasks);
    if (!activeFilter) {
      return grouped;
    }
    return grouped.filter((section) => section.key === activeFilter);
  }, [tasks, activeFilter]);

  const filterChips = useMemo(
    () => [
      {
        key: 'overdue',
        label: 'Overdue',
        count: counts.overdue,
        color: colors.danger,
        lightBg: colors.dangerLight,
        darkText: colors.dangerDark,
      },
      {
        key: 'today',
        label: 'Today',
        count: counts.today,
        color: colors.warning,
        lightBg: colors.warningLight,
        darkText: colors.warningDark,
      },
      {
        key: 'upcoming',
        label: 'Upcoming',
        count: counts.upcoming,
        color: colors.primary,
        lightBg: colors.primaryLight,
        darkText: colors.primary,
      },
      {
        key: 'completed',
        label: 'Done',
        count: counts.completed,
        color: colors.success,
        lightBg: colors.successLight,
        darkText: colors.successDark,
      },
    ],
    [counts]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const result = await refreshTasks();
      if (result?.ok) {
        showToast('Checklist refreshed!', 'info');
      } else if (!result?.stale) {
        showToast('Could not refresh saved tasks.', 'error');
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleFilter = (key) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveFilter((prev) => {
      const next = prev === key ? null : key;
      showToast(
        next ? `Filtered by ${next}.` : 'Showing all tasks.',
        'info',
        1800
      );
      return next;
    });
  };

  const handleToggleTask = (task) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const willComplete = !task.completed;
    toggleComplete(task.id);
    showToast(
      willComplete
        ? `"${task.title}" marked as complete!`
        : `"${task.title}" marked as incomplete.`,
      willComplete ? 'success' : 'info'
    );
  };

  const handleEditTask = (task) => {
    navigation?.navigate('AddTask', { task });
  };

  const handleDeleteTask = (task) => {
    confirmAction({
      title: 'Delete task',
      message: `Are you sure you want to delete "${task.title}"?`,
      confirmText: 'Delete',
      destructive: true,
      onConfirm: () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        deleteTask(task.id);
        showToast(`Deleted "${task.title}".`, 'info');
      },
    });
  };

  const handleAddTaskPress = () => {
    navigation?.navigate('AddTask');
  };

  const handleLogoutPress = () => {
    confirmAction({
      title: 'Log out',
      message: 'Are you sure you want to log out of MovingMate?',
      confirmText: 'Log out',
      destructive: true,
      onConfirm: async () => {
        clearTasks();
        await logout();
        showToast('Logged out successfully.', 'info');
      },
    });
  };

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeaderRow}>
      <View style={styles.sectionTitleWithDot}>
        <View
          style={[styles.sectionDot, { backgroundColor: section.color }]}
        />
        <Text style={styles.sectionHeaderTitle}>{section.title}</Text>
      </View>
      <View style={styles.sectionCountPill}>
        <Text style={styles.sectionCountText}>{section.data.length}</Text>
      </View>
    </View>
  );

  const renderHeader = () => (
    <View>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.greeting} numberOfLines={1}>
            Hi, {displayName}
          </Text>
          <Text style={styles.dateText}>{todayLabel}</Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogoutPress}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Logout"
        >
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Storage Error Notice */}
      {storageError ? (
        <View style={styles.storageErrorBanner} accessibilityRole="alert">
          <Text style={styles.storageErrorText}>⚠️ {storageError}</Text>
        </View>
      ) : null}

      {/* Filter Chips Row + Completion Summary Line */}
      <View style={styles.filtersSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {filterChips.map((chip) => {
            const isSelected = activeFilter === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                style={[
                  styles.filterChip,
                  isSelected
                    ? {
                        backgroundColor: chip.color,
                        borderColor: chip.color,
                      }
                    : {
                        backgroundColor: chip.lightBg,
                        borderColor: chip.color,
                      },
                ]}
                onPress={() => handleToggleFilter(chip.key)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${chip.label}: ${chip.count} tasks${isSelected ? ', active filter' : ''}`}
              >
                <View
                  style={[
                    styles.chipDot,
                    {
                      backgroundColor: isSelected ? colors.white : chip.color,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? colors.white : chip.darkText },
                  ]}
                >
                  {chip.label} ({chip.count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.summaryLineRow}>
          <Text style={styles.completionLine}>
            {counts.completed} of {counts.total} tasks completed
          </Text>
          {activeFilter ? (
            <TouchableOpacity
              onPress={() => handleToggleFilter(activeFilter)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Clear filter"
            >
              <Text style={styles.clearFilterText}>Clear filter</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Moving Progress Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryTitleBlock}>
            <Text style={styles.summaryEyebrow}>Moving Progress</Text>
            <Text style={styles.summaryHeadline}>
              {counts.total === 0
                ? 'Ready to plan your move'
                : `${progressPercent}% Complete`}
            </Text>
          </View>
          <View style={styles.percentBadge}>
            <Text style={styles.percentBadgeText}>{progressPercent}%</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPercent}%` },
            ]}
          />
        </View>

        {/* Quick Relocation Tool Links */}
        <View style={styles.quickLinksGrid}>
          <TouchableOpacity
            style={[styles.quickLinkCard, { backgroundColor: colors.warningLight }]}
            onPress={() => navigation?.navigate('PackingInventory')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickLinkEmoji}>📦</Text>
            <Text style={styles.quickLinkLabel}>Packing</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickLinkCard, { backgroundColor: colors.secondaryLight }]}
            onPress={() => navigation?.navigate('AddressUtilities')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickLinkEmoji}>💡</Text>
            <Text style={styles.quickLinkLabel}>Address & Utils</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickLinkCard, { backgroundColor: colors.successLight }]}
            onPress={() => navigation?.navigate('MovingDay')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickLinkEmoji}>🔑</Text>
            <Text style={styles.quickLinkLabel}>Moving Day</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    const activeCategories = PACKING_CATEGORIES.map((item) => {
      const categoryTasks = tasks.filter((t) => t.category === item.id);
      const doneCount = categoryTasks.filter((t) => t.completed).length;
      return {
        ...item,
        total: categoryTasks.length,
        done: doneCount,
      };
    });

    return (
      <View style={styles.footerSection}>
        <View style={styles.footerHeadingRow}>
          <Text style={styles.footerHeadingTitle}>Category Overview</Text>
          <Text style={styles.footerHeadingMeta}>
            {counts.completed} of {counts.total} done
          </Text>
        </View>

        <View style={styles.overviewCard}>
          {activeCategories.map((cat, index) => {
            const percent =
              cat.total > 0 ? Math.round((cat.done / cat.total) * 100) : 0;
            const isComplete = cat.total > 0 && cat.done === cat.total;
            const barColor = isComplete
              ? colors.success
              : percent >= 50
                ? colors.warning
                : colors.primary;

            return (
              <View
                key={cat.id}
                style={[
                  styles.categoryRow,
                  index < activeCategories.length - 1 && styles.categoryRowDivider,
                ]}
              >
                <View style={styles.categoryTopRow}>
                  <View style={styles.categoryTitleGroup}>
                    <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                    <Text style={styles.categoryName}>{cat.label}</Text>
                  </View>
                  <Text
                    style={[
                      styles.categoryCount,
                      isComplete && { color: colors.successDark },
                    ]}
                  >
                    {cat.total === 0
                      ? 'No tasks'
                      : isComplete
                        ? 'All done'
                        : `${cat.done}/${cat.total} done`}
                  </Text>
                </View>

                <View style={styles.categoryProgressTrack}>
                  <View
                    style={[
                      styles.categoryProgressFill,
                      { width: `${percent}%`, backgroundColor: barColor },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.emptySubtitle}>Loading your tasks...</Text>
        </View>
      );
    }

    if (activeFilter && tasks.length > 0) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyTitle}>No matching tasks</Text>
          <Text style={styles.emptySubtitle}>
            Tap the active filter chip again to view all tasks.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyEmoji}>🏡</Text>
        <Text style={styles.emptyTitle}>
          Your moving checklist is empty. Start planning your move!
        </Text>
        <Text style={styles.emptySubtitle}>
          Create tasks for packing, movers, address updates, and moving day.
        </Text>
        <AppButton
          title="+ Add Your First Task"
          onPress={handleAddTaskPress}
          style={styles.emptyAddButton}
        />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <SectionList
        sections={filteredSections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onToggle={handleToggleTask}
            onPress={handleEditTask}
            onDelete={handleDeleteTask}
          />
        )}
        renderSectionHeader={renderSectionHeader}
        ItemSeparatorComponent={TaskSeparator}
        ListHeaderComponent={renderHeader()}
        ListFooterComponent={renderFooter()}
        ListEmptyComponent={renderEmpty()}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={[
          styles.container,
          { paddingBottom: spacing.xxxl + 68 + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      />

      {/* Floating Add Task Button */}
      <TouchableOpacity
        style={[
          styles.fab,
          { bottom: spacing.xl + insets.bottom },
        ]}
        onPress={handleAddTaskPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Add task"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  headerTextGroup: {
    flex: 1,
  },
  greeting: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  dateText: {
    fontSize: fontSizes.sm,
    color: colors.mutedText,
    fontWeight: '500',
  },
  logoutButton: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
  },
  logoutButtonText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.dangerDark,
  },
  storageErrorBanner: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  storageErrorText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.dangerDark,
  },
  filtersSection: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.pill,
  },
  filterChipText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  summaryLineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  completionLine: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  clearFilterText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    ...Platform.select({
      ios: {
        shadowColor: colors.text,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.06,
        shadowRadius: 14,
      },
      android: {
        elevation: 2,
        shadowColor: colors.text,
      },
    }),
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  summaryTitleBlock: {
    flex: 1,
  },
  summaryEyebrow: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  summaryHeadline: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.text,
  },
  percentBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    minWidth: 64,
  },
  percentBadgeText: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.primary,
  },
  progressTrack: {
    height: 10,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.pill,
  },
  quickLinksGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickLinkCard: {
    flex: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    gap: spacing.xs,
  },
  quickLinkEmoji: {
    fontSize: 22,
  },
  quickLinkLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    marginBottom: spacing.sm + 2,
  },
  sectionTitleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionDot: {
    width: 10,
    height: 10,
    borderRadius: borderRadius.pill,
  },
  sectionHeaderTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  sectionCountPill: {
    backgroundColor: colors.surfaceSubtle,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  sectionCountText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.mutedText,
  },
  taskSeparator: {
    height: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  emptyEmoji: {
    fontSize: 42,
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 22,
  },
  emptySubtitle: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyAddButton: {
    marginTop: spacing.sm,
  },
  footerSection: {
    marginTop: spacing.xxl,
  },
  footerHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  footerHeadingTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  footerHeadingMeta: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  overviewCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  categoryRow: {
    paddingVertical: spacing.md,
  },
  categoryRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceSubtle,
  },
  categoryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  categoryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  categoryEmoji: {
    fontSize: 18,
  },
  categoryName: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.text,
  },
  categoryCount: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  categoryProgressTrack: {
    height: 8,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.pill,
    overflow: 'hidden',
  },
  categoryProgressFill: {
    height: '100%',
    borderRadius: borderRadius.pill,
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    width: 60,
    height: 60,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
      default: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
    }),
  },
  fabText: {
    fontSize: 32,
    fontWeight: '400',
    color: colors.white,
    lineHeight: 34,
  },
});

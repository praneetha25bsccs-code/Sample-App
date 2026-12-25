import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  SectionList,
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
import {
  PACKING_ROOMS,
  generateNextBoxLabel,
  getPackingStats,
  groupItemsByBox,
  groupItemsByRoom,
  validateBoxLabel,
} from '../utils/packingUtils';

const { colors, spacing, borderRadius, fontSizes } = theme;

function getStorageKey(userId) {
  return `@movingmate/packing_${userId}`;
}

export default function PackingInventoryScreen({ navigation }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id || null;
  const loadedRef = useRef(false);
  const isAddingRef = useRef(false);

  const [items, setItems] = useState([]);
  const [viewMode, setViewMode] = useState('rooms'); // 'rooms' | 'boxes'
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [room, setRoom] = useState('Kitchen');
  const [boxLabel, setBoxLabel] = useState('BOX-001');
  const [fragile, setFragile] = useState(false);
  const [boxError, setBoxError] = useState('');

  useEffect(() => {
    let isMounted = true;
    loadedRef.current = false;

    async function loadItems() {
      if (!userId) {
        if (isMounted) {
          setItems([]);
          setBoxLabel('BOX-001');
          loadedRef.current = true;
        }
        return;
      }

      try {
        const raw = await AsyncStorage.getItem(getStorageKey(userId));
        if (isMounted) {
          const parsed = raw ? JSON.parse(raw) : [];
          const list = Array.isArray(parsed) ? parsed : [];
          setItems(list);
          setBoxLabel(generateNextBoxLabel(list));
        }
      } catch {
        if (isMounted) {
          setItems([]);
          showToast('Could not load packing inventory.', 'error');
        }
      } finally {
        if (isMounted) {
          loadedRef.current = true;
        }
      }
    }

    loadItems();
    return () => {
      isMounted = false;
    };
  }, [showToast, userId]);

  useEffect(() => {
    if (!userId || !loadedRef.current) {
      return;
    }
    AsyncStorage.setItem(getStorageKey(userId), JSON.stringify(items)).catch(
      () => {
        showToast('Could not save packing inventory.', 'error');
      }
    );
  }, [items, showToast, userId]);

  const stats = useMemo(() => getPackingStats(items), [items]);
  const roomSections = useMemo(() => groupItemsByRoom(items), [items]);
  const boxGroups = useMemo(() => groupItemsByBox(items), [items]);

  const handleAddItem = () => {
    if (isAddingRef.current) {
      return;
    }

    const trimmedName = itemName.trim();
    if (!trimmedName) {
      showToast('Please enter an item name.', 'warning');
      return;
    }

    const boxCheck = validateBoxLabel(items, boxLabel, room);
    if (!boxCheck.ok) {
      setBoxError(boxCheck.error);
      showToast('Box label conflict. Choose a unique label.', 'error');
      return;
    }

    isAddingRef.current = true;
    Keyboard.dismiss();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    const newItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      quantity: Math.max(1, Number(quantity) || 1),
      room,
      boxLabel: boxCheck.normalizedLabel,
      fragile,
      packed: false,
      createdAt: new Date().toISOString(),
    };

    const nextItems = [newItem, ...items];
    setItems(nextItems);
    setItemName('');
    setQuantity(1);
    setFragile(false);
    setBoxError('');
    showToast(`Added "${trimmedName}" to ${boxCheck.normalizedLabel}!`, 'success');
    isAddingRef.current = false;
  };

  const handleSuggestBox = () => {
    const next = generateNextBoxLabel(items);
    setBoxLabel(next);
    setBoxError('');
    showToast(`Suggested box label: ${next}`, 'info');
  };

  const handleToggleItemPacked = (item) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextPacked = !item.packed;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, packed: nextPacked } : entry
      )
    );
    showToast(
      nextPacked
        ? `"${item.name}" marked as packed.`
        : `"${item.name}" marked as unpacked.`,
      nextPacked ? 'success' : 'info'
    );
  };

  const handleToggleBoxPacked = (box) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const nextPacked = !box.packed;
    setItems((prev) =>
      prev.map((entry) =>
        entry.boxLabel === box.boxLabel
          ? { ...entry, packed: nextPacked }
          : entry
      )
    );
    showToast(
      nextPacked
        ? `${box.boxLabel} marked as packed!`
        : `${box.boxLabel} marked as unpacked.`,
      nextPacked ? 'success' : 'info'
    );
  };

  const handleDeleteItem = (item) => {
    confirmAction({
      title: 'Remove item',
      message: `Remove "${item.name}" from ${item.boxLabel}?`,
      confirmText: 'Remove',
      destructive: true,
      onConfirm: () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setItems((prev) => prev.filter((entry) => entry.id !== item.id));
        showToast(`Removed "${item.name}".`, 'info');
      },
    });
  };

  const renderFormHeader = () => (
    <View>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() =>
          navigation?.canGoBack()
            ? navigation.goBack()
            : navigation?.navigate('Dashboard')
        }
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Back to dashboard"
      >
        <Text style={styles.backButtonText}>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Packing Inventory</Text>
      <Text style={styles.subtitle}>
        Organise items by room and assign unique box labels.
      </Text>

      {/* Summary Stats */}
      <View style={styles.statsRow}>
        <View style={[styles.statTile, { backgroundColor: colors.primaryLight }]}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {stats.totalBoxes}
          </Text>
          <Text style={styles.statLabel}>Boxes</Text>
        </View>
        <View style={[styles.statTile, { backgroundColor: colors.successLight }]}>
          <Text style={[styles.statValue, { color: colors.successDark }]}>
            {stats.packedBoxes}
          </Text>
          <Text style={styles.statLabel}>Packed</Text>
        </View>
        <View style={[styles.statTile, { backgroundColor: colors.warningLight }]}>
          <Text style={[styles.statValue, { color: colors.warningDark }]}>
            {stats.totalQuantity}
          </Text>
          <Text style={styles.statLabel}>Total Qty</Text>
        </View>
      </View>

      {/* Add Item Form */}
      <View style={styles.formCard}>
        <AppTextInput
          label="Item Name"
          value={itemName}
          onChangeText={setItemName}
          placeholder="e.g., Dinner plates"
          returnKeyType="next"
        />

        {/* Quantity Stepper */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Quantity</Text>
          <View style={styles.stepperRow}>
            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Text style={styles.stepperSymbol}>−</Text>
            </TouchableOpacity>
            <Text style={styles.stepperValue}>{quantity}</Text>
            <TouchableOpacity
              style={styles.stepperButton}
              onPress={() => setQuantity((q) => q + 1)}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Text style={styles.stepperSymbol}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Room Chips */}
        <Text style={styles.label}>Room</Text>
        <View style={styles.roomChips}>
          {PACKING_ROOMS.map((item) => {
            const selected = room === item;
            return (
              <TouchableOpacity
                key={item}
                style={[styles.chip, selected && styles.chipSelected]}
                onPress={() => {
                  setRoom(item);
                  if (boxError) {
                    setBoxError('');
                  }
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.chipText,
                    selected && styles.chipTextSelected,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Box Number / Label */}
        <View style={styles.boxLabelRow}>
          <View style={styles.boxInputFlex}>
            <AppTextInput
              label="Box Number / Label"
              value={boxLabel}
              onChangeText={(text) => {
                setBoxLabel(text);
                if (boxError) {
                  setBoxError('');
                }
              }}
              error={boxError}
              placeholder="e.g., BOX-001"
              autoCapitalize="characters"
              containerStyle={styles.noBottomMargin}
            />
          </View>
          <TouchableOpacity
            style={styles.autoBoxButton}
            onPress={handleSuggestBox}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Generate next unique box label"
          >
            <Text style={styles.autoBoxText}>New Box</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.fragileToggle, fragile && styles.fragileToggleActive]}
          onPress={() => setFragile((prev) => !prev)}
          activeOpacity={0.8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: fragile }}
        >
          <Text
            style={[
              styles.fragileToggleText,
              fragile && styles.fragileToggleTextActive,
            ]}
          >
            {fragile ? '⚠️ Marked as Fragile' : 'Mark as Fragile'}
          </Text>
        </TouchableOpacity>

        <AppButton
          title="Add to Packing List"
          onPress={handleAddItem}
          disabled={!itemName.trim()}
        />
      </View>

      {/* View Toggle: By Room vs By Box */}
      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            viewMode === 'rooms' && styles.segmentButtonActive,
          ]}
          onPress={() => setViewMode('rooms')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentText,
              viewMode === 'rooms' && styles.segmentTextActive,
            ]}
          >
            By Room
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.segmentButton,
            viewMode === 'boxes' && styles.segmentButtonActive,
          ]}
          onPress={() => setViewMode('boxes')}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.segmentText,
              viewMode === 'boxes' && styles.segmentTextActive,
            ]}
          >
            By Box ({stats.totalBoxes})
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyEmoji}>📦</Text>
      <Text style={styles.emptyTitle}>No packed items yet</Text>
      <Text style={styles.emptyText}>
        Add your first item above and assign it to a room and box label.
      </Text>
    </View>
  );

  const renderItemRow = ({ item }) => (
    <View style={[styles.itemCard, item.packed && styles.cardPacked]}>
      <TouchableOpacity
        style={styles.checkHitArea}
        onPress={() => handleToggleItemPacked(item)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.packed }}
        accessibilityLabel={`Mark ${item.name} as ${item.packed ? 'unpacked' : 'packed'}`}
      >
        <View
          style={[styles.checkbox, item.packed && styles.checkboxChecked]}
        >
          {item.packed ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      </TouchableOpacity>

      <View style={styles.itemInfo}>
        <Text
          style={[styles.itemName, item.packed && styles.textStrike]}
          numberOfLines={2}
        >
          {item.name} × {item.quantity}
        </Text>
        <View style={styles.badgeRow}>
          <View style={styles.boxBadge}>
            <Text style={styles.boxBadgeText}>{item.boxLabel}</Text>
          </View>
          {item.fragile ? (
            <View style={styles.fragileBadge}>
              <Text style={styles.fragileBadgeText}>FRAGILE</Text>
            </View>
          ) : null}
        </View>
      </View>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteItem(item)}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.name}`}
      >
        <Text style={styles.deleteIcon}>🗑️</Text>
      </TouchableOpacity>
    </View>
  );

  const renderBoxCard = ({ item: box }) => (
    <View style={[styles.boxCard, box.packed && styles.cardPacked]}>
      <View style={styles.boxHeader}>
        <View style={styles.boxHeaderLeft}>
          <Text style={styles.boxTitle}>{box.boxLabel}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.roomBadge}>
              <Text style={styles.roomBadgeText}>{box.room}</Text>
            </View>
            {box.fragile ? (
              <View style={styles.fragileBadge}>
                <Text style={styles.fragileBadgeText}>FRAGILE</Text>
              </View>
            ) : null}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.packStatusButton,
            box.packed ? styles.packStatusDone : styles.packStatusPending,
          ]}
          onPress={() => handleToggleBoxPacked(box)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.packStatusText,
              { color: box.packed ? colors.successDark : colors.primary },
            ]}
          >
            {box.packed ? '✓ Packed' : 'Mark Packed'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.boxContents}>
        {box.items.map((entry) => (
          <Text key={entry.id} style={styles.boxContentLine}>
            • {entry.name} (qty {entry.quantity})
          </Text>
        ))}
      </View>
    </View>
  );

  const formHeaderElement = renderFormHeader();
  const emptyElement = renderEmpty();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {viewMode === 'rooms' ? (
          <SectionList
            sections={roomSections}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={formHeaderElement}
            ListEmptyComponent={emptyElement}
            renderSectionHeader={({ section }) => (
              <View style={styles.roomHeader}>
                <Text style={styles.roomHeaderTitle}>{section.room}</Text>
                <Text style={styles.roomHeaderMeta}>
                  {section.packedBoxes}/{section.boxCount} boxes ·{' '}
                  {section.totalQuantity} items
                </Text>
              </View>
            )}
            renderItem={renderItemRow}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <FlatList
            data={boxGroups}
            keyExtractor={(item) => item.key}
            ListHeaderComponent={formHeaderElement}
            ListEmptyComponent={emptyElement}
            renderItem={renderBoxCard}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />
        )}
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
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statTile: {
    flex: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSizes.xl,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    color: colors.mutedText,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginBottom: spacing.xl,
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
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSymbol: {
    fontSize: fontSizes.xl,
    fontWeight: '700',
    color: colors.primary,
  },
  stepperValue: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.text,
    minWidth: 32,
    textAlign: 'center',
  },
  roomChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
  chipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  boxLabelRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  boxInputFlex: {
    flex: 1,
  },
  noBottomMargin: {
    marginBottom: 0,
  },
  autoBoxButton: {
    marginTop: 26,
    paddingHorizontal: spacing.md,
    height: 48,
    borderRadius: borderRadius.md,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  autoBoxText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.secondary,
  },
  fragileToggle: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  fragileToggleActive: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  fragileToggleText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  fragileToggleTextActive: {
    color: colors.dangerDark,
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: spacing.lg,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.card,
  },
  segmentText: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.mutedText,
  },
  segmentTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  roomHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  roomHeaderTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '700',
    color: colors.text,
  },
  roomHeaderMeta: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.mutedText,
  },
  separator: {
    height: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  emptyTitle: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.text,
  },
  emptyText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
    textAlign: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  boxCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardPacked: {
    backgroundColor: colors.surfaceSubtle,
    opacity: 0.75,
  },
  checkHitArea: {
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
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: colors.white,
    fontSize: fontSizes.sm,
    fontWeight: '800',
  },
  itemInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  itemName: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.text,
  },
  textStrike: {
    textDecorationLine: 'line-through',
    color: colors.mutedText,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  boxBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  boxBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.primary,
  },
  roomBadge: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  roomBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.secondary,
  },
  fragileBadge: {
    backgroundColor: colors.dangerLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  fragileBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.dangerDark,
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
  boxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  boxHeaderLeft: {
    flex: 1,
    gap: spacing.xs,
  },
  boxTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.text,
  },
  packStatusButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
  },
  packStatusPending: {
    backgroundColor: colors.primaryLight,
  },
  packStatusDone: {
    backgroundColor: colors.successLight,
  },
  packStatusText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
  },
  boxContents: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceSubtle,
    paddingTop: spacing.sm,
    gap: 4,
  },
  boxContentLine: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
  },
});

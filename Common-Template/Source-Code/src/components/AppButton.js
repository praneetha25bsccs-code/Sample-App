import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import theme from '../theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const isDisabled = disabled || loading;

  const buttonVariantStyle =
    variant === 'secondary'
      ? styles.secondaryButton
      : variant === 'danger'
        ? styles.dangerButton
        : styles.primaryButton;

  const textVariantStyle =
    variant === 'secondary' ? styles.secondaryText : styles.lightText;

  const spinnerColor = variant === 'secondary' ? colors.primary : colors.white;

  return (
    <TouchableOpacity
      style={[
        styles.baseButton,
        buttonVariantStyle,
        isDisabled && styles.disabledButton,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <Text style={[styles.baseText, textVariantStyle, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  baseButton: {
    width: '100%',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  dangerButton: {
    backgroundColor: colors.danger,
  },
  disabledButton: {
    opacity: 0.6,
  },
  baseText: {
    fontSize: fontSizes.base,
    fontWeight: '700',
  },
  lightText: {
    color: colors.white,
  },
  secondaryText: {
    color: colors.primary,
  },
});

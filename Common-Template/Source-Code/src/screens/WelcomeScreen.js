import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import theme from '../theme';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function WelcomeScreen({ navigation, onLogin, onRegister }) {
  const handleLoginPress = () => {
    if (onLogin) {
      onLogin();
    } else {
      navigation?.navigate('Login');
    }
  };

  const handleRegisterPress = () => {
    if (onRegister) {
      onRegister();
    } else {
      navigation?.navigate('Register');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Badge */}
        <View style={styles.brandBadge}>
          <Text style={styles.brandBadgeText}>🚚 Your Home Relocation Buddy</Text>
        </View>

        {/* Moving-Home Illustration Card */}
        <View style={styles.illustrationCard}>
          <View style={styles.illustrationGlowPrimary} />
          <View style={styles.illustrationGlowWarm} />

          <View style={styles.heroCircle}>
            <Text style={styles.heroEmoji} accessibilityLabel="Home illustration">
              🏡
            </Text>
          </View>

          <View style={styles.floatingBadgeRow}>
            <View style={[styles.miniTag, styles.miniTagWarning]}>
              <Text style={styles.miniTagText}>📦 Pack</Text>
            </View>
            <View style={[styles.miniTag, styles.miniTagPrimary]}>
              <Text style={styles.miniTagText}>🗓️ Plan</Text>
            </View>
            <View style={[styles.miniTag, styles.miniTagSuccess]}>
              <Text style={styles.miniTagText}>🔑 Settle In</Text>
            </View>
          </View>
        </View>

        {/* Title & Tagline */}
        <View style={styles.copySection}>
          <Text style={styles.appName}>MovingMate</Text>
          <Text style={styles.tagline}>Make your move simple and stress-free</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleLoginPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Login"
          >
            <Text style={styles.primaryButtonText}>Login</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleRegisterPress}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Register"
          >
            <Text style={styles.secondaryButtonText}>Register</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    marginBottom: spacing.xl,
  },
  brandBadgeText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.primary,
  },
  illustrationCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: spacing.xxl,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  illustrationGlowPrimary: {
    position: 'absolute',
    top: -32,
    left: -24,
    width: 112,
    height: 112,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primaryLight,
  },
  illustrationGlowWarm: {
    position: 'absolute',
    bottom: -36,
    right: -20,
    width: 120,
    height: 120,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.warningLight,
  },
  heroCircle: {
    width: 112,
    height: 112,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.secondaryLight,
    borderWidth: 2,
    borderColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  heroEmoji: {
    fontSize: 56,
  },
  floatingBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  miniTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
  },
  miniTagWarning: {
    backgroundColor: colors.warningLight,
  },
  miniTagPrimary: {
    backgroundColor: colors.primaryLight,
  },
  miniTagSuccess: {
    backgroundColor: colors.successLight,
  },
  miniTagText: {
    fontSize: fontSizes.sm,
    fontWeight: '600',
    color: colors.text,
  },
  copySection: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
    paddingHorizontal: spacing.sm,
  },
  appName: {
    fontSize: fontSizes.display,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  tagline: {
    fontSize: fontSizes.base,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 24,
  },
  actionsSection: {
    width: '100%',
    gap: spacing.md,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.white,
  },
  secondaryButton: {
    width: '100%',
    backgroundColor: colors.card,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: fontSizes.base,
    fontWeight: '700',
    color: colors.primary,
  },
});

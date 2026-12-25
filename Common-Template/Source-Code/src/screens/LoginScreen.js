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
import { SafeAreaView } from 'react-native-safe-area-context';
import AppButton from '../components/AppButton';
import AppTextInput from '../components/AppTextInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import theme from '../theme';
import { validateEmail, validatePassword } from '../utils/validation';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function LoginScreen({ navigation, onRegister, onBack }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordInputRef = useRef(null);

  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  const isFormValid = !emailError && !passwordError;

  const markTouched = (field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleLogin = async () => {
    if (!isFormValid || isSubmitting) {
      setTouched({ email: true, password: true });
      return;
    }

    Keyboard.dismiss();
    setAuthError('');
    setIsSubmitting(true);

    try {
      const result = await login({ email, password });
      if (!result.ok) {
        setAuthError(result.error);
        showToast(result.error, 'error');
      } else {
        showToast(`Welcome back, ${result.user?.name || 'Mover'}!`, 'success');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterPress = () => {
    if (onRegister) {
      onRegister();
    } else {
      navigation?.navigate('Register');
    }
  };

  const handleBackPress = () => {
    if (onBack) {
      onBack();
    } else if (navigation?.canGoBack()) {
      navigation.goBack();
    } else {
      navigation?.navigate('Welcome');
    }
  };

  const showBackButton = Boolean(onBack || navigation?.canGoBack());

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
          {/* Optional Back Navigation */}
          {showBackButton ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBackPress}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Back to previous screen"
            >
              <Text style={styles.backButtonText}>← Back</Text>
            </TouchableOpacity>
          ) : null}

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconBadge}>
              <Text style={styles.iconEmoji} accessibilityLabel="Home key icon">
                🔑
              </Text>
            </View>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Log in to pick up your move right where you left off.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {authError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{authError}</Text>
              </View>
            ) : null}

            <AppTextInput
              label="Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (authError) setAuthError('');
              }}
              onBlur={() => markTouched('email')}
              error={touched.email ? emailError : ''}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />

            <AppTextInput
              ref={passwordInputRef}
              label="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (authError) setAuthError('');
              }}
              onBlur={() => markTouched('password')}
              error={touched.password ? passwordError : ''}
              placeholder="Enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <AppButton
              title="Login"
              onPress={handleLogin}
              disabled={!isFormValid}
              loading={isSubmitting}
              style={styles.submitButton}
            />
          </View>

          {/* Footer Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>New here? </Text>
            <TouchableOpacity
              onPress={handleRegisterPress}
              activeOpacity={0.75}
              accessibilityRole="link"
              accessibilityLabel="Register"
            >
              <Text style={styles.footerLink}>Register</Text>
            </TouchableOpacity>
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
    paddingVertical: spacing.xxl,
    justifyContent: 'center',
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
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconBadge: {
    width: 68,
    height: 68,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  iconEmoji: {
    fontSize: 32,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSizes.base,
    color: colors.mutedText,
    textAlign: 'center',
    lineHeight: 22,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginBottom: spacing.lg,
  },
  errorBannerText: {
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.dangerDark,
    textAlign: 'center',
  },
  submitButton: {
    marginTop: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: fontSizes.md,
    color: colors.mutedText,
  },
  footerLink: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.primary,
  },
});

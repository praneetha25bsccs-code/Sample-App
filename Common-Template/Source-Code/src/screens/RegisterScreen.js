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
import {
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation';

const { colors, spacing, borderRadius, fontSizes } = theme;

export default function RegisterScreen({ navigation, onLogin, onBack }) {
  const { register } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const confirmPasswordInputRef = useRef(null);

  const nameError = validateName(name);
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  const confirmPasswordError = validateConfirmPassword(password, confirmPassword);
  const isFormValid =
    !nameError && !emailError && !passwordError && !confirmPasswordError;

  const markTouched = (field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleRegister = async () => {
    if (!isFormValid || isSubmitting) {
      setTouched({
        name: true,
        email: true,
        password: true,
        confirmPassword: true,
      });
      return;
    }

    Keyboard.dismiss();
    setAuthError('');
    setIsSubmitting(true);

    try {
      const result = await register({ name, email, password });
      if (!result.ok) {
        setAuthError(result.error);
        showToast(result.error, 'error');
      } else {
        showToast('Account created! Welcome to MovingMate.', 'success');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginPress = () => {
    if (onLogin) {
      onLogin();
    } else {
      navigation?.navigate('Login');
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
              <Text style={styles.iconEmoji} accessibilityLabel="Moving box icon">
                📦
              </Text>
            </View>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Start planning your move with MovingMate in minutes.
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
              label="Name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (authError) setAuthError('');
              }}
              onBlur={() => markTouched('name')}
              error={touched.name ? nameError : ''}
              placeholder="Your full name"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailInputRef.current?.focus()}
            />

            <AppTextInput
              ref={emailInputRef}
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
              placeholder="Create a password (min. 6 characters)"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
            />

            <AppTextInput
              ref={confirmPasswordInputRef}
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (authError) setAuthError('');
              }}
              onBlur={() => markTouched('confirmPassword')}
              error={touched.confirmPassword ? confirmPasswordError : ''}
              placeholder="Re-enter your password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />

            <AppButton
              title="Register"
              onPress={handleRegister}
              disabled={!isFormValid}
              loading={isSubmitting}
              style={styles.submitButton}
            />
          </View>

          {/* Footer Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity
              onPress={handleLoginPress}
              activeOpacity={0.75}
              accessibilityRole="link"
              accessibilityLabel="Login"
            >
              <Text style={styles.footerLink}>Login</Text>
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
    backgroundColor: colors.warningLight,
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

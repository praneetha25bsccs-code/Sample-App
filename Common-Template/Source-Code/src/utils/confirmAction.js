import { Alert, Platform } from 'react-native';

/**
 * Cross-platform confirmation dialog helper.
 * Uses `window.confirm` on web (since `react-native-web` Alert.alert ignores
 * button callbacks) and native `Alert.alert` on iOS/Android.
 */
export function confirmAction({
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  destructive = false,
  onConfirm,
}) {
  if (Platform.OS === 'web') {
    const promptText = title ? `${title}\n\n${message}` : message;
    const confirmed =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(promptText)
        : true;
    if (confirmed) {
      onConfirm?.();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    {
      text: confirmText,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
}

export default confirmAction;

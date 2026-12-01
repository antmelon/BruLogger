import { Alert, Platform } from 'react-native';

// Alerts and confirmations that work on every platform. Alert.alert is a silent no-op in
// react-native-web, so the web uses the browser's own alert and confirm, which have no title of
// their own.

/** Tells the user something, with an OK button. The title only shows on iPhone and Android. */
export function showMessage(title: string, message: string): void {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(title, message);
}

export interface Confirmation {
  title: string;
  message: string;
  /** The button that goes ahead, e.g. "Delete" or "Continue" (native only; the browser's says OK). */
  confirmLabel: string;
}

function confirm({ title, message, confirmLabel }: Confirmation, style: 'default' | 'destructive'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style, onPress: () => resolve(true) },
      ],
      // Android: tapping outside the alert closes it without pressing a button
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Asks before something that can't be undone. Resolves true only if the user confirmed. */
export function confirmDestructive(confirmation: Confirmation): Promise<boolean> {
  return confirm(confirmation, 'destructive');
}

/** Asks whether to go ahead with something that isn't destructive. Resolves true only on confirm. */
export function confirmChoice(confirmation: Confirmation): Promise<boolean> {
  return confirm(confirmation, 'default');
}

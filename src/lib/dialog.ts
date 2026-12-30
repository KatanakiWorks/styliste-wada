import { Alert, Platform } from 'react-native';

// React Native's Alert does nothing in a browser.

/** Ask before a destructive action; nothing happens unless the user confirms. */
export function confirm(title: string, message: string, action: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Confirmer', style: 'destructive', onPress: action },
  ]);
}

export function notify(title: string, e?: unknown) {
  const message = e instanceof Error ? e.message : e ? String(e) : '';
  if (Platform.OS === 'web') window.alert([title, message].filter(Boolean).join('\n\n'));
  else Alert.alert(title, message);
}

import { Alert, Platform } from 'react-native';

/**
 * Asks once more before something that can't be undone: a system alert on
 * the phone, with Cancel and the destructive choice; on web, where
 * react-native-web's Alert.alert does nothing, the browser's own confirm, so
 * the web build the playtests use can still get through.
 *
 * `onYes` runs from the destructive button. iOS draws a system alert in a
 * window above the app lock, so `onYes` must check `appLocked()` itself, at
 * the press (src/components/ui/appLocked.ts). `onNo`, if given, runs from
 * Cancel (a swiped row closing again, say).
 */
export function askToConfirm(
  title: string,
  message: string,
  destructiveLabel: string,
  onYes: () => void,
  onNo?: () => void,
): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onYes();
    else onNo?.();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel', onPress: onNo },
    { text: destructiveLabel, style: 'destructive', onPress: onYes },
  ]);
}

import { Alert, Platform } from 'react-native';

// react-native-web ignores Alert, which would leave delete buttons doing nothing in a browser.
export function confirmDelete(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: onConfirm }]);
}

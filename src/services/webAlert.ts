import { Alert, Platform } from 'react-native';

// react-native-web ships an Alert that does nothing, so on web the Delete,
// Import and Reset confirmations never ran. Use the browser's dialogs instead.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title, message, buttons) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const confirm = buttons?.find((button) => button.style !== 'cancel');
    if (!buttons || buttons.length < 2) {
      window.alert(text);
      confirm?.onPress?.();
      return;
    }
    if (window.confirm(text)) confirm?.onPress?.();
    else buttons.find((button) => button.style === 'cancel')?.onPress?.();
  };
}

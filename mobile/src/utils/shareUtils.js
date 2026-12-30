import { Linking, Share, Alert } from 'react-native';

/**
 * Share formatted text directly to WhatsApp, falling back to native OS share sheet.
 */
export const shareOnWhatsApp = async (text) => {
  const encoded = encodeURIComponent(text);
  const waUrl = `whatsapp://send?text=${encoded}`;
  try {
    const canOpen = await Linking.canOpenURL(waUrl);
    if (canOpen) {
      await Linking.openURL(waUrl);
      return;
    }
    await Share.share({ message: text });
  } catch {
    try {
      await Share.share({ message: text });
    } catch {
      Alert.alert('Share Failed', 'Could not open WhatsApp or share menu.');
    }
  }
};

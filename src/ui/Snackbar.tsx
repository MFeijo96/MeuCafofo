import { useEffect } from "react";
import { Platform, StyleSheet, Text, ToastAndroid, View } from "react-native";

import { colors, spacing } from "./theme";

const SNACKBAR_DURATION_MS = 4000;
// Toasts do Android 12 (API 31) em diante já usam visual de snackbar do sistema; antes disso usamos o toast nativo.
const LEGACY_ANDROID_MAX_API = 30;

export function usesNativeToast(): boolean {
  return Platform.OS === "android" && Number(Platform.Version) <= LEGACY_ANDROID_MAX_API;
}

export function showToast(message: string) {
  ToastAndroid.show(message, ToastAndroid.LONG);
}

type Props = { message: string | null; onDismiss: () => void };

export function Snackbar({ message, onDismiss }: Props) {
  useEffect(() => {
    if (!message) {
      return;
    }
    const timer = setTimeout(onDismiss, SNACKBAR_DURATION_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.container}>
      <View style={styles.snackbar}>
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "absolute", left: 0, right: 0, bottom: spacing.lg, paddingHorizontal: spacing.lg },
  snackbar: { backgroundColor: "#323232", borderRadius: 8, paddingVertical: 14, paddingHorizontal: spacing.lg },
  text: { color: colors.surface, fontSize: 14 },
});

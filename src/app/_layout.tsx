import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { DatabaseProvider } from "../data/DatabaseProvider";

import { Pressable, Text, View } from "react-native";

import { colors, spacing } from "../ui/theme";

export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>
        Algo deu errado
      </Text>
      <Text style={{ color: colors.muted }}>Seus dados continuam salvos neste aparelho. Tente novamente.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={{ backgroundColor: colors.primary, borderRadius: 8, padding: spacing.md, alignItems: "center" }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>Tentar novamente</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </DatabaseProvider>
  );
}

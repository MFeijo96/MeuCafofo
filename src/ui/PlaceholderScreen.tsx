import { StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "./theme";

type Props = { title: string; description: string };

export function PlaceholderScreen({ title, description }: Props) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.description}>{description}</Text>
      <Text style={styles.notice}>
        Use apenas dados fictícios: o MeuCafofo é uma versão de demonstração.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
  description: { fontSize: 16, color: colors.text },
  notice: { fontSize: 13, color: colors.muted },
});

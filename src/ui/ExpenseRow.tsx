import { Pressable, StyleSheet, Text, View } from "react-native";

import { formatBrl } from "../domain/money";
import { PAYMENT_LABELS, type Expense } from "../domain/models";
import { colors, spacing } from "./theme";

type Props = {
  expense: Expense;
  categoryLabel: string;
  onPress?: () => void;
};

const formatDate = (iso: string) => iso.split("-").reverse().join("/");

export function ExpenseRow({ expense, categoryLabel, onPress }: Props) {
  const details = [
    formatDate(expense.date),
    categoryLabel,
    PAYMENT_LABELS[expense.paymentMethod],
    expense.recurring ? "recorrente" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${expense.description}, ${formatBrl(expense.amountCents)}. Alterar categoria`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={styles.main}>
        <Text style={styles.description}>{expense.description}</Text>
        <Text style={styles.details}>{details}</Text>
      </View>
      <Text style={styles.amount}>{formatBrl(expense.amountCents)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  main: { flex: 1, gap: 2 },
  description: { fontSize: 16, color: colors.text },
  details: { fontSize: 12, color: colors.muted },
  amount: { fontSize: 16, fontWeight: "600", color: colors.text },
});

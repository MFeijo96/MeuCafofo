import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { useRepositories } from "../data/DatabaseProvider";
import type { Category, Expense } from "../domain/models";
import { formatMonth, nextMonth, previousMonth, todayIso, monthOf } from "../domain/text";
import { CategoryModal } from "./CategoryPicker";
import { ExpenseRow } from "./ExpenseRow";
import { colors, spacing } from "./theme";

type Props = {
  // Se definido, lista apenas despesas pendentes de revisão (sem navegação por mês).
  pendingOnly?: boolean;
  emptyText: string;
};

export function ExpenseList({ pendingOnly = false, emptyText }: Props) {
  const repos = useRepositories();
  const [month, setMonth] = useState(() => monthOf(todayIso()));
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, cats] = await Promise.all([
        pendingOnly ? repos.listPendingReview() : repos.listExpenses(month),
        repos.listCategories(),
      ]);
      setExpenses(list);
      setCategories(cats);
      setError(null);
    } catch {
      setError("Não foi possível carregar as despesas.");
    }
  }, [repos, month, pendingOnly]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const labels = new Map(categories.map((category) => [category.id, category.label]));

  async function correct(categoryId: string) {
    if (!editing) {
      return;
    }
    try {
      await repos.correctCategory(editing.id, categoryId);
      setEditing(null);
      await load();
    } catch {
      setEditing(null);
      setError("Não foi possível alterar a categoria.");
    }
  }

  return (
    <View style={styles.container}>
      {pendingOnly ? null : (
        <View style={styles.monthBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" onPress={() => setMonth(previousMonth(month))}>
            <Text style={styles.arrow}>‹</Text>
          </Pressable>
          <Text accessibilityRole="header" style={styles.month}>
            {formatMonth(month)}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" onPress={() => setMonth(nextMonth(month))}>
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.empty}>{emptyText}</Text>}
        renderItem={({ item }) => (
          <ExpenseRow
            expense={item}
            categoryLabel={labels.get(item.categoryId) ?? "Outros"}
            onPress={() => setEditing(item)}
          />
        )}
      />
      <CategoryModal
        visible={editing !== null}
        title="Alterar categoria"
        categories={categories}
        selectedId={editing?.categoryId ?? null}
        onSelect={(id) => void correct(id)}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
  },
  arrow: { fontSize: 28, color: colors.primary, paddingHorizontal: spacing.md },
  month: { fontSize: 18, fontWeight: "600", color: colors.text, textTransform: "capitalize" },
  error: { color: "#B00020", padding: spacing.md },
  empty: { padding: spacing.lg, color: colors.muted, textAlign: "center" },
});

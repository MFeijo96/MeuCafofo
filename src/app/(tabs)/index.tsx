import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useRepositories } from "../../data/DatabaseProvider";
import { monthlyDashboard, type MonthlyDashboard } from "../../domain/aggregation";
import { generateInsights, type Insight } from "../../domain/insights";
import { formatBrl } from "../../domain/money";
import { PAYMENT_LABELS } from "../../domain/models";
import { formatMonth, monthOf, nextMonth, previousMonth, todayIso } from "../../domain/text";
import { colors, spacing } from "../../ui/theme";

type State = { dashboard: MonthlyDashboard; insights: Insight[] };

export default function Resumo() {
  const repos = useRepositories();
  const [month, setMonth] = useState(() => monthOf(todayIso()));
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        try {
          const [expenses, categories, pending] = await Promise.all([
            repos.listExpenses(),
            repos.listCategories(),
            repos.listPendingReview(),
          ]);
          if (cancelled) {
            return;
          }
          const pendingInMonth = pending.filter((expense) => monthOf(expense.date) === month).length;
          setState({
            dashboard: monthlyDashboard(expenses, categories, month),
            insights: generateInsights(expenses, categories, month, pendingInMonth),
          });
          setError(false);
        } catch {
          if (!cancelled) {
            setError(true);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [repos, month]),
  );

  const dashboard = state?.dashboard;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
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

      {error ? <Text style={styles.error}>Não foi possível carregar o resumo.</Text> : null}

      {dashboard ? (
        <>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Quanto a casa gastou</Text>
            <Text style={styles.total}>{formatBrl(dashboard.totalCents)}</Text>
            <Text style={styles.muted}>
              {dashboard.expenseCount} {dashboard.expenseCount === 1 ? "despesa" : "despesas"}
              {dashboard.recurringCents > 0 ? ` · ${formatBrl(dashboard.recurringCents)} recorrentes` : ""}
            </Text>
            {dashboard.changeCents !== null ? (
              <Text style={styles.muted}>
                {dashboard.changeCents === 0
                  ? "Igual ao mês anterior"
                  : `${dashboard.changeCents > 0 ? "+" : "-"}${formatBrl(Math.abs(dashboard.changeCents))} em relação ao mês anterior`}
              </Text>
            ) : null}
          </View>

          {dashboard.expenseCount === 0 ? (
            <Text style={styles.muted}>Sem despesas neste mês. Use a aba Nova para registrar.</Text>
          ) : (
            <>
              <Section title="Para onde foi o dinheiro">
                {dashboard.categoryBreakdown.map((item) => (
                  <BarRow
                    key={item.categoryId}
                    label={item.label}
                    value={formatBrl(item.amountCents)}
                    percentage={item.percentage}
                  />
                ))}
              </Section>

              <Section title="Formas de pagamento">
                {dashboard.paymentBreakdown.map((item) => (
                  <BarRow
                    key={item.paymentMethod}
                    label={PAYMENT_LABELS[item.paymentMethod]}
                    value={formatBrl(item.amountCents)}
                    percentage={(item.amountCents * 100) / dashboard.totalCents}
                  />
                ))}
              </Section>

              <Section title="O que mudou">
                {state.insights.map((insight) => (
                  <Text key={insight.id} style={styles.insight}>
                    {insight.text}
                  </Text>
                ))}
              </Section>
            </>
          )}
        </>
      ) : null}

      <Text style={styles.notice}>
        Conteúdo educativo, sem aconselhamento financeiro. Use apenas dados fictícios.
      </Text>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function BarRow({ label, value, percentage }: { label: string; value: string; percentage: number }) {
  return (
    <View style={styles.barRow} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.barHeader}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barLabel}>{value}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.max(2, Math.min(100, percentage))}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { fontSize: 28, color: colors.primary, paddingHorizontal: spacing.md },
  month: { fontSize: 18, fontWeight: "600", color: colors.text, textTransform: "capitalize" },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: 4 },
  cardLabel: { fontSize: 14, color: colors.muted },
  total: { fontSize: 32, fontWeight: "700", color: colors.text },
  muted: { color: colors.muted },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  barRow: { gap: 4 },
  barHeader: { flexDirection: "row", justifyContent: "space-between" },
  barLabel: { color: colors.text },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: colors.border },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  insight: { color: colors.text, lineHeight: 22 },
  error: { color: "#B00020" },
  notice: { fontSize: 13, color: colors.muted },
});

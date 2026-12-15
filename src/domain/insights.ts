import { monthlyDashboard } from "./aggregation";
import { formatBrl } from "./money";
import type { Category, Expense } from "./models";
import { formatMonth, monthOf, previousMonth } from "./text";

export type Insight = {
  id: string;
  text: string;
  // Despesas que sustentam o insight (rastreabilidade).
  sourceExpenseIds: string[];
};

const formatPercent = (value: number) => `${String(Math.round(value * 10) / 10).replace(".", ",")}%`;

const sumBy = (expenses: readonly Expense[]) => {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    totals.set(expense.categoryId, (totals.get(expense.categoryId) ?? 0) + expense.amountCents);
  }
  return totals;
};

// Insights educativos e neutros, calculados de forma determinística.
// Não dão conselhos; cada um aponta as despesas de origem.
export function generateInsights(
  expenses: readonly Expense[],
  categories: readonly Category[],
  month: string,
  pendingReviewCount = 0,
): Insight[] {
  const current = expenses.filter((expense) => monthOf(expense.date) === month);
  if (current.length === 0) {
    return [];
  }
  const labels = new Map(categories.map((category) => [category.id, category.label]));
  const label = (id: string) => labels.get(id) ?? "Outros";
  const ids = (list: readonly Expense[]) => list.map((expense) => expense.id);
  const dashboard = monthlyDashboard(expenses, categories, month);
  const insights: Insight[] = [];

  insights.push({
    id: "total",
    text: `Em ${formatMonth(month)}, a casa registrou ${formatBrl(dashboard.totalCents)} em ${dashboard.expenseCount} ${
      dashboard.expenseCount === 1 ? "despesa" : "despesas"
    }.`,
    sourceExpenseIds: ids(current),
  });

  const top = dashboard.categoryBreakdown[0];
  if (top) {
    insights.push({
      id: "top-category",
      text: `${top.label} foi a maior categoria: ${formatBrl(top.amountCents)}, ${formatPercent(top.percentage)} do total.`,
      sourceExpenseIds: ids(current.filter((expense) => expense.categoryId === top.categoryId)),
    });
  }

  if (dashboard.changeCents !== null && dashboard.previousMonthTotalCents !== null) {
    const previousLabel = formatMonth(previousMonth(month));
    const previous = expenses.filter((expense) => monthOf(expense.date) === previousMonth(month));
    const sources = [...ids(current), ...ids(previous)];
    if (dashboard.changeCents === 0) {
      insights.push({ id: "change", text: `O total ficou igual ao de ${previousLabel}.`, sourceExpenseIds: sources });
    } else {
      const direction = dashboard.changeCents > 0 ? "maior" : "menor";
      const pct = dashboard.changePercentage !== null ? ` (${formatPercent(Math.abs(dashboard.changePercentage))})` : "";
      insights.push({
        id: "change",
        text: `O total foi ${formatBrl(Math.abs(dashboard.changeCents))}${pct} ${direction} que em ${previousLabel}.`,
        sourceExpenseIds: sources,
      });
    }

    const now = sumBy(current);
    const before = sumBy(previous);
    let driver: { id: string; delta: number } | null = null;
    for (const id of new Set([...now.keys(), ...before.keys()])) {
      const delta = (now.get(id) ?? 0) - (before.get(id) ?? 0);
      if (delta !== 0 && (!driver || Math.abs(delta) > Math.abs(driver.delta))) {
        driver = { id, delta };
      }
    }
    if (driver) {
      insights.push({
        id: "driver",
        text: `${label(driver.id)} teve a maior variação em relação a ${previousLabel}: ${
          driver.delta > 0 ? "+" : "-"
        }${formatBrl(Math.abs(driver.delta))}.`,
        sourceExpenseIds: [...current, ...previous]
          .filter((expense) => expense.categoryId === driver.id)
          .map((expense) => expense.id),
      });
    }
  }

  const recurring = current.filter((expense) => expense.recurring);
  if (recurring.length > 0) {
    const share = (dashboard.recurringCents * 100) / dashboard.totalCents;
    insights.push({
      id: "recurring",
      text: `${formatBrl(dashboard.recurringCents)} (${formatPercent(share)}) são despesas recorrentes.`,
      sourceExpenseIds: ids(recurring),
    });
  }

  if (pendingReviewCount > 0) {
    insights.push({
      id: "review",
      text: `${pendingReviewCount} ${
        pendingReviewCount === 1 ? "despesa está" : "despesas estão"
      } com categoria a revisar; os totais por categoria podem mudar após a revisão.`,
      sourceExpenseIds: [],
    });
  }

  return insights;
}

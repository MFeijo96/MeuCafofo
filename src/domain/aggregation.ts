import type { Category, Expense, PaymentMethod } from "./models";
import { monthOf, previousMonth } from "./text";

export type CategoryAmount = {
  categoryId: string;
  label: string;
  amountCents: number;
  percentage: number;
};

export type MonthlyDashboard = {
  month: string;
  totalCents: number;
  expenseCount: number;
  categoryBreakdown: CategoryAmount[];
  paymentBreakdown: { paymentMethod: PaymentMethod; amountCents: number }[];
  recurringCents: number;
  previousMonthTotalCents: number | null;
  changeCents: number | null;
  changePercentage: number | null;
};

const sum = (expenses: readonly Expense[]) =>
  expenses.reduce((total, expense) => total + expense.amountCents, 0);

const round2 = (value: number) => Math.round(value * 100) / 100;

export function monthlyDashboard(
  expenses: readonly Expense[],
  categories: readonly Category[],
  month: string,
): MonthlyDashboard {
  const current = expenses.filter((expense) => monthOf(expense.date) === month);
  const previous = expenses.filter((expense) => monthOf(expense.date) === previousMonth(month));
  const total = sum(current);
  const previousTotal = sum(previous);
  const labels = new Map(categories.map((category) => [category.id, category.label]));

  const byCategory = new Map<string, number>();
  const byPayment = new Map<PaymentMethod, number>();
  for (const expense of current) {
    byCategory.set(expense.categoryId, (byCategory.get(expense.categoryId) ?? 0) + expense.amountCents);
    byPayment.set(expense.paymentMethod, (byPayment.get(expense.paymentMethod) ?? 0) + expense.amountCents);
  }

  const hasPrevious = previous.length > 0;
  const changeCents = hasPrevious ? total - previousTotal : null;
  return {
    month,
    totalCents: total,
    expenseCount: current.length,
    categoryBreakdown: [...byCategory]
      .map(([categoryId, amountCents]) => ({
        categoryId,
        label: labels.get(categoryId) ?? "Outros",
        amountCents,
        percentage: total ? round2((amountCents * 100) / total) : 0,
      }))
      .sort((a, b) => b.amountCents - a.amountCents || a.label.localeCompare(b.label)),
    paymentBreakdown: [...byPayment]
      .map(([paymentMethod, amountCents]) => ({ paymentMethod, amountCents }))
      .sort((a, b) => a.paymentMethod.localeCompare(b.paymentMethod)),
    recurringCents: sum(current.filter((expense) => expense.recurring)),
    previousMonthTotalCents: hasPrevious ? previousTotal : null,
    changeCents,
    changePercentage:
      changeCents !== null && previousTotal ? round2((changeCents * 100) / previousTotal) : null,
  };
}

import { SCHEMA_VERSION } from "../data/migrations";
import { PAYMENT_LABELS, type Category, type Expense } from "./models";

const CSV_HEADER = ["data", "descricao", "valor", "pagamento", "recorrente", "categoria"];

function csvCell(value: string): string {
  // Evita que planilhas interpretem o texto como fórmula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildExportCsv(expenses: readonly Expense[], categories: readonly Category[]): string {
  const labels = new Map(categories.map((category) => [category.id, category.label]));
  const lines = expenses.map((expense) =>
    [
      expense.date,
      expense.description,
      (expense.amountCents / 100).toFixed(2).replace(".", ","),
      PAYMENT_LABELS[expense.paymentMethod],
      expense.recurring ? "sim" : "nao",
      labels.get(expense.categoryId) ?? "Outros",
    ]
      .map(csvCell)
      .join(","),
  );
  return [CSV_HEADER.join(","), ...lines].join("\n");
}

export function buildExportJson(
  expenses: readonly Expense[],
  categories: readonly Category[],
  exportedAt: string,
): string {
  return JSON.stringify({ schemaVersion: SCHEMA_VERSION, exportedAt, categories, expenses }, null, 2);
}

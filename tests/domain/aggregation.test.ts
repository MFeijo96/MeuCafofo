import { monthlyDashboard } from "../../src/domain/aggregation";
import { buildDefaultCategories } from "../../src/domain/categories";
import type { Expense } from "../../src/domain/models";

const expense = (over: Partial<Expense>): Expense => ({
  id: "1",
  date: "2025-03-10",
  description: "x",
  merchant: null,
  amountCents: 1000,
  paymentMethod: "debito",
  recurring: false,
  categoryId: "category-mercado",
  ...over,
});

const categories = buildDefaultCategories();

describe("dashboard mensal", () => {
  it("agrega total, categorias, pagamentos e recorrentes do mês", () => {
    const result = monthlyDashboard(
      [
        expense({ id: "1", amountCents: 3000 }),
        expense({ id: "2", amountCents: 1000, categoryId: "category-saude", paymentMethod: "credito", recurring: true }),
        expense({ id: "3", date: "2025-04-01", amountCents: 9999 }),
      ],
      categories,
      "2025-03",
    );
    expect(result.totalCents).toBe(4000);
    expect(result.expenseCount).toBe(2);
    expect(result.recurringCents).toBe(1000);
    expect(result.categoryBreakdown).toEqual([
      { categoryId: "category-mercado", label: "Mercado", amountCents: 3000, percentage: 75 },
      { categoryId: "category-saude", label: "Saúde", amountCents: 1000, percentage: 25 },
    ]);
    expect(result.paymentBreakdown).toEqual([
      { paymentMethod: "credito", amountCents: 1000 },
      { paymentMethod: "debito", amountCents: 3000 },
    ]);
  });

  it("compara com o mês anterior, inclusive na virada do ano", () => {
    const result = monthlyDashboard(
      [
        expense({ date: "2024-12-20", amountCents: 20000 }),
        expense({ date: "2025-01-05", amountCents: 25000 }),
      ],
      categories,
      "2025-01",
    );
    expect(result).toMatchObject({
      previousMonthTotalCents: 20000,
      changeCents: 5000,
      changePercentage: 25,
    });
  });

  it("não inventa comparação sem dados do mês anterior", () => {
    const result = monthlyDashboard([expense({})], categories, "2025-03");
    expect(result).toMatchObject({
      previousMonthTotalCents: null,
      changeCents: null,
      changePercentage: null,
    });
  });
});

import { buildDefaultCategories } from "../../src/domain/categories";
import { generateInsights } from "../../src/domain/insights";
import type { Expense } from "../../src/domain/models";

const categories = buildDefaultCategories();
const expense = (over: Partial<Expense>): Expense => ({
  id: "e",
  date: "2025-03-10",
  description: "x",
  merchant: null,
  amountCents: 1000,
  paymentMethod: "debito",
  recurring: false,
  categoryId: "category-mercado",
  ...over,
});

describe("insights", () => {
  it("não gera nada para mês sem despesas", () => {
    expect(generateInsights([], categories, "2025-03")).toEqual([]);
  });

  it("descreve total, maior categoria e recorrentes, citando as despesas de origem", () => {
    const list = [
      expense({ id: "a", amountCents: 30000 }),
      expense({ id: "b", amountCents: 10000, categoryId: "category-saude", recurring: true }),
    ];
    const result = generateInsights(list, categories, "2025-03");
    const byId = Object.fromEntries(result.map((insight) => [insight.id, insight]));

    expect(byId.total.text).toBe("Em março de 2025, a casa registrou R$ 400,00 em 2 despesas.");
    expect(byId["top-category"].text).toBe("Mercado foi a maior categoria: R$ 300,00, 75% do total.");
    expect(byId["top-category"].sourceExpenseIds).toEqual(["a"]);
    expect(byId.recurring.text).toBe("R$ 100,00 (25%) são despesas recorrentes.");
    expect(byId.change).toBeUndefined();
  });

  it("compara com o mês anterior e aponta a categoria de maior variação", () => {
    const list = [
      expense({ id: "p1", date: "2025-02-10", amountCents: 10000 }),
      expense({ id: "p2", date: "2025-02-11", amountCents: 5000, categoryId: "category-saude" }),
      expense({ id: "c1", amountCents: 20000 }),
      expense({ id: "c2", amountCents: 5000, categoryId: "category-saude" }),
    ];
    const byId = Object.fromEntries(generateInsights(list, categories, "2025-03").map((i) => [i.id, i]));

    expect(byId.change.text).toBe("O total foi R$ 100,00 (66,7%) maior que em fevereiro de 2025.");
    expect(byId.driver.text).toContain("Mercado teve a maior variação");
    expect(byId.driver.text).toContain("+R$ 100,00");
    expect(byId.driver.sourceExpenseIds.sort()).toEqual(["c1", "p1"]);
  });

  it("avisa sobre despesas pendentes de revisão e nunca dá conselhos", () => {
    const result = generateInsights([expense({})], categories, "2025-03", 2);
    expect(result.find((insight) => insight.id === "review")?.text).toContain("2 despesas estão");
    expect(result.map((insight) => insight.text).join(" ")).not.toMatch(/\b(deve|recomend|invista|economize)/i);
  });
});

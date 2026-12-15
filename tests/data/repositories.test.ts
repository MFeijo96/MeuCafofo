import { migrate } from "../../src/data/migrations";
import { Repositories } from "../../src/data/repositories";
import { classify } from "../../src/domain/classification";
import type { ClassificationDecision } from "../../src/domain/models";
import { openTestDatabase } from "./testDatabase";

const decision = (categoryId: string, reviewRequired = false): ClassificationDecision => ({
  categoryId,
  confidence: reviewRequired ? 0 : 1,
  reason: "teste",
  source: reviewRequired ? "fallback_outros" : "rule",
  reviewRequired,
});

const base = {
  date: "2025-03-10",
  description: "Farmácia",
  merchant: null,
  amountCents: 2500,
  paymentMethod: "debito" as const,
  recurring: false,
};

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  let counter = 0;
  const repos = new Repositories(
    db,
    () => `id-${++counter}`,
    () => `2025-03-10T00:00:${String(counter).padStart(2, "0")}Z`,
  );
  return { db, repos };
}

describe("migrações", () => {
  it("semeia as 15 categorias e é idempotente", async () => {
    const { db, repos } = await setup();
    await migrate(db);
    const categories = await repos.listCategories();
    expect(categories).toHaveLength(15);
    expect(categories[categories.length - 1].key).toBe("outros");
  });
});

describe("repositórios", () => {
  it("grava despesas e filtra por mês, com a categoria decidida", async () => {
    const { repos } = await setup();
    await repos.addExpense(base, decision("category-saude"));
    await repos.addExpense({ ...base, date: "2025-04-01" }, decision("category-saude"));

    const march = await repos.listExpenses("2025-03");
    expect(march).toHaveLength(1);
    expect(march[0]).toMatchObject({ categoryId: "category-saude", amountCents: 2500, recurring: false });
    expect(await repos.listExpenses()).toHaveLength(2);
  });

  it("rejeita categoria inexistente sem gravar a despesa (transação)", async () => {
    const { repos } = await setup();
    await expect(repos.addExpense(base, decision("category-nao-existe"))).rejects.toThrow();
    expect(await repos.listExpenses()).toHaveLength(0);
  });

  it("lista pendentes de revisão e remove da fila após a correção", async () => {
    const { repos } = await setup();
    const expense = await repos.addExpense(base, decision("category-outros", true));
    expect(await repos.listPendingReview()).toHaveLength(1);

    await repos.correctCategory(expense.id, "category-saude");
    expect(await repos.listPendingReview()).toHaveLength(0);
    expect((await repos.listExpenses())[0].categoryId).toBe("category-saude");
  });

  it("recusa corrigir para categoria inativa ou despesa inexistente", async () => {
    const { repos, db } = await setup();
    const expense = await repos.addExpense(base, decision("category-saude"));
    await db.run("UPDATE categories SET is_active = 0 WHERE id = 'category-pets'");
    await expect(repos.correctCategory(expense.id, "category-pets")).rejects.toThrow("ativa");
    await expect(repos.correctCategory("nope", "category-saude")).rejects.toThrow("não encontrada");
  });

  it("alimenta o aprendizado: a correção passa a ser usada na classificação", async () => {
    const { repos } = await setup();
    const expense = await repos.addExpense(
      { ...base, description: "Compra misteriosa" },
      decision("category-outros", true),
    );
    await repos.correctCategory(expense.id, "category-lazer");

    const result = classify(
      { description: "compra misteriosa" },
      { categories: await repos.listCategories(), corrections: await repos.listCorrections() },
    );
    expect(result).toMatchObject({ categoryId: "category-lazer", source: "exact_correction" });
  });

  it("apaga despesas e decisões, preservando as categorias", async () => {
    const { repos } = await setup();
    await repos.addExpense(base, decision("category-saude"));
    await repos.deleteAllData();
    expect(await repos.listExpenses()).toHaveLength(0);
    expect(await repos.listCorrections()).toHaveLength(0);
    expect(await repos.listCategories()).toHaveLength(15);
  });
});

import { migrate } from "../../src/data/migrations";
import { Repositories } from "../../src/data/repositories";
import { createExpense } from "../../src/services/expenses";
import { openTestDatabase } from "../data/testDatabase";

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return new Repositories(db);
}

const input = {
  date: "2025-03-10",
  description: "Farmácia Popular",
  amount: "25,50",
  paymentMethod: "debito",
  categoryId: null as string | null,
  recurring: false,
};

describe("createExpense", () => {
  it("classifica automaticamente e persiste em centavos", async () => {
    const repos = await setup();
    const result = await createExpense(repos, input);

    expect(result).toMatchObject({
      ok: true,
      decision: { source: "rule", reviewRequired: false },
      expense: { categoryId: "category-saude", amountCents: 2550 },
    });
    expect(await repos.listExpenses("2025-03")).toHaveLength(1);
  });

  it("respeita a categoria escolhida", async () => {
    const repos = await setup();
    const result = await createExpense(repos, { ...input, categoryId: "category-pets" });
    expect(result).toMatchObject({ ok: true, expense: { categoryId: "category-pets" } });
  });

  it("envia para revisão quando não há como classificar", async () => {
    const repos = await setup();
    const result = await createExpense(repos, { ...input, description: "Xyz" });
    expect(result).toMatchObject({ ok: true, decision: { reviewRequired: true } });
    expect(await repos.listPendingReview()).toHaveLength(1);
  });

  it("não grava nada quando a entrada é inválida", async () => {
    const repos = await setup();
    const result = await createExpense(repos, { ...input, amount: "abc" });
    expect(result).toMatchObject({ ok: false, errors: { amount: expect.any(String) } });
    expect(await repos.listExpenses()).toHaveLength(0);
  });
});

import { migrate } from "../../src/data/migrations";
import { Repositories } from "../../src/data/repositories";
import { buildExportCsv, buildExportJson } from "../../src/domain/export";
import { createExpense } from "../../src/services/expenses";
import { openTestDatabase } from "../data/testDatabase";

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return new Repositories(db);
}

const base = { date: "2026-03-10", amount: "10,00", paymentMethod: "debito", categoryId: null, recurring: false } as const;

describe("categorias personalizadas", () => {
  it("cria, renomeia e rejeita nomes duplicados", async () => {
    const repos = await setup();
    const created = await repos.addCategory("  Viagens ");
    expect(created.label).toBe("Viagens");

    await expect(repos.addCategory("viagens")).rejects.toThrow("Já existe");
    await repos.renameCategory(created.id, "Férias");
    expect((await repos.listCategories()).some((c) => c.label === "Férias")).toBe(true);
    await expect(repos.renameCategory(created.id, "Mercado")).rejects.toThrow("Já existe");
  });

  it("mescla movendo despesas e desativando a origem", async () => {
    const repos = await setup();
    const result = await createExpense(repos, { ...base, description: "Farmácia" });
    if (!result.ok) throw new Error("falha");

    await repos.mergeCategories("category-saude", "category-pets");

    expect((await repos.listExpenses())[0].categoryId).toBe("category-pets");
    const saude = (await repos.listCategories()).find((c) => c.id === "category-saude");
    expect(saude?.isActive).toBe(false);
    await expect(repos.mergeCategories("category-outros", "category-pets")).rejects.toThrow("Outros");
  });
});

describe("exportação", () => {
  it("gera CSV protegido contra fórmulas e JSON com versão do esquema", async () => {
    const repos = await setup();
    await createExpense(repos, { ...base, description: '=SOMA(1;2), "x"' });
    const [expenses, categories] = await Promise.all([repos.listExpenses(), repos.listCategories()]);

    const csv = buildExportCsv(expenses, categories);
    expect(csv.split("\n")[0]).toBe("data,descricao,valor,pagamento,recorrente,categoria");
    expect(csv).toContain(`"'=SOMA(1;2), ""x"""`);
    expect(csv).toContain("10,00");
    expect(JSON.parse(buildExportJson(expenses, categories, "2026-03-10T00:00:00Z")).schemaVersion).toBe(1);
  });

  it("apaga todos os dados", async () => {
    const repos = await setup();
    await createExpense(repos, { ...base, description: "Farmácia" });
    await repos.deleteAllData();
    expect(await repos.listExpenses()).toHaveLength(0);
  });
});

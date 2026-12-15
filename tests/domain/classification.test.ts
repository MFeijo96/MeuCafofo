import { buildDefaultCategories } from "../../src/domain/categories";
import { classify, type Correction } from "../../src/domain/classification";

const categories = buildDefaultCategories();
const context = (corrections: Correction[] = []) => ({ categories, corrections });
const correction = (over: Partial<Correction>): Correction => ({
  description: "Compra",
  merchant: null,
  categoryId: "category-lazer",
  createdAt: "2025-01-01",
  ...over,
});

describe("taxonomia", () => {
  it("é plana, com 15 categorias e Outros por último", () => {
    expect(categories).toHaveLength(15);
    expect(categories[categories.length - 1].id).toBe("category-outros");
  });
});

describe("classificação", () => {
  it("usa a categoria informada com confiança 1", () => {
    const result = classify(
      { description: "Qualquer", explicitCategoryId: "category-pets" },
      context(),
    );
    expect(result).toMatchObject({ categoryId: "category-pets", confidence: 1, source: "user_supplied" });
  });

  it("rejeita categoria informada inativa ou inexistente", () => {
    expect(() =>
      classify({ description: "x", explicitCategoryId: "category-inexistente" }, context()),
    ).toThrow();
  });

  it("classifica por regra ignorando acentos", () => {
    const result = classify({ description: "Farmácia Popular" }, context());
    expect(result).toMatchObject({ categoryId: "category-saude", source: "rule", reviewRequired: false });
  });

  it("prefere o termo mais específico e trata empate entre categorias como ambíguo", () => {
    expect(classify({ description: "Conta de luz do mercado" }, context()).categoryId).toBe(
      "category-contas-da-casa",
    );
    expect(classify({ description: "feira curso" }, context()).source).toBe("fallback_outros");
  });

  it("prioriza a correção exata mais recente sobre as regras", () => {
    const result = classify(
      { description: "Farmácia Popular" },
      context([
        correction({ description: "farmacia popular", categoryId: "category-pets", createdAt: "2025-01-01" }),
        correction({ description: "Farmácia popular", categoryId: "category-lazer", createdAt: "2025-02-01" }),
      ]),
    );
    expect(result).toMatchObject({ categoryId: "category-lazer", source: "exact_correction" });
  });

  it("usa a frequência de correções do mesmo estabelecimento", () => {
    const history = [
      correction({ description: "A", merchant: "Loja Zé", categoryId: "category-pets" }),
      correction({ description: "B", merchant: "loja ze", categoryId: "category-pets" }),
      correction({ description: "C", merchant: "Loja Zé", categoryId: "category-lazer" }),
    ];
    const result = classify({ description: "Outra compra", merchant: "LOJA ZE" }, context(history));
    expect(result).toMatchObject({ categoryId: "category-pets", source: "household_frequency" });
  });

  it("desempata a frequência da casa pela frequência global", () => {
    const history = [
      correction({ description: "A", merchant: "Loja", categoryId: "category-pets" }),
      correction({ description: "B", merchant: "Loja", categoryId: "category-lazer" }),
    ];
    const globalCorrections = [
      { description: "x", merchant: "LOJA", categoryKey: "lazer" },
      { description: "y", merchant: "loja", categoryKey: "lazer" },
      { description: "z", merchant: "Loja", categoryKey: "pets" },
      { description: "w", merchant: "Outra", categoryKey: "pets" },
    ];
    const result = classify(
      { description: "Algo", merchant: "Loja" },
      { categories, corrections: history, globalCorrections },
    );
    expect(result).toMatchObject({
      categoryId: "category-lazer",
      confidence: 0.7,
      source: "global_frequency",
      reviewRequired: false,
    });
  });

  it("cai em Outros com revisão quando nada se aplica ou há empate", () => {
    const history = [
      correction({ description: "A", merchant: "Loja", categoryId: "category-pets" }),
      correction({ description: "B", merchant: "Loja", categoryId: "category-lazer" }),
    ];
    const result = classify({ description: "Algo", merchant: "Loja" }, context(history));
    expect(result).toMatchObject({
      categoryId: "category-outros",
      confidence: 0,
      reviewRequired: true,
    });
  });
});

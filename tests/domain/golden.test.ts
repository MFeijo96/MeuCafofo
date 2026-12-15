import { classify } from "../../src/domain/classification";
import { buildDefaultCategories } from "../../src/domain/categories";

// Conjunto de referência sintético; cada item traz a categoria esperada.
const GOLDEN: ReadonlyArray<[string, string]> = [
  ["Supermercado Bairro", "mercado"],
  ["Compra na feira", "mercado"],
  ["Açougue do Zé", "mercado"],
  ["Mercearia central", "mercado"],
  ["Pizzaria Napoli", "restaurantes"],
  ["Lanchonete da esquina", "restaurantes"],
  ["Delivery de sábado", "restaurantes"],
  ["Aluguel de março", "moradia"],
  ["Condomínio", "moradia"],
  ["Conta de luz", "contas-da-casa"],
  ["Conta de água", "contas-da-casa"],
  ["Internet residencial", "contas-da-casa"],
  ["Gasolina do carro", "transporte"],
  ["Estacionamento shopping", "transporte"],
  ["Passagem de ônibus", "transporte"],
  ["Farmácia popular", "saude"],
  ["Consulta médica", "saude"],
  ["Plano de saúde", "saude"],
  ["Mensalidade escolar", "educacao"],
  ["Material escolar", "educacao"],
  ["Curso de inglês", "educacao"],
  ["Assinatura de streaming", "assinaturas"],
  ["Financiamento do carro", "dividas"],
  ["Veterinário do Rex", "pets"],
  ["Ração do gato", "pets"],
  ["Barbearia", "cuidados-pessoais"],
  ["Cabeleireiro", "cuidados-pessoais"],
  ["Cinema com a família", "entretenimento"],
  ["Ingresso de show", "entretenimento"],
  ["Presente de aniversário", "outros"],
  ["Conserto de torneira", "outros"],
];

describe("conjunto de referência de classificação", () => {
  it("acerta ao menos 70% das categorias esperadas", () => {
    const categories = buildDefaultCategories();
    const hits = GOLDEN.filter(([description, key]) => {
      const decision = classify({ description }, { categories, corrections: [] });
      return decision.categoryId === `category-${key}`;
    }).length;

    expect(hits / GOLDEN.length).toBeGreaterThanOrEqual(0.7);
  });
});

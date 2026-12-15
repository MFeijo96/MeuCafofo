import { FALLBACK_CATEGORY_ID } from "./categories";
import {
  REVIEW_THRESHOLD,
  type Category,
  type ClassificationDecision,
  type ClassificationSource,
} from "./models";
import { normalizeText } from "./text";

export type CategoryRule = { categoryId: string; terms: readonly string[] };

export const DEFAULT_RULES: readonly CategoryRule[] = [
  { categoryId: "category-mercado", terms: ["supermercado", "mercearia", "mercado", "acougue", "feira"] },
  { categoryId: "category-restaurantes", terms: ["restaurante", "lanchonete", "pizzaria", "delivery", "cafeteria"] },
  { categoryId: "category-moradia", terms: ["aluguel", "condominio", "prestacao da casa"] },
  {
    categoryId: "category-contas-da-casa",
    terms: ["conta de luz", "conta de agua", "energia eletrica", "internet residencial", "gas de cozinha"],
  },
  {
    categoryId: "category-transporte",
    terms: ["combustivel", "gasolina", "onibus", "metro", "estacionamento", "transporte"],
  },
  { categoryId: "category-saude", terms: ["farmacia", "remedio", "consulta medica", "plano de saude"] },
  { categoryId: "category-educacao", terms: ["mensalidade escolar", "material escolar", "curso", "escola"] },
  { categoryId: "category-assinaturas", terms: ["assinatura", "streaming", "servico de streaming"] },
  { categoryId: "category-dividas", terms: ["financiamento", "parcela de emprestimo", "juros da divida"] },
  { categoryId: "category-pets", terms: ["veterinario", "racao", "pet shop"] },
  { categoryId: "category-cuidados-pessoais", terms: ["cabeleireiro", "barbearia", "higiene pessoal"] },
  { categoryId: "category-entretenimento", terms: ["cinema", "parque de diversoes", "ingresso de show"] },
];

// Correção feita pelo usuário; alimenta o aprendizado da casa.
export type Correction = {
  description: string;
  merchant: string | null;
  categoryId: string;
  createdAt: string;
};

export type ClassificationInput = {
  description: string;
  merchant?: string | null;
  explicitCategoryId?: string | null;
};

export type ClassificationContext = {
  categories: readonly Category[];
  corrections: readonly Correction[];
  // Correções de outras casas, identificadas pela chave canônica da categoria;
  // só desempatam quando a frequência da própria casa empata.
  globalCorrections?: readonly GlobalCorrection[];
  rules?: readonly CategoryRule[];
};

export type GlobalCorrection = {
  description: string;
  merchant: string | null;
  categoryKey: string;
};

function decision(
  categoryId: string,
  confidence: number,
  reason: string,
  source: ClassificationSource,
): ClassificationDecision {
  return {
    categoryId,
    confidence,
    reason,
    source,
    reviewRequired: confidence < REVIEW_THRESHOLD,
  };
}

// Precedência (SAD): categoria informada → correção exata → regra →
// frequência de correções da casa → "Outros" com revisão.
export function classify(
  input: ClassificationInput,
  context: ClassificationContext,
): ClassificationDecision {
  const active = new Set(
    context.categories.filter((category) => category.isActive).map((category) => category.id),
  );
  const description = normalizeText(input.description);
  const merchant = normalizeText(input.merchant);

  if (input.explicitCategoryId) {
    if (!active.has(input.explicitCategoryId)) {
      throw new Error("A categoria informada não está ativa.");
    }
    return decision(input.explicitCategoryId, 1, "Categoria informada pelo usuário.", "user_supplied");
  }

  const usable = context.corrections.filter((correction) => active.has(correction.categoryId));

  const exact = usable
    .filter(
      (correction) =>
        normalizeText(correction.description) === description &&
        normalizeText(correction.merchant) === merchant,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (exact) {
    return decision(
      exact.categoryId,
      0.95,
      "Categoria definida em uma correção anterior desta despesa.",
      "exact_correction",
    );
  }

  const rule = mostSpecificRule(`${description} ${merchant}`, context.rules ?? DEFAULT_RULES, active);
  if (rule) {
    return decision(
      rule.categoryId,
      Math.min(0.96, 0.72 + rule.term.length / 100),
      "Categoria sugerida por uma regra determinística.",
      "rule",
    );
  }

  const key = merchant || description;
  const historyKey = (item: { description: string; merchant: string | null }) =>
    normalizeText(item.merchant) || normalizeText(item.description);
  const counts = new Map<string, number>();
  for (const correction of usable) {
    if (historyKey(correction) === key) {
      counts.set(correction.categoryId, (counts.get(correction.categoryId) ?? 0) + 1);
    }
  }
  const winners = topCounts(counts);
  if (winners.length === 1) {
    return decision(
      winners[0],
      0.78,
      "Categoria baseada em correções anteriores desta casa.",
      "household_frequency",
    );
  }

  if (winners.length > 1) {
    const byKey = new Map(
      context.categories.filter((category) => active.has(category.id)).map((category) => [category.key, category.id]),
    );
    const tiedKeys = new Set(
      winners.flatMap((id) => context.categories.filter((category) => category.id === id).map((category) => category.key)),
    );
    const globalCounts = new Map<string, number>();
    for (const correction of context.globalCorrections ?? []) {
      if (tiedKeys.has(correction.categoryKey) && historyKey(correction) === key) {
        globalCounts.set(correction.categoryKey, (globalCounts.get(correction.categoryKey) ?? 0) + 1);
      }
    }
    const globalWinners = topCounts(globalCounts);
    const categoryId = globalWinners.length === 1 ? byKey.get(globalWinners[0]) : undefined;
    if (categoryId) {
      return decision(
        categoryId,
        0.7,
        "Categoria escolhida pelo desempate de frequências de correção.",
        "global_frequency",
      );
    }
  }

  return decision(
    FALLBACK_CATEGORY_ID,
    0,
    "Não foi possível sugerir uma categoria; revise esta despesa.",
    "fallback_outros",
  );
}

// Chaves com a maior contagem (vazio se não houver contagens).
function topCounts(counts: ReadonlyMap<string, number>): string[] {
  const highest = Math.max(0, ...counts.values());
  return highest > 0 ? [...counts].filter(([, count]) => count === highest).map(([id]) => id) : [];
}

// Vence o termo mais longo; empate entre categorias distintas é ambíguo.
function mostSpecificRule(
  text: string,
  rules: readonly CategoryRule[],
  active: ReadonlySet<string>,
): { categoryId: string; term: string } | null {
  const matches: { categoryId: string; term: string }[] = [];
  for (const rule of rules) {
    if (!active.has(rule.categoryId)) {
      continue;
    }
    for (const raw of rule.terms) {
      const term = normalizeText(raw);
      if (term && text.includes(term)) {
        matches.push({ categoryId: rule.categoryId, term });
      }
    }
  }
  if (matches.length === 0) {
    return null;
  }
  const longest = Math.max(...matches.map((match) => match.term.length));
  const top = matches.filter((match) => match.term.length === longest);
  return new Set(top.map((match) => match.categoryId)).size === 1 ? top[0] : null;
}

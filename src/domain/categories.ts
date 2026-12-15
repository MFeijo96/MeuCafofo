import type { Category } from "./models";

export const FALLBACK_CATEGORY_ID = "category-outros";

// Taxonomia plana (SAD AD-08); "Outros" permanece por último.
const DEFINITIONS = [
  ["moradia", "Moradia"],
  ["alimentacao", "Alimentação"],
  ["transporte", "Transporte"],
  ["saude", "Saúde"],
  ["educacao", "Educação"],
  ["contas-da-casa", "Contas da casa"],
  ["lazer", "Lazer"],
  ["dividas", "Dívidas"],
  ["pets", "Pets"],
  ["cuidados-pessoais", "Cuidados pessoais"],
  ["entretenimento", "Entretenimento"],
  ["mercado", "Mercado"],
  ["restaurantes", "Restaurantes"],
  ["assinaturas", "Assinaturas"],
  ["outros", "Outros"],
] as const;

export function buildDefaultCategories(): Category[] {
  return DEFINITIONS.map(([key, label]) => ({
    id: `category-${key}`,
    key,
    label,
    isActive: true,
  }));
}

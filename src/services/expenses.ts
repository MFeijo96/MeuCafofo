import type { Repositories } from "../data/repositories";
import { classify } from "../domain/classification";
import type { ClassificationDecision, Expense } from "../domain/models";
import { validateExpenseInput, type ExpenseInput, type FieldErrors } from "../domain/validation";

export type CreateExpenseResult =
  | { ok: true; expense: Expense; decision: ClassificationDecision }
  | { ok: false; errors: FieldErrors };

// Valida, classifica (categoria informada ou automática) e persiste a despesa.
export async function createExpense(
  repos: Repositories,
  input: ExpenseInput,
): Promise<CreateExpenseResult> {
  const validation = validateExpenseInput(input);
  if (!validation.ok) {
    return validation;
  }
  const { categoryId, ...fields } = validation.value;
  const [categories, corrections] = await Promise.all([
    repos.listCategories(),
    repos.listCorrections(),
  ]);
  const decision = classify(
    { description: fields.description, explicitCategoryId: categoryId },
    { categories, corrections },
  );
  const expense = await repos.addExpense({ ...fields, merchant: null }, decision);
  return { ok: true, expense, decision };
}

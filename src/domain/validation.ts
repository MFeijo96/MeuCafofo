import { PAYMENT_METHODS, type PaymentMethod } from "./models";
import { parseBrl } from "./money";
import { isValidIsoDate } from "./text";

export type ExpenseInput = {
  date: string;
  description: string;
  amount: string;
  paymentMethod: string;
  categoryId: string | null;
  recurring: boolean;
};

export type ValidExpense = {
  date: string;
  description: string;
  amountCents: number;
  paymentMethod: PaymentMethod;
  categoryId: string | null;
  recurring: boolean;
};

export type FieldErrors = Partial<
  Record<"date" | "description" | "amount" | "paymentMethod", string>
>;

export type ValidationResult =
  | { ok: true; value: ValidExpense }
  | { ok: false; errors: FieldErrors };

export function validateExpenseInput(input: ExpenseInput): ValidationResult {
  const errors: FieldErrors = {};
  const description = input.description.trim();
  const amountCents = parseBrl(input.amount);

  if (!isValidIsoDate(input.date)) {
    errors.date = "Informe uma data válida.";
  }
  if (description.length < 1 || description.length > 120) {
    errors.description = "A descrição deve ter de 1 a 120 caracteres.";
  }
  if (amountCents === null) {
    errors.amount = "Informe um valor positivo, como 1.234,56 (máximo R$ 999.999,99).";
  }
  if (!(PAYMENT_METHODS as readonly string[]).includes(input.paymentMethod)) {
    errors.paymentMethod = "Escolha dinheiro, débito ou crédito.";
  }
  if (Object.keys(errors).length > 0 || amountCents === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      date: input.date,
      description,
      amountCents,
      paymentMethod: input.paymentMethod as PaymentMethod,
      categoryId: input.categoryId,
      recurring: input.recurring,
    },
  };
}

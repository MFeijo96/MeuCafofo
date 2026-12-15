export const PAYMENT_METHODS = ["dinheiro", "debito", "credito"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  dinheiro: "Dinheiro",
  debito: "Débito",
  credito: "Crédito",
};

export type Category = {
  id: string;
  key: string;
  label: string;
  isActive: boolean;
};

export type Expense = {
  id: string;
  date: string; // AAAA-MM-DD
  description: string;
  merchant: string | null;
  amountCents: number;
  paymentMethod: PaymentMethod;
  recurring: boolean;
  categoryId: string;
};

export type ClassificationSource =
  | "user_supplied"
  | "exact_correction"
  | "rule"
  | "household_frequency"
  | "global_frequency"
  | "fallback_outros";

export type ClassificationDecision = {
  categoryId: string;
  confidence: number;
  reason: string;
  source: ClassificationSource;
  reviewRequired: boolean;
};

export const REVIEW_THRESHOLD = 0.7;

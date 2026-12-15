import { FALLBACK_CATEGORY_ID } from "../domain/categories";
import type { Correction } from "../domain/classification";
import { normalizeText } from "../domain/text";
import type { Category, ClassificationDecision, Expense, PaymentMethod } from "../domain/models";
import type { Database } from "./database";
import { newId as defaultNewId } from "./ids";
import { HOUSEHOLD_ID, SCHEMA_VERSION } from "./migrations";

export type NewExpense = Omit<Expense, "id" | "categoryId"> & { source?: "manual" | "csv" };

type ExpenseRow = {
  id: string;
  date: string;
  description: string;
  merchant: string | null;
  amount_cents: number;
  payment_method: PaymentMethod;
  recurring: number;
  category_id: string;
};

const toExpense = (row: ExpenseRow): Expense => ({
  id: row.id,
  date: row.date,
  description: row.description,
  merchant: row.merchant,
  amountCents: row.amount_cents,
  paymentMethod: row.payment_method,
  recurring: row.recurring === 1,
  categoryId: row.category_id,
});

const COLUMNS = ["id", "date", "description", "merchant", "amount_cents", "payment_method", "recurring", "category_id"];
const EXPENSE_COLUMNS = COLUMNS.join(", ");

export class Repositories {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string = defaultNewId,
    private readonly now: () => string = () => new Date().toISOString(),
  ) {}

  async listCategories(): Promise<Category[]> {
    const rows = await this.db.all<{ id: string; canonical_key: string; label: string; is_active: number }>(
      "SELECT id, canonical_key, label, is_active FROM categories WHERE household_id = ? ORDER BY position",
      [HOUSEHOLD_ID],
    );
    return rows.map((row) => ({
      id: row.id,
      key: row.canonical_key,
      label: row.label,
      isActive: row.is_active === 1,
    }));
  }

  async listExpenses(month?: string): Promise<Expense[]> {
    const rows = month
      ? await this.db.all<ExpenseRow>(
          `SELECT ${EXPENSE_COLUMNS} FROM expenses WHERE household_id = ? AND substr(date, 1, 7) = ?
           ORDER BY date DESC, created_at DESC`,
          [HOUSEHOLD_ID, month],
        )
      : await this.db.all<ExpenseRow>(
          `SELECT ${EXPENSE_COLUMNS} FROM expenses WHERE household_id = ? ORDER BY date DESC, created_at DESC`,
          [HOUSEHOLD_ID],
        );
    return rows.map(toExpense);
  }

  // Grava a despesa e a decisão de classificação na mesma transação.
  async addExpense(input: NewExpense, decision: ClassificationDecision): Promise<Expense> {
    const expense: Expense = {
      id: this.newId(),
      date: input.date,
      description: input.description,
      merchant: input.merchant,
      amountCents: input.amountCents,
      paymentMethod: input.paymentMethod,
      recurring: input.recurring,
      categoryId: decision.categoryId,
    };
    const timestamp = this.now();
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO expenses (id, household_id, date, description, merchant, amount_cents, payment_method,
           recurring, category_id, source, schema_version, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          expense.id,
          HOUSEHOLD_ID,
          expense.date,
          expense.description,
          expense.merchant,
          expense.amountCents,
          expense.paymentMethod,
          expense.recurring ? 1 : 0,
          expense.categoryId,
          input.source ?? "manual",
          SCHEMA_VERSION,
          timestamp,
          timestamp,
        ],
      );
      await this.insertDecision(expense.id, decision, timestamp);
    });
    return expense;
  }

  // Correção manual: atualiza a categoria e registra uma decisão do usuário (aprendizado).
  async correctCategory(expenseId: string, categoryId: string): Promise<void> {
    const timestamp = this.now();
    await this.db.transaction(async () => {
      const category = await this.db.first<{ is_active: number }>(
        "SELECT is_active FROM categories WHERE id = ? AND household_id = ?",
        [categoryId, HOUSEHOLD_ID],
      );
      if (!category || category.is_active !== 1) {
        throw new Error("A categoria informada não está ativa.");
      }
      const exists = await this.db.first("SELECT id FROM expenses WHERE id = ? AND household_id = ?", [
        expenseId,
        HOUSEHOLD_ID,
      ]);
      if (!exists) {
        throw new Error("Despesa não encontrada.");
      }
      await this.db.run("UPDATE expenses SET category_id = ?, updated_at = ? WHERE id = ?", [
        categoryId,
        timestamp,
        expenseId,
      ]);
      await this.insertDecision(
        expenseId,
        {
          categoryId,
          confidence: 1,
          reason: "Categoria informada pelo usuário.",
          source: "user_supplied",
          reviewRequired: false,
        },
        timestamp,
      );
    });
  }

  // Despesas cuja decisão mais recente ainda pede revisão.
  async listPendingReview(): Promise<Expense[]> {
    const rows = await this.db.all<ExpenseRow>(
      `SELECT ${COLUMNS.map((column) => `e.${column}`).join(", ")}
       FROM expenses e
       JOIN classification_decisions d ON d.expense_id = e.id
       WHERE e.household_id = ? AND d.review_required = 1
         AND d.rowid = (SELECT MAX(rowid) FROM classification_decisions WHERE expense_id = e.id)
       ORDER BY e.date DESC`,
      [HOUSEHOLD_ID],
    );
    return rows.map(toExpense);
  }

  async listCorrections(): Promise<Correction[]> {
    const rows = await this.db.all<{
      description: string;
      merchant: string | null;
      category_id: string;
      created_at: string;
    }>(
      `SELECT e.description, e.merchant, d.category_id, d.created_at
       FROM classification_decisions d JOIN expenses e ON e.id = d.expense_id
       WHERE d.household_id = ? AND d.source = 'user_supplied'`,
      [HOUSEHOLD_ID],
    );
    return rows.map((row) => ({
      description: row.description,
      merchant: row.merchant,
      categoryId: row.category_id,
      createdAt: row.created_at,
    }));
  }

  async addCategory(label: string): Promise<Category> {
    const clean = this.cleanLabel(label);
    const timestamp = this.now();
    const id = `category-custom-${this.newId()}`;
    const key = `custom-${id.slice(-8)}`;
    await this.db.transaction(async () => {
      await this.assertLabelAvailable(clean);
      const last = await this.db.first<{ position: number | null }>(
        "SELECT MAX(position) AS position FROM categories WHERE household_id = ?",
        [HOUSEHOLD_ID],
      );
      await this.db.run(
        `INSERT INTO categories
          (id, household_id, canonical_key, label, is_active, position, schema_version, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`,
        [id, HOUSEHOLD_ID, key, clean, (last?.position ?? -1) + 1, SCHEMA_VERSION, timestamp, timestamp],
      );
    });
    return { id, key, label: clean, isActive: true };
  }

  async renameCategory(categoryId: string, label: string): Promise<void> {
    const clean = this.cleanLabel(label);
    await this.db.transaction(async () => {
      await this.assertLabelAvailable(clean, categoryId);
      await this.db.run("UPDATE categories SET label = ?, updated_at = ? WHERE id = ? AND household_id = ?", [
        clean,
        this.now(),
        categoryId,
        HOUSEHOLD_ID,
      ]);
    });
  }

  // Move despesas e decisões para a categoria de destino e desativa a de origem.
  async mergeCategories(sourceId: string, targetId: string): Promise<void> {
    if (sourceId === targetId) {
      throw new Error("Escolha duas categorias diferentes.");
    }
    if (sourceId === FALLBACK_CATEGORY_ID) {
      throw new Error("A categoria Outros não pode ser mesclada em outra.");
    }
    const timestamp = this.now();
    await this.db.transaction(async () => {
      const source = await this.db.first("SELECT id FROM categories WHERE id = ? AND household_id = ?", [
        sourceId,
        HOUSEHOLD_ID,
      ]);
      const target = await this.db.first<{ is_active: number }>(
        "SELECT is_active FROM categories WHERE id = ? AND household_id = ?",
        [targetId, HOUSEHOLD_ID],
      );
      if (!source || !target || target.is_active !== 1) {
        throw new Error("Categoria não encontrada ou inativa.");
      }
      await this.db.run("UPDATE expenses SET category_id = ?, updated_at = ? WHERE category_id = ?", [
        targetId,
        timestamp,
        sourceId,
      ]);
      await this.db.run("UPDATE classification_decisions SET category_id = ? WHERE category_id = ?", [
        targetId,
        sourceId,
      ]);
      await this.db.run("UPDATE categories SET is_active = 0, updated_at = ? WHERE id = ?", [timestamp, sourceId]);
    });
  }

  async deleteAllData(): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run("DELETE FROM classification_decisions WHERE household_id = ?", [HOUSEHOLD_ID]);
      await this.db.run("DELETE FROM expenses WHERE household_id = ?", [HOUSEHOLD_ID]);
    });
  }

  private cleanLabel(label: string): string {
    const clean = label.trim().replace(/\s+/g, " ");
    if (clean.length === 0 || clean.length > 40) {
      throw new Error("O nome da categoria deve ter de 1 a 40 caracteres.");
    }
    return clean;
  }

  private async assertLabelAvailable(label: string, exceptId?: string): Promise<void> {
    const wanted = normalizeText(label);
    const categories = await this.listCategories();
    if (categories.some((c) => c.isActive && c.id !== exceptId && normalizeText(c.label) === wanted)) {
      throw new Error("Já existe uma categoria com esse nome.");
    }
  }

  private async insertDecision(
    expenseId: string,
    decision: ClassificationDecision,
    timestamp: string,
  ): Promise<void> {
    await this.db.run(
      `INSERT INTO classification_decisions (id, household_id, expense_id, category_id, confidence, reason,
         source, review_required, schema_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        this.newId(),
        HOUSEHOLD_ID,
        expenseId,
        decision.categoryId,
        decision.confidence,
        decision.reason,
        decision.source,
        decision.reviewRequired ? 1 : 0,
        SCHEMA_VERSION,
        timestamp,
      ],
    );
  }
}

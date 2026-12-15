import { buildDefaultCategories } from "../domain/categories";
import type { Database } from "./database";

export const HOUSEHOLD_ID = "demo-household";
export const SCHEMA_VERSION = 1;

// Cada item é aplicado uma única vez, em ordem; o índice+1 vira o user_version.
const MIGRATIONS: readonly string[] = [
  `CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    household_id TEXT NOT NULL,
    canonical_key TEXT NOT NULL,
    label TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    position INTEGER NOT NULL,
    schema_version INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE expenses (
    id TEXT PRIMARY KEY,
    household_id TEXT NOT NULL,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    merchant TEXT,
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('dinheiro','debito','credito')),
    recurring INTEGER NOT NULL DEFAULT 0,
    category_id TEXT NOT NULL REFERENCES categories(id),
    source TEXT NOT NULL,
    schema_version INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_expenses_date ON expenses(household_id, date);
  CREATE TABLE classification_decisions (
    id TEXT PRIMARY KEY,
    household_id TEXT NOT NULL,
    expense_id TEXT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id),
    confidence REAL NOT NULL,
    reason TEXT NOT NULL,
    source TEXT NOT NULL,
    review_required INTEGER NOT NULL,
    schema_version INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_decisions_expense ON classification_decisions(expense_id);`,
];

export async function migrate(db: Database, now = () => new Date().toISOString()): Promise<void> {
  const row = await db.first<{ user_version: number }>("PRAGMA user_version");
  const current = row?.user_version ?? 0;
  for (let index = current; index < MIGRATIONS.length; index++) {
    await db.transaction(async () => {
      await db.exec(MIGRATIONS[index]);
      if (index === 0) {
        await seedCategories(db, now());
      }
      await db.exec(`PRAGMA user_version = ${index + 1}`);
    });
  }
}

async function seedCategories(db: Database, timestamp: string): Promise<void> {
  const categories = buildDefaultCategories();
  for (const [position, category] of categories.entries()) {
    await db.run(
      `INSERT INTO categories
        (id, household_id, canonical_key, label, is_active, position, schema_version, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)`,
      [category.id, HOUSEHOLD_ID, category.key, category.label, position, SCHEMA_VERSION, timestamp, timestamp],
    );
  }
}

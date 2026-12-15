import * as SQLite from "expo-sqlite";

import type { Database, SqlValue } from "./database";

export async function openExpoDatabase(name = "meucafofo.db"): Promise<Database> {
  const db = await SQLite.openDatabaseAsync(name);
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  return {
    exec: (sql) => db.execAsync(sql),
    run: async (sql, params: SqlValue[] = []) => {
      await db.runAsync(sql, params);
    },
    all: (sql, params: SqlValue[] = []) => db.getAllAsync(sql, params),
    first: (sql, params: SqlValue[] = []) => db.getFirstAsync(sql, params),
    transaction: async (work) => {
      let result!: Awaited<ReturnType<typeof work>>;
      await db.withTransactionAsync(async () => {
        result = await work();
      });
      return result;
    },
  };
}

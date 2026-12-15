export type SqlValue = string | number | null;

// Contrato mínimo de acesso ao SQLite; permite testar os repositórios fora do app.
export interface Database {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  transaction<T>(work: () => Promise<T>): Promise<T>;
}

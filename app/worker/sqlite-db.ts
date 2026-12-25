// Test helper: a stand-in for Cloudflare D1 using Node's built-in SQLite,
// set up from the same migration files that the real database uses.
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DB, Stmt } from './api';

// Tests run from the app folder (vitest's root), where migrations/ lives.
const defaultDir = () => join(process.cwd(), 'migrations');

export function sqliteDb(migrationsDir = defaultDir()): DB {
  const sql = new DatabaseSync(':memory:');
  for (const f of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
    sql.exec(readFileSync(join(migrationsDir, f), 'utf8'));
  }
  const stmt = (query: string, values: unknown[] = []): Stmt & { exec(): void } => ({
    bind: (...v: unknown[]) => stmt(query, v),
    first: async <T,>() => (sql.prepare(query).get(...(values as never[])) as T) ?? null,
    all: async <T,>() => ({ results: sql.prepare(query).all(...(values as never[])) as T[] }),
    run: async () => sql.prepare(query).run(...(values as never[])),
    exec: () => void sql.prepare(query).run(...(values as never[])),
  });
  return {
    prepare: (q: string) => stmt(q),
    batch: async (statements: Stmt[]) => {
      sql.exec('BEGIN');
      try {
        for (const s of statements) (s as Stmt & { exec(): void }).exec();
        sql.exec('COMMIT');
      } catch (e) {
        sql.exec('ROLLBACK');
        throw e;
      }
      return [];
    },
  };
}

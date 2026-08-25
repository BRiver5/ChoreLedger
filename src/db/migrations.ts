import type { SQLiteDatabase } from "expo-sqlite";

// Каждая миграция — одна ступень схемы. Не редактируй уже выпущенную миграцию —
// добавляй новую в конец массива. PRAGMA user_version хранит номер последней
// применённой ступени, миграции применяются последовательно от текущего значения.
const migrations: string[] = [
  `
  -- Миграция 1 — households (people) и лог одолжений.
  CREATE TABLE IF NOT EXISTS people (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    color_index INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  -- kind: 'favor' (реальное залогированное одолжение) | 'settlement'
  -- (синтетическая корректировка от ChainMerge "Simplify" — см. src/lib/settlementChains.ts
  -- и src/data/settlements.ts). weight почти всегда 1 для 'favor' (один тап =
  -- одно одолжение); для 'settlement' weight = сумма реролла цепочки.
  CREATE TABLE IF NOT EXISTS favor_logs (
    id TEXT PRIMARY KEY NOT NULL,
    doer_id TEXT NOT NULL,
    beneficiary_id TEXT NOT NULL,
    favor_type TEXT NOT NULL,
    weight INTEGER NOT NULL DEFAULT 1,
    kind TEXT NOT NULL DEFAULT 'favor',
    note TEXT,
    occurred_on TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (doer_id) REFERENCES people(id),
    FOREIGN KEY (beneficiary_id) REFERENCES people(id)
  );

  -- Одна строка на каждое применённое ChainMerge "Simplify" — история для
  -- Stats-callout "most-settled chain", отдельно от самих favor_logs записей.
  CREATE TABLE IF NOT EXISTS settlement_logs (
    id TEXT PRIMARY KEY NOT NULL,
    a_id TEXT NOT NULL,
    b_id TEXT NOT NULL,
    c_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  `,
];

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version;");
  const currentVersion = row?.user_version ?? 0;

  for (let i = currentVersion; i < migrations.length; i++) {
    await db.execAsync(migrations[i]);
    await db.execAsync(`PRAGMA user_version = ${i + 1};`);
  }
}

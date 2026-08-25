import { getDb } from "../db/client";
import { generateId } from "../lib/id";
import { todayIso } from "../lib/dates";
import type { SettlementChain } from "../lib/settlementChains";

export type SettlementRecord = {
  id: string;
  aId: string;
  bId: string;
  cId: string;
  amount: number;
  createdAt: string;
};

type SettlementRow = {
  id: string;
  a_id: string;
  b_id: string;
  c_id: string;
  amount: number;
  created_at: string;
};

function fromRow(row: SettlementRow): SettlementRecord {
  return { id: row.id, aId: row.a_id, bId: row.b_id, cId: row.c_id, amount: row.amount, createdAt: row.created_at };
}

export async function listSettlements(): Promise<SettlementRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SettlementRow>("SELECT * FROM settlement_logs ORDER BY created_at DESC;");
  return rows.map(fromRow);
}

/**
 * Persists a resolved ChainMerge "Simplify" action. Balances are never
 * stored directly — instead this writes three synthetic favor_logs rows
 * (kind='settlement') that encode the exact same reroute that
 * applySettlementChain() computes in memory (src/lib/settlementChains.ts):
 *   - doer=A, beneficiary=B, weight=amount  -> reduces "A owes B" by amount
 *   - doer=B, beneficiary=C, weight=amount  -> reduces "B owes C" by amount
 *   - doer=C, beneficiary=A, weight=amount  -> increases "A owes C" by amount
 * The next balance recompute from the full log naturally lands on the
 * simplified state without ever mutating a stored balance.
 */
export async function recordSettlementChain(
  chain: SettlementChain,
  names: { aName: string; bName: string; cName: string }
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const today = todayIso();
  const note = `Simplified: ${names.aName} now settles directly with ${names.cName} (was routed through ${names.bName})`;

  const rows: [string, string, number][] = [
    [chain.aId, chain.bId, chain.amount],
    [chain.bId, chain.cId, chain.amount],
    [chain.cId, chain.aId, chain.amount],
  ];

  for (const [doerId, beneficiaryId, weight] of rows) {
    await db.runAsync(
      `INSERT INTO favor_logs (id, doer_id, beneficiary_id, favor_type, weight, kind, note, occurred_on, created_at)
       VALUES (?, ?, ?, 'other', ?, 'settlement', ?, ?, ?);`,
      [generateId(), doerId, beneficiaryId, weight, note, today, now]
    );
  }

  await db.runAsync(
    "INSERT INTO settlement_logs (id, a_id, b_id, c_id, amount, created_at) VALUES (?, ?, ?, ?, ?, ?);",
    [generateId(), chain.aId, chain.bId, chain.cId, chain.amount, now]
  );
}

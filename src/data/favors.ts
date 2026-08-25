import { getDb } from "../db/client";
import { generateId } from "../lib/id";
import { todayIso } from "../lib/dates";
import type { FavorEntry } from "../lib/balances";
import type { FavorTypeId } from "../lib/favorTypes";

export type LogKind = "favor" | "settlement";

export type FavorLog = {
  id: string;
  doerId: string;
  beneficiaryId: string;
  favorType: FavorTypeId;
  weight: number;
  kind: LogKind;
  note: string | null;
  occurredOn: string;
  createdAt: string;
};

type FavorLogRow = {
  id: string;
  doer_id: string;
  beneficiary_id: string;
  favor_type: string;
  weight: number;
  kind: string;
  note: string | null;
  occurred_on: string;
  created_at: string;
};

function fromRow(row: FavorLogRow): FavorLog {
  return {
    id: row.id,
    doerId: row.doer_id,
    beneficiaryId: row.beneficiary_id,
    favorType: row.favor_type as FavorTypeId,
    weight: row.weight,
    kind: row.kind as LogKind,
    note: row.note,
    occurredOn: row.occurred_on,
    createdAt: row.created_at,
  };
}

export async function listFavorLogs(): Promise<FavorLog[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<FavorLogRow>("SELECT * FROM favor_logs ORDER BY occurred_on DESC, created_at DESC;");
  return rows.map(fromRow);
}

/** Everything needed for balance math — just the doer/beneficiary/weight of
 * every logged row (both real favors and synthetic settlement adjustments,
 * since both affect who owes whom). */
export async function listFavorEntriesForBalances(): Promise<FavorEntry[]> {
  const logs = await listFavorLogs();
  return logs.map((l) => ({ doerId: l.doerId, beneficiaryId: l.beneficiaryId, weight: l.weight }));
}

export async function addFavor(input: {
  doerId: string;
  beneficiaryId: string;
  favorType: FavorTypeId;
  note?: string | null;
  occurredOn?: string;
}): Promise<FavorLog> {
  const db = await getDb();
  const log: FavorLog = {
    id: generateId(),
    doerId: input.doerId,
    beneficiaryId: input.beneficiaryId,
    favorType: input.favorType,
    weight: 1,
    kind: "favor",
    note: input.note?.trim() ? input.note.trim() : null,
    occurredOn: input.occurredOn ?? todayIso(),
    createdAt: new Date().toISOString(),
  };
  await db.runAsync(
    `INSERT INTO favor_logs (id, doer_id, beneficiary_id, favor_type, weight, kind, note, occurred_on, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [log.id, log.doerId, log.beneficiaryId, log.favorType, log.weight, log.kind, log.note, log.occurredOn, log.createdAt]
  );
  return log;
}

export async function deleteFavor(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM favor_logs WHERE id = ?;", [id]);
}

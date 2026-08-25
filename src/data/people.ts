import { getDb } from "../db/client";
import { generateId } from "../lib/id";
import { PERSON_COLORS } from "../theme/personColors";

export type Person = {
  id: string;
  name: string;
  colorIndex: number;
  createdAt: string;
};

type PersonRow = {
  id: string;
  name: string;
  color_index: number;
  created_at: string;
};

function fromRow(row: PersonRow): Person {
  return { id: row.id, name: row.name, colorIndex: row.color_index, createdAt: row.created_at };
}

export async function listPeople(): Promise<Person[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<PersonRow>("SELECT * FROM people ORDER BY created_at ASC;");
  return rows.map(fromRow);
}

export async function addPerson(name: string): Promise<Person> {
  const db = await getDb();
  const existing = await db.getAllAsync<{ c: number }>("SELECT COUNT(*) as c FROM people;");
  const colorIndex = (existing[0]?.c ?? 0) % PERSON_COLORS.length;
  const person: Person = {
    id: generateId(),
    name: name.trim(),
    colorIndex,
    createdAt: new Date().toISOString(),
  };
  await db.runAsync("INSERT INTO people (id, name, color_index, created_at) VALUES (?, ?, ?, ?);", [
    person.id,
    person.name,
    person.colorIndex,
    person.createdAt,
  ]);
  return person;
}

export async function renamePerson(id: string, name: string): Promise<void> {
  const db = await getDb();
  await db.runAsync("UPDATE people SET name = ? WHERE id = ?;", [name.trim(), id]);
}

// Deleting a person also removes every favor log that references them —
// their favors are no longer meaningful once one side of the transaction is
// gone, and leaving orphaned rows would silently corrupt balance math for
// everyone else in the household. The caller (Settings screen) confirms this
// destructive action explicitly before calling it.
export async function deletePerson(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM favor_logs WHERE doer_id = ? OR beneficiary_id = ?;", [id, id]);
  await db.runAsync("DELETE FROM people WHERE id = ?;", [id]);
}

// Pairwise fungible favor balances — the core of ChoreLedger. Every logged
// favor is worth 1 "unit" regardless of type ("fungible": a dishwashing favor
// and a repair favor cancel each other out 1-for-1), and balances are always
// derived fresh from the full log, never stored — the same "don't store what
// you can recompute" principle used elsewhere in this portfolio (SplitLease
// periods, WordSmith/SudokuLab puzzles, RecipeCost prices).

// Only doer/beneficiary/weight matter for balance math — favor type, note,
// and date are irrelevant here (they matter for History/Stats, not for who
// owes whom). `weight` defaults to 1 (one logged favor = one unit); the
// ChainMerge "Simplify" action writes synthetic entries with weight > 1 to
// encode a settlement re-route (see src/data/settlements.ts).
export type FavorEntry = {
  doerId: string;
  beneficiaryId: string;
  weight?: number;
};

// Canonical net balance between two people: `fromId` owes `toId` `amount`
// favors. `amount` is always > 0. Each unordered pair {x, y} appears at most
// once in a balance list — if the net between them is exactly zero, there is
// no entry for that pair at all (not a zero-amount entry).
export type Balance = {
  fromId: string;
  toId: string;
  amount: number;
};

const EPSILON = 1e-9;

/**
 * Computes the canonical set of net pairwise balances from the full favor
 * log. Order of `favors` does not affect the result — only the accumulated
 * sums per ordered pair matter.
 */
export function computeNetBalances(favors: FavorEntry[]): Balance[] {
  // raw[a][b] = total weight of favors where doer=a, beneficiary=b, i.e. how
  // much `b` owes `a` from that direction alone (accumulated separately per
  // direction before netting, so shuffled input order can't matter).
  const raw = new Map<string, Map<string, number>>();

  const add = (a: string, b: string, amount: number) => {
    if (!raw.has(a)) raw.set(a, new Map());
    const inner = raw.get(a)!;
    inner.set(b, (inner.get(b) ?? 0) + amount);
  };

  for (const favor of favors) {
    const weight = favor.weight ?? 1;
    if (weight === 0) continue;
    // doer did a favor for beneficiary -> beneficiary owes doer `weight`.
    add(favor.doerId, favor.beneficiaryId, weight);
  }

  // Collect every unordered pair that appears in either direction, net once.
  const seenPairs = new Set<string>();
  const result: Balance[] = [];

  for (const [owedToA, beneficiaries] of raw) {
    for (const owerB of beneficiaries.keys()) {
      const pairKey = [owedToA, owerB].sort().join("::");
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      // Amount B owes A (B is beneficiary of A's favors).
      const bOwesA = raw.get(owedToA)?.get(owerB) ?? 0;
      // Amount A owes B (A is beneficiary of B's favors).
      const aOwesB = raw.get(owerB)?.get(owedToA) ?? 0;

      const net = bOwesA - aOwesB;
      if (net > EPSILON) {
        result.push({ fromId: owerB, toId: owedToA, amount: round(net) });
      } else if (net < -EPSILON) {
        result.push({ fromId: owedToA, toId: owerB, amount: round(-net) });
      }
      // net ~ 0 -> fully settled between this pair, no entry.
    }
  }

  return result;
}

function round(n: number): number {
  // Favors are always whole units; guard against floating point dust.
  return Math.round(n * 1000) / 1000;
}

/** Net position of one person across every pairwise balance they appear in:
 * positive = net creditor (owed more than they owe), negative = net debtor. */
export function getNetPosition(personId: string, balances: Balance[]): number {
  let position = 0;
  for (const b of balances) {
    if (b.toId === personId) position += b.amount; // owed to them
    if (b.fromId === personId) position -= b.amount; // they owe
  }
  return round(position);
}

/** Net position for every person in `personIds`, including people with no
 * favors logged at all (they correctly come back as 0). */
export function getAllNetPositions(personIds: string[], balances: Balance[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of personIds) out[id] = getNetPosition(id, balances);
  return out;
}

/** Signed balance between exactly two people: positive means `aId` owes
 * `bId`, negative means `bId` owes `aId`, 0 means settled between them. */
export function findBalanceBetween(balances: Balance[], aId: string, bId: string): number {
  const direct = balances.find((b) => b.fromId === aId && b.toId === bId);
  if (direct) return direct.amount;
  const reverse = balances.find((b) => b.fromId === bId && b.toId === aId);
  if (reverse) return -reverse.amount;
  return 0;
}

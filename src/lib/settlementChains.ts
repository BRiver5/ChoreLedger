// The core differentiator of ChoreLedger: 2-hop settlement chain detection.
//
// If A owes B, and B separately owes C, the household can reroute the debt:
// A can settle directly with C instead of going through B. This closes (or
// reduces) two debts and opens/grows one, by an amount equal to
// min(A→B balance, B→C balance) — never more than either original debt.
//
// Deliberately scoped to the 2-hop case only (per the idea spec) — full N+
// person cycle cancellation is a real generalization but explicitly out of
// scope here so the 2-hop case can be tested exhaustively instead.

import type { Balance } from "./balances";

export type SettlementChain = {
  aId: string;
  bId: string;
  cId: string;
  amount: number;
};

const EPSILON = 1e-9;

/**
 * Finds every distinct 2-hop settlement chain in the given balances: every
 * (A, B, C) with A ≠ B, B ≠ C, A ≠ C, where A owes B (> 0) and B owes C
 * (> 0). The reroute amount is min(A→B, B→C).
 */
export function findSettlementChains(balances: Balance[]): SettlementChain[] {
  const chains: SettlementChain[] = [];

  for (const ab of balances) {
    if (ab.amount <= EPSILON) continue;
    for (const bc of balances) {
      if (bc.amount <= EPSILON) continue;
      if (bc.fromId !== ab.toId) continue; // need B (ab.toId) owing someone
      const aId = ab.fromId;
      const bId = ab.toId;
      const cId = bc.toId;
      if (aId === cId) continue; // A already the final creditor, not a 3rd party
      if (aId === bId || bId === cId) continue; // guards against degenerate self-pairs

      chains.push({
        aId,
        bId,
        cId,
        amount: round(Math.min(ab.amount, bc.amount)),
      });
    }
  }

  return chains;
}

/**
 * Applies one detected chain to a balance set: reduces A→B and B→C by
 * `chain.amount`, and increases A→C by the same amount. Returns a new,
 * re-canonicalized balance list (no duplicate/zero/stale entries) — total net
 * position of every person is preserved (nothing is created or destroyed,
 * only rerouted through fewer hops).
 */
export function applySettlementChain(balances: Balance[], chain: SettlementChain): Balance[] {
  let next = balances;
  next = adjustBalance(next, chain.aId, chain.bId, -chain.amount);
  next = adjustBalance(next, chain.bId, chain.cId, -chain.amount);
  next = adjustBalance(next, chain.aId, chain.cId, chain.amount);
  return next;
}

/**
 * Adjusts the net balance between `x` and `y` by `delta`, where positive
 * delta means "x's debt to y grows by delta" (equivalently, y's debt to x
 * shrinks by delta). Correctly nets against whatever already exists between
 * the pair in either direction, including flipping the direction or
 * cancelling it out to nothing.
 */
function adjustBalance(balances: Balance[], x: string, y: string, delta: number): Balance[] {
  const currentXOwesY = signedAmount(balances, x, y); // + if x owes y, - if y owes x
  const newXOwesY = currentXOwesY + delta;

  const withoutPair = balances.filter(
    (b) => !((b.fromId === x && b.toId === y) || (b.fromId === y && b.toId === x))
  );

  if (newXOwesY > EPSILON) {
    withoutPair.push({ fromId: x, toId: y, amount: round(newXOwesY) });
  } else if (newXOwesY < -EPSILON) {
    withoutPair.push({ fromId: y, toId: x, amount: round(-newXOwesY) });
  }
  // else: fully settled, no entry.

  return withoutPair;
}

function signedAmount(balances: Balance[], x: string, y: string): number {
  const direct = balances.find((b) => b.fromId === x && b.toId === y);
  if (direct) return direct.amount;
  const reverse = balances.find((b) => b.fromId === y && b.toId === x);
  if (reverse) return -reverse.amount;
  return 0;
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

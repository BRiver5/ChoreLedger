import { test } from "node:test";
import assert from "node:assert/strict";
import { findSettlementChains, applySettlementChain, type SettlementChain } from "./settlementChains.ts";
import { getNetPosition, type Balance } from "./balances.ts";

test("a clean 2-hop chain is detected with the correct reroute amount", () => {
  // A owes B 3, B owes C 2 -> reroute amount is min(3, 2) = 2.
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 3 },
    { fromId: "b", toId: "c", amount: 2 },
  ];
  const chains = findSettlementChains(balances);
  assert.equal(chains.length, 1);
  assert.deepEqual(chains[0], { aId: "a", bId: "b", cId: "c", amount: 2 });
});

test("applying the chain reduces A→B and B→C and creates/increases A→C by the reroute amount", () => {
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 3 },
    { fromId: "b", toId: "c", amount: 2 },
  ];
  const chain = findSettlementChains(balances)[0];
  const after = applySettlementChain(balances, chain);

  const byPair = (from: string, to: string) => after.find((b) => b.fromId === from && b.toId === to);
  assert.deepEqual(byPair("a", "b"), { fromId: "a", toId: "b", amount: 1 }); // 3 - 2
  assert.equal(byPair("b", "c"), undefined); // 2 - 2 = 0, fully cleared, no entry
  assert.deepEqual(byPair("a", "c"), { fromId: "a", toId: "c", amount: 2 }); // 0 + 2
});

test("no chain is detected when balances don't line up (no A owes B, B owes C shape)", () => {
  // Two people who both owe a third (common creditor) — not a chain, since
  // the middle person (B in a chain) must itself OWE the third person, not
  // be owed by both.
  const balances: Balance[] = [
    { fromId: "a", toId: "c", amount: 2 },
    { fromId: "b", toId: "c", amount: 2 },
  ];
  assert.deepEqual(findSettlementChains(balances), []);
});

test("no chain when the only edge is A owes B with nobody B owes", () => {
  const balances: Balance[] = [{ fromId: "a", toId: "b", amount: 5 }];
  assert.deepEqual(findSettlementChains(balances), []);
});

test("no chain when A/B/C would collapse (A already the final creditor of the loop)", () => {
  // A owes B, B owes A back indirectly via C=A shape is impossible in a
  // canonical balance set (no fromId===toId edges exist), but guard the
  // degenerate "chain closes back on A" case explicitly via a direct A-B-A
  // attempt: A owes B, B owes A. Canonical balances can't hold both
  // directions for the same pair, so this also can't produce a chain.
  const balances: Balance[] = [{ fromId: "a", toId: "b", amount: 4 }];
  const chains = findSettlementChains(balances);
  assert.equal(chains.length, 0);
});

test("multiple candidate chains in a bigger group are all found", () => {
  // a->b->c and b->c->d both valid chains; also a->b, b->d shape is NOT
  // present here since b only owes c. Set up: a->b, b->c, c->d.
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 5 },
    { fromId: "b", toId: "c", amount: 3 },
    { fromId: "c", toId: "d", amount: 4 },
  ];
  const chains = findSettlementChains(balances);
  // Expect chain (a,b,c) and chain (b,c,d).
  const key = (c: SettlementChain) => `${c.aId}>${c.bId}>${c.cId}`;
  const keys = chains.map(key).sort();
  assert.deepEqual(keys, ["a>b>c", "b>c>d"]);
  const abc = chains.find((c) => key(c) === "a>b>c")!;
  const bcd = chains.find((c) => key(c) === "b>c>d")!;
  assert.equal(abc.amount, 3); // min(5,3)
  assert.equal(bcd.amount, 3); // min(3,4)
});

test("conservation invariant: applying a chain never changes anyone's total net position, across the whole graph", () => {
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 5 },
    { fromId: "b", toId: "c", amount: 3 },
    { fromId: "c", toId: "d", amount: 4 },
    { fromId: "d", toId: "a", amount: 1 }, // extra unrelated edge to make it a real small graph
  ];
  const people = ["a", "b", "c", "d"];
  const before = Object.fromEntries(people.map((p) => [p, getNetPosition(p, balances)]));

  const chains = findSettlementChains(balances);
  assert.ok(chains.length > 0);

  for (const chain of chains) {
    const after = applySettlementChain(balances, chain);
    const afterPositions = Object.fromEntries(people.map((p) => [p, getNetPosition(p, after)]));
    for (const p of people) {
      assert.ok(
        Math.abs(afterPositions[p] - before[p]) < 1e-6,
        `expected ${p}'s net position to be conserved after applying chain ${chain.aId}>${chain.bId}>${chain.cId} (before=${before[p]}, after=${afterPositions[p]})`
      );
    }
  }
});

test("edge case: reroute amount exactly zeroes out the smaller of the two original debts", () => {
  // A owes B 2, B owes C 2 -> both edges fully clear, only A->C remains.
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 2 },
    { fromId: "b", toId: "c", amount: 2 },
  ];
  const chain = findSettlementChains(balances)[0];
  assert.equal(chain.amount, 2);
  const after = applySettlementChain(balances, chain);
  assert.equal(after.find((b) => b.fromId === "a" && b.toId === "b"), undefined);
  assert.equal(after.find((b) => b.fromId === "b" && b.toId === "c"), undefined);
  assert.deepEqual(
    after.find((b) => b.fromId === "a" && b.toId === "c"),
    { fromId: "a", toId: "c", amount: 2 }
  );
});

test("edge case: reroute amount only partially reduces both original debts when they're unequal", () => {
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 5 },
    { fromId: "b", toId: "c", amount: 8 },
  ];
  const chain = findSettlementChains(balances)[0];
  assert.equal(chain.amount, 5);
  const after = applySettlementChain(balances, chain);
  assert.equal(after.find((b) => b.fromId === "a" && b.toId === "b"), undefined); // fully cleared
  assert.deepEqual(
    after.find((b) => b.fromId === "b" && b.toId === "c"),
    { fromId: "b", toId: "c", amount: 3 } // 8 - 5, only partially reduced
  );
  assert.deepEqual(
    after.find((b) => b.fromId === "a" && b.toId === "c"),
    { fromId: "a", toId: "c", amount: 5 }
  );
});

test("applying a chain onto an existing reverse A-C balance nets/flips correctly instead of double counting", () => {
  // A owes B 3, B owes C 3, but C already owes A 1 (reverse direction).
  // Reroute amount is 3; new A->C should be 3 - 1(existing C->A) = 2 owed
  // from A to C net.
  const balances: Balance[] = [
    { fromId: "a", toId: "b", amount: 3 },
    { fromId: "b", toId: "c", amount: 3 },
    { fromId: "c", toId: "a", amount: 1 },
  ];
  const chains = findSettlementChains(balances);
  const chain = chains.find((c) => c.aId === "a" && c.bId === "b" && c.cId === "c")!;
  assert.ok(chain);
  const after = applySettlementChain(balances, chain);
  assert.equal(after.find((b) => b.fromId === "c" && b.toId === "a"), undefined);
  assert.deepEqual(
    after.find((b) => b.fromId === "a" && b.toId === "c"),
    { fromId: "a", toId: "c", amount: 2 }
  );
});

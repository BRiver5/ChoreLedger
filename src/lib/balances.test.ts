import { test } from "node:test";
import assert from "node:assert/strict";
import { computeNetBalances, getNetPosition, getAllNetPositions, findBalanceBetween, type FavorEntry } from "./balances.ts";

test("one-directional favors: beneficiary owes the doer", () => {
  const favors: FavorEntry[] = [{ doerId: "alex", beneficiaryId: "sam" }];
  const balances = computeNetBalances(favors);
  assert.deepEqual(balances, [{ fromId: "sam", toId: "alex", amount: 1 }]);
});

test("favors flowing both directions net out correctly", () => {
  // Alex does 3 favors for Sam, Sam does 1 favor for Alex -> Sam nets out
  // owing Alex 2 favors (the example from the spec).
  const favors: FavorEntry[] = [
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "sam", beneficiaryId: "alex" },
  ];
  const balances = computeNetBalances(favors);
  assert.deepEqual(balances, [{ fromId: "sam", toId: "alex", amount: 2 }]);
});

test("exactly equal favors in both directions net out to zero — no entry at all", () => {
  const favors: FavorEntry[] = [
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "sam", beneficiaryId: "alex" },
  ];
  const balances = computeNetBalances(favors);
  assert.deepEqual(balances, []);
});

test("a person with zero logged favors has zero balance with everyone", () => {
  const favors: FavorEntry[] = [{ doerId: "alex", beneficiaryId: "sam" }];
  const balances = computeNetBalances(favors);
  const positions = getAllNetPositions(["alex", "sam", "jordan"], balances);
  assert.equal(positions["jordan"], 0);
  assert.equal(findBalanceBetween(balances, "jordan", "alex"), 0);
  assert.equal(findBalanceBetween(balances, "jordan", "sam"), 0);
});

test("order-independence: shuffled log entries produce the same canonical balances", () => {
  const favors: FavorEntry[] = [
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "sam", beneficiaryId: "jordan" },
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "jordan", beneficiaryId: "alex" },
    { doerId: "sam", beneficiaryId: "jordan" },
    { doerId: "sam", beneficiaryId: "jordan" },
  ];
  const shuffled = [...favors].reverse();
  const shuffled2 = [favors[3], favors[0], favors[5], favors[1], favors[4], favors[2]];

  const a = computeNetBalances(favors);
  const b = computeNetBalances(shuffled);
  const c = computeNetBalances(shuffled2);

  const sortKey = (list: typeof a) => [...list].sort((x, y) => (x.fromId + x.toId).localeCompare(y.fromId + y.toId));
  assert.deepEqual(sortKey(a), sortKey(b));
  assert.deepEqual(sortKey(a), sortKey(c));
});

test("getNetPosition: sums across every pair a person is involved in", () => {
  // Alex is owed 2 by Sam, and Alex owes Jordan 1 -> net position +1.
  const favors: FavorEntry[] = [
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "alex", beneficiaryId: "sam" },
    { doerId: "jordan", beneficiaryId: "alex" },
  ];
  const balances = computeNetBalances(favors);
  assert.equal(getNetPosition("alex", balances), 1);
  assert.equal(getNetPosition("sam", balances), -2);
  assert.equal(getNetPosition("jordan", balances), 1);
});

test("weighted entries (e.g. synthetic settlement adjustments) accumulate like repeated favors", () => {
  const favors: FavorEntry[] = [{ doerId: "alex", beneficiaryId: "sam", weight: 3 }];
  const balances = computeNetBalances(favors);
  assert.deepEqual(balances, [{ fromId: "sam", toId: "alex", amount: 3 }]);
});

test("findBalanceBetween returns a signed value from the asker's perspective", () => {
  const favors: FavorEntry[] = [{ doerId: "alex", beneficiaryId: "sam" }];
  const balances = computeNetBalances(favors);
  assert.equal(findBalanceBetween(balances, "sam", "alex"), 1);
  assert.equal(findBalanceBetween(balances, "alex", "sam"), -1);
});

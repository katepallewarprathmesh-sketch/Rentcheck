import { estimateRent } from "@/engine/estimate";
import { ENGINE } from "@/engine/config";
import { OBSERVATIONS } from "@/data/observations";
import type { EstimateInput, Observation } from "@/types";

let failures = 0;

/**
 * Engine test suite. Run with `npm test`.
 * Uses node:test so there is no test-framework dependency.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

function obs(partial: Partial<Observation>): Observation {
  return {
    id: crypto.randomUUID(),
    localityId: "loc-1",
    bhk: 2,
    carpetAreaSqft: 850,
    furnishing: "semi-furnished",
    bathrooms: 2,
    parking: true,
    monthlyRent: 25000,
    observedOn: "2026-10-01",
    verificationStatus: "verified",
    sourceType: "manual",
    ...partial,
  };
}

const input: EstimateInput = {
  localityId: "loc-1",
  bhk: 2,
  carpetAreaSqft: 850,
  furnishing: "semi-furnished",
  bathrooms: 2,
  parking: true,
  askingRent: 28000,
};

const asOf = "2026-12-11";

test("T-01 valid inputs produce an estimate", () => {
  const data = Array.from({ length: 8 }, (_, i) =>
    obs({ monthlyRent: 24000 + i * 500, observedOn: "2026-10-01" }),
  );
  const r = estimateRent(input, data, asOf);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(r.estimatedRent > 0);
  assert.ok(r.rangeLow < r.rangeHigh);
  assert.equal(typeof r.differencePercent, "number");
});

test("T-04 zero comparables never fabricates an estimate", () => {
  const r = estimateRent(input, [], asOf);
  assert.equal(r.ok, false);
  if (r.ok) return;
  assert.equal(r.reason, "no_data");
});

test("T-05 fewer than five comparables yields low confidence warning", () => {
  const data = Array.from({ length: 3 }, () => obs({}));
  const r = estimateRent(input, data, asOf);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.confidence, "low");
  assert.ok(r.warnings.some((w) => w.code === "low_confidence"));
});

test("deterministic: identical inputs and data give identical output", () => {
  const data = Array.from({ length: 10 }, (_, i) =>
    obs({ monthlyRent: 23000 + i * 700, observedOn: `2026-0${(i % 9) + 1}-15` }),
  );
  const a = estimateRent(input, data, asOf);
  const b = estimateRent(input, data, asOf);
  assert.deepEqual(a, b);
});

test("asking above estimate yields positive difference; below yields negative", () => {
  const data = Array.from({ length: 8 }, () => obs({ monthlyRent: 25000, observedOn: "2026-11-01" }));
  const high = estimateRent({ ...input, askingRent: 32000 }, data, asOf);
  const low = estimateRent({ ...input, askingRent: 18000 }, data, asOf);
  assert.ok(high.ok && low.ok);
  if (!high.ok || !low.ok) return;
  assert.ok(high.differencePercent > 0);
  assert.ok(low.differencePercent < 0);
});

test("classification thresholds match spec", async () => {
  const { classify } = await import("@/engine/estimate");
  assert.equal(classify(-20), "below_market");
  assert.equal(classify(-10), "good_deal");
  assert.equal(classify(0), "fair_price");
  assert.equal(classify(5), "fair_price");
  assert.equal(classify(10), "slightly_expensive");
  assert.equal(classify(20), "overpriced");
  assert.equal(classify(30), "significantly_overpriced");
});

test("rejected observations are excluded", () => {
  const data = Array.from({ length: 6 }, () => obs({})).map((o, i) =>
    i < 3 ? { ...o, verificationStatus: "rejected" as const } : o,
  );
  const r = estimateRent(input, data, asOf);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.comparableCount, 3);
});

test("area adjustment: larger comparable rents down when projected to target", () => {
  const big = obs({ carpetAreaSqft: 1100, monthlyRent: 30000 });
  const small = obs({ carpetAreaSqft: 700, monthlyRent: 22000 });
  const r = estimateRent(
    input,
    [big, small, obs({}), obs({}), obs({})],
    asOf,
  );
  assert.equal(r.ok, true);
  if (!r.ok) return;
  // Adjusted values should be close to each other despite raw rents differing 8k
  const adjusted = r.comparables.map((c) => c.adjustedRent);
  const spread = Math.max(...adjusted) - Math.min(...adjusted);
  assert.ok(spread < 6000, `spread too large: ${spread}`);
});

test("underlying dataset has healthy coverage", () => {
  assert.ok(OBSERVATIONS.length >= 150);
  const twoBhk = OBSERVATIONS.filter((o) => o.bhk === 2);
  assert.ok(twoBhk.length >= 40);
  const localityIds = new Set(OBSERVATIONS.map((o) => o.localityId));
  assert.ok(localityIds.size >= 5);
});

test("engine config sanity", () => {
  assert.equal(ENGINE.minComparables, 5);
  assert.ok(ENGINE.freshnessDays > 0);
});

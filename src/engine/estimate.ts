import { ENGINE, warningFor } from "./config";
import {
  adjustRentToTarget,
  daysBetween,
  roundTo,
  similarityWeight,
  weightedMedian,
  weightedQuantile,
} from "./comparables";
import type {
  Classification,
  ComparableRow,
  Confidence,
  EstimateInput,
  EstimateInsufficient,
  EstimateSuccess,
  EstimateWarning,
  Observation,
} from "@/types";

/**
 * Deterministic fair-rent estimator.
 *
 * 1. Filter observations to the same locality and BHK configuration.
 * 2. Adjust each comparable's rent to the target property's area,
 *    furnishing and parking.
 * 3. Weight comparables by area similarity, recency and verification status.
 * 4. Estimate = weighted median. Range = weighted 25th–75th percentile,
 *    floored to a 10% band around the median when it is tighter.
 * 5. Classify the gap between asking rent and the estimated rent.
 *
 * Pure function: same inputs + same dataset + same asOf => same output.
 */
export function estimateRent(
  input: EstimateInput,
  observations: Observation[],
  asOf: string = new Date().toISOString().slice(0, 10),
): EstimateSuccess | EstimateInsufficient {
  const pool = observations.filter(
    (o) =>
      o.localityId === input.localityId &&
      o.bhk === input.bhk &&
      o.verificationStatus !== "rejected" &&
      o.monthlyRent > 0 &&
      o.carpetAreaSqft > 0,
  );

  if (pool.length < ENGINE.absoluteMinComparables) {
    return {
      ok: false,
      reason: "no_data",
      comparableCount: pool.length,
      message:
        "We need more comparable rental data to give you a reliable estimate.",
    };
  }

  const weighted = pool.map((o) => ({
    obs: o,
    value: adjustRentToTarget(o, input),
    weight: similarityWeight(o, input, asOf),
  }));

  const values = weighted
    .filter((w) => w.weight > 0)
    .map((w) => ({ value: w.value, weight: w.weight }));

  const median = weightedMedian(values);
  const p25 = weightedQuantile(values, 0.25);
  const p75 = weightedQuantile(values, 0.75);

  const estimatedRent = roundTo(median, 500);
  const bandLow = median * ENGINE.rangeLowPct;
  const bandHigh = median * ENGINE.rangeHighPct;
  const rangeLow = roundTo(Math.min(p25, bandLow), 500);
  const rangeHigh = roundTo(Math.max(p75, bandHigh), 500);

  const diff = ((input.askingRent - estimatedRent) / estimatedRent) * 100;
  const differencePercent = Math.round(diff * 10) / 10;
  const classification = classify(diff);

  const verifiedCount = pool.filter((o) => o.verificationStatus === "verified").length;
  const staleCount = pool.filter(
    (o) => daysBetween(o.observedOn, asOf) > ENGINE.freshnessDays,
  ).length;
  const dispersion = median > 0 ? (p75 - p25) / median : 0;
  const confidence = computeConfidence(pool.length, verifiedCount, dispersion, values.length);

  const warnings: EstimateWarning[] = [];
  if (pool.length < ENGINE.minComparables) warnings.push(warningFor("low_confidence"));
  if (staleCount > 0) warnings.push(warningFor("stale_data"));
  if (verifiedCount < pool.length) warnings.push(warningFor("unverified_data"));
  if (dispersion > 0.35) warnings.push(warningFor("wide_range"));

  const comparables = buildComparables(weighted, input, asOf);

  const lastObservedOn = pool
    .map((o) => o.observedOn)
    .sort()
    .at(-1)!;

  return {
    ok: true,
    askingRent: input.askingRent,
    estimatedRent,
    rangeLow,
    rangeHigh,
    differencePercent,
    classification,
    confidence,
    comparableCount: pool.length,
    verifiedCount,
    lastObservedOn,
    staleCount,
    comparables,
    warnings,
    method: {
      algorithm: ENGINE.version,
      areaExponent: ENGINE.areaExponent,
      freshnessDays: ENGINE.freshnessDays,
      minComparables: ENGINE.minComparables,
    },
    asOf,
  };
}

export function classify(differencePercent: number): Classification {
  if (differencePercent <= -15) return "below_market";
  if (differencePercent < -5) return "good_deal";
  if (differencePercent <= 5) return "fair_price";
  if (differencePercent <= 15) return "slightly_expensive";
  if (differencePercent <= 25) return "overpriced";
  return "significantly_overpriced";
}

function computeConfidence(
  count: number,
  verifiedCount: number,
  dispersion: number,
  effectiveCount: number,
): Confidence {
  if (count < ENGINE.minComparables || effectiveCount < ENGINE.minComparables) {
    return "low";
  }
  const verifiedShare = verifiedCount / count;
  if (count >= 8 && verifiedShare >= 0.5 && dispersion <= 0.28) return "high";
  if (dispersion > 0.45) return "low";
  return "medium";
}

function buildComparables(
  weighted: { obs: Observation; value: number; weight: number }[],
  input: EstimateInput,
  asOf: string,
): ComparableRow[] {
  return weighted
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5)
    .map(({ obs, value, weight }) => {
      const ageDays = daysBetween(obs.observedOn, asOf);
      return {
        id: obs.id,
        bhk: obs.bhk,
        carpetAreaSqft: obs.carpetAreaSqft,
        furnishing: obs.furnishing,
        monthlyRent: obs.monthlyRent,
        observedOn: obs.observedOn,
        verificationStatus: obs.verificationStatus,
        ageDays,
        stale: ageDays > ENGINE.freshnessDays,
        adjustedRent: roundTo(value, 500),
        similarity: Math.round(weight * 1000) / 1000,
      };
    });
}

import { OBSERVATIONS } from "@/data/observations";
import { daysBetween, weightedQuantile, roundTo } from "@/engine/comparables";
import { ENGINE } from "@/engine/config";
import type { Furnishing, Observation } from "@/types";

export interface BhkStat {
  bhk: number;
  count: number;
  median: number;
  low: number;
  high: number;
  verifiedCount: number;
}

export interface LocalityStats {
  total: number;
  verified: number;
  lastObservedOn: string | null;
  byBhk: BhkStat[];
  byFurnishing: { furnishing: Furnishing; median: number; count: number }[];
  coverageDays: number;
}

function medianOf(obs: Observation[]): number {
  if (obs.length === 0) return 0;
  const values = obs.map((o) => ({ value: o.monthlyRent, weight: 1 }));
  return roundTo(weightedQuantile(values, 0.5), 500);
}

export function localityStats(
  localityId: string,
  asOf: string = new Date().toISOString().slice(0, 10),
): LocalityStats {
  const pool = OBSERVATIONS.filter(
    (o) => o.localityId === localityId && o.verificationStatus !== "rejected",
  );

  const byBhk: BhkStat[] = [1, 2, 3, 4]
    .map((bhk) => {
      const subset = pool.filter((o) => o.bhk === bhk);
      if (subset.length === 0) {
        return { bhk, count: 0, median: 0, low: 0, high: 0, verifiedCount: 0 };
      }
      const values = subset.map((o) => ({ value: o.monthlyRent, weight: 1 }));
      return {
        bhk,
        count: subset.length,
        median: roundTo(weightedQuantile(values, 0.5), 500),
        low: roundTo(weightedQuantile(values, 0.25), 500),
        high: roundTo(weightedQuantile(values, 0.75), 500),
        verifiedCount: subset.filter((o) => o.verificationStatus === "verified").length,
      };
    })
    .filter((s) => s.count > 0);

  const byFurnishing = (["unfurnished", "semi-furnished", "fully-furnished"] as Furnishing[])
    .map((furnishing) => {
      const subset = pool.filter((o) => o.furnishing === furnishing);
      return { furnishing, median: medianOf(subset), count: subset.length };
    })
    .filter((s) => s.count > 0);

  const lastObservedOn =
    pool.map((o) => o.observedOn).sort().at(-1) ?? null;

  const oldest = pool.map((o) => o.observedOn).sort()[0] ?? null;

  return {
    total: pool.length,
    verified: pool.filter((o) => o.verificationStatus === "verified").length,
    lastObservedOn,
    byBhk,
    byFurnishing,
    coverageDays: oldest && lastObservedOn ? daysBetween(oldest, asOf) : 0,
  };
}

export function isFresh(lastObservedOn: string | null, asOf: string): boolean {
  if (!lastObservedOn) return false;
  return daysBetween(lastObservedOn, asOf) <= ENGINE.freshnessDays;
}

import { ENGINE, warningFor } from "./config";
import type {
  ComparableRow,
  EstimateInput,
  EstimateSuccess,
  Observation,
} from "@/types";

export const MS_PER_DAY = 86_400_000;

export function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${toIso.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((b - a) / MS_PER_DAY));
}

export function adjustRentToTarget(
  obs: Pick<Observation, "monthlyRent" | "carpetAreaSqft" | "furnishing" | "parking">,
  target: Pick<EstimateInput, "carpetAreaSqft" | "furnishing" | "parking">,
): number {
  const furnishingRatio =
    ENGINE.furnishingMultiplier[target.furnishing] /
    ENGINE.furnishingMultiplier[obs.furnishing];
  const parkingRatio = target.parking === obs.parking
    ? 1
    : target.parking
      ? ENGINE.parkingMultiplier
      : 1 / ENGINE.parkingMultiplier;
  const areaRatio = Math.pow(
    target.carpetAreaSqft / obs.carpetAreaSqft,
    ENGINE.areaExponent,
  );
  return obs.monthlyRent * furnishingRatio * parkingRatio * areaRatio;
}

export function similarityWeight(
  obs: Pick<Observation, "carpetAreaSqft" | "observedOn" | "verificationStatus">,
  target: Pick<EstimateInput, "carpetAreaSqft">,
  asOf: string,
): number {
  const relDiff =
    (obs.carpetAreaSqft - target.carpetAreaSqft) / Math.max(target.carpetAreaSqft, 1);
  const areaWeight = Math.exp(-0.5 * Math.pow(relDiff / ENGINE.areaSigmaRel, 2));
  const ageDays = daysBetween(obs.observedOn, asOf);
  const recencyWeight = Math.pow(0.5, ageDays / ENGINE.recencyHalfLifeDays);
  const verificationWeight = ENGINE.verificationWeight[obs.verificationStatus];
  return areaWeight * recencyWeight * verificationWeight;
}

export function weightedQuantile(
  values: { value: number; weight: number }[],
  q: number,
): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a.value - b.value);
  const total = sorted.reduce((s, v) => s + v.weight, 0);
  if (total <= 0) {
    const mid = sorted[Math.floor(sorted.length / 2)];
    return mid.value;
  }
  const cutoff = total * q;
  let running = 0;
  for (const item of sorted) {
    running += item.weight;
    if (running >= cutoff) return item.value;
  }
  return sorted[sorted.length - 1].value;
}

export function weightedMedian(values: { value: number; weight: number }[]): number {
  return weightedQuantile(values, 0.5);
}

export function roundToNearest100(n: number): number {
  return Math.round(n / 100) * 100;
}

/** Round to arbitrary step, used for range bounds. */
export function roundTo(n: number, step: number): number {
  return Math.round(n / step) * step;
}

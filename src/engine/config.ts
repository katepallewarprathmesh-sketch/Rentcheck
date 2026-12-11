import type {
  Classification,
  Confidence,
  EstimateWarning,
  Furnishing,
} from "@/types";

/**
 * Estimation config. Every constant here is deliberately explicit so the
 * methodology page can describe the exact model and results stay reproducible.
 */
export const ENGINE = {
  version: "weighted_median_v1",
  /** Rent does not scale 1:1 with area. Below 1 keeps small flats from
   * being undervalued and large flats from being overvalued. */
  areaExponent: 0.8,
  /** Relative area difference at which similarity weight ≈ 0.61 (e^-0.5). */
  areaSigmaRel: 0.22,
  /** Weight halves every N days of observation age. */
  recencyHalfLifeDays: 365,
  /** Observations older than this are flagged as stale in reports. */
  freshnessDays: 270,
  /** Below this count we always warn about low confidence. */
  minComparables: 5,
  /** Minimum comparables required to produce any estimate at all. */
  absoluteMinComparables: 1,
  verificationWeight: { verified: 1, pending: 0.65, rejected: 0 } as Record<
    "verified" | "pending" | "rejected",
    number
  >,
  furnishingMultiplier: {
    unfurnished: 0.88,
    "semi-furnished": 1,
    "fully-furnished": 1.12,
  } as Record<Furnishing, number>,
  parkingMultiplier: 1.035,
  /** display range wrapper around the weighted median */
  rangeLowPct: 0.9,
  rangeHighPct: 1.1,
} as const;

export const BHK_OPTIONS = [1, 2, 3, 4] as const;
export type Bhk = (typeof BHK_OPTIONS)[number];

export const BHK_LABELS: Record<number, string> = {
  1: "1 BHK / 1 RK",
  2: "2 BHK",
  3: "3 BHK",
  4: "4 BHK",
};

export const FURNISHING_OPTIONS: { value: Furnishing; label: string }[] = [
  { value: "unfurnished", label: "Unfurnished" },
  { value: "semi-furnished", label: "Semi-furnished" },
  { value: "fully-furnished", label: "Fully furnished" },
];

export const CLASSIFICATION_LABELS: Record<Classification, string> = {
  below_market: "Below estimated market",
  good_deal: "Good deal",
  fair_price: "Fair price",
  slightly_expensive: "Slightly expensive",
  overpriced: "Overpriced",
  significantly_overpriced: "Significantly overpriced",
};

/** Tone keys map to CSS classes/chart colors. */
export const CLASSIFICATION_TONE: Record<
  Classification,
  "great" | "good" | "fair" | "warn" | "bad"
> = {
  below_market: "great",
  good_deal: "good",
  fair_price: "fair",
  slightly_expensive: "warn",
  overpriced: "bad",
  significantly_overpriced: "bad",
};

export const CONFIDENCE_COPY: Record<Confidence, string> = {
  low: "Low confidence — based on limited comparable data",
  medium: "Medium confidence — a reasonable sample of comparables",
  high: "High confidence — a strong, consistent set of comparables",
};

export const LOW_CONFIDENCE_MESSAGE =
  "This estimate is based on limited comparable data. Treat it as an indication, not a valuation.";

export const STALE_MESSAGE =
  "Some comparable observations are older than 9 months. Rents may have moved since they were recorded.";

export const UNVERIFIED_MESSAGE =
  "Some comparables are user-submitted and not yet independently verified.";

export function warningFor(code: EstimateWarning["code"]): EstimateWarning {
  switch (code) {
    case "low_confidence":
      return { code, message: LOW_CONFIDENCE_MESSAGE };
    case "stale_data":
      return { code, message: STALE_MESSAGE };
    case "unverified_data":
      return { code, message: UNVERIFIED_MESSAGE };
    case "wide_range":
      return {
        code,
        message:
          "Comparable rents vary widely in this locality, so the fair range is wide.",
      };
  }
}

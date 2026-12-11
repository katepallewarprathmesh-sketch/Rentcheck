export type Furnishing = "unfurnished" | "semi-furnished" | "fully-furnished";

export type VerificationStatus = "pending" | "verified" | "rejected";

export type SourceType = "manual" | "user";

export type Classification =
  | "below_market"
  | "good_deal"
  | "fair_price"
  | "slightly_expensive"
  | "overpriced"
  | "significantly_overpriced";

export type Confidence = "low" | "medium" | "high";

export interface Locality {
  id: string;
  city: string;
  name: string;
  slug: string;
  active: boolean;
  /** Short editorial intro used on locality SEO pages */
  intro?: string;
}

export interface Observation {
  id: string;
  localityId: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  bathrooms: number;
  parking: boolean;
  monthlyRent: number;
  /** ISO date (YYYY-MM-DD) */
  observedOn: string;
  verificationStatus: VerificationStatus;
  sourceType: SourceType;
}

export interface EstimateInput {
  localityId: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  bathrooms: number;
  parking: boolean;
  askingRent: number;
}

export interface ComparableRow {
  id: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  monthlyRent: number;
  observedOn: string;
  verificationStatus: VerificationStatus;
  ageDays: number;
  stale: boolean;
  /** Rent adjusted to the target property's furnishing & parking */
  adjustedRent: number;
  similarity: number;
}

export interface EstimateWarning {
  code: "low_confidence" | "stale_data" | "unverified_data" | "wide_range";
  message: string;
}

export interface EstimateSuccess {
  ok: true;
  /** The asking rent exactly as submitted (so reports never show a rounded value). */
  askingRent: number;
  estimatedRent: number;
  rangeLow: number;
  rangeHigh: number;
  differencePercent: number; // (asking - estimated) / estimated * 100, 1 decimal
  classification: Classification;
  confidence: Confidence;
  comparableCount: number;
  verifiedCount: number;
  lastObservedOn: string;
  staleCount: number;
  comparables: ComparableRow[];
  warnings: EstimateWarning[];
  method: {
    algorithm: "weighted_median_v1";
    areaExponent: number;
    freshnessDays: number;
    minComparables: number;
  };
  asOf: string;
}

export interface EstimateInsufficient {
  ok: false;
  reason: "no_data";
  comparableCount: number;
  message: string;
}

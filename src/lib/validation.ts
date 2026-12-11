import type { Furnishing } from "@/types";

export interface FieldError {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: FieldError[] };

const FURNISHINGS: Furnishing[] = ["unfurnished", "semi-furnished", "fully-furnished"];

/** Realistic carpet-area windows per configuration (sqft). */
export const AREA_BOUNDS: Record<number, { min: number; max: number }> = {
  1: { min: 200, max: 800 },
  2: { min: 400, max: 1500 },
  3: { min: 800, max: 2500 },
  4: { min: 1200, max: 4500 },
};

export interface EstimateRequest {
  localityId: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  bathrooms: number;
  parking: boolean;
  askingRent: number;
}

export interface ObservationRequest {
  localityId: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  monthlyRent: number;
  bathrooms: number;
  parking: boolean;
  observedOn?: string;
  building?: string;
  sourceNote?: string;
  consent: boolean;
}

export interface WaitlistRequest {
  email: string;
  localityId?: string | null;
  consent: boolean;
}

export interface FeedbackRequest {
  reportId: string;
  vote: "positive" | "negative";
  note?: string;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asInt(v: unknown): number | null {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n === "number" && Number.isFinite(n) && Number.isInteger(n)) return n;
  return null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateLocalityId(v: unknown): string | null {
  return typeof v === "string" && UUID_RE.test(v) ? v : null;
}

interface CommonFields {
  localityId: string;
  bhk: number;
  carpetAreaSqft: number;
  furnishing: Furnishing;
  bathrooms: number;
}

function commonPropertyFields(
  body: Record<string, unknown>,
  errors: FieldError[],
): CommonFields {
  const localityId = validateLocalityId(body.localityId);
  if (!localityId) errors.push({ field: "localityId", message: "Choose a supported locality." });

  const bhk = asInt(body.bhk);
  if (bhk === null || ![1, 2, 3, 4].includes(bhk)) {
    errors.push({ field: "bhk", message: "Choose a configuration (1–4 BHK)." });
  }

  const carpetAreaSqft = asInt(body.carpetAreaSqft);
  if (carpetAreaSqft === null) {
    errors.push({ field: "carpetAreaSqft", message: "Enter the carpet area in square feet." });
  } else if (bhk !== null) {
    const bounds = AREA_BOUNDS[bhk] ?? AREA_BOUNDS[2];
    if (carpetAreaSqft < bounds.min || carpetAreaSqft > bounds.max) {
      errors.push({
        field: "carpetAreaSqft",
        message: `Please enter a valid carpet area — ${bhk} BHK homes are typically ${bounds.min}–${bounds.max} sqft.`,
      });
    }
  }

  const furnishing = body.furnishing;
  if (typeof furnishing !== "string" || !FURNISHINGS.includes(furnishing as Furnishing)) {
    errors.push({ field: "furnishing", message: "Select a furnishing status." });
  }

  const bathrooms = asInt(body.bathrooms ?? 1);
  if (bathrooms === null || bathrooms < 1 || bathrooms > 6) {
    errors.push({ field: "bathrooms", message: "Enter between 1 and 6 bathrooms." });
  }

  return {
    localityId: localityId ?? "",
    bhk: bhk ?? 0,
    carpetAreaSqft: carpetAreaSqft ?? 0,
    furnishing: (furnishing as Furnishing) ?? "semi-furnished",
    bathrooms: bathrooms ?? 1,
  };
}

export function validateEstimateBody(body: unknown): ValidationResult<EstimateRequest> {
  if (!isObject(body)) return { ok: false, errors: [{ field: "_", message: "Invalid request." }] };
  const errors: FieldError[] = [];
  const base = commonPropertyFields(body, errors);

  const askingRent = asInt(body.askingRent);
  if (askingRent === null) {
    errors.push({ field: "askingRent", message: "Enter the asking rent to compare this property." });
  } else if (askingRent < 2000 || askingRent > 1_000_000) {
    errors.push({ field: "askingRent", message: "Enter a monthly rent between ₹2,000 and ₹10,00,000." });
  }

  if (typeof body.parking !== "boolean") {
    errors.push({ field: "parking", message: "Choose whether parking is included." });
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...base,
      parking: body.parking as boolean,
      askingRent: askingRent as number,
    },
  };
}

export function validateObservationBody(body: unknown): ValidationResult<ObservationRequest> {
  if (!isObject(body)) return { ok: false, errors: [{ field: "_", message: "Invalid request." }] };
  const errors: FieldError[] = [];
  const base = commonPropertyFields(body, errors);

  const monthlyRent = asInt(body.monthlyRent);
  if (monthlyRent === null) {
    errors.push({ field: "monthlyRent", message: "Enter the monthly rent you observed." });
  } else if (monthlyRent < 2000 || monthlyRent > 1_000_000) {
    errors.push({ field: "monthlyRent", message: "Enter a monthly rent between ₹2,000 and ₹10,00,000." });
  }

  let observedOn: string | undefined;
  if (body.observedOn !== undefined && body.observedOn !== null && body.observedOn !== "") {
    const s = String(body.observedOn);
    const d = new Date(`${s}T00:00:00Z`);
    const today = new Date();
    const min = new Date("2022-01-01T00:00:00Z");
    if (Number.isNaN(d.getTime()) || !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      errors.push({ field: "observedOn", message: "Enter a valid date (YYYY-MM-DD)." });
    } else if (d > today) {
      errors.push({ field: "observedOn", message: "The observation date cannot be in the future." });
    } else if (d < min) {
      errors.push({ field: "observedOn", message: "Enter an observation date from 2022 onwards." });
    } else {
      observedOn = s;
    }
  }

  const building =
    typeof body.building === "string" && body.building.trim() !== ""
      ? body.building.trim().slice(0, 120)
      : undefined;
  const sourceNote =
    typeof body.sourceNote === "string" && body.sourceNote.trim() !== ""
      ? body.sourceNote.trim().slice(0, 300)
      : undefined;

  if (body.consent !== true) {
    errors.push({
      field: "consent",
      message: "Please confirm you are allowed to share this rental information.",
    });
  }

  if (typeof body.parking !== "boolean") {
    errors.push({ field: "parking", message: "Choose whether parking is included." });
  }

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      ...base,
      monthlyRent: monthlyRent as number,
      parking: body.parking as boolean,
      observedOn,
      building,
      sourceNote,
      consent: true,
    },
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateWaitlistBody(body: unknown): ValidationResult<WaitlistRequest> {
  if (!isObject(body)) return { ok: false, errors: [{ field: "_", message: "Invalid request." }] };
  const errors: FieldError[] = [];

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    errors.push({ field: "email", message: "Enter a valid email address." });
  }

  let localityId: string | null = null;
  if (body.localityId !== undefined && body.localityId !== null && body.localityId !== "") {
    const parsedId = validateLocalityId(body.localityId);
    if (!parsedId) {
      errors.push({ field: "localityId", message: "Choose a valid locality." });
    } else {
      localityId = parsedId;
    }
  }

  if (body.consent !== true) {
    errors.push({ field: "consent", message: "Please tick the consent box to join the waitlist." });
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, value: { email, localityId, consent: true } };
}

export function validateFeedbackBody(body: unknown): ValidationResult<FeedbackRequest> {
  if (!isObject(body)) return { ok: false, errors: [{ field: "_", message: "Invalid request." }] };
  const errors: FieldError[] = [];

  const reportId = validateLocalityId(body.reportId);
  if (!reportId) errors.push({ field: "reportId", message: "Missing report." });

  const vote = body.vote;
  if (vote !== "positive" && vote !== "negative") {
    errors.push({ field: "vote", message: "Choose an option." });
  }

  const note =
    typeof body.note === "string" && body.note.trim() !== ""
      ? body.note.trim().slice(0, 500)
      : undefined;

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { reportId: reportId as string, vote: vote as "positive" | "negative", note },
  };
}
